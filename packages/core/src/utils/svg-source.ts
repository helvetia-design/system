import { fetchSvg, sanitizeSvg } from './svg'

type FetchedSvg = { src: string; markup?: string }

/**
 * Resolves the markup of an icon from its `src` URL or inline `svg`, one instance per component.
 */
export class SvgSource {
  private fetched?: FetchedSvg
  private inline?: { svg: string; markup: string }

  /**
   * Passes the sanitized markup to `apply`: right away for `svg`, an empty value or an already
   * fetched `src`, and once the fetch resolves for a new `src`. A response for a `src` that was
   * replaced or cleared in the meantime is dropped.
   */
  update(src: string, svg: string, apply: (markup: string) => void): void {
    if (src) {
      if (this.fetched?.src === src) {
        if (this.fetched.markup !== undefined) {
          apply(this.fetched.markup)
        }
        return
      }
      const fetched: FetchedSvg = { src }
      this.fetched = fetched
      void fetchSvg(src).then(markup => {
        fetched.markup = markup
        if (this.fetched === fetched) {
          apply(markup)
        }
      })
      return
    }

    this.fetched = undefined
    if (!svg) {
      apply('')
      return
    }
    if (this.inline?.svg !== svg) {
      this.inline = { svg, markup: sanitizeSvg(svg) }
    }
    apply(this.inline.markup)
  }
}
