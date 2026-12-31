# Market

Pages were read on 2026-12-31. "Search summary" means we saw the figure in search results and did not open the page. "Our estimate" means we reasoned it out and nobody has tested it.

## Who buys
A small practice that tutors children with dyslexia or other learning differences, and private schools for these children.

- US private schools with a special education emphasis: 1,773 or 2,011 in 2021 to 2022, depending on how the table counts them ([NCES table 16](https://nces.ed.gov/surveys/pss/tables/TABLE16fl2122.asp), search summary). Not all of them teach mainly dyslexic children.
- The Academic Language Therapy Association says it has more than 6,500 members ([altaread.org](https://altaread.org)). They are trained dyslexia therapists. Many work in schools, not in private practice.
- We found no count of private dyslexia practices. For planning we use 5,000 in the US, single tutors included. That is our estimate and a weak one.
- An hour of this tutoring costs about $108 on average, from $75 in Phoenix to $185 in Los Angeles ([Reading Guru study](https://readingguru.com/the-reading-guru-national-reading-tutoring-cost-study/), search summary, written by a company that sells tutoring).

**Do they check progress?** Training bodies tell them to. One says at least monthly, perhaps weekly ([IMSE](https://morphsupport.imse.com/?p=8503), search summary). We have not asked any practice how many really do. That is the first thing to find out.

## What they pay now
| Product | Price seen | What it does |
|---|---|---|
| [aimswebPlus](https://www.pearsonassessments.com) | $7.75 a child a year for everything, $4.50 for reading or maths, $500 smallest first order | Tests, norms and charts for schools |
| [easyCBM Teacher Deluxe](https://www.easycbm.com) | $69.99 a year for one teacher | Tests and charts, made for classrooms |
| Acadience, DIBELS systems | No public price found, or sold to schools and districts | Tests, norms, charts with a three in a row rule |
| FastBridge | About $7.50 to $8.32 a child a year in older state price lists | Tests and charts for schools |
| [TutorBird](https://www.tutorbird.com) | $16.95 a month, $4.95 for each extra tutor | Booking, invoices, lesson notes. No progress statistics |
| [Teachworks](https://teachworks.com) | From $16.49 a month plus $0.35 a lesson | The same kind of thing |
| Paper, or a spreadsheet with a trend line | Free | The real rival |

## Where we are better, and where we are not
**Better:** it says when there is enough evidence and when there isn't. In our test on made-up children it wrongly said "change" for 11% of children on course, against 13% for four in a row, 28% for three in a row and 63% for a plain trend line looked at every week. After a change that didn't help, it said so for 95%, against 47% for four in a row. It works with any check. It writes the letter.

**Not better:** no tests, no passages, no norms. Against four in a row the gain in plain cases is small. It has not been tried on real children's scores, because we found no open set of weekly scores that we may use.

**Real threat:** a tutoring manager such as TutorBird could add a chart in weeks. The school test makers have the statistics but sell by the district.

## Price
![Our estimate of income by price](demand.svg)

The chart takes 1,000 practices that start a trial, and guesses how many still pay after a year at five prices for the main plan.

| Practice plan | Still paying | Income a month | Why we think so |
|---|---|---|---|
| $19 | 9.0% | $1,710 | Few leave because of money |
| $35 | 8.0% | $2,800 | About a booking tool with three extra tutors |
| **$49** | **7.0%** | **$3,430** | **Under half of one lesson hour a month** |
| $79 | 4.0% | $3,160 | A child a year now costs more than aimswebPlus, which brings its own tests |
| $129 | 1.8% | $2,322 | Over one lesson hour each month |

All shares are our estimate. We chose **$49 a month for up to 60 children and 8 people**, with $15 for one tutor with up to 12 children, and $129 for up to 300 children and 40 people. We charge for the practice, not for each child. Charging by child, as schools are charged, would earn a small practice's price of about $3 a month.

**What one customer costs us.** Only text is stored. A practice with 60 children and two checks a week writes about 1 MB a year. The sums take a few thousandths of a second for a child. One small server at about $20 a month should hold well over a thousand practices (our estimate, not load tested). The card fee, about $1.70 on $49, is the largest cost, then support by email.

**Supply.** The statistics are in published papers. A good developer could copy the chart in a month. The tested settings, the letter and the plain wording take longer. We should expect a copy if this sells.

## The first 100 customers
1. **State branches of the International Dyslexia Association.** They hold yearly meetings with exhibitor tables and short talks. Offer "When is a bad week just a bad week?" with the home page on screen, where people can move the scores.
2. **Training programmes** for structured literacy tutors. Each group that finishes needs a way to show progress. Offer free use during the supervised practice.
3. **Facebook groups for Orton-Gillingham and structured literacy tutors.** Read the group's rule on selling first, and ask the moderator.
4. **Private schools for learning differences.** Write to the head of reading, not the office.

First message, for the owner to send by hand:

> Hello [name], I saw that your practice in [town] works with children with dyslexia. I would like to ask one question, and show you something if it is useful.
>
> When a child's weekly score drops, how do you decide whether to change the teaching or wait? I built a small tool for that. You type in the weekly scores you already take. It says "too early to say", "on course" or "change something", with the chance of reaching the goal, and it drafts the letter to the parents. It has no tests of its own.
>
> You can move the scores yourself on the first page, without signing up: [address]. If you try it with three children for a term, your practice is free for a year, whatever you tell me. How do you decide now?

## What the owner must supply
- A domain and a proper name check. A web search on 2026-12-31 found no product called probetrend. That is not a trademark search.
- A server with HTTPS, Stripe keys and three prices, an email account for sending (SMTP), and a support address.
- A lawyer to read the privacy page and terms. These are children's records. Adults type them in, so US rules on collecting data from children online probably don't apply directly, but schools will ask about FERPA, and state student privacy laws and UK and EU law may apply.
- One reading specialist with training in progress monitoring to check the wording of the verdicts and the letter.
- Three to five practices for a trial, and with their consent some old score sheets without names. That would be the first test on real children.
