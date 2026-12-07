// Streams the CSV inside a single-entry zip (as published by
// Vonter/blr-municipal-accounts) without unzipping to disk. Zero dependencies.
import { createReadStream, openSync, readSync } from "node:fs";
import { createInflateRaw } from "node:zlib";

export function streamZipCSV(file, onRow) {
  return new Promise((done, fail) => {
    const fd = openSync(file, "r");
    const h = Buffer.alloc(30);
    readSync(fd, h, 0, 30, 0);
    if (h.readUInt32LE(0) !== 0x04034b50) return fail(new Error(`${file}: not a zip`));
    if (h.readUInt16LE(8) !== 8) return fail(new Error(`${file}: unsupported compression`));
    const start = 30 + h.readUInt16LE(26) + h.readUInt16LE(28);
    const st = createReadStream(file, { start }).pipe(createInflateRaw());
    st.setEncoding("utf8");
    let field = "", row = [], q = false, pendingQuote = false, header = null;
    st.on("data", (s) => {
      for (let i = 0; i < s.length; i++) {
        const c = s[i];
        if (pendingQuote) { // a quote ended the previous chunk while inside a quoted field
          pendingQuote = false;
          if (c === '"') { field += '"'; continue; }
          q = false;
        }
        if (q) {
          if (c === '"') { if (i + 1 === s.length) pendingQuote = true; else if (s[i + 1] === '"') { field += '"'; i++; } else q = false; }
          else field += c;
          continue;
        }
        if (c === '"') q = true;
        else if (c === ",") { row.push(field); field = ""; }
        else if (c === "\n") {
          row.push(field.endsWith("\r") ? field.slice(0, -1) : field);
          if (!header) header = row;
          else onRow(Object.fromEntries(header.map((k, j) => [k, row[j] ?? ""])));
          row = []; field = "";
        } else field += c;
      }
    });
    st.on("end", done);
    st.on("error", fail);
  });
}

