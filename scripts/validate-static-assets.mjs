import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ignoredDirs = new Set([".git", ".vercel", "node_modules", "backend", "dist", "coverage"]);
const errors = [];
const htmlFiles = [];

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!ignoredDirs.has(entry.name)) walk(path.join(dir, entry.name));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith(".html")) {
      htmlFiles.push(path.join(dir, entry.name));
    }
  }
}

function resolveLocalReference(reference, sourceFile, lineLabel) {
  const value = reference.trim().replaceAll("&amp;", "&");
  if (!value || /^(?:https?:|\/\/|data:|blob:|mailto:|tel:|javascript:|#)/i.test(value)) return;
  let pathname;
  try {
    const url = new URL(value, "https://study-tracer.invalid/");
    pathname = decodeURIComponent(url.pathname);
  } catch {
    errors.push(`${lineLabel}: invalid asset URL "${value}"`);
    return;
  }
  if (!pathname || pathname === "/") return;
  const relative = pathname.replace(/^\/+/, "");
  const target = path.resolve(root, relative);
  if (!target.startsWith(root + path.sep) && target !== root) {
    errors.push(`${lineLabel}: asset escapes project root "${value}"`);
    return;
  }
  if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
    errors.push(`${lineLabel}: missing local asset "${value}" (resolved to ${path.relative(root, target)})`);
  }
}

walk(root);
for (const file of htmlFiles) {
  const source = fs.readFileSync(file, "utf8");
  const relative = path.relative(root, file);
  const attrPattern = /\b(?:src|href|poster)\s*=\s*["']([^"'#]+)["']/gi;
  for (const match of source.matchAll(attrPattern)) {
    resolveLocalReference(match[1], file, relative);
  }
  const srcsetPattern = /\bsrcset\s*=\s*["']([^"']+)["']/gi;
  for (const match of source.matchAll(srcsetPattern)) {
    for (const candidate of match[1].split(",")) {
      resolveLocalReference(candidate.trim().split(/\s+/)[0], file, relative);
    }
  }
}

if (errors.length) {
  console.error(`Static asset validation failed: ${errors.length} issue(s) across ${htmlFiles.length} HTML page(s).\n`);
  for (const error of errors) console.error(" - " + error);
  process.exitCode = 1;
} else {
  console.log(`Static asset validation passed: checked local references in ${htmlFiles.length} HTML page(s).`);
}
