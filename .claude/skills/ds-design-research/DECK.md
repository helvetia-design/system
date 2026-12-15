# The deck — how we like it

Learned from our decks "Alerts vs Brand Colors"
(`https://claude.ai/artifact/WShX56rHhGo2htCCgdar19`) and "Toast vs Brand Pages".

[`slides/`](slides/) holds one worked slide per slide type, from the toast deck. Start each of
your slides from the matching file: keep the structure and classes, replace the content, the
component markup and the `/_blob/…` image ids (those belong to the toast deck).

| Slide type                       | Start from                                      |
| -------------------------------- | ----------------------------------------------- |
| What it is, examples             | `what.html`, `examples.html`                    |
| Component on a real page         | `today-be.html` (today), `opt2.html` (option)   |
| Why it matters, key points       | `why.html`, `keypoints.html`                    |
| Research                         | `research-look.html`, `research.html`           |
| Option that differs in behaviour | `option-behaviour.html` (phone + who gets what) |
| Comparison                       | `compare.html`                                  |
| Accessibility table              | `a11y.html`                                     |
| All states                       | `states.html`                                   |
| Mobile, 320 wide                 | `mobile.html`                                   |
| Breaking changes                 | `breaking.html`                                 |

## Build

- Artifact tool, Slides type (`quickstart`, intent `slides`).
- Write a slim own `project/deck.css`: only the rules your slides use. [`deck.css`](deck.css)
  in this folder is 32 KB, mostly toast rules — never read it whole. Pull the frame rules you
  need by its section comments (`grep -n '^/\*' deck.css`, then `sed -n` that range): the
  `:root` tokens, section and headings, `.eyebrow`, `.lead`, `.bg`, `.panel`, the comparison
  cards, the a11y grid, key points, risks. New rules get your own class prefix (`.tq-…` is the
  toast's); short names like `.warn` or `.card` are taken and will restyle your mocks. Check the
  `:root` hex values against `packages/tokens/dist` before use.
- Generate the slides with a small script (one function per mock, e.g. a phone frame) rather
  than writing each slide by hand.
- Files you use unchanged (fonts, screenshots) go into the deck folder with `cp`, never through
  a read into context. Read a `slides/` template only for the slide type you are building.
- Typefaces: upload `BaloiseCreateHeadline-*.woff2` and `BaloiseCreateText-*.woff2` from
  `packages/assets/src/fonts/` as deck faces named `Baloise Create Headline`,
  `Baloise Create Text` and `Baloise Create Text Bold`, the names `deck.css` uses.
- Components and mocks are real HTML drawn with token values, never a picture of a mock.
  Screenshots are for the real pages only.
- A real-page slide: the page screenshot as full-bleed background, the component drawn on top
  where it would really sit, and one small panel: eyebrow, title, one-line note.
  Place the component so it covers a page element completely or not at all: a logo or heading
  cut in half under it looks like a rendering fault. The same position on every slide of that
  page. The text panel follows the same rule: move it to free space, or let it cover one page
  element completely.
- Slide text is 24px minimum, so a 320px phone is drawn at 1.5× (480 wide) with the component
  at 24px text. One slide shows today next to the proposal at that width.
- About 15 to 20 slides for one component. More than that: cut, do not shrink.

## Language

- Written for UX and the project lead. Devs read the speaker notes.
- Slide: plain words, one message. Token names, hex values, prop names, WCAG numbers beyond the
  one rule being shown, and how a number was measured go in the speaker notes.
- The title states the finding or asks the question the slide answers: "Option 3 stays visible
  where the others disappear", "Error or part of the page?". An eyebrow above it says where we
  are: "Toast · the problem today", "Option 2 · Dark with tile".
- Realistic copy in the component, in the language of the page behind it.
- Mark what is undecided ("Open question for UX") and what is optional ("nice to have").

## Slides, in this order

1. **Cover** (dark). Eyebrow `Helvetia Design System · <topic>`, the problem as a human
   sentence ("When an error looks like the brand"), a one-paragraph lead, and one visual that
   proves the problem at a glance.
2. **What it is.** Two slides, so everyone talks about the same thing before any problem is
   shown.
   - **Purpose.** One sentence on what the component is for, then one card: its job, who
     triggers it, how long it stays, and what it is _not_ for (the neighbour component to use
     instead, e.g. "news and promotions → snackbar").
   - **Examples.** Three or four real use cases from our products, each drawn as the component
     in today's look with realistic copy and a one-line caption naming the situation ("After
     sending a claim", "Upload failed", "Connection lost"). Cover its different states or
     variants across the examples. Take the cases from the Usage page and the stories, and
     from where the real websites use it. No invented use case.
3. **Today.** The component as it ships, on the real page. Then "Why it matters": about four
   consequences in plain words, grouped a11y / UX / brand, each from a numbered pain point.
4. **Research.** Two slides.
   - **How the others look.** One column per library: its screenshot from step 2, its name and
     a label of three to five words. The title states the pattern across them ("Three go dark,
     one goes tinted, one has no look"). The notes say where each image comes from and what was
     set on the page to get it.
   - **What the others decided.** One card per library: what it does about our pain points in
     plain words, plus a "What we take" card. One extra slide per library an option borrows
     from.
5. **Shared fixes**, only when some fixes are in every option: one real-page slide showing
   them, so the options that follow are about the open decision alone.
6. **Options.** One slide per option: same real page, same position, same copy as the Today
   slide, only the component changes. Panel: `Option N · <name>`, a title, a one-line verdict.
7. **Comparison.** Three columns, one per option: small mock, three or four criteria in plain
   words rated with dots out of three, a one-line verdict, a "Recommended" badge on one. Say in
   the notes that the dots are a judgement, not a measurement.
8. **Accessibility.** A table: today and each option × the real page backgrounds, the measured
   ratio and Pass/Fail in each cell, the rule in one sentence above it.
9. **Proposal.** The chosen option on the real page, then one slide with all its states or
   variants side by side.
10. **Breaking changes.** What changes for teams, who is affected, the migration. Or one line:
    no breaking changes. Below it, each risk with its countermeasure in one line, and "We look
    at this again when …" with the revisit trigger.
11. **Key points.** The rules this decision sets for the DS, numbered, plain words.

A topic that spans several components gets one part per component: a dark part cover ("Part 2 ·
Snackbar" with its what-it-is card), then slides 3–9 for that part. Cover, research, breaking
changes and key points stay shared.

## After the review

Change the deck in place, same URL. Record in the notes of each changed slide what the team
decided ("Changed after review: …"), and add the decision to the research file.
