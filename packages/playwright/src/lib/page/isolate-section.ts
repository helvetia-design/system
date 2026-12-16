import { Locator, Page } from '@playwright/test'

/** Test pages (`*.visual.html`) stack their cases as `<section data-testid>` blocks directly in `<main>`. */
const SECTION_SELECTOR = 'main > section'

/** Marks a section hidden by `isolateSection` and holds its previous inline `display` value. */
const HIDDEN_ATTR = 'data-ds-visual-hidden'

type Point = { x: number; y: number }

type IsolateResult = {
  /** Last pointer position while it was over the section, in viewport coordinates. */
  pointer: Point | null
  /** How far the section moved in the viewport. */
  delta: Point
  /** Page scroll position before isolating. */
  scroll: Point
}

/**
 * Hides every other `main > section` of a visual test page, so the section that holds `locator`
 * always starts at the same position, whatever the height of the sections above it.
 *
 * Stacked sections often start on a fractional pixel, and Chrome rounds box edges and text
 * separately. Without isolation, a height change in one section moves borders and labels of the
 * screenshots below it by ±1px.
 *
 * Hiding the other sections moves the section, which would drop a hover state the test set up.
 * When the pointer was over the section, it moves along with it.
 *
 * Returns a function that shows the hidden sections again and puts scroll and pointer back. It is
 * a no-op when `locator` is not inside a `main > section`, or is `main` or a section's ancestor.
 */
export async function isolateSection(page: Page, locator: Locator): Promise<() => Promise<void>> {
  const result = await locator.evaluate(
    (el, { selector, attr }): IsolateResult | null => {
      const section = el.closest(selector)
      if (!section?.parentElement) {
        return null
      }

      const before = section.getBoundingClientRect()
      const scroll = { x: window.scrollX, y: window.scrollY }
      const lastPointer = (window as any).__dsPointer as Point | undefined
      const pointerInside =
        !!lastPointer &&
        lastPointer.x >= before.left &&
        lastPointer.x <= before.right &&
        lastPointer.y >= before.top &&
        lastPointer.y <= before.bottom

      Array.from(section.parentElement.children)
        .filter(sibling => sibling !== section && sibling.matches(selector))
        .forEach(sibling => {
          const style = (sibling as HTMLElement).style
          sibling.setAttribute(attr, style.getPropertyValue('display'))
          style.setProperty('display', 'none', 'important')
        })

      // Scroll now, as the screenshot would, so the pointer can follow the section's final position.
      section.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      const after = section.getBoundingClientRect()

      return {
        pointer: pointerInside ? lastPointer! : null,
        delta: { x: after.left - before.left, y: after.top - before.top },
        scroll,
      }
    },
    { selector: SECTION_SELECTOR, attr: HIDDEN_ATTR },
  )

  if (!result) {
    return async () => undefined
  }

  const { pointer, delta, scroll } = result
  const pointerMoved = !!pointer && (delta.x !== 0 || delta.y !== 0)
  if (pointerMoved) {
    await page.mouse.move(pointer.x + delta.x, pointer.y + delta.y)
  }

  return async () => {
    await page.evaluate(
      ({ attr, scroll }) => {
        document.querySelectorAll<HTMLElement>(`[${attr}]`).forEach(sibling => {
          const display = sibling.getAttribute(attr)
          sibling.style.removeProperty('display')
          if (display) {
            sibling.style.setProperty('display', display)
          }
          sibling.removeAttribute(attr)
        })
        window.scrollTo(scroll.x, scroll.y)
      },
      { attr: HIDDEN_ATTR, scroll },
    )

    if (pointerMoved) {
      await page.mouse.move(pointer.x, pointer.y)
    }
  }
}

/** Init script: records the last pointer position, so `isolateSection` can keep a hover state. */
export function trackPointer(): void {
  window.addEventListener(
    'mousemove',
    event => {
      ;(window as any).__dsPointer = { x: event.clientX, y: event.clientY }
    },
    { capture: true, passive: true },
  )
}
