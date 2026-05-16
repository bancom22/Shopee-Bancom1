/**
 * แทนที่ตัวแปร _0x... ใน popup.js ด้วยชื่อจาก popup-semantic.cjs
 * ที่เหลือใช้ sym_<hex>
 */
const fs = require("fs");
const path = require("path");
const semantic = require("./popup-semantic.cjs");

const root = path.join(__dirname, "..");
const popupPath = path.join(root, "popup.js");
let s = fs.readFileSync(popupPath, "utf8");

const ids = [...new Set(s.match(/\b_0x[a-f0-9]+\b/g) || [])].sort((a, b) => b.length - a.length);
const map = {};
for (const id of ids) {
  map[id] = semantic[id] ?? "sym_" + id.slice(3);
}

const vals = Object.values(map);
const seen = new Set();
for (const v of vals) {
  if (seen.has(v)) {
    console.error("Duplicate rename target:", v);
    process.exit(1);
  }
  seen.add(v);
}

for (const id of Object.keys(map).sort((a, b) => b.length - a.length)) {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(escaped, "g");
  s = s.replace(re, map[id]);
}

const left = s.match(/\b_0x[a-f0-9]+\b/g);
if (left && left.length) {
  console.error("Still obfuscated:", [...new Set(left)].slice(0, 20));
  process.exit(1);
}

fs.writeFileSync(popupPath, s, "utf8");
console.log("Renamed", ids.length, "identifiers in popup.js");
