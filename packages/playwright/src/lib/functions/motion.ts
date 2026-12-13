import type { Locator } from '@playwright/test'
import type { DsPage } from '../types'

/** Properties that move or resize — under reduced motion none of them may transition. */
export const MOVEMENT_PROPERTIES = [
  'transform',
  'translate',
  'scale',
  'rotate',
  'width',
  'height',
  'grid-template-rows',
]

/**
 * Document plus every nested shadow root — `document.getAnimations()` leaves shadow trees out, so each root is
 * asked. A source string because `page.evaluate` serializes its callback and cannot close over module scope.
 */
const ROOTS_SOURCE = `(function roots(root) {
  return [root, ...[...root.querySelectorAll('*')].flatMap(el => (el.shadowRoot ? roots(el.shadowRoot) : []))]
})`
type Roots = (root: Document | ShadowRoot) => (Document | ShadowRoot)[]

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
    ([duration, src]) =>
      new Promise<string[]>(resolve => {
        const roots = new Function(`return ${src}`)() as Roots
        const seen = new Set<string>()
        const end = performance.now() + duration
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
    [ms, ROOTS_SOURCE] as const,
  )
}

/**
 * Waits until every finite animation in the document (shadow trees included) has finished, so an axe
 * scan sees the settled state rather than text half-way through a fade-in.
 */
export async function waitForMotionEnd(page: DsPage) {
  await page.waitForFunction(src => {
    const roots = new Function(`return ${src}`)() as Roots
    return roots(document).every(root =>
      root.getAnimations().every(a => a.playState !== 'running' || a.effect?.getComputedTiming().endTime === Infinity),
    )
  }, ROOTS_SOURCE)
}

/**
 * Ms a `timeEvent` result may fall short of the token: animations start on the frame's timestamp, which
 * can precede the listener's `performance.now()` by up to one frame. Assert `>= token - FRAME_SLACK`.
 */
export const FRAME_SLACK = 17

/**
 * Elapsed ms between starting `action` and `host` firing `name`. Lower-bound only: the clock starts when the
 * listener is registered, a round trip before the action — so assert `>=` a token, never an upper bound.
 */
export async function timeEvent(host: Locator, name: string, action: () => Promise<unknown>): Promise<number> {
  // resolve the element first: a lazy locator.evaluate would still be looking it up when the action fires
  const handle = await host.elementHandle()
  const elapsed = handle!.evaluate(
    (el, n) =>
      new Promise<number>(resolve => {
        const start = performance.now()
        el.addEventListener(n, () => resolve(performance.now() - start), { once: true })
      }),
    name,
  )
  await action()
  return elapsed
}

/** The effective (cascaded, reduced-motion switch included) value of a custom property on `el`. */
export function resolvedToken(el: Locator, property: string): Promise<string> {
  return el.evaluate((node, p) => getComputedStyle(node).getPropertyValue(p).trim(), property)
}
