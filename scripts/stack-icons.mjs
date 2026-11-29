// Builds the tech-stack icon rows in assets/ as self-contained SVGs.
// Icons come from skillicons.dev; anything it lacks is drawn as a matching
// tile from a Simple Icons logo (see CUSTOM).
//
// Usage: node scripts/stack-icons.mjs

import { mkdir, writeFile } from "node:fs/promises";

const ROWS = {
  stack: ["ts", "python", "react", "nextjs", "expo", "tanstack", "svelte", "astro", "nix", "linux"],
};

// Icons missing from skillicons.dev: Simple Icons slug + glyph colour per theme.
const CUSTOM = {
  expo: { slug: "expo", light: "#000020", dark: "#ffffff" },
  tanstack: { slug: "tanstack", light: "#1c2024", dark: "#ffffff" },
};

const THEMES = { light: "#F4F2ED", dark: "#242938" }; // skillicons tile backgrounds
const TILE = 256;
const GAP = 44;
const HEIGHT = 48;

async function get(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

async function tile(name, theme) {
  const custom = CUSTOM[name];
  if (custom) {
    const svg = await get(`https://cdn.simpleicons.org/${custom.slug}`);
    const d = svg.match(/<path d="([^"]+)"/)?.[1];
    if (!d) throw new Error(`no path in simple icon ${custom.slug}`);
    return (
      `<rect width="${TILE}" height="${TILE}" rx="60" fill="${THEMES[theme]}"/>` +
      `<svg x="56" y="56" width="144" height="144" viewBox="0 0 24 24">` +
      `<path fill="${custom[theme]}" d="${d}"/></svg>`
    );
  }
  const svg = await get(`https://skillicons.dev/icons?i=${name}&theme=${theme}`);
  const inner = svg.slice(svg.indexOf(">") + 1, svg.lastIndexOf("</svg>"));
  if (!inner.includes("<path")) throw new Error(`skillicons has no icon "${name}"`);
  return inner;
}

async function row(names, theme) {
  const tiles = await Promise.all(names.map((n) => tile(n, theme)));
  const w = names.length * (TILE + GAP) - GAP;
  const body = tiles.map((t, i) => `<g transform="translate(${i * (TILE + GAP)}, 0)">${t}</g>`).join("");
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" ` +
    `width="${+((w / TILE) * HEIGHT).toFixed(2)}" height="${HEIGHT}" viewBox="0 0 ${w} ${TILE}" fill="none">` +
    `${body}</svg>\n`
  );
}

await mkdir(new URL("../assets/", import.meta.url), { recursive: true });
for (const [rowName, names] of Object.entries(ROWS)) {
  for (const theme of Object.keys(THEMES)) {
    const out = new URL(`../assets/${rowName}-${theme}.svg`, import.meta.url);
    await writeFile(out, await row(names, theme));
    console.log(`wrote assets/${rowName}-${theme}.svg`);
  }
}
