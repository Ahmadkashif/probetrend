const MS = 86400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
export const isDay = (s: string) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(at(s)) && new Date(at(s)).toISOString().slice(0, 10) === s;
export const weeksBetween = (a: string, b: string) => (at(b) - at(a)) / MS / 7;
export const addWeeks = (day: string, w: number) => new Date(at(day) + Math.round(w * 7) * MS).toISOString().slice(0, 10);
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** "March 4", or "March 4, 2027" when the year matters. */
export const sayDay = (day: string, year = false) => { const [y, m, d] = day.split("-").map(Number); return `${MONTHS[m - 1]} ${d}${year ? `, ${y}` : ""}`; };
export const shortDay = (day: string) => { const [, m, d] = day.split("-").map(Number); return `${MONTHS[m - 1].slice(0, 3)} ${d}`; };
