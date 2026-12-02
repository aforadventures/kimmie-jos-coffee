// Builds money-magnet.ics from the same moon math the app uses.  Run: node tools/make-ics.js
const fs = require("fs"), path = require("path");
global.window = {};
eval(fs.readFileSync(path.join(__dirname, "../js/astro.js"), "utf8"));
const A = window.KJCAstro;
const days = A.moneyMagnetDays(new Date(2026, 11, 1), 40); // ~3 years
const ymd = (d) => A.dayKey(d).replace(/-/g, "");
const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kimmie Jo's Coffee//Money Magnet//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
  "X-WR-CALNAME:Money Magnet Days", "X-WR-CALDESC:First Thursday after each New Moon. ♃ 7"];
for (const d of days) {
  const end = new Date(d); end.setDate(end.getDate() + 1);
  lines.push("BEGIN:VEVENT", `UID:money-magnet-${ymd(d)}@kimmie-jos-coffee`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${ymd(d)}`, `DTEND;VALUE=DATE:${ymd(end)}`,
    "SUMMARY:♃ Money Magnet Multiplier Recharge Day ✦ 7",
    "DESCRIPTION:First Thursday after the New Moon. Every moonbean counts ×7 in Kimmie Jo's Coffee.",
    "TRANSP:TRANSPARENT",
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:♃ Money Magnet Multiplier Recharge Day", "TRIGGER;RELATED=START:PT9H", "END:VALARM",
    "END:VEVENT");
}
lines.push("END:VCALENDAR");
fs.writeFileSync(path.join(__dirname, "../money-magnet.ics"), lines.join("\r\n") + "\r\n");
console.log(days.length, "days:", days.slice(0, 6).map(A.dayKey).join(", "), "…");
