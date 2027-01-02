# How often is it right?

No open set of weekly scores from real children was found that we may use. So this test uses made-up children whose true growth is known, with growth and score spread taken from published studies. That shows how the rules compare when scores behave as those studies say. It does not show how they do with real children.

## Where the numbers come from
| Number | Used | Source |
|---|---|---|
| Scores sit about 8 words from the child's true level | 8, also tried at 5 and 12 | 8.05, 8.61 and 8.97 in grades 2 to 4 ([ERIC EJ1173200](https://files.eric.ed.gov/fulltext/EJ1173200.pdf)). 6.92 for first graders ([ERIC ED646479](https://files.eric.ed.gov/fulltext/ED646479.pdf)). 5 and 10 are common in earlier studies ([ERIC EJ1141160](https://files.eric.ed.gov/fulltext/EJ1141160.pdf)) |
| Growth a week, and how it differs between children | 1.3 give or take 0.7, also 0.8 give or take 0.5 | 1.10 to 1.37 on average in grades 2 to 4 (EJ1173200). 0.67 to 1.17 in special education, grades 2 to 6 (Christ and others 2010, School Psychology Review 39(3)). Spread 0.9 in ED646479 |

## Is the test built properly?
`node study/simulate.ts check` repeats a published test of three rules (ED646479, table 3) with its own numbers. Ours gives nearly the same answers: `results/check.txt`. The largest gap is 15 points, for the middle-of-three rule left alone at 6 weeks. The others are mostly within 5, up to 14 for the trend line at 16 weeks. The published table uses 1,000 children for each length, few of them on course, so it moves about too.

## What we test
Tutors look every week, not once. So each rule is applied after every score up to week 14, and the first "change" counts. That is why false alarms here are higher than in studies that look once.

`node study/simulate.ts choose` compares settings on one set of children. `node study/simulate.ts test` runs the chosen settings on new children, 3,000 in each of ten situations. Results are in `results/`.

## What came out
Usual case, 24 weeks:

| | Wrongly says "change" to a child on course | Finds a child who will fall short, by week 14 |
|---|---|---|
| probetrend | 11% | 73% |
| Four in a row under the line | 13% | 70% |
| Three in a row | 28% | 83% |
| Plain trend line, every week from six checks | 63% | 97% |
| Middle of the last three | 74% | 99% |

- With steady scores ours is clearly better on false alarms: 4% against 12%. In a short plan of 16 weeks it is a little worse, 13% against 11%, and finds more, 82% against 73%.
- When a child has good and bad spells that last weeks, every rule gets worse. Ours is wrong for 17%, four in a row for 23%.
- The chance it states is close to what came true, a little too hopeful in the middle: said 50%, came true 43%.
- After a change that did not help, it says "change" again for 95% within nine weeks, four in a row for 47%, three in a row for 71%. After a change that did help, it is wrong for 8%, four in a row for 7%.
- In a harder test the teaching changes at week 7 to 12 and growth afterwards is 1.5 give or take 0.8, whatever the goal now needs. Ours is wrong for 20% and finds 88%. The chance is a little too gloomy there: said 50%, came true 56%. An earlier setting was much gloomier (said 50%, came true 67%). We found that while testing, and widened the starting guess after a change, using other children than those in this test.
- "On course" was right for 92%.
- "About N more checks" is right in the middle to one week, but one time in ten it takes nine weeks more than said.

## Changed on January 2, 2027
Three faults were found in use: a typing slip counted as a score, a child who had stopped growing could still be "on course", and "Growth now" was pulled toward what the goal needs. The changed method ran on the same made-up children. Every table above came out the same, because the chance and "change something" are worked out as before. What did change, in `results/test.txt`:

| | Before | Now |
|---|---|---|
| Climbed 3 words a week for 8 weeks, then stood still for 8: still told "on course" | 65% | 15% |
| The same after 4 a week, where the climb was steepest | 88% | 18% |
| Usual case after 15 weeks: children on course who are told so | 65% | 57% |
| The same, slow growth | 53% | 41% |
| "On course" was right, usual case after 15 weeks | 98% | 99% |
| "Growth now" for a child who really stands still, goal 1.3 a week, 12 checks: the middle of what is shown | 0.6 | 0.0 |
| "Growth now": how far it usually is from the truth when growth is just what the goal needs | 0.3 | 0.5 |

- So "on course" now comes later for some children who will make it. They read "not clear yet" for longer.
- "Growth now" no longer leans toward the goal, but it moves about more for a child who grows about as planned. The meeting page gives the range.
- Questions about scores: in the usual case one child in 100 is asked about a true score within 15 weeks, with very jumpy scores about 5 in 100. A digit typed twice was always caught, a lost digit 83% of the time, two digits the wrong way round 26%.

## What it can't show
Real children have holidays, illness, harder and easier passages, and growth that is not a straight line. The settings were chosen on the same kind of made-up children as the test, with other random numbers.
