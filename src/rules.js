// Business rules: balances, holiday pay and clash checks.
const { workingDaysBetween, eachDay } = require("./dates");

// Student/casual staff on irregular hours accrue holiday at 12.07% of hours worked
// (5.6 weeks of holiday / 46.4 working weeks). Full-time staff have a yearly allowance in days.
const ACCRUAL_RATE = 0.1207;
const ACTIVE = ["pending", "approved", "processed"];

function amountOf(r, user) {
  return user.staffType === "student" ? r.hours : workingDaysBetween(r.start, r.end);
}

function balance(db, user) {
  const mine = db.requests.filter((r) => r.userId === user.id);
  const sum = (statuses) => mine.filter((r) => statuses.includes(r.status)).reduce((s, r) => s + amountOf(r, user), 0);
  if (user.staffType === "student") {
    const accrued = Math.round(user.hoursWorked * ACCRUAL_RATE * 10) / 10;
    const used = sum(["approved", "processed"]);
    const pending = sum(["pending"]);
    return { unit: "hours", accrued, used, pending, remaining: Math.round((accrued - used - pending) * 10) / 10, hourlyRate: user.hourlyRate, hoursWorked: user.hoursWorked };
  }
  const used = sum(["approved", "processed"]);
  const pending = sum(["pending"]);
  return { unit: "days", allowance: user.allowanceDays, used, pending, remaining: user.allowanceDays - used - pending };
}

function holidayPay(r, user) {
  return user.staffType === "student" ? Math.round(r.hours * user.hourlyRate * 100) / 100 : null;
}

const overlaps = (aStart, aEnd, bStart, bEnd) => aStart <= bEnd && bStart <= aEnd;

// Everything a manager (or the requester) should know before this leave goes ahead
function clashes(db, user, start, end, ignoreId) {
  const days = new Set(eachDay(start, end));
  const out = [];
  db.shifts
    .filter((s) => s.userId === user.id && days.has(s.date))
    .forEach((s) => out.push({ type: "shift", level: "high", text: `Rostered on ${s.label} (${s.start}–${s.end})`, date: s.date }));
  db.events
    .filter((e) => e.team === user.team && days.has(e.date))
    .forEach((e) => out.push({ type: "event", level: "medium", text: `${e.name} is on that day`, date: e.date }));
  db.requests
    .filter((r) => r.id !== ignoreId && r.userId !== user.id && ACTIVE.includes(r.status) && overlaps(r.start, r.end, start, end))
    .forEach((r) => {
      const other = db.users.find((u) => u.id === r.userId);
      if (other?.team === user.team) out.push({ type: "team", level: "low", text: `${other.name} is also off${r.status === "pending" ? " (pending)" : ""}`, date: r.start });
    });
  return out;
}

module.exports = { ACCRUAL_RATE, balance, holidayPay, clashes, amountOf };
