import type { DsPage } from '../types'

/** Properties that move or resize — under reduced motion none of them may transition. */
export const MOVEMENT = ['transform', 'translate', 'scale', 'rotate', 'width', 'height', 'grid-template-rows']

/**
 * Mounts `html` with `config.animated` on. The test fixture turns it off, which strips the
 * `is-animated` class and with it every transition a motion test wants to observe.
 */
export async function mountAnimated(page: DsPage, html: string) {
  await page.mount(`<div id="animated-host"></div>`)
  await page.waitForFunction(() => (window as any).dsAppReady)
  await page.evaluate(markup => {
    ;(window as any).DesignSystem.config.animated = true
    document.querySelector('#animated-host')!.innerHTML = markup
  }, html)
  await page.waitForChanges()
}

/**
 * Records every animation that runs in the document (shadow trees included) during the next `ms`:
 * a CSS transition as its property, a keyframe animation as its name. A transition between identity
 * transforms (`none` → `translate(0px)`) is skipped — nothing moves. Start it before the action
 * and await it after, so the first frame of the change is not missed.
 */
export function recordMotion(page: DsPage, ms = 500): Promise<string[]> {
  return page.evaluate(
    duration =>
      new Promise<string[]>(resolve => {
        const seen = new Set<string>()
        const end = performance.now() + duration
        // document.getAnimations() leaves out shadow trees, so every shadow root is asked too
        const roots = (root: Document | ShadowRoot): (Document | ShadowRoot)[] => [
          root,
          ...[...root.querySelectorAll('*')].flatMap(el => (el.shadowRoot ? roots(el.shadowRoot) : [])),
        ]
        const identity = /^(none|(translate[XY3d]*|scale)\((0px|1)(, (0px|1))*\)|matrix\(1, 0, 0, 1, 0, 0\))$/
        const noOp = (a: any) => {
          if (!a.transitionProperty) return false
          const key = a.transitionProperty.replace(/-([a-z])/g, (_: string, c: string) => c.toUpperCase())
          const values = a.effect.getKeyframes().map((k: any) => k[key])
          if (values.some((v: unknown) => typeof v !== 'string')) return false
          // only identity transforms count: Chrome serializes some keyframes lossily (grid rows as 0px → 0px)
          return values.every((v: string) => identity.test(v))
        }
        const tick = () => {
          for (const root of roots(document))
            for (const a of root.getAnimations() as any[])
              if (!noOp(a)) seen.add(a.transitionProperty ?? a.animationName)
          if (performance.now() < end) requestAnimationFrame(tick)
          else resolve([...seen])
        }
        requestAnimationFrame(tick)
      }),
    ms,
  )
}

/**
 * Waits until every finite animation in the document (shadow trees included) has finished, so an axe
 * scan sees the settled state rather than text half-way through a fade-in.
 */
export async function waitForMotionEnd(page: DsPage) {
  await page.waitForFunction(() => {
    const roots = (root: Document | ShadowRoot): (Document | ShadowRoot)[] => [
      root,
      ...[...root.querySelectorAll('*')].flatMap(el => (el.shadowRoot ? roots(el.shadowRoot) : [])),
    ]
    return roots(document).every(root =>
      root.getAnimations().every(a => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity),
    )
  })
}
