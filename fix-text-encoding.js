"use strict";

const fs = require("node:fs");
const { execFileSync } = require("node:child_process");
const { TextDecoder } = require("node:util");

const write = process.argv.includes("--write");
const files = execFileSync("git", ["ls-files", "-z", "--", "*.html", "*.js", "*.css"], {
  encoding: "utf8"
}).split("\0").filter(Boolean);

const cp1252Special = new Map([
  [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84],
  [0x2026, 0x85], [0x2020, 0x86], [0x2021, 0x87], [0x02c6, 0x88],
  [0x2030, 0x89], [0x0160, 0x8a], [0x2039, 0x8b], [0x0152, 0x8c],
  [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92], [0x201c, 0x93],
  [0x201d, 0x94], [0x2022, 0x95], [0x2013, 0x96], [0x2014, 0x97],
  [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b],
  [0x0153, 0x9c], [0x017e, 0x9e], [0x0178, 0x9f]
]);
const utf8Decoder = new TextDecoder("utf-8", { fatal: true });

function cp1252Byte(codePoint) {
  if (codePoint <= 0xff) return codePoint;
  return cp1252Special.get(codePoint);
}

function restore(text) {
  let output = "";
  let changed = false;
  for (let index = 0; index < text.length;) {
    const first = text.codePointAt(index);
    const firstByte = cp1252Byte(first);
    const expectedLength = firstByte === 0xc2 || firstByte === 0xc3 ? 2
      : firstByte === 0xe2 || firstByte === 0xef ? 3
        : firstByte === 0xf0 ? 4 : 0;
    if (!expectedLength) {
      const character = String.fromCodePoint(first);
      output += character;
      index += character.length;
      continue;
    }

    const bytes = [];
    let end = index;
    for (let count = 0; count < expectedLength && end < text.length; count++) {
      const codePoint = text.codePointAt(end);
      const byte = cp1252Byte(codePoint);
      if (byte === undefined || byte < 0x80) break;
      bytes.push(byte);
      end += String.fromCodePoint(codePoint).length;
    }

    if (bytes.length === expectedLength) {
      try {
        output += utf8Decoder.decode(Uint8Array.from(bytes));
        index = end;
        changed = true;
        continue;
      } catch (_) {
        // Keep literal characters when they are not a valid mojibake byte sequence.
      }
    }

    const character = String.fromCodePoint(first);
    output += character;
    index += character.length;
  }
  return { text: output, changed };
}

let changedFiles = 0;
for (const file of files) {
  const original = fs.readFileSync(file, "utf8");
  const fixed = restore(original);
  if (!fixed.changed) continue;
  changedFiles++;
  if (write) fs.writeFileSync(file, fixed.text, "utf8");
  console.log(`${write ? "repaired" : "would repair"} ${file}`);
}

if (!changedFiles) {
  console.log("No recoverable Windows-1252/UTF-8 mojibake found.");
} else if (!write) {
  console.log(`Run with --write to repair ${changedFiles} file(s).`);
}
