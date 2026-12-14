---
name: ds-release-notes
description: Curate the next release's changelog before the Release PR is merged — pick the Highlights, check the Migration lines and write the headline and intro. Use when a release is being prepared, the Release PR is open, or the user asks for release notes.
---

# ds-release-notes

The changelog has two readers: a developer deciding whether to upgrade, and an agent doing the
upgrade in a consumer repo. Each changeset was written alone, by its PR. Only at release time can
anyone see which changes matter most. This skill does that curation on main. The Release PR is
rebuilt from main on every push, so never edit the Release PR branch.

What the release block will look like (built by `scripts/format-changelog.mjs`):

```markdown
## <version>

**<headline>** ← .changeset/release-intro.txt

<intro>

### 🌟 Highlights ← changeset lines marked ⭐

### ⚠️ Migration ← changeset lines marked ⚠️, sorted by scope

### 💥 Breaking Change / ✨ Features / 🩹 Fixes / 🧱 Updated Dependencies
```

## Procedure

1. **Read the release.** Every `.changeset/*.md` except `README.md`, and the open Release PR
   (`gh pr list --head changeset-release/main`) for the version number. A `major` in any
   frontmatter makes the whole release a major.
2. **Fix the lines first.** Any line that breaks the `ds-github-changeset` rules gets fixed in its
   file (load that skill). Every line the consumer must act on has `⚠️` — removals, renames,
   changed defaults, tests that must change. Deprecations have none.
3. **Pick 3–5 Highlights.** Put `⭐` at the start of their text (`**scope**: ⭐ …`, or `⭐ ⚠️`)
   and remove it from every other line. Pick, in order: new components, features most consumers
   will use, the biggest must-act change. Not fixes, unless a fix is the reason to upgrade.
4. **Write `.changeset/release-intro.txt`**: a bold headline of at most 8 words, a blank line, then
   2–3 sentences:
   - what this release is about, in the reader's words;
   - who must act: "N changes need action, see Migration." Leave this out when there is no `⚠️`;
   - for a major, that it is a major and the deprecations it removes.

   It is public text: run it through the humanizer skill. No marketing words.

   ```text
   **Bottom drawers and dark notifications**

   Select and datepicker open in a bottom drawer on small screens, and notifications, toasts and
   hints share one dark look. This is 1.0.0: 16 changes need action, see Migration.
   ```

5. **Show it.** Print the intro and the `⭐` and `⚠️` lines (`grep -n "⭐\|⚠️" .changeset/*.md`),
   leave everything unstaged. The human opens a PR to main. Once it is merged, the Release PR shows
   the curated block. Merging the Release PR deletes `release-intro.txt`.

## Notes

- `release-intro.txt` is not `.md` on purpose: changesets would read a `.md` file as a changeset.
- The `## <version>` heading stays bare. changesets/action matches it exactly to build the Release
  PR description, so the headline goes below it, never in it.
