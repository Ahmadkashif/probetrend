/** Figures on the website. Each one is a line in study/results/test.txt, and a test checks that they still agree. */
export const RULES = [
  { id: "probetrend", name: "probetrend", wrong: 11, caught: 73 },
  { id: "4 in a row", name: "Four in a row under the line", wrong: 13, caught: 70 },
  { id: "3 in a row", name: "Three in a row", wrong: 28, caught: 83 },
  { id: "plain trend line", name: "A spreadsheet trend line", wrong: 63, caught: 97 },
  { id: "middle of last 3", name: "Middle of the last three", wrong: 74, caught: 99 },
];
export const SAID: [string, number, number][] = [["0 to 20%", 7, 6], ["20 to 40%", 30, 27], ["40 to 60%", 50, 43], ["60 to 80%", 70, 65], ["80 to 100%", 92, 90]];
export const AFTER = { ours: 95, four: 47, three: 71, oursWrong: 8, fourWrong: 7, threeWrong: 16 };
export const ON_COURSE_RIGHT = 92;
/** Children who climbed 3 a week and then stood still for 8 weeks, still called on course: before the look at the last checks, and with it. */
export const STILL = { before: 65, now: 15 };
/** True scores that it asks about, in the usual case, and slips it catches. */
export const ASKS = { children: 1, twice: 100, lost: 83, swapped: 26 };
export const HARD = { wrong: 20, caught: 88, fifty: 56 };
