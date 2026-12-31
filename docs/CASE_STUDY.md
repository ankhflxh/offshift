# Case study: making holiday booking simple for Students' Union staff

**Product:** OffShift (prototype) · **Role:** Product owner, designer and developer · **Author:** Amarachi Okeke

> This case study comes from my own experience as student staff at the University of Portsmouth Students' Union. Anything marked **🔍 To validate** is an assumption I still need to check with real users. Section 4 sets out how I'll do that.

---

## 1. The problem

At the Union, staff tell **Central Services** and **UPSU Payroll** about their holidays, and it has to happen **before the 18th of each month** for the time off or holiday pay to go into that month's pay run.

On paper that sounds simple. In practice, a lot of different people with different arrangements go through the same manual process:

- **Student staff** work irregular hours and get holiday pay based on the hours they've worked.
- **Full-time staff** have a fixed yearly allowance in days.
- **Managers** need to approve requests and make sure events still have enough people.
- **Payroll and Central Services** need a complete, accurate list each month, kept separate by staff type.

Because it's all handled by people passing information along, requests **sometimes get mixed up between staff types**, people **miss the 18th cut-off without realising**, and staff are **left unsure whether their holiday has actually been approved and paid**.

### Problem statement

> Union staff need a single, clear way to request time off and holiday pay, so that the right people approve it before the payroll cut-off and it's paid correctly the first time, without chasing emails or getting staff types mixed up.

---

## 2. Who it's for

| Persona | What they need | What frustrates them today |
|---|---|---|
| **Student staff** (e.g. events assistants, bar staff) | To know how much holiday they've built up, claim it easily, and see when it'll be paid | Working out holiday hours themselves; not knowing if a request went through; missing the 18th |
| **Full-time staff** | To book days off and see what's left | Tracking their allowance by hand 🔍 To validate |
| **Line managers** | To approve quickly without leaving events short-staffed | Requests arriving in different formats; spotting clashes with shifts and big events 🔍 To validate |
| **Payroll / Central Services** | One complete list per pay run, split by staff type | Mixed-up staff types; late or missing approvals; re-keying information 🔍 To validate |

---

## 3. How it works today

```
Staff member ──(message / form)──▶ Manager ──(approves?)──▶ Central Services ──▶ UPSU Payroll
       │                                                                             │
       └──────── often no clear confirmation back ◀─────────────────────────────────┘
                        Deadline: the 18th of each month
```

**Pain points I've seen from the staff side:**
1. **No single place to look.** You can't see your request's status, so you end up asking around.
2. **The cut-off is invisible.** Unless you remember the 18th, you might not realise your holiday will slip into next month's pay.
3. **Different staff types, one process.** Student staff (hours and holiday pay) and full-time staff (days and an allowance) are handled the same way, so it's easy to confuse them.
4. **Clashes are found late.** Someone books time off on the night of a big event, and it only comes up afterwards. 🔍 To validate

On my placement, I used **iTrent** to book leave. Having your balance and request status in one place made a big difference, and that's exactly what's missing from the Union process.

---

## 4. Research plan

I'll interview **3–5 people across the four personas** (aiming for at least one student staff member, one full-time staff member, one manager and one person from payroll or Central Services). Each interview takes about 15 minutes.

**Interview guide**
1. Talk me through the last time you booked holiday (or approved or processed one). What happened, step by step?
2. Where did it get slow or confusing?
3. How do you find out whether it's been approved or paid?
4. Has a request ever been late, lost or mixed up? What happened?
5. *(Managers)* How do you check a request against shifts and events?
6. *(Payroll)* What does a "good" request look like when it reaches you? What's missing most often?
7. If you could change one thing, what would it be?

**What I'll measure as a baseline**
- How long it takes from request to approval (days)
- How many requests miss the 18th each month
- How many requests need correcting by payroll

### Findings

> _Add after interviews: key quotes, patterns, and anything that surprised me or changed the design._

---

## 5. Goals and non-goals

**Goals**
- Staff can request holiday in **under a minute** and always see its status.
- Everyone can see the **payroll cut-off** and which month's pay a request will go into.
- Payroll gets a **clean list per pay run, separated by staff type**.
- Managers see **clashes with shifts, events and teammates** before approving.

**Non-goals (for now)**
- Replacing the payroll system itself. OffShift hands off a clean export, but it doesn't run payroll.
- Shift rota management.
- Sickness absence or other types of leave.

---

## 6. User stories

| # | As a… | I want to… | So that… | Acceptance criteria |
|---|---|---|---|---|
| 1 | Student staff member | see how many holiday hours I've built up | I know what I can claim | Balance shows hours worked × 12.07%, minus hours used and pending |
| 2 | Student staff member | claim holiday pay and see an estimate in £ | I know what I'll be paid | Estimate = hours × my hourly rate, shown before I submit |
| 3 | Any staff member | be warned if my dates clash with my shift or a big event | I can sort it before asking | Clashes show on the form as I pick dates |
| 4 | Any staff member | follow my request from submitted to paid | I don't have to chase anyone | Status steps: Requested → Manager approved → With payroll (month shown) → Paid |
| 5 | Manager | see pending requests with any clashes highlighted | I can approve safely and quickly | One-click approve; declining needs a reason |
| 6 | Manager | see who's off on a calendar | I don't leave events short | Calendar shows approved and pending leave, events, bank holidays and the cut-off date |
| 7 | Payroll | see requests grouped by pay run and staff type | student and full-time pay never get mixed up | Separate tables and separate CSV exports per staff type |
| 8 | Payroll | know which requests haven't been approved yet | I can chase managers before the 18th | "Not approved yet" list with the manager's name |
| 9 | Everyone | have the pay month worked out automatically | nobody has to remember the 18th rule | Approved by the 18th = this month's pay. Approved after = next month's |

---

## 7. The solution: OffShift

**Key design decisions**

- **Make the deadline visible.** A countdown to the next cut-off appears on every screen, along with which month's pay an approval will go into.
- **Let the system apply the 18th rule.** The payroll month is calculated in code at the moment of approval, not remembered by people.
- **Keep staff types separate by design.** Student staff claim *hours of holiday pay*, while full-time staff book *days* from an allowance. Payroll sees them in separate tables with separate exports.
- **Show the status like a parcel tracker.** A four-step tracker answers "has this gone through?" at a glance.
- **Show clashes before approval.** Rostered shifts, team events and teammates who are also off appear on the form and in the manager's queue.
- **Require a reason to decline.** A declined request always comes with an explanation.

**Screens:** staff (balance, request form, my requests) · manager (approval queue, team calendar) · payroll (pay run summary, tables by staff type, CSV export, not-yet-approved list).

---

## 8. Success metrics

| Metric | Baseline | Target |
|---|---|---|
| Requests that miss the 18th cut-off | _To measure_ | Down 75% |
| Median time from request to approval | _To measure_ | Under 2 working days |
| Requests corrected by payroll | _To measure_ | Close to zero |
| "Has my holiday been approved?" messages to managers and payroll | _To measure_ | Down 80% |
| Staff satisfaction with booking holiday (1–5) | _To measure_ | 4+ |

---

## 9. Risks and assumptions

| Risk / assumption | Mitigation |
|---|---|
| The Union may already have a system (e.g. iTrent) for some staff | Position OffShift as a front door that exports cleanly into the existing payroll system |
| The holiday accrual rules for student staff may differ from 12.07% | Make the rate configurable, and confirm the policy with payroll |
| Managers may not check it promptly | Show the cut-off countdown, and add reminder emails before the 18th (roadmap) |
| Personal and pay data is sensitive | Real deployment uses university single sign-on, role-based access and minimal data |

---

## 10. Roadmap

- **Now (prototype):** request → approve → payroll export flow, the cut-off rule, clash warnings and the calendar.
- **Next:** Microsoft single sign-on, email or Teams reminders before the 18th, a configurable accrual rate, an audit log export.
- **Later:** two-way sync with the rota, integration with the payroll system, analytics on approval times and missed cut-offs.

---

## 11. What I learned

> _Fill in after testing with real users: what changed between my first idea and the final design, and why._
