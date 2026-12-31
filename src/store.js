// Tiny JSON-file database. Fine for a demo; a real deployment would use PostgreSQL.
const fs = require("fs");
const path = require("path");
const { seed } = require("./seed");
const { payrollMonthFor } = require("./dates");

const FILE = path.join(__dirname, "..", "data", "db.json");
let db;

function load() {
  try {
    db = JSON.parse(fs.readFileSync(FILE, "utf8"));
  } catch {
    reset();
  }
  return db;
}

function reset() {
  db = seed();
  // Work out the payroll month for seeded requests from when they were approved
  db.requests.forEach((r) => {
    const approved = r.history.find((x) => x.action === "approved");
    if (approved && !r.payrollMonth) r.payrollMonth = payrollMonthFor(approved.at.slice(0, 10));
  });
  save();
  return db;
}

function save() {
  fs.mkdirSync(path.dirname(FILE), { recursive: true });
  fs.writeFileSync(FILE, JSON.stringify(db, null, 2));
}

module.exports = { load, reset, save, get: () => db };
