// OffShift – holiday booking for Students' Union staff
// Staff request time off, managers approve it, and payroll gets a clean list for each month's pay run.
const express = require("express");
const path = require("path");
const crypto = require("crypto");
const store = require("./src/store");
const { today, addDays, payrollMonthFor, nextCutoff, daysUntil, PAYROLL_CUTOFF_DAY, BANK_HOLIDAYS } = require("./src/dates");
const { balance, holidayPay, clashes, amountOf, ACCRUAL_RATE } = require("./src/rules");

const app = express();
const PORT = process.env.PORT || 3000;
app.use(express.json({ limit: "20kb" }));
app.use(express.static(path.join(__dirname, "public")));
store.load();

// ---------- Demo sign-in ----------
// In a real Union deployment this would be Microsoft single sign-on. Here you pick a demo user.
function who(req, res, next) {
  const user = store.get().users.find((u) => u.id === req.get("x-user-id"));
  if (!user) return res.status(401).json({ error: "Choose a demo user first" });
  req.user = user;
  next();
}
const allow = (...roles) => (req, res, next) => (roles.includes(req.user.role) ? next() : res.status(403).json({ error: "You don't have access to that" }));

const name = (id) => store.get().users.find((u) => u.id === id)?.name || "Unknown";
const monthLabel = (ym) => new Date(`${ym}-01T12:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric" });

function view(r) {
  const db = store.get();
  const user = db.users.find((u) => u.id === r.userId);
  return {
    ...r,
    person: user.name,
    team: user.team,
    staffType: user.staffType,
    amount: amountOf(r, user),
    unit: user.staffType === "student" ? "hours" : "days",
    holidayPay: holidayPay(r, user),
    payrollLabel: r.payrollMonth ? monthLabel(r.payrollMonth) : null,
    clashes: r.status === "pending" ? clashes(db, user, r.start, r.end, r.id) : [],
    history: r.history.map((h) => ({ ...h, byName: name(h.by) })),
  };
}

app.get("/api/users", (_req, res) => res.json(store.get().users.map(({ id, name, role, staffType, team, title }) => ({ id, name, role, staffType, team, title }))));

app.get("/api/config", (_req, res) => {
  const cutoff = nextCutoff();
  res.json({ today: today(), cutoff, cutoffIn: daysUntil(cutoff), cutoffDay: PAYROLL_CUTOFF_DAY, nextPayroll: monthLabel(payrollMonthFor(today())), accrualRate: ACCRUAL_RATE, bankHolidays: [...BANK_HOLIDAYS] });
});

app.get("/api/me", who, (req, res) => {
  const db = store.get();
  const mine = db.requests.filter((r) => r.userId === req.user.id).sort((a, b) => b.start.localeCompare(a.start)).map(view);
  res.json({ user: req.user, balance: balance(db, req.user), requests: mine, shifts: db.shifts.filter((s) => s.userId === req.user.id && s.date >= today()) });
});

// Calendar of who's off – your team, or everyone for payroll
app.get("/api/calendar", who, (req, res) => {
  const db = store.get();
  const teamOnly = req.user.role !== "payroll";
  const people = db.users.filter((u) => !teamOnly || u.team === req.user.team);
  const ids = new Set(people.map((u) => u.id));
  res.json({
    leave: db.requests.filter((r) => ids.has(r.userId) && ["pending", "approved", "processed"].includes(r.status)).map((r) => ({ id: r.id, person: name(r.userId), start: r.start, end: r.end, status: r.status })),
    events: db.events.filter((e) => !teamOnly || e.team === req.user.team),
  });
});

// Live clash check while someone fills in the form
app.get("/api/clashes", who, (req, res) => {
  const { start, end } = req.query;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end || start)) return res.json([]);
  res.json(clashes(store.get(), req.user, start, end || start));
});

// ---------- Staff: request time off ----------
app.post("/api/requests", who, (req, res) => {
  const db = store.get();
  const u = req.user;
  const { start, end = start, note } = req.body;
  const iso = /^\d{4}-\d{2}-\d{2}$/;
  if (!iso.test(start) || !iso.test(end)) return res.status(400).json({ error: "Pick valid dates" });
  if (end < start) return res.status(400).json({ error: "The end date is before the start date" });
  if (start < addDays(today(), -31)) return res.status(400).json({ error: "Requests can only go back 31 days" });
  if (end > addDays(today(), 366)) return res.status(400).json({ error: "Requests can only be up to a year ahead" });

  const r = { id: crypto.randomUUID(), userId: u.id, start, end, note: String(note || "").trim().slice(0, 200) || null, status: "pending", history: [{ at: new Date().toISOString(), by: u.id, action: "submitted", comment: null }] };
  const bal = balance(db, u);
  if (u.staffType === "student") {
    const hours = Math.round(Number(req.body.hours) * 4) / 4;
    if (!(hours > 0 && hours <= 60)) return res.status(400).json({ error: "Enter how many hours of holiday pay you want (up to 60)" });
    if (hours > bal.remaining) return res.status(400).json({ error: `You only have ${bal.remaining} hours of holiday left` });
    Object.assign(r, { kind: "holiday_pay", hours });
  } else {
    r.kind = "annual_leave";
    const days = amountOf(r, u);
    if (!days) return res.status(400).json({ error: "Those dates are all weekends or bank holidays" });
    if (days > bal.remaining) return res.status(400).json({ error: `That's ${days} days, but you only have ${bal.remaining} left` });
  }
  db.requests.push(r);
  store.save();
  res.status(201).json(view(r));
});

app.delete("/api/requests/:id", who, (req, res) => {
  const db = store.get();
  const r = db.requests.find((x) => x.id === req.params.id && x.userId === req.user.id);
  if (!r) return res.status(404).json({ error: "Not found" });
  if (r.status !== "pending") return res.status(400).json({ error: "Only pending requests can be cancelled. Ask your manager to change an approved one." });
  r.status = "cancelled";
  r.history.push({ at: new Date().toISOString(), by: req.user.id, action: "cancelled", comment: null });
  store.save();
  res.json(view(r));
});

// ---------- Managers: approve or decline ----------
app.get("/api/approvals", who, allow("manager"), (req, res) => {
  const db = store.get();
  const team = db.users.filter((u) => u.managerId === req.user.id).map((u) => u.id);
  const list = db.requests.filter((r) => team.includes(r.userId));
  res.json({ pending: list.filter((r) => r.status === "pending").sort((a, b) => a.start.localeCompare(b.start)).map(view), recent: list.filter((r) => r.status !== "pending").sort((a, b) => b.history.at(-1).at.localeCompare(a.history.at(-1).at)).slice(0, 8).map(view) });
});

app.post("/api/requests/:id/decision", who, allow("manager"), (req, res) => {
  const db = store.get();
  const r = db.requests.find((x) => x.id === req.params.id);
  const owner = r && db.users.find((u) => u.id === r.userId);
  if (!r || owner.managerId !== req.user.id) return res.status(404).json({ error: "Not found" });
  if (r.status !== "pending") return res.status(400).json({ error: "This request has already been decided" });
  const { decision, comment } = req.body;
  if (!["approved", "declined"].includes(decision)) return res.status(400).json({ error: "Approve or decline" });
  if (decision === "declined" && !String(comment || "").trim()) return res.status(400).json({ error: "Please give a reason when declining" });
  r.status = decision;
  // Approval date decides the pay month: by the 18th it goes into this month's payroll, otherwise next month's
  if (decision === "approved") r.payrollMonth = payrollMonthFor(today());
  r.history.push({ at: new Date().toISOString(), by: req.user.id, action: decision, comment: String(comment || "").trim().slice(0, 200) || null });
  store.save();
  res.json(view(r));
});

// ---------- Payroll / Central Services ----------
app.get("/api/payroll", who, allow("payroll"), (req, res) => {
  const db = store.get();
  const month = /^\d{4}-\d{2}$/.test(req.query.month) ? req.query.month : payrollMonthFor(today());
  const inMonth = db.requests.filter((r) => r.payrollMonth === month && ["approved", "processed"].includes(r.status)).map(view);
  const group = (type) => inMonth.filter((r) => r.staffType === type).sort((a, b) => a.person.localeCompare(b.person));
  const awaiting = db.requests.filter((r) => r.status === "pending").map(view);
  const months = [...new Set(db.requests.map((r) => r.payrollMonth).filter(Boolean).concat(payrollMonthFor(today())))].sort().reverse();
  res.json({ month, label: monthLabel(month), months: months.map((m) => ({ value: m, label: monthLabel(m) })), student: group("student"), fulltime: group("fulltime"), awaitingApproval: awaiting });
});

app.post("/api/payroll/process", who, allow("payroll"), (req, res) => {
  const db = store.get();
  const ids = new Set(Array.isArray(req.body.ids) ? req.body.ids : []);
  let count = 0;
  db.requests.forEach((r) => {
    if (ids.has(r.id) && r.status === "approved") {
      r.status = "processed";
      r.history.push({ at: new Date().toISOString(), by: req.user.id, action: "processed", comment: null });
      count++;
    }
  });
  store.save();
  res.json({ processed: count });
});

// CSV export, one file per staff type so student and full-time pay never get mixed up
app.get("/api/payroll/export.csv", who, allow("payroll"), (req, res) => {
  const db = store.get();
  const { month, type } = req.query;
  if (!/^\d{4}-\d{2}$/.test(month) || !["student", "fulltime"].includes(type)) return res.status(400).send("Bad request");
  const rows = db.requests.filter((r) => r.payrollMonth === month && ["approved", "processed"].includes(r.status)).map(view).filter((r) => r.staffType === type);
  const cell = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // stops spreadsheet formula injection
    return `"${s.replace(/"/g, '""')}"`;
  };
  const header = type === "student" ? ["Name", "Team", "Date from", "Date to", "Holiday hours", "Hourly rate", "Holiday pay (£)", "Approved by", "Status"] : ["Name", "Team", "Date from", "Date to", "Working days", "Approved by", "Status"];
  const lines = rows.map((r) => {
    const approver = r.history.find((h) => h.action === "approved")?.byName;
    const u = db.users.find((x) => x.id === r.userId);
    return (type === "student" ? [r.person, r.team, r.start, r.end, r.amount, u.hourlyRate.toFixed(2), r.holidayPay.toFixed(2), approver, r.status] : [r.person, r.team, r.start, r.end, r.amount, approver, r.status]).map(cell).join(",");
  });
  res.set({ "Content-Type": "text/csv", "Content-Disposition": `attachment; filename="holiday-${type}-${month}.csv"` });
  res.send([header.map(cell).join(","), ...lines].join("\n"));
});

app.post("/api/reset", (_req, res) => {
  store.reset();
  res.json({ ok: true });
});
app.get("/health", (_req, res) => res.send("ok"));

app.listen(PORT, () => console.log(`OffShift running on http://localhost:${PORT}`));
