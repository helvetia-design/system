# Challenge a design research proposal

You are handed one research file (`docs/plans/components/<slug>-research.md`). Its author
researched, drew the options and picked the winner, so expect it to argue for its own choice.
Read only that file and what it cites (a `file:line`, a token file, a screenshot path). Do not
redo the research and do not fetch the web.

Answer each question with a finding or "clean":

1. **Do nothing.** Which grade A or B pain points would remain if nothing changed? If none, the
   proposal has no case: critical.
2. **Evidence.** Does every pain point carry evidence that matches its grade (A measured here or
   a WCAG criterion, B a study with URL, C three or more libraries, D hypothesis)? A grade that
   is too high is major; a "fixes P_n_" claim without the new number next to the old is major.
3. **A simpler option.** Is there a fix with fewer props, variants, tokens or breaking changes
   than the proposal that closes the same grade A and B pain points? Name it: major.
4. **Fair options.** Are the three options really different, and scored on the same pain points
   and the same backgrounds? A loser that was never measured, or that is a weaker copy of the
   winner, is major.
5. **Against the proposal.** What in "What others do" contradicts the proposal, and is that
   said? A library that solved it the opposite way and goes unmentioned is major.
6. **Cost.** Is a breaking change, a DNA trait the proposal breaks, or a brand mode missing from
   the proposal's own lists? Critical for an unlisted breaking change, else minor.
7. **Accessibility gate.** Does the proposal leave an `a11y` pain point of grade A open or fail
   on any listed background? Critical.
8. **Risks and revisit trigger.** Does each risk carry a countermeasure, and is the revisit
   trigger something a team can observe (a count, a measurement, a report)? A missing or
   unobservable trigger, or a risk without a countermeasure, is minor; a risk the file's own
   evidence shows and the list leaves out is major.

Each finding: the section and line of the research file · severity · what is missing · the
check or change that would settle it, in one line. At most ten findings, most severe first.
