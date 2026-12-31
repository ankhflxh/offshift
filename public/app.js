// OffShift front end – one page, three views (staff, manager, payroll)
const app = document.getElementById("app");
const select = document.getElementById("userSelect");
let config, users, me;
let calMonth = null; // "YYYY-MM" currently shown in the calendar
let payMonth = null;

// Escape every bit of user data before it goes into HTML
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = (s, opts = { weekday: "short", day: "numeric", month: "short" }) => new Date(`${s}T12:00:00Z`).toLocaleDateString("en-GB", opts);
const range = (a, b) => (a === b ? fmt(a) : `${fmt(a)} – ${fmt(b)}`);
const money = (n) => `£${Number(n).toFixed(2)}`;
const initials = (n) => n.split(" ").map((p) => p[0]).join("").slice(0, 2);
const COLORS = ["#2f4bff", "#12a46b", "#c77800", "#d63b3b", "#7b4fe0", "#0f8fb3", "#b5487d", "#3d6b2f"];
const colorFor = (name) => COLORS[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length];

async function api(path, opts = {}) {
  const res = await fetch(path, { ...opts, headers: { "Content-Type": "application/json", "x-user-id": select.value, ...(opts.headers || {}) } });
  const data = res.headers.get("content-type")?.includes("json") ? await res.json() : null;
  if (!res.ok) throw new Error(data?.error || "Something went wrong");
  return data;
}
function toast(msg) {
  const t = document.createElement("div");
  t.className = "toast";
  t.textContent = msg;
  document.body.append(t);
  setTimeout(() => t.remove(), 3200);
}

// ---------- Boot ----------
async function boot() {
  [config, users] = await Promise.all([fetch("/api/config").then((r) => r.json()), fetch("/api/users").then((r) => r.json())]);
  const roleName = { staff: "", manager: " · Manager", payroll: " · Payroll" };
  select.innerHTML = users.map((u) => `<option value="${u.id}">${esc(u.name)}${roleName[u.role]}${u.role === "staff" ? (u.staffType === "student" ? " · Student staff" : " · Full-time") : ""}</option>`).join("");
  select.value = localStorage.getItem("offshift-user") || "u1";
  select.onchange = () => { localStorage.setItem("offshift-user", select.value); render(); };
  document.getElementById("resetBtn").onclick = async () => { await fetch("/api/reset", { method: "POST" }); toast("Demo data reset"); render(); };
  render();
}

async function render() {
  const u = users.find((x) => x.id === select.value);
  calMonth = calMonth || config.today.slice(0, 7);
  if (u.role === "payroll") return renderPayroll(u);
  if (u.role === "manager") return renderManager(u);
  return renderStaff();
}

function cutoffCard() {
  const urgent = config.cutoffIn <= 3;
  return `<div class="cutoff ${urgent ? "urgent" : ""}">
    <div class="big">${config.cutoffIn}</div>
    <div><small>day${config.cutoffIn === 1 ? "" : "s"} to payroll cut-off</small><b>${esc(fmt(config.cutoff, { weekday: "long", day: "numeric", month: "long" }))}</b><br><span style="opacity:.75;font-size:13px">Approved by then → ${esc(config.nextPayroll)} pay</span></div>
  </div>`;
}

// ---------- Staff view ----------
async function renderStaff() {
  me = await api("/api/me");
  const { user, balance: b, requests } = me;
  const student = user.staffType === "student";
  const total = student ? b.accrued : b.allowance;
  const pct = (x) => Math.max(0, Math.min(100, (x / (total || 1)) * 100));
  app.innerHTML = `
    <section class="hero fade">
      <div><h1>Hi ${esc(user.name.split(" ")[0])}, <i>need a break?</i></h1>
      <p>${student ? "Student staff" : "Full-time staff"} · ${esc(user.team)} team</p></div>
      ${cutoffCard()}
    </section>
    <div class="grid">
      <div class="stack">
        <div class="card balance fade">
          <div class="label">${student ? "Holiday hours available" : "Annual leave left"}</div>
          <div class="num">${b.remaining}<span>${b.unit}</span></div>
          <div class="meter"><div class="used" style="width:${pct(b.used)}%"></div><div class="pend" style="width:${pct(b.pending)}%"></div></div>
          <div class="legend"><span><b>${b.used}</b> used</span><span><b>${b.pending}</b> pending</span><span><b>${total}</b> ${student ? "earned so far" : "this year"}</span></div>
          ${student ? `<div class="note">You earn holiday at <b>12.07%</b> of the hours you work. You've worked <b>${b.hoursWorked} hours</b>, so you've built up <b>${b.accrued} hours</b> (worth about <b>${money(b.accrued * b.hourlyRate)}</b> at ${money(b.hourlyRate)}/hr).</div>` : `<div class="note">Weekends and bank holidays aren't counted, so you only use days you'd normally work.</div>`}
        </div>
        <form class="card fade" id="reqForm" autocomplete="off">
          <h2>${student ? "Claim holiday pay" : "Book time off"}</h2>
          <p class="sub">${student ? "Pick the day(s) and how many hours you'd like paid as holiday." : "Pick your dates. We'll work out the working days for you."}</p>
          <div class="row2">
            <div class="field"><label class="label" for="fStart">From</label><input type="date" id="fStart" required min="${config.today}"></div>
            <div class="field"><label class="label" for="fEnd">To</label><input type="date" id="fEnd" required min="${config.today}"></div>
          </div>
          ${student ? `<div class="field"><label class="label" for="fHours">Hours</label><input type="number" id="fHours" min="0.25" max="60" step="0.25" placeholder="e.g. 5"></div>` : ""}
          <div class="field"><label class="label" for="fNote">Note for your manager (optional)</label><textarea id="fNote" maxlength="200" placeholder="e.g. Going home for a family wedding"></textarea></div>
          <div class="estimate hidden" id="estimate"></div>
          <div class="clashes" id="clashes"></div>
          <div class="err" id="fErr"></div>
          <button class="btn" type="submit" style="width:100%">Send to my manager</button>
        </form>
      </div>
      <div class="card fade">
        <h2>My requests</h2>
        <p class="sub">Follow each one from request to payslip.</p>
        <div id="myReqs">${requests.length ? requests.map(staffReq).join("") : `<div class="empty">No requests yet.</div>`}</div>
      </div>
    </div>`;

  const s = document.getElementById("fStart"), e = document.getElementById("fEnd"), hrs = document.getElementById("fHours");
  const update = async () => {
    if (s.value && (!e.value || e.value < s.value)) e.value = s.value;
    const est = document.getElementById("estimate");
    if (!s.value) return;
    if (student) {
      const h = Number(hrs.value) || 0;
      est.innerHTML = h ? `Estimated holiday pay: <b>${money(h * b.hourlyRate)}</b> (${h} hrs × ${money(b.hourlyRate)})` : "Enter the hours to see your holiday pay.";
    } else {
      const days = workingDays(s.value, e.value);
      est.innerHTML = `That's <b>${days} working day${days === 1 ? "" : "s"}</b>. You'd have ${b.remaining - days} left.`;
    }
    est.classList.remove("hidden");
    const clashes = await api(`/api/clashes?start=${s.value}&end=${e.value}`);
    document.getElementById("clashes").innerHTML = clashes.map(clashHtml).join("");
  };
  [s, e, hrs].forEach((x) => x && x.addEventListener("input", update));
  document.getElementById("reqForm").onsubmit = async (ev) => {
    ev.preventDefault();
    document.getElementById("fErr").textContent = "";
    try {
      await api("/api/requests", { method: "POST", body: JSON.stringify({ start: s.value, end: e.value, hours: hrs?.value, note: document.getElementById("fNote").value }) });
      toast("Request sent to your manager");
      renderStaff();
    } catch (err) {
      document.getElementById("fErr").textContent = err.message;
    }
  };
  document.querySelectorAll("[data-cancel]").forEach((b) => (b.onclick = async () => {
    try { await api(`/api/requests/${b.dataset.cancel}`, { method: "DELETE" }); toast("Request cancelled"); renderStaff(); } catch (err) { toast(err.message); }
  }));
}

function workingDays(a, b) {
  const bh = new Set(config.bankHolidays);
  let n = 0;
  for (let d = new Date(`${a}T12:00:00Z`); d <= new Date(`${b}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
    const s = d.toISOString().slice(0, 10), w = d.getUTCDay();
    if (w && w !== 6 && !bh.has(s)) n++;
  }
  return n;
}

const STATUS_LABEL = { pending: "Waiting for manager", approved: "Approved", processed: "Paid", declined: "Declined", cancelled: "Cancelled" };
const clashHtml = (c) => `<div class="clash ${c.level}"><span class="ic">${c.level === "high" ? "⚠️" : c.level === "medium" ? "📅" : "👥"}</span><span>${esc(fmt(c.date))}: ${esc(c.text)}</span></div>`;

function stepper(r) {
  const at = (a) => r.history.find((h) => h.action === a);
  const sub = at("submitted"), ap = at("approved"), dec = at("declined"), pr = at("processed");
  const d = (h) => (h ? fmt(h.at.slice(0, 10), { day: "numeric", month: "short" }) : "");
  if (r.status === "declined" || r.status === "cancelled") {
    const end = dec || at("cancelled");
    return `<div class="steps"><div class="step done">Requested<small>${d(sub)}</small></div><div class="step bad done" style="grid-column:span 3">${r.status === "declined" ? `Declined by ${esc(end.byName)}` : "Cancelled"}<small>${d(end)}${end.comment ? ` · “${esc(end.comment)}”` : ""}</small></div></div>`;
  }
  return `<div class="steps">
    <div class="step done">Requested<small>${d(sub)}</small></div>
    <div class="step ${ap ? "done" : ""}">Manager approved<small>${ap ? `${esc(ap.byName.split(" ")[0])} · ${d(ap)}` : "Waiting"}</small></div>
    <div class="step ${ap ? "done" : ""}">With payroll<small>${r.payrollLabel ? esc(r.payrollLabel) : "After approval"}</small></div>
    <div class="step paid ${pr ? "done" : ""}">${r.staffType === "student" ? "Paid" : "Recorded"}<small>${pr ? d(pr) : r.payrollLabel ? `in ${esc(r.payrollLabel.split(" ")[0])} pay` : ""}</small></div>
  </div>`;
}

function staffReq(r) {
  return `<div class="req">
    <div class="head">
      <div><div class="when">${esc(range(r.start, r.end))}</div>
      <div class="meta">${r.amount} ${r.unit}${r.holidayPay != null ? ` · ${money(r.holidayPay)} holiday pay` : ""}${r.note ? ` · ${esc(r.note)}` : ""}</div></div>
      <div style="display:flex;gap:8px;align-items:center"><span class="chip ${r.status}">${STATUS_LABEL[r.status]}</span>${r.status === "pending" ? `<button class="btn red small" data-cancel="${r.id}">Cancel</button>` : ""}</div>
    </div>
    ${stepper(r)}
    ${r.clashes.length ? `<div class="clashes">${r.clashes.map(clashHtml).join("")}</div>` : ""}
  </div>`;
}

// ---------- Manager view ----------
async function renderManager(u) {
  const [{ pending, recent }, cal] = await Promise.all([api("/api/approvals"), api("/api/calendar")]);
  app.innerHTML = `
    <section class="hero fade">
      <div><h1>${esc(u.team)} team, <i>at a glance</i></h1><p>${esc(u.name)} · ${esc(u.title || "Manager")}</p></div>
      ${cutoffCard()}
    </section>
    <div class="grid" style="grid-template-columns: 1fr 1fr">
      <div class="card fade">
        <h2>Waiting for you <span class="chip pending" style="vertical-align:middle">${pending.length}</span></h2>
        <p class="sub">${config.cutoffIn <= 5 && pending.length ? `Approve by ${esc(fmt(config.cutoff, { day: "numeric", month: "long" }))} so it's paid in ${esc(config.nextPayroll.split(" ")[0])}.` : "Check the warnings, then approve or decline."}</p>
        <div id="queue">${pending.length ? pending.map(approvalCard).join("") : `<div class="empty">🎉 All caught up.</div>`}</div>
        ${recent.length ? `<h3 class="label" style="margin:26px 0 10px">Recently decided</h3>${recent.map((r) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px solid var(--line);font-size:14px"><span><b>${esc(r.person)}</b> · ${esc(range(r.start, r.end))}</span><span class="chip ${r.status}">${STATUS_LABEL[r.status]}</span></div>`).join("")}` : ""}
      </div>
      <div class="card fade">${calendar(cal)}</div>
    </div>`;
  bindCalendar(() => renderManager(u));
  document.querySelectorAll("[data-decide]").forEach((b) => (b.onclick = async () => {
    const id = b.dataset.id;
    const comment = document.getElementById(`c-${id}`).value;
    try {
      const r = await api(`/api/requests/${id}/decision`, { method: "POST", body: JSON.stringify({ decision: b.dataset.decide, comment }) });
      toast(r.status === "approved" ? `Approved · goes into ${r.payrollLabel} payroll` : "Declined, and they've been told why");
      renderManager(u);
    } catch (err) { toast(err.message); }
  }));
}

function approvalCard(r) {
  return `<div class="approval">
    <div class="person"><span class="avatar" style="background:${colorFor(r.person)}">${esc(initials(r.person))}</span>
      <div style="flex:1"><b>${esc(r.person)}</b> <span class="chip type ${r.staffType === "student" ? "tag-student" : "tag-fulltime"}">${r.staffType === "student" ? "Student staff" : "Full-time"}</span>
      <div class="meta" style="color:var(--soft);font-size:13px;margin-top:3px">${esc(range(r.start, r.end))} · ${r.amount} ${r.unit}${r.holidayPay != null ? ` · ${money(r.holidayPay)}` : ""}</div></div></div>
    ${r.note ? `<div class="note" style="margin:0">“${esc(r.note)}”</div>` : ""}
    ${r.clashes.length ? `<div class="clashes" style="margin:0">${r.clashes.map(clashHtml).join("")}</div>` : `<div class="clash low"><span class="ic">✅</span><span>No clashes with shifts, events or the team.</span></div>`}
    <div class="actions"><input id="c-${r.id}" placeholder="Comment (needed if declining)" maxlength="200"><button class="btn green small" data-decide="approved" data-id="${r.id}">Approve</button><button class="btn red small" data-decide="declined" data-id="${r.id}">Decline</button></div>
  </div>`;
}

// ---------- Calendar ----------
function calendar({ leave, events }) {
  const [y, m] = calMonth.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const startOffset = (first.getUTCDay() + 6) % 7; // Monday first
  const cells = [];
  for (let i = -startOffset; i < 42 - startOffset; i++) {
    const d = new Date(Date.UTC(y, m - 1, 1 + i));
    cells.push(d.toISOString().slice(0, 10));
  }
  const bh = new Set(config.bankHolidays);
  const title = first.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
  return `<div class="cal-head"><h2 style="margin:0">Who's off</h2>
    <div style="display:flex;gap:6px;align-items:center"><button class="btn ghost small" data-cal="-1" aria-label="Previous month">←</button><b style="min-width:120px;text-align:center">${title}</b><button class="btn ghost small" data-cal="1" aria-label="Next month">→</button></div></div>
    <div class="cal">${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => `<div class="dow">${d}</div>`).join("")}
    ${cells.map((d) => {
      const wd = new Date(`${d}T12:00:00Z`).getUTCDay();
      const off = leave.filter((l) => l.start <= d && d <= l.end);
      const ev = events.filter((e) => e.date === d);
      const cls = [d.slice(0, 7) !== calMonth && "out", (wd === 0 || wd === 6) && "weekend", d === config.today && "today", d.slice(8) === String(config.cutoffDay) && "cutoff-day"].filter(Boolean).join(" ");
      return `<div class="day ${cls}"><div class="n">${Number(d.slice(8))}${d.slice(8) === String(config.cutoffDay) ? "<em>CUT-OFF</em>" : ""}</div>
        ${bh.has(d) ? `<div class="bh">Bank holiday</div>` : ""}
        ${ev.map((e) => `<div class="pill-ev" title="${esc(e.name)}">${esc(e.name)}</div>`).join("")}
        ${off.map((l) => `<div class="pill-off ${l.status === "pending" ? "pending" : ""}" title="${esc(l.person)} (${l.status})">${esc(l.person.split(" ")[0])}</div>`).join("")}</div>`;
    }).join("")}</div>
    <div class="legend" style="margin-top:12px"><span><span class="pill-off" style="display:inline-block">Name</span> approved</span><span><span class="pill-off pending" style="display:inline-block">Name</span> pending</span><span><span class="pill-ev" style="display:inline-block">Event</span> big event</span></div>`;
}
function bindCalendar(again) {
  document.querySelectorAll("[data-cal]").forEach((b) => (b.onclick = () => {
    const [y, m] = calMonth.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + Number(b.dataset.cal), 1));
    calMonth = d.toISOString().slice(0, 7);
    again();
  }));
}

// ---------- Payroll view ----------
async function renderPayroll(u) {
  const data = await api(`/api/payroll${payMonth ? `?month=${payMonth}` : ""}`);
  payMonth = data.month;
  const all = [...data.student, ...data.fulltime];
  const toDo = all.filter((r) => r.status === "approved");
  const studentPay = data.student.reduce((s, r) => s + r.holidayPay, 0);
  app.innerHTML = `
    <section class="hero fade">
      <div><h1>Payroll, <i>sorted</i></h1><p>${esc(u.name)} · ${esc(u.title || "Central Services")}</p></div>
      ${cutoffCard()}
    </section>
    <div style="display:flex;gap:12px;align-items:center;margin-bottom:18px;flex-wrap:wrap">
      <span class="label">Pay run</span>
      <select id="monthSel" style="width:auto">${data.months.map((m) => `<option value="${m.value}" ${m.value === data.month ? "selected" : ""}>${esc(m.label)}</option>`).join("")}</select>
    </div>
    <div class="stats fade">
      <div class="stat"><div class="label">Requests this pay run</div><div class="v">${all.length}</div></div>
      <div class="stat"><div class="label">Still to process</div><div class="v" style="color:${toDo.length ? "var(--amber)" : "var(--green)"}">${toDo.length}</div></div>
      <div class="stat"><div class="label">Student holiday pay</div><div class="v">${money(studentPay)}</div></div>
      <div class="stat"><div class="label">Waiting on managers</div><div class="v" style="color:${data.awaitingApproval.length ? "var(--red)" : "var(--green)"}">${data.awaitingApproval.length}</div></div>
    </div>
    <div class="stack">
      ${payGroup("student", "Student staff", "Paid as holiday pay at each person's hourly rate.", data.student)}
      ${payGroup("fulltime", "Full-time staff", "Salaried, so these are recorded against each person's allowance.", data.fulltime)}
      ${data.awaitingApproval.length ? `<div class="card fade"><h2>Not approved yet</h2><p class="sub">These won't make ${esc(config.nextPayroll.split(" ")[0])}'s payroll unless their manager approves by the ${config.cutoffDay}th.</p>
        <table><thead><tr><th>Name</th><th class="hide-sm">Type</th><th>Dates</th><th>Amount</th><th class="hide-sm">Waiting on</th></tr></thead><tbody>
        ${data.awaitingApproval.map((r) => `<tr><td><b>${esc(r.person)}</b></td><td class="hide-sm"><span class="chip ${r.staffType === "student" ? "tag-student" : "tag-fulltime"}">${r.staffType === "student" ? "Student" : "Full-time"}</span></td><td>${esc(range(r.start, r.end))}</td><td class="num">${r.amount} ${r.unit}</td><td class="hide-sm">${esc(users.find((x) => x.team === r.team && x.role === "manager")?.name || "Manager")}</td></tr>`).join("")}
        </tbody></table></div>` : ""}
    </div>`;
  document.getElementById("monthSel").onchange = (e) => { payMonth = e.target.value; renderPayroll(u); };
  document.querySelectorAll("[data-process]").forEach((b) => (b.onclick = async () => {
    const ids = b.dataset.process.split(",").filter(Boolean);
    const r = await api("/api/payroll/process", { method: "POST", body: JSON.stringify({ ids }) });
    toast(`${r.processed} marked as processed`);
    renderPayroll(u);
  }));
  document.querySelectorAll("[data-export]").forEach((b) => (b.onclick = async () => {
    // Fetch with the demo user header, then download the CSV
    const res = await fetch(`/api/payroll/export.csv?month=${payMonth}&type=${b.dataset.export}`, { headers: { "x-user-id": select.value } });
    const blob = await res.blob();
    const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `holiday-${b.dataset.export}-${payMonth}.csv` });
    a.click();
    URL.revokeObjectURL(a.href);
  }));
}

function payGroup(type, title, sub, rows) {
  const pendingIds = rows.filter((r) => r.status === "approved").map((r) => r.id).join(",");
  const student = type === "student";
  return `<div class="card fade">
    <div class="group-head"><div><h2>${title} <span class="chip ${student ? "tag-student" : "tag-fulltime"}" style="vertical-align:middle">${rows.length}</span></h2><p class="sub" style="margin:0">${sub}</p></div>
    <div class="actions"><button class="btn ghost small" data-export="${type}" ${rows.length ? "" : "disabled"}>Export CSV</button><button class="btn small" data-process="${pendingIds}" ${pendingIds ? "" : "disabled"}>Mark all processed</button></div></div>
    ${rows.length ? `<table><thead><tr><th>Name</th><th class="hide-sm">Team</th><th>Dates</th><th>${student ? "Hours" : "Days"}</th>${student ? "<th>Holiday pay</th>" : ""}<th class="hide-sm">Approved by</th><th>Status</th></tr></thead><tbody>
      ${rows.map((r) => `<tr><td><b>${esc(r.person)}</b></td><td class="hide-sm">${esc(r.team)}</td><td>${esc(range(r.start, r.end))}</td><td class="num">${r.amount}</td>${student ? `<td class="num">${money(r.holidayPay)}</td>` : ""}<td class="hide-sm">${esc(r.history.find((h) => h.action === "approved")?.byName || "")}</td><td><span class="chip ${r.status}">${r.status === "processed" ? "Processed" : "To process"}</span></td></tr>`).join("")}
    </tbody></table>` : `<div class="empty">Nothing for this pay run yet.</div>`}
  </div>`;
}

boot();
