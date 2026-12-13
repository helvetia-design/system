# Sections, pages and websites

The subject is a piece of one of our websites instead of a component: "the hero on helvetia.de",
"the claims page", "baloise.be". The goal is to bring it closer to our brand DNA without losing
accessibility. The eight steps of `SKILL.md` stay; this file says what each does differently.

| Scope   | Input                            | What you look at                                                    |
| ------- | -------------------------------- | ------------------------------------------------------------------- |
| Section | page URL + the section's heading | that band, plus the one above and below it                          |
| Page    | one URL                          | every band, top to bottom                                           |
| Website | the home URL                     | one page per type (home, product, service, about, article), max six |

Slug: `<site>-<page>[-<section>]`, e.g. `helvetia-de-home-hero`, `baloise-be`.

## 1. Today

- Measure each page at both widths:

  ```bash
  P=.claude/skills/ds-design-research/scripts/profile.mjs
  node $P docs/plans/scout/<slug> <url>... && node $P docs/plans/scout/<slug> <url>... --width 320
  ```

  It opens a Chrome window, rejects the cookie dialog, prints the profile and saves the page as
  screenshots, 1600px per image. Read every screenshot. For a website, take the page URLs from
  the `links` the home page prints.

- Read the brand DNA: `apps/storybook/src/foundation/brand-dna.mdx` once it exists, until then
  [`BRAND-DNA.md`](BRAND-DNA.md), a draft. Go through its traits one by one against the profile
  and the screenshots and write the **DNA scorecard**: trait · follows / breaks / does not
  apply · the evidence (a profile value or what the screenshot shows). A `brand` pain point
  names the trait it breaks (`D3`).
- Accessibility at page level, with the Playwright MCP on the live page: heading order
  (`headingText` shows it), landmarks, text on photos (sample the pixels behind the text),
  target sizes, focus order through the section, reflow at 320px.
- What it is built from: `customElements` lists the `bal-*` and `bam-*` elements. Map each to
  its `ds-*` target in `packages/skills/skills/ds-migrate-from-baloise/components/<name>/`.
  What has no target is a finding.
- What the page is for: its audience, its one job, its main action. From the page itself and
  its place in the navigation. This becomes the "What this page is for" slide.
- Skip the component source, tokens per brand mode and Storybook reading of the component
  steps, unless a pain point comes down to one component. Then that component is the subject.
- Website: a pain point seen on several pages is one pain point, marked "site-wide", with the
  pages listed as evidence.

## 2. Research

Compare first with the same section on the sister site, and with the pages in the DNA's source
table. The chosen libraries are read only for the component patterns the options use.

## 3. Options and 4. proposal

- Three options answer one decision. On a page or website, give the three options to the pain
  points that cost most (usually the hero or the main action). Every pain point with one
  obvious fix goes into the shared fixes, as a list ranked by the lens order.
- An option is composed from existing `ds-*` components, tokens, the Shape, and photo or
  illustration in the DNA's style. Each option scores every DNA trait the scorecard marked as
  broken (`D3 breaks → follows`), next to the accessibility numbers.
- Instead of "breaking": **what it takes** — content only · recompose with existing
  components · needs a new component, variant or token (name it; it becomes a `ds-spec` or
  `ds-feature` request after the decision, not here).
- The proposal lists what it takes instead of breaking changes: content, components, assets
  (photo, illustration, Shape), each with who has to do it.

## 6. The deck

Same deck, with these changes to the slide order in `DECK.md`:

- **What it is** becomes one slide, "What this page is for": audience, job, main action.
- **Today**: the page as it is, the section in question framed, pain points as numbered
  markers. A website gets one Today slide per page type.
- New, after "Why it matters": **the DNA scorecard**, one row per trait that applies, in plain
  words ("One Shape per page — two here"). Start from `slides/a11y.html`.
- **Options and proposal**: the new section drawn as real HTML and set into the page
  screenshot, with the band above and below as context, so it is judged in its place. One slide
  shows today next to the proposal at 320px.
- **Breaking changes** becomes "What it takes".
- A website: cover, research, comparison and key points are shared; one part per page type that
  has its own pain points.

## Done when, in addition

- Every page was profiled at 1440 and 320 and every screenshot was read
- The scorecard covers every DNA trait, each with evidence
- Every option is built from named `ds-*` components, or says what is missing
- The proposal says what it takes and who does it
