// Turns the days a coordinator picks into the createdAt bounds of a query.
//
// Which time zone a picked day means: the Dominican Republic's. The people who
// collect and curate these records work there, and "October" to them is
// October on their own clocks. The DR keeps UTC−4 all year (no daylight
// saving), so a fixed offset is exact, and the bounds do not shift with the
// time zone of whichever browser happens to run the screen.
//
// Day D covers [D 00:00 −04:00, D+1 00:00 −04:00). The upper bound is the
// start of the NEXT day and is exclusive (query with lessThan), so every record
// created on the "to" day counts. Bounding at the "to" day's own midnight would
// leave out that whole day.

const DR_UTC_OFFSET_HOURS = 4; // DR is UTC−4: local midnight is 04:00 UTC.
const DAY = /^(\d{4})-(\d{2})-(\d{2})$/;

// Midnight DR time at the start of `day` plus `addDays` days, or null when
// `day` is not a real YYYY-MM-DD calendar day.
function drMidnight(day, addDays = 0) {
  const m = typeof day === 'string' ? DAY.exec(day) : null;
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  const check = new Date(Date.UTC(y, mo, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo || check.getUTCDate() !== d) return null;
  return new Date(Date.UTC(y, mo, d + addDays, DR_UTC_OFFSET_HOURS));
}

// { start, end }: start is inclusive (greaterThanOrEqualTo), end is exclusive
// (lessThan). Either is null when that day is not picked.
export function createdAtRange({ from, to } = {}) {
  return { start: drMidnight(from), end: drMidnight(to, 1) };
}

export default createdAtRange;
