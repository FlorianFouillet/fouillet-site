// Builds florianfouillet.com: content/ (Markdown) + templates/ (HTML) -> dist/.
// Run: npm run build. No other input; the output is the whole site.
import fs from "node:fs";
import path from "node:path";
import MarkdownIt from "markdown-it";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, "dist");

// The site: each page, its file and its sections in order. A section is one file; its kind says how it is drawn.
// Adding, removing or renaming a file is a change for Cody (a spec), not for content/.
const PAGES = [
  { dir: "home", url: "/", out: "index.html", hero: "home", footer: "home", lesson: false, files: [
    ["01-head.md", "head"], ["02-bio.md", "prose"], ["03-projects.md", "projects"], ["04-work.md", "timeline"],
    ["05-education.md", "timeline"], ["06-masterclass.md", "prose"], ["07-reading.md", "shelf"],
    ["08-people.md", "people"], ["09-how.md", "tenets"], ["10-else.md", "prose"]] },
  { dir: "masterclass", url: "/masterclass/", out: "masterclass/index.html", hero: "page", footer: "page", lesson: true, files: [
    ["01-head.md", "head"], ["02-ai.md", "prose"], ["03-llm.md", "prose"], ["04-parameters.md", "prose"],
    ["05-tokens.md", "prose"], ["06-more.md", "prose"]] },
  { dir: "flopedia", url: "/flopedia/", out: "flopedia/index.html", hero: "page", footer: "page", lesson: true, files: [
    ["01-head.md", "head"], ["02-data-layer.md", "prose"], ["03-notes.md", "prose"], ["04-two-brains.md", "prose"],
    ["05-engine-visor.md", "prose"], ["06-autonomous.md", "prose"]] },
];
const OTHER_CONTENT = ["README.md", "map.md"];
// Copied to dist/ as they are. Nothing else in the repo is served.
const STATIC = ["_headers", "robots.txt", "style.css", "theme.js", "favicon.svg", "apple-touch-icon.png",
  "portrait.jpg", "flopedia-map.svg", "fonts"];

const FIELDS = {
  head: { required: ["title", "description"], optional: ["links"] },
  "head-home": { required: ["title", "description", "known", "links", "pages"], optional: [] },
  section: { required: ["id"], optional: ["menu"] },
  map: { required: ["alt", "caption"], optional: [] },
};
const CLASSES = { lead: "head", intro: "any", aside: "any", nest: "prose", formula: "prose" };

// ---------- errors ----------
class BuildError extends Error {}
const fail = (file, line, msg) => { throw new BuildError(`${file}${line ? ":" + line : ""}: ${msg}`); };

// ---------- Markdown ----------
const md = new MarkdownIt("commonmark", { html: true, linkify: false, typographer: false });
// Not on this site: code blocks, quotes, rules, reference links, underlined headings. Their characters stay plain text.
md.disable(["code", "fence", "blockquote", "hr", "reference", "lheading"]);
const escText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s) => escText(s).replace(/"/g, "&quot;");

// ~x~ is a subscript (w~0~ -> w<sub>0</sub>): no spaces inside.
md.inline.ruler.before("emphasis", "sub", (state, silent) => {
  const src = state.src, start = state.pos;
  if (src.charCodeAt(start) !== 0x7e) return false;
  const end = src.indexOf("~", start + 1);
  if (end < 0 || end === start + 1 || /\s/.test(src.slice(start + 1, end))) return false;
  if (!silent) {
    state.push("sub_open", "sub", 1);
    const t = state.push("text", "", 0); t.content = src.slice(start + 1, end);
    state.push("sub_close", "sub", -1);
  }
  state.pos = end + 1;
  return true;
});

let ctx = null; // { file, lines, offset, line, links[] } while rendering one block
const R = md.renderer.rules;
R.text = (t, i) => escText(t[i].content);
R.softbreak = () => " ";
R.hardbreak = () => "<br>";
R.image = (t, i) => fail(ctx.file, findLine(t[i].attrGet("src")), "pictures in the text are not supported (ask Cody)");
R.code_inline = (t, i) => `<code>${escText(t[i].content)}</code>`;
R.em_open = () => "<cite>";            // *Title*: the site's italics are titles of works
R.em_close = () => "</cite>";
R.html_inline = (t, i) => fail(ctx.file, findLine(t[i].content), `raw HTML is not allowed (${t[i].content.trim()}). Use Markdown: **bold**, *italic*, [text](link).`);
R.link_open = (t, i) => {
  const href = t[i].attrGet("href");
  if (t[i].attrGet("title")) fail(ctx.file, findLine(href), "a link title (\"...\" after the address) is not supported");
  return `<a href="${escAttr(href)}"${linkKind(href, findLine(href)) === "outside" ? ' target="_blank" rel="noopener"' : ""}>`;
};
R.link_close = () => "</a>";

// Which source line holds this text, within the block being rendered.
function findLine(needle) {
  const [a, b] = ctx.range;
  for (let l = a; l < b; l++) if (ctx.lines[l].includes(needle)) return l + 1 + ctx.offset;
  return a + 1 + ctx.offset;
}

// Outside links open in a new tab; inside and mailto: links in the same tab. Inside links are checked at the end.
function linkKind(href, line) {
  if (/^https?:\/\//i.test(href)) {
    if (/^https?:\/\/(www\.)?florianfouillet\.com(\/|$)/i.test(href)) fail(ctx.file, line, `write links to this site as /page/, not ${href}`);
    return "outside";
  }
  if (/^mailto:[^@\s]+@[^@\s]+$/i.test(href)) return "mail";
  if (/^(\/|#)/.test(href)) { ctx.links.push({ href, file: ctx.file, line, page: ctx.page }); return "inside"; }
  fail(ctx.file, line, `link "${href}" is not understood: use https://..., mailto:..., /page/ or #section`);
}

function inline(tok) {
  if (!tok.children) return "";
  return md.renderer.renderInline(tok.children, md.options, {});
}
// Render a one-line field (front matter) as inline Markdown.
function inlineField(text, file, line, page = ctx.page) {
  const saved = ctx;
  ctx = { ...ctx, file, lines: [text], range: [0, 1], offset: line - 1, page };
  const toks = md.parseInline(text, {});
  const html = md.renderer.renderInline(toks[0].children, md.options, {});
  ctx = saved;
  return { html, children: toks[0].children };
}

// ---------- files ----------
function readContent(rel) {
  const file = "content/" + rel;
  const raw = fs.readFileSync(path.join(ROOT, file), "utf8").replace(/\r\n/g, "\n");
  const lines = raw.split("\n");
  if (lines[0] !== "---") fail(file, 1, "the file must start with a line of three dashes (---), then its fields");
  const end = lines.indexOf("---", 1);
  if (end < 0) fail(file, 1, "the fields at the top are not closed by a line of three dashes (---)");
  const fields = {}, fieldLine = {};
  for (let l = 1; l < end; l++) {
    const s = lines[l];
    if (!s.trim() || s.trimStart().startsWith("#")) continue;
    const m = s.match(/^([a-z]+):\s?(.*)$/);
    if (!m) fail(file, l + 1, `expected "name: value", found "${s}"`);
    if (m[1] in fields) fail(file, l + 1, `the field "${m[1]}" is given twice`);
    fields[m[1]] = m[2].trim(); fieldLine[m[1]] = l + 1;
  }
  const body = lines.slice(end + 1).join("\n");
  return { file, fields, fieldLine, body, lines: lines.slice(end + 1), offset: end + 1 };
}

function checkFields(doc, spec) {
  for (const k of spec.required) if (!doc.fields[k]) fail(doc.file, 1, `the field "${k}" is missing (or empty)`);
  for (const k of Object.keys(doc.fields))
    if (!spec.required.includes(k) && !spec.optional.includes(k)) fail(doc.file, doc.fieldLine[k], `unknown field "${k}" (this file takes: ${[...spec.required, ...spec.optional].join(", ")})`);
}

// Split a body into blocks: { type, line, end, tok/inline, cls, items }.
function blocks(doc, kind, page) {
  const toks = md.parse(doc.body, {});
  const out = [];
  ctx = { file: doc.file, lines: doc.lines, offset: doc.offset, range: [0, doc.lines.length], links: ctx.links, page };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    const line = t.map ? t.map[0] + 1 + doc.offset : null;
    ctx.range = t.map || ctx.range;
    if (t.type === "html_block") fail(doc.file, line, `raw HTML is not allowed (${t.content.trim().split("\n")[0]}). Use Markdown.`);
    if (t.type === "heading_open") {
      const inl = toks[i + 1];
      out.push({ type: t.tag, line, map: t.map, html: renderInline(inl, t.map) });
      i += 2; continue;
    }
    if (t.type === "paragraph_open") {
      const inl = toks[i + 1];
      const m = inl.content.match(/\s*\{\.([a-z]+)\}$/);
      let cls = null;
      if (m) {
        cls = m[1];
        if (!(cls in CLASSES)) fail(doc.file, line, `unknown style {.${cls}} (known: ${Object.keys(CLASSES).map((c) => "{." + c + "}").join(", ")})`);
        if (CLASSES[cls] === "head" && kind !== "head") fail(doc.file, line, `{.${cls}} is only for the head of a page`);
        if (CLASSES[cls] === "prose" && kind !== "prose") fail(doc.file, line, `{.${cls}} is only for plain sections`);
        stripMarker(inl);
      }
      if (inl.content.trim() === "{{map}}") out.push({ type: "map", line });
      else if (/\{\{/.test(inl.content)) fail(doc.file, line, `unknown shortcode in "${inl.content.trim()}" (known: {{map}} alone on a line)`);
      else out.push({ type: "p", line, map: t.map, cls, inl, html: renderInline(inl, t.map), raw: doc.lines.slice(t.map[0], t.map[1]) });
      i += 2; continue;
    }
    if (t.type === "bullet_list_open") {
      const items = [];
      let depth = 0, j = i;
      for (; j < toks.length; j++) {
        const u = toks[j];
        if (u.type === "bullet_list_open") depth++;
        if (u.type === "bullet_list_close" && --depth === 0) break;
        if (u.type === "bullet_list_open" && depth > 1) fail(doc.file, u.map[0] + 1 + doc.offset, "a list inside a list is not supported");
        if (u.type === "list_item_open") {
          const p = toks[j + 1];
          if (p.type !== "paragraph_open" || toks[j + 3].type !== "paragraph_close" || toks[j + 4].type !== "list_item_close")
            fail(doc.file, u.map[0] + 1 + doc.offset, "each item of a list must be one line of text");
          ctx.range = u.map;
          items.push({ line: u.map[0] + 1 + doc.offset, map: u.map, inl: toks[j + 2], html: renderInline(toks[j + 2], u.map) });
        }
      }
      out.push({ type: "ul", line, items });
      i = j; continue;
    }
    if (t.type === "ordered_list_open") fail(doc.file, line, "numbered lists (1. 2. 3.) are not supported; use - for a list");
    if (t.type === "table_open") fail(doc.file, line, "tables are not supported");
    fail(doc.file, line, `this kind of block (${t.type.replace("_open", "")}) is not supported here`);
  }
  return out;
}
function renderInline(inl, map) { ctx.range = map; return inline(inl); }
function stripMarker(inl) {
  inl.content = inl.content.replace(/\s*\{\.[a-z]+\}$/, "");
  const last = inl.children[inl.children.length - 1];
  if (!last || last.type !== "text" || !/\{\.[a-z]+\}$/.test(last.content)) return;
  last.content = last.content.replace(/\s*\{\.[a-z]+\}$/, "");
}

const P = (b, ind) => `${ind}<p${b.cls ? ` class="${b.cls}"` : ""}>${b.html}</p>`;

// ---------- section kinds ----------
function sectionTitle(doc, bl) {
  if (!bl.length || bl[0].type !== "h2") fail(doc.file, bl[0]?.line || doc.offset + 1, "a section starts with its title, on a line that starts with ## ");
  if (bl.slice(1).some((b) => b.type === "h2")) fail(doc.file, bl.slice(1).find((b) => b.type === "h2").line, "only one ## title per file");
  return bl[0].html;
}

function renderProse(doc, bl) {
  const out = [];
  for (const b of bl) {
    if (b.type === "p") out.push(P(b, "  "));
    else if (b.type === "map") out.push("  " + mapFigure);
    else if (b.type === "ul") out.push(`  <ul class="points">`, ...b.items.map((it) => `    <li>${it.html}</li>`), "  </ul>");
    else fail(doc.file, b.line, `a ${b.type === "h1" ? "# " : "### "}heading is not used in this section (its title is the ## line)`);
  }
  return out;
}

// Items start at each ### : intro paragraphs before the first, aside paragraphs after the last.
function splitItems(doc, bl, { introOk, asideAfter = false }) {
  const intro = [], items = [], after = [];
  for (const b of bl) {
    if (b.type === "h3") { if (after.length) fail(doc.file, b.line, "a side note ({.aside}) must come after the last item"); items.push({ head: b, blocks: [] }); continue; }
    if (b.type === "h1") fail(doc.file, b.line, "a # heading is not used here");
    if (asideAfter && b.type === "p" && b.cls === "aside" && items.length) { after.push(b); continue; }
    if (after.length) fail(doc.file, b.line, "only side notes ({.aside}) may follow a side note");
    if (!items.length) {
      if (!introOk || b.type !== "p" || b.cls !== "intro") fail(doc.file, b.line, introOk ? "before the first ### item, only an intro line ending in {.intro} is allowed" : "this section starts with a ### item");
      intro.push(b);
    } else items[items.length - 1].blocks.push(b);
  }
  if (!items.length) fail(doc.file, doc.offset + 1, "this section needs at least one ### item");
  return { intro, items, after };
}

const renderers = {
  prose: renderProse,
  projects(doc, bl) {
    const { items, after } = splitItems(doc, bl, { introOk: false });
    const out = [];
    for (const it of items) {
      out.push("", `  <article class="project">`, `    <h3>${it.head.html}</h3>`);
      for (const b of it.blocks) {
        if (b.type === "p") out.push(P(b, "    "));
        else if (b.type === "map") out.push("    " + mapFigure);
        else fail(doc.file, b.line, "a project holds paragraphs and {{map}} only");
      }
      out.push("  </article>");
    }
    return out.concat(after.map((b) => P(b, "  ")));
  },
  timeline(doc, bl) {
    const { items, after } = splitItems(doc, bl, { introOk: false, asideAfter: true });
    const out = [`  <ol class="timeline">`];
    for (const it of items) {
      const [first, ...rest] = it.blocks;
      if (!first || first.type !== "p" || first.raw.length !== 2) fail(doc.file, it.head.line, "after the ### title, put two lines: \"When: 2018 to 2021\" and \"Where: ...\"");
      const when = first.raw[0].match(/^When:\s*(.+)$/), where = first.raw[1].match(/^Where:\s*(.+)$/);
      if (!when) fail(doc.file, first.line, "the line after the ### title must start with \"When: \"");
      if (!where) fail(doc.file, first.line + 1, "the second line after the ### title must start with \"Where: \"");
      if (!/^\d{4} to (\d{4}|now)$/.test(when[1].trim())) fail(doc.file, first.line, `"When: ${when[1]}" must read like "2018 to 2021" or "2023 to now"`);
      const whenHtml = escText(when[1].trim()).replace(/\b(\d{4})\b/g, '<time datetime="$1">$1</time>');
      out.push("    <li>", `      <p class="when">${whenHtml}</p>`, "      <div>", `        <h3>${it.head.html}</h3>`,
        `        <p class="where">${inlineField(where[1].trim(), doc.file, first.line + 1).html}</p>`);
      for (const b of rest) { if (b.type !== "p") fail(doc.file, b.line, "an entry holds paragraphs only"); out.push(P(b, "        ")); }
      out.push("      </div>", "    </li>");
    }
    out.push("  </ol>");
    return out.concat(after.map((b) => P(b, "  ")));
  },
  shelf(doc, bl) {
    const out = [];
    let list = 0;
    for (const b of bl) {
      if (b.type === "p" && b.cls === "intro" && !list) { out.push(P(b, "  ")); continue; }
      if (b.type === "ul" && !list++) {
        out.push(`  <ul class="shelf">`);
        for (const it of b.items) {
          const ch = it.inl.children;
          const close = ch.findIndex((c) => c.type === "link_close");
          if (ch[0]?.type !== "link_open" || close < 0) fail(doc.file, it.line, "each line starts with the title as a link: - [Title](https://...), who, what");
          const rest = ch.slice(close + 1);
          const restText = rest.map((c) => c.content).join("");
          if (!rest.every((c) => c.type === "text") || !restText.startsWith(", ") || restText.length < 3)
            fail(doc.file, it.line, "after the link, write a comma then who and what: [Title](https://...), Anil Ananthaswamy, book");
          ctx.range = it.map;
          const a = md.renderer.renderInline(ch.slice(0, close + 1), md.options, {});
          out.push(`    <li><cite>${a}</cite><span class="by">${escText(restText.slice(2))}</span></li>`);
        }
        out.push("  </ul>");
        continue;
      }
      fail(doc.file, b.line, "this section holds an intro line ending in {.intro}, then one list of - items");
    }
    if (!list) fail(doc.file, doc.offset + 1, "the list of items (lines starting with - ) is missing");
    return out;
  },
  people(doc, bl) {
    const { items } = splitItems(doc, bl, { introOk: false });
    const out = [`  <dl class="people">`];
    for (const it of items) {
      if (!it.blocks.length || it.blocks.some((b) => b.type !== "p" || b.cls)) fail(doc.file, it.head.line, "after the person's ### name, write one or more plain paragraphs");
      out.push(`    <dt>${it.head.html}</dt>`);
      if (it.blocks.length === 1) out.push(`    <dd>${it.blocks[0].html}</dd>`);
      else out.push("    <dd>", ...it.blocks.map((b) => P(b, "      ")), "    </dd>");
    }
    out.push("  </dl>");
    return out;
  },
  tenets(doc, bl) {
    const { intro, items } = splitItems(doc, bl, { introOk: true });
    const out = intro.map((b) => P(b, "  "));
    out.push(`  <ol class="tenets">`);
    for (const it of items) {
      if (!it.blocks.length || it.blocks.some((b) => b.type !== "p" || b.cls)) fail(doc.file, it.head.line, "after the ### principle, write its paragraph");
      out.push("    <li>", `      <h3>${it.head.html}</h3>`, ...it.blocks.map((b) => P(b, "      ")), "    </li>");
    }
    out.push("  </ol>");
    return out;
  },
};

// ---------- templates ----------
const tplCache = {};
function tpl(name, values, file = "templates/" + name) {
  tplCache[name] ??= fs.readFileSync(path.join(ROOT, "templates", name), "utf8");
  return tplCache[name].replace(/\{\{(\w+)\}\}/g, (_, k) => {
    if (!(k in values)) fail(file, 0, `the template asks for {{${k}}}, which the build does not give`);
    return values[k];
  });
}

// Links in a front-matter field: [a](x) · [b](y)
function linkLine(doc, key, page) {
  const { children } = inlineField(doc.fields[key], doc.file, doc.fieldLine[key], page);
  const out = [];
  for (let i = 0; i < children.length; i++) {
    const c = children[i];
    if (c.type === "link_open") {
      const close = children.findIndex((x, j) => j > i && x.type === "link_close");
      ctx = { ...ctx, file: doc.file, lines: [doc.fields[key]], range: [0, 1], offset: doc.fieldLine[key] - 1, page };
      out.push("    " + md.renderer.renderInline(children.slice(i, close + 1), md.options, {}));
      i = close;
    } else if (!(c.type === "text" && /^[\s·|,]*$/.test(c.content))) fail(doc.file, doc.fieldLine[key], `${key}: write only links, separated by · (found "${c.content}")`);
  }
  if (!out.length) fail(doc.file, doc.fieldLine[key], `${key}: no link found; write [Name](https://...)`);
  return out;
}

let mapFigure = "";

function buildPage(page, links) {
  const ids = new Set(["top"]);
  const menu = [], sections = [];
  let hero = "", meta = null;
  for (const [name, kind] of page.files) {
    const doc = readContent(`${page.dir}/${name}`);
    ctx = { file: doc.file, links, page: page.url };
    if (kind === "head") {
      checkFields(doc, FIELDS[page.hero === "home" ? "head-home" : "head"]);
      meta = doc.fields;
      const bl = blocks(doc, "head", page.url);
      if (!bl.length || bl[0].type !== "h1") fail(doc.file, bl[0]?.line || doc.offset + 1, "the head starts with the page's name, on a line that starts with # ");
      const body = [];
      for (const b of bl.slice(1)) {
        if (b.type === "p" && (b.cls === "lead" || b.cls === "intro")) body.push(P(b, "  "));
        else if (b.type === "map") body.push("  " + mapFigure);
        else fail(doc.file, b.line, "the head holds paragraphs ending in {.lead} or {.intro}, and {{map}}");
      }
      if (page.hero === "home") {
        const known = inlineField(doc.fields.known, doc.file, doc.fieldLine.known, page.url).html;
        hero = tpl("hero-home.html", { name: bl[0].html, known, body: body.join("\n"),
          links: linkLine(doc, "links", page.url).join("\n"), pages: linkLine(doc, "pages", page.url).join("\n") }).replace(/\n$/, "");
      } else {
        if (doc.fields.links) body.push(`  <nav class="links" aria-label="Elsewhere">`, ...linkLine(doc, "links", page.url), "  </nav>");
        hero = tpl("hero-page.html", { name: bl[0].html, body: body.join("\n") }).replace(/\n$/, "");
      }
      continue;
    }
    checkFields(doc, FIELDS.section);
    const id = doc.fields.id;
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) fail(doc.file, doc.fieldLine.id, `id "${id}" must be lowercase letters, digits and dashes`);
    if (ids.has(id)) fail(doc.file, doc.fieldLine.id, `id "${id}" is already used on this page`);
    ids.add(id); ids.add(id + "-h");
    const bl = blocks(doc, kind, page.url);
    const title = sectionTitle(doc, bl);
    const inner = renderers[kind](doc, bl.slice(1));
    sections.push([`<section id="${id}" aria-labelledby="${id}-h">`, `  <h2 id="${id}-h"><span class="node" aria-hidden="true"></span>${title}</h2>`, ...inner, "</section>"].join("\n"));
    const label = doc.fields.menu;
    if (label !== "no") menu.push(`    <li><a href="#${id}">${label ? inlineField(label, doc.file, doc.fieldLine.menu, page.url).html : title}</a></li>`);
  }
  const menuTop = page.hero === "home"
    ? `<a href="#top" class="toc-name">${escText(meta.title)}</a>`
    : `<a href="/" class="toc-back">&larr; Back to my page</a>`;
  const html = tpl("page.html", {
    title: escText(meta.title), description: escAttr(meta.description), menu_top: menuTop, menu: menu.join("\n"),
    hero, main_class: page.lesson ? ' class="lesson"' : "", sections: sections.join("\n\n"),
    footer: tpl(`footer-${page.footer}.html`, {}).replace(/\n$/, ""),
  });
  return { html, ids };
}

function checkFiles() {
  const expected = new Set(OTHER_CONTENT.concat(PAGES.flatMap((p) => p.files.map(([f]) => `${p.dir}/${f}`))));
  const found = [];
  (function walk(dir) {
    for (const e of fs.readdirSync(path.join(ROOT, "content", dir), { withFileTypes: true })) {
      if (e.name.startsWith(".")) continue; // .DS_Store and the like
      const rel = dir ? `${dir}/${e.name}` : e.name;
      e.isDirectory() ? walk(rel) : found.push(rel);
    }
  })("");
  for (const f of found) if (!expected.has(f)) fail("content/" + f, 0, "unexpected file: the build does not know it (a new section or page is a change for Cody)");
  for (const f of expected) if (!found.includes(f)) fail("content/" + f, 0, "missing file");
}

function copy(rel) {
  const src = path.join(ROOT, rel), dst = path.join(OUT, rel);
  if (!fs.existsSync(src)) fail(rel, 0, "a static file of the site is missing");
  fs.cpSync(src, dst, { recursive: true });
}

function main() {
  checkFiles();
  ctx = { links: [] };
  const mapDoc = readContent("map.md");
  checkFields(mapDoc, FIELDS.map);
  if (mapDoc.body.trim()) fail(mapDoc.file, mapDoc.offset + 1, "map.md holds only its two fields, alt and caption");
  ctx = { links: [], file: mapDoc.file };
  mapFigure = tpl("map.html", { alt: escAttr(mapDoc.fields.alt),
    caption: inlineField(mapDoc.fields.caption, mapDoc.file, mapDoc.fieldLine.caption, "/").html }).replace(/\n$/, "");
  const links = ctx.links.splice(0);
  const built = PAGES.map((p) => ({ page: p, ...buildPage(p, links) }));
  // Inside links must land somewhere: a section of this page, or a page (and its section).
  const byUrl = Object.fromEntries(built.map((b) => [b.page.url, b.ids]));
  for (const l of links) {
    const [p, hash] = l.href.startsWith("#") ? [l.page, l.href.slice(1)] : l.href.split("#");
    if (!(p in byUrl)) fail(l.file, l.line, `the link ${l.href} points to no page (pages: ${Object.keys(byUrl).join(", ")})`);
    if (hash !== undefined && !byUrl[p].has(hash)) fail(l.file, l.line, `the link ${l.href} points to no section (no id "${hash}" on ${p})`);
  }
  fs.rmSync(OUT, { recursive: true, force: true });
  for (const b of built) {
    fs.mkdirSync(path.dirname(path.join(OUT, b.page.out)), { recursive: true });
    fs.writeFileSync(path.join(OUT, b.page.out), b.html);
  }
  STATIC.forEach(copy);
  console.log(`built ${built.length} pages and ${STATIC.length} static entries into dist/`);
}

try { main(); }
catch (e) {
  if (!(e instanceof BuildError)) throw e;
  console.error(`\nBuild failed. ${e.message}\n`);
  process.exit(1);
}
