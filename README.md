# OffShift: holiday booking for Union staff, from request to payslip

OffShift makes booking holiday at a Students' Union simple for everyone involved. **Staff** request time off or holiday pay in a few taps, **managers** approve it with clashes highlighted, and **payroll and Central Services** get a clean list for each pay run, kept separate by staff type.

I built it after experiencing the current process as student staff myself. Holidays have to reach Central Services and payroll **before the 18th of each month** to be paid that month, and student and full-time staff often get mixed up along the way.

📄 **Read the product case study: [docs/CASE_STUDY.md](docs/CASE_STUDY.md)**

![Staff view](docs/staff.jpg)

## What it does

**For staff**
- Shows your balance: holiday hours built up (student staff, at 12.07% of hours worked) or days left (full-time staff)
- Shows an estimate of your holiday pay in £ before you submit
- Warns you about clashes **as you pick dates**: your own rostered shift, a big team event, or a teammate who's already off
- Tracks each request like a parcel: **Requested → Manager approved → With payroll (and which month's pay) → Paid**

**For managers**
- Approval queue with clash warnings and one-click approve (declining needs a reason)
- "Who's off" calendar with approved and pending leave, team events, bank holidays and the payroll cut-off marked

**For payroll / Central Services**
- Each pay run is split into **student staff** and **full-time staff** tables, each with its own CSV export
- Holiday pay totals, "still to process" counts and one-click "mark processed"
- A **not approved yet** list, so managers can be chased before the 18th

**Everywhere**
- A countdown to the next payroll cut-off, plus which month's pay an approval will go into

![Manager view](docs/manager.jpg)
![Payroll view](docs/payroll.jpg)

## The rules it handles

| Rule | How OffShift handles it |
|---|---|
| Payroll cut-off on the 18th | The pay month is set **in code** when a request is approved. Approved by the 18th = this month's pay; after = next month's |
| Student staff accrue holiday on hours worked | `hours worked × 12.07%`, minus hours used and pending (the rate is in `src/rules.js` and should be confirmed with payroll) |
| Full-time staff use days from an allowance | Working days are counted automatically, skipping weekends and England & Wales bank holidays |
| You can't book more than you have | Checked on the server, not just in the browser |
| Declines need a reason | Enforced by the API |
| Pending requests can be cancelled, approved ones can't | Enforced by the API |

## Tech

- **Node.js + Express** REST API with role-based access (staff, manager, payroll)
- **Vanilla JavaScript** front end with hand-built calendar and status tracker components
- **JSON file storage** for the demo (designed so it can move to PostgreSQL)
- Security basics: every piece of user text is escaped before display, CSV exports are protected against spreadsheet formula injection, and inputs are validated on the server

## Try the demo

Use the **Viewing as** menu at the top to switch between people:
- **Amarachi** or **Tobi** (student staff), and **Jordan** (full-time) to request leave
- **Chris Ellison** (Events Manager) to approve it
- **Dana Brooks** (Payroll) to process the pay run and export CSVs

The demo data is created relative to today's date, so it always looks current. **Reset** puts it back to the start.

> In a real deployment, the "Viewing as" menu would be replaced by Microsoft single sign-on, and each person would only see their own role.

## Run it locally

```bash
npm install
npm start
# open http://localhost:3000
```

## Deploy to Render

Push to GitHub, then on Render choose **New → Blueprint** and select the repo.

## Project structure

```
server.js          API: requests, approvals, payroll, CSV export
src/rules.js       Balances, holiday pay and clash detection
src/dates.js       Working days, bank holidays and the 18th-of-the-month payroll rule
src/store.js       JSON file storage
src/seed.js        Demo staff, shifts, events and requests
public/            The staff, manager and payroll views
docs/              Case study and screenshots
```
