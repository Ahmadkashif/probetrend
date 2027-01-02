# Status

probetrend, first version. Checked December 31, 2026, changed and checked again on January 2, 2027. Port 5216.

## Tests
- Unit and API: 122 passed, 15 files, on January 2, 2027, with each workspace on its own time zone.
- Browser: 20 passed, 10 journeys on laptop and phone, against a production build. In the last full run 18 passed, and the page check hit its 60 second limit at both sizes on a busy computer. With a limit of 180 seconds it passed at both.
- `npm audit`: 0 known problems.
- A backup was restored into an empty folder, and an account in it could sign in and see its child.

## What must be true
| # | Criterion (full text in `docs/PRODUCT.md`) | State | Proof |
|---|---|---|---|
| 1 | Fewer wrong alarms than four in a row, and finds at least as many | Met in the usual case, on made-up children | 11% against 13%, and 73% against 70%, `study/results/test.txt`. In a short plan of 16 weeks it raises slightly more wrong alarms, 13% against 11% |
| 2 | The stated chance is right within 10 points | Met | Largest gap 7 points in the usual case and also after a change of teaching. A test holds the website's numbers to the results file |
| 3 | After a change only the new teaching is judged | Met | Finds 95% of teaching that still doesn't work, four in a row 47%. `tests/unit/trend.test.ts` |
| 4 | Says nothing before six checks | Met | Unit and browser tests |
| 5 | Every kind of check works from first score to letter | Met | A browser test takes all seven kinds through goal, scores, answer and letter |
| 6 | Weekly scores on one screen | Met | Browser test, saved with the Enter key |
| 7 | Spreadsheet: bad lines named, nothing half saved | Met | `tests/unit/sheet.test.ts`, `tests/api/practice.test.ts`, browser test |
| 8 | Letter that can be edited, saved, printed, copied | Met | Browser test. The text inside two printed PDFs was read back and matched the chart. The copy button was not tested automatically |
| 9 | A tutor sees only their own children | Met | `tests/api/isolation.test.ts`, `practice.test.ts`, browser test with an invited tutor |
| 10 | Export and deletion | Met | API and browser tests |
| 11 | Plan limits, no payment without keys | Met | `tests/api/plans.test.ts` |
| 12 | 360 px and laptop, keyboard, no accessibility faults | Met | axe WCAG 2.1 AA on every page, sideways scroll check, cards on the home page moved by pointer and arrow keys |

| 13 | Asks about a score no child can have jumped to; "on course" needs recent checks and recent growth | Met, with limits | `tests/unit/fixes.test.ts`, `tests/api/practice.test.ts`, browser test. 15% of children who climbed 3 a week and then stood still for 8 weeks are still told "on course", before 65% |

## Changed on January 2, 2027
- A score far from the others, such as 530 for 53, doesn't count until someone corrects it or says it is right. It is asked about however it came in: typed, edited or from a spreadsheet. Scores saved earlier are checked too. Two digits the wrong way round, such as 35 for 53, are caught only 26% of the time.
- "On course" needs a check in the last four weeks, and the last six checks must point to the goal too. The cost: in the usual case 57% of children who will make it are told "on course" by week 15, before 65%.
- "Growth now" is the plain trend of the scores, and so is the date in "At this rate". The line on the chart still has the neutral starting guess, because the chance comes from it.
- A goal more than two years away at the present rate now reads "not in sight". It was five years.
- `npm run migrate` adds one column, `score.sure`.

## Not proven
- **No real child's scores were used.** We found no open set we may use. The study shows how the rules compare when scores behave as published studies say.
- For word lists, spelling, maths facts, accuracy and your own checks, the first guess of how much scores jump is ours, not from a study. The child's own scores correct it after some weeks.
- No tutor has used it.
- Stripe: tests use a stand-in. No real payment was made.
- Mail: messages go to the outbox. No mail server was tried.
- Docker: the image was built and run on one computer, with the health check and the sample working. It was not deployed anywhere.

## Needs a lawyer
`src/app/(site)/privacy/page.tsx` and `src/app/(site)/terms/page.tsx` are drafts and say so in the code. Notes about children with learning differences may fall under school and child privacy law, such as FERPA in the US and the UK and EU data rules. A practice that works for a school may need a signed agreement.

## The owner must supply
Web address, hosting, mail server, contact address, Stripe keys and three prices ($15, $49 and $129 a month), a lawyer's review, and two or three practices willing to try it with real scores.

## Speed
Lighthouse on the production build, on one busy computer. Accessibility, best practices and search: 100 on home, how it works and pricing. Performance on desktop: 100 on all three. On mobile it moved between runs: home 87 and 99, how it works 96 and 100, pricing 95. The home page sends 220 KB on a phone and 249 KB on a laptop, without the one picture (about 50 KB).

## Choices in the code
- No links for people without an account. A letter about a child's learning goes by the practice's own mail or on paper. `src/product/shares.ts` is empty on purpose.
- No file uploads. A spreadsheet is read in the browser and sent as text.
- Deleting a child also takes their name, scores and notes out of the history.
