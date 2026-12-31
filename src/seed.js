// Demo data, built relative to today so the app always looks "live" when someone opens it.
const { today, addDays } = require("./dates");

function seed() {
  const t = today();
  const d = (n) => addDays(t, n);

  const users = [
    { id: "u1", name: "Amarachi Okeke", role: "staff", staffType: "student", team: "Events", managerId: "u5", hourlyRate: 12.6, hoursWorked: 312 },
    { id: "u2", name: "Tobi Adeyemi", role: "staff", staffType: "student", team: "Events", managerId: "u5", hourlyRate: 12.6, hoursWorked: 188 },
    { id: "u3", name: "Sophie Clarke", role: "staff", staffType: "student", team: "Venues", managerId: "u6", hourlyRate: 12.21, hoursWorked: 240 },
    { id: "u4", name: "Jordan Patel", role: "staff", staffType: "fulltime", team: "Events", managerId: "u5", allowanceDays: 25 },
    { id: "u7", name: "Megan Hughes", role: "staff", staffType: "fulltime", team: "Venues", managerId: "u6", allowanceDays: 27 },
    { id: "u5", name: "Chris Ellison", role: "manager", staffType: "fulltime", team: "Events", allowanceDays: 28, title: "Events Manager" },
    { id: "u6", name: "Priya Shah", role: "manager", staffType: "fulltime", team: "Venues", allowanceDays: 28, title: "Venues Manager" },
    { id: "u8", name: "Dana Brooks", role: "payroll", staffType: "fulltime", team: "Central Services", allowanceDays: 25, title: "UPSU Payroll" },
  ];

  // Rota shifts for student staff, used to warn about clashes
  const shifts = [
    { userId: "u1", date: d(9), start: "18:00", end: "23:00", label: "Trivia @ The Terrace" },
    { userId: "u2", date: d(9), start: "18:00", end: "23:00", label: "Trivia @ The Terrace" },
    { userId: "u1", date: d(16), start: "19:00", end: "01:00", label: "Traitors Night" },
    { userId: "u3", date: d(12), start: "17:00", end: "22:00", label: "Venue bar" },
  ];

  // Big Union events when a team needs everyone around
  const events = [
    { date: d(9), name: "Trivia @ The Terrace", team: "Events" },
    { date: d(16), name: "Traitors Night", team: "Events" },
    { date: d(23), name: "Freshers' Fair (Refresh)", team: "Events" },
    { date: d(12), name: "Live music night", team: "Venues" },
  ];

  const h = (at, by, action, comment) => ({ at, by, action, comment: comment || null });
  const now = new Date().toISOString();
  const earlier = (days) => new Date(Date.now() - days * 86400000).toISOString();

  const requests = [
    { id: "r1", userId: "u2", kind: "holiday_pay", start: d(9), end: d(9), hours: 5, note: "Family visiting", status: "pending", history: [h(earlier(1), "u2", "submitted")] },
    { id: "r2", userId: "u4", kind: "annual_leave", start: d(20), end: d(24), note: "Trip to Lisbon", status: "pending", history: [h(earlier(2), "u4", "submitted")] },
    { id: "r3", userId: "u3", kind: "holiday_pay", start: d(-9), end: d(-9), hours: 6, note: null, status: "approved", payrollMonth: null, history: [h(earlier(8), "u3", "submitted"), h(earlier(7), "u6", "approved", "Enjoy!")] },
    { id: "r4", userId: "u7", kind: "annual_leave", start: d(3), end: d(4), note: "Moving house", status: "approved", payrollMonth: null, history: [h(earlier(5), "u7", "submitted"), h(earlier(4), "u6", "approved")] },
    { id: "r5", userId: "u1", kind: "holiday_pay", start: d(-20), end: d(-20), hours: 4, note: null, status: "processed", payrollMonth: null, history: [h(earlier(30), "u1", "submitted"), h(earlier(29), "u5", "approved"), h(earlier(25), "u8", "processed")] },
    { id: "r6", userId: "u4", kind: "annual_leave", start: d(-40), end: d(-38), note: null, status: "processed", payrollMonth: null, history: [h(earlier(50), "u4", "submitted"), h(earlier(49), "u5", "approved"), h(earlier(45), "u8", "processed")] },
  ];
  return { users, shifts, events, requests, createdAt: now };
}

module.exports = { seed };
