// Next.js static export writes per-segment prefetch data as nested folders, e.g.
//   out/learn/__next.!KG1haW4p/learn/__PAGE__.txt
// but the client router requests the flat, dot-joined name:
//   /learn/__next.!KG1haW4p.learn.__PAGE__.txt
// Without a copy at that name every prefetch 404s, and each navigation has to fetch
// its data on click. This post-build step writes the flat copies.
import { copyFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const OUT = fileURLToPath(new URL("../out/", import.meta.url));
let copied = 0;

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name.startsWith("__next.")) flatten(dir, full);
      else walk(full);
    }
  }
}

function flatten(parent, segmentDir) {
  const visit = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) visit(full);
      else if (name.endsWith(".txt")) {
        const flat = relative(parent, full).split(sep).join(".");
        copyFileSync(full, join(parent, flat));
        copied++;
      }
    }
  };
  visit(segmentDir);
}

walk(OUT);
console.log(`flatten-segments: wrote ${copied} prefetch files`);
