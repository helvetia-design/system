# Brand DNA — proposal

**Status: work in progress, not agreed with UX.** The UX team is analysing the brand further;
expect traits to change and the out-of-scope list to shrink. Read on 2026-12-09 from the page templates of the Baloise
web style guide and from our two live websites, not from a brand book. Once UX has agreed a
version, it moves to Storybook as `Foundation/Brand DNA`
(`apps/storybook/src/foundation/brand-dna.mdx`, written with `ds-docs-guides`). From then on that
page is the source and this file is deleted.

The foundation pages say which colours, sizes and radii exist. The DNA says how a page uses
them so that it looks like us. Each trait has a number (D1…): a `brand` pain point cites the
trait it breaks. Tone of voice is not part of this DNA.

## Where it comes from

Measured with `scripts/profile.mjs` at 1440px and 320px. Profiles and screenshots:
`docs/plans/scout/brand-dna/`.

**The templates are the reference.** Where a live page and a template disagree, the template
is the brand and the live page is the deviation.

| Template      | `https://webstyleguide.baloise.com/de/home/templates/…` |
| ------------- | ------------------------------------------------------- |
| Blog article  | `blog/blog-template.html`                               |
| Guide article | `blog/guide-article.html`                               |
| Form          | `form.html`                                             |
| Thank you     | `thank-you.html`                                        |

The live pages show how the templates hold up in use (1440px; the two home pages also 320px):

| Page type    | baloise.be                                    | helvetia.de                               |
| ------------ | --------------------------------------------- | ----------------------------------------- |
| Home         | `/nl/prive.html`                              | `/de/privatkunden.html`                   |
| Product      | `/nl/prive/auto/autoverzekering.html`         | `/de/privatkunden/privathaftpflicht.html` |
| Report claim | `/nl/contact-service/schadegevallen-NEW.html` | `/de/kontakt-service/schaden-melden.html` |
| About        | `/nl/over-ons/over-baloise.html`              | `/de/ueber-uns.html`                      |

## The traits

Each trait: what the templates do, then how to check a page against it (the `profile.mjs`
field, or what to look for in the screenshot).

**D1 · One blue carries everything that speaks.** All text is the core blue `#000d6e`; on blue it
is white. No black, no grey body text (grey only for placeholders and "not included" rows). The
same blue is the meta bar, the primary button and the footer. Check: `textColour` has two
entries.

**D2 · White is the page, colour is an event.** The page is white from below the stage to the
footer. Colour is the stage, and after it only small tinted boxes inside the content column
(summary, "worth knowing") or a row of tinted cards. No coloured full-width stripes. Check:
`bands` — the page edge is white all the way down.

**D3 · One colour family per page, and it means nothing.** The stage picks the family; everything
coloured below follows it. The template says so itself: the summary box takes "the same color
as utilized in the stage". A yellow guide article has a yellow stage, an orange Shape, a pale
yellow summary, yellow and orange infographics and icons. The steps: stage in the middle step,
Shape in the dark step, boxes in the lightest step. Colours are not coded: red and yellow are
brand, not danger and warning. The one exception is a row of teaser cards that lead to
different topics: each card may have its own family. Check: `colourByArea` holds one family
besides white, blue and the sky-blue group bar.

**D4 · Two stages, the split one is the default.** A content page (article, product, home) opens with the split stage:
colour panel on the left with a back link, the H1, a short lead, a list of up to three points
and one button; a photo on the right. A utility page (form, thank you, report a claim) opens with the
plain stage: a colour band with back link and H1, no photo. Text never sits on a photo. Check: screenshot 1.

**D5 · One Shape per page, at the edge of the stage.** Built from squares, bottom right, breaking
out of the stage into the white below it. Never a second one, never as decoration further down.
Check: screenshot 1.

**D6 · Headings are bold and modest.** Baloise Create Headline 700 for headings, navigation and
card titles; Baloise Create Text at 16/24 for reading, bold for buttons, links and field labels.
H1 is 32px on the split stage and 40px on the plain stage, 24–28px on a phone. H2 32, H3 24.
The lead of an article is 20/32 bold. Sentence case, left-aligned, centred only inside a card.
No capitals, no letter-spacing, no display size. Check: `headings`, `type`.

**D7 · Heading left, reading right.** A content section is two columns: the H2 alone in the left
third, the content in a column of about 650px beside it. Text never runs the full width.
Everything that belongs to the section (list, accordion, infographic, box) stays in that
column. On a phone the heading sits above. Check: screenshots 2 and following.

**D8 · Square controls, soft containers.** 4px on what you press or fill in, 12px on what holds
content (cards, the form card, images, the navigation), 8px on small boxes inside the content
column. Fully round only for carousel arrows and round icon buttons. Borders are 2px: blue on
buttons, light grey on empty fields. One soft shadow, on cards and the floating navigation.
Check: `radius`, `border`, `shadow`.

**D9 · Calm rhythm, lots of air.** Sections have 64px above and below on desktop and 48px on a
phone, the page ends at 1496px, 16px between items and 32px between cards. A screen holds one
idea. Check: `bandPadding`, `maxWidth`, `gap`.

**D10 · An article has a fixed order.** Split stage → author (photo, name, role, date) beside
the lead → summary box with a checklist → table of contents as arrow links → the sections →
frequent questions as an accordion → about the author → three related articles as cards. An
aside inside a section is a "worth knowing" box, not a new layout. Check: `headingText` shows
the order.

**D11 · A form is one card, and ends on a thank-you page.** Plain stage, one sentence as H2, then
a single white card about 740px wide in the middle of the page. Labels bold and above the
field, fields 48px high, two in a row only when they belong together and sized to what goes in
(postcode short, town long). Optional fields say "(optional)"; there are no asterisks. One
filled button at the end. After sending: its own page with the plain stage, the confirmation as
a heading, a contact, and three cards that lead on. Check: screenshots; `buttons` has one
filled button in the content.

**D12 · Real people, close and in colour.** Photos show one or a few people in an everyday
moment, close up, with clothes or a wall in a palette colour. Mostly 3:2, 12px corners in
cards. No objects without people, no skylines, no handshake stock. Check: `images` sizes, and
look at them.

**D13 · Flat illustration and infographics in the page's family.** Icons, spot illustrations and
infographics are flat shapes: no outline style, no gradient, no 3D. They use the steps of one
colour family, with the core blue for text and detail. Check: look at the screenshots.

**D14 · The same furniture on every page.** A thin sky-blue group bar, the blue meta bar, a white
navigation card floating over the stage, a blue footer card, a square "to top" button. A page
does not redesign these. Check: screenshot 1 and the last one.

**D15 · One clear action per block.** One filled blue button per block, an outlined one beside it
at most, both 48px high. The stage has exactly one. The label names the action ("Get a quote",
"Request consultation", "Send"). Text links are underlined; links that jump down the page carry
an arrow. Check: `buttons`, `buttonText`.

**D16 · Motion is short and quiet.** 0.2s and 0.3s eases on hover and open. Nothing moves by
itself, except a stage carousel, which has a pause button. Check: `motion`.

## Decided

Gery Hirschfeld, 2026-12-09. Still to be confirmed with UX like the rest of this file.

- **The split stage is the default** (D4). The full-width photo stage with the H1 on top, as on
  helvetia.de home and product pages, is a deviation.
- **Colour families are not mixed on a page** (D3). baloise.be pages that do (green stage with a
  purple panel; a product page with four tints) are deviations.
- **48px between sections on a phone** (D9). The 32px on the live home pages is a deviation.
- **Which Shape type and colour a page gets is out of scope** for this DNA. D5 only says where
  it sits and that there is one.

## Out of scope for now

The DNA does not rule on these yet. A research run does not report them as `brand` pain points
and does not use them as an argument for or against an option.

- **Wide coloured panels** across the full content width, as on the baloise.be home page. Neither
  allowed nor forbidden.
- **Home, product and service pages**: none of the four templates covers them, so D7 (heading
  left, reading right) and D10 (article order) are only checked on article pages.
- **Which Shape type and colour** a page gets (see Decided).

## Not verified

- Tablet widths; the live product, claim and about pages at 320px
- Text contrast on stage photos
- Form states: error, focus, filled, disabled. The form was read empty and not submitted
- Calculators and logged-in portals
- French pages of baloise.be; the Swiss and Luxembourg sites
- Motion as it plays: the values come from the CSS, nobody watched it
