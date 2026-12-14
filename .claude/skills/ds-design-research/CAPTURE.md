# Capturing pages and components

How to get the pictures the deck needs, with the Playwright MCP. Everything is saved to
`docs/plans/scout/<slug>/` (gitignored). Each image gets one line in the notes of the slide
that shows it: where it is from and what was changed on the page to get it.

## Our real pages (step 1)

Sites: `https://www.baloise.be`, `https://www.helvetia.de`.

0. **A whole page**, measured and photographed top to bottom:
   `node .claude/skills/ds-design-research/scripts/profile.mjs <out-dir> <url>... [--width 320]`.
   It does steps 1, 2 and 5 itself. Use the Playwright MCP below for one spot or one state.
   Both sites need a real, visible browser: baloise.be answers 406 to a headless one and
   helvetia.de stays blank in it.
1. **Find pages.** Open the homepage and take page URLs from its links. A guessed deep URL
   returns a branded 404 that looks like a real page.
2. **Cookie dialog.** Both sites use Usercentrics inside a shadow root. Walk the shadow roots,
   find the button "Alles afwijzen" / "Alle ablehnen" and click it. Hiding the dialog by CSS
   leaves its backdrop.
3. **Find the component, or its stand-in.** Search the live DOM for the `bal-*` equivalent, a
   native `title`, an icon button without a name. What stands in for our component today is
   evidence of how it is used; say so in the deck.
4. **Screenshot.** Viewport 1920×1080 for the slide background, 320 wide for the phone frame.
   For a small component (tooltip, badge, tag) capture its spot at double size:
   `document.documentElement.style.zoom = '2'`, scroll **sideways** to the spot, screenshot.
   Under zoom, a vertical scroll collapses the header and loses the spot, and full-width bands
   and footers stay at viewport width: stretch them (`width: 200vw`) or keep them out of frame.
5. **Sample the backgrounds** behind the component's position: `document.elementFromPoint`,
   walk up to the first non-transparent `backgroundColor`. Always include white, the brand
   hero, and our own dark bars and footer.

## The other libraries (step 2)

| Library    | Live example                                                                          |
| ---------- | ------------------------------------------------------------------------------------- |
| Material 3 | no live demo: screenshot the example image on the guidelines page                     |
| Carbon     | `https://react.carbondesignsystem.com/iframe.html?id=<story>&viewMode=story`          |
| Base UI    | the demo on the component's docs page                                                 |
| Swiss Post | `https://design-system.post.ch/iframe.html?id=<story>&viewMode=story`                 |
| Porsche    | the live examples on `https://designsystem.porsche.com/v3/components/<name>/examples` |
| Ionic      | `https://ionicframework.com/docs/usage/v8/<component>/<demo>/demo.html`               |

- A Storybook lists its story ids in `<site>/index.json`.
- Size the viewport to the picture you want (about 260×140 for a tooltip, 420×300 for a
  toast) and screenshot the viewport, or screenshot the component element. Cropping afterwards
  with `sips` centre-crops and cuts the capture.
- A component that appears only on interaction is opened first: focus or click its trigger, or
  call its own `show()` method. Turn off its timer if it has one.
- Other states are shown by setting the library's own classes or props on the page. Check that
  the icon changed too: an icon in the markup stays (Carbon), one from CSS follows (Swiss Post).
- Carbon's Storybook shows a cookie banner: remove it, and take the trigger inside the
  component's own container, not the first `button` on the page.
- A library without the component is shown as a text card ("No tooltip"), named in the notes.
