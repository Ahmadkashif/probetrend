/** The kinds of check on offer. `spread`: how far one score usually sits from the child's true level. */
export type Kind = { id: string; label: string; unit: string; one: string; top?: number; spread: number; from: "study" | "guess"; hint: string };

export const KINDS: Kind[] = [
  { id: "reading", label: "Reading aloud", unit: "words right in a minute", one: "word", spread: 8, from: "study", hint: "One minute of reading from a passage" },
  { id: "madeup", label: "Made-up words", unit: "letter sounds right in a minute", one: "sound", spread: 7.4, from: "study", hint: "Such as fim, ob, lat" },
  { id: "wordlist", label: "Word list", unit: "words right in a minute", one: "word", spread: 5, from: "guess", hint: "Single words, not in a sentence" },
  { id: "spelling", label: "Spelling", unit: "letter pairs right", one: "letter pair", spread: 5, from: "guess", hint: "Each correct pair of letters scores one" },
  { id: "maths", label: "Maths facts", unit: "digits right in a minute", one: "digit", spread: 4, from: "guess", hint: "Each correct digit scores one" },
  { id: "percent", label: "Accuracy", unit: "percent right", one: "point", top: 100, spread: 8, from: "guess", hint: "For checks marked out of 100" },
  { id: "own", label: "Something else", unit: "", one: "point", spread: 0, from: "guess", hint: "Name it and say what one point is" },
];
export const kindOf = (id: string) => KINDS.find((k) => k.id === id) ?? KINDS[KINDS.length - 1];
/** For a check of your own we only know the goal, so the first guess is a tenth of it. The child's own scores soon correct it. */
export const spreadFor = (id: string, goal: number) => kindOf(id).spread || Math.max(0.5, Math.round(goal) / 10);
/**
 * What children in special education gained in reading aloud each week, by US grade: fall, then spring.
 * Christ, Silberglitt, Yeo and Cormier 2010, School Psychology Review 39(3), table 3.
 */
export const GROWTH: [number, number, number][] = [[2, 1.17, 1.08], [3, 1.09, 0.89], [4, 0.99, 0.67], [5, 0.9, 0.67], [6, 0.69, 0.73]];
