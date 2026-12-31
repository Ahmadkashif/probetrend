import { expect, test } from "vitest";
import { cells, readSheet } from "@/engine/sheet";

test("reads commas, tabs and semicolons, quotes, marks and Windows line ends", () => {
  expect(cells('\uFEFFa,"b, ""c""",d\r\n1,2,3')).toEqual([["a", 'b, "c"', "d"], ["1", "2", "3"]]);
  expect(readSheet("Student\tDate\tScore\nMaya\t2026-10-01\t41\n").lines).toEqual([{ row: 2, child: "Maya", check: "", day: "2026-10-01", score: 41 }]);
  expect(readSheet("score;child name;date;probe\n88%;Maya;2026-10-01;Accuracy").lines[0]).toMatchObject({ score: 88, check: "Accuracy" });
});
test.each([["2026-10-05", "2026-10-05"], ["10/5/2026", "2026-10-05"], ["10/5/26", "2026-10-05"], ["Oct 5, 2026", "2026-10-05"], ["5 October 2026", "2026-10-05"], ["10.5.2026", "2026-10-05"]])("reads the date %s", (given, day) => {
  expect(readSheet(`child,date,score\nMaya,"${given}",41`).lines[0]?.day).toBe(day);
});
test("day first is used for the whole sheet when one date can only be day first, or when asked", () => {
  const s = readSheet("child,date,score\nMaya,5/10/2026,41\nMaya,13/10/2026,42");
  expect([s.dayFirst, ...s.lines.map((l) => l.day)]).toEqual([true, "2026-10-05", "2026-10-13"]);
  expect(readSheet("child,date,score\nMaya,5/10/2026,41", "day").lines[0].day).toBe("2026-10-05");
  expect(readSheet("child,date,score\nMaya,10/25/2026,41", "day").lines[0].day).toBe("2026-10-25");
});
test("every bad line is named by its row in the sheet", () => {
  const s = readSheet("child,date,score\n\nMaya,2026-02-30,41\n,2026-10-01,41\nMaya,2026-10-01,forty\nMaya,2026-10-08,\nMaya,2026-10-15,-3\nMaya,2026-10-22,44");
  expect(s.faults.map((f) => f.row)).toEqual([3, 4, 5, 6, 7]);
  expect(s.lines).toHaveLength(1);
  expect(readSheet("").faults[0].text).toBe("The sheet is empty.");
  expect(readSheet("Maya,41").faults[0].text).toContain("Missing: child, date, score");
});
