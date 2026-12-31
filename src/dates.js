// Date helpers: working days, bank holidays and which payroll month a request falls into.
// All dates are handled as "YYYY-MM-DD" strings so there are no timezone surprises.

// England & Wales bank holidays (update each year, or load from https://www.gov.uk/bank-holidays.json)
const BANK_HOLIDAYS = new Set([
  "2026-01-01", "2026-04-03", "2026-04-06", "2026-05-04", "2026-05-25", "2026-08-31", "2026-12-25", "2026-12-28",
  "2027-01-01", "2027-03-26", "2027-03-29", "2027-05-03", "2027-05-31", "2027-08-30", "2027-12-27", "2027-12-28",
]);

const PAYROLL_CUTOFF_DAY = 18; // requests must reach payroll by the 18th to be paid that month

const toDate = (s) => new Date(`${s}T12:00:00Z`);
const toStr = (d) => d.toISOString().slice(0, 10);
const today = () => toStr(new Date());
function addDays(s, n) {
  const d = toDate(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toStr(d);
}

function isWorkingDay(s) {
  const day = toDate(s).getUTCDay();
  return day !== 0 && day !== 6 && !BANK_HOLIDAYS.has(s);
}

function eachDay(start, end) {
  const days = [];
  for (let d = start; d <= end; d = addDays(d, 1)) days.push(d);
  return days;
}

const workingDaysBetween = (start, end) => eachDay(start, end).filter(isWorkingDay).length;

// Which month's pay will this go into if it's sent to payroll on `date`?
// On or before the 18th -> this month. After the 18th -> next month.
function payrollMonthFor(date) {
  const d = toDate(date);
  if (d.getUTCDate() > PAYROLL_CUTOFF_DAY) d.setUTCMonth(d.getUTCMonth() + 1, 1);
  return toStr(d).slice(0, 7);
}

// The next cut-off date from today (e.g. 2027-01-18)
function nextCutoff(from = today()) {
  const d = toDate(from);
  if (d.getUTCDate() > PAYROLL_CUTOFF_DAY) d.setUTCMonth(d.getUTCMonth() + 1);
  d.setUTCDate(PAYROLL_CUTOFF_DAY);
  return toStr(d);
}

const daysUntil = (s, from = today()) => Math.round((toDate(s) - toDate(from)) / 86400000);

module.exports = { BANK_HOLIDAYS, PAYROLL_CUTOFF_DAY, today, addDays, isWorkingDay, eachDay, workingDaysBetween, payrollMonthFor, nextCutoff, daysUntil };
