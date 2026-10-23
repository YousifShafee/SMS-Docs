// Renders the SMS database documentation from window.SMS_SCHEMA (generated) and
// window.SMS_CATALOG (hand-written categories and notes). Every page is built from the
// same few renderers: diagram() for the overview, objectCard() for the full view.
(function () {
  "use strict";

  const SCHEMA = window.SMS_SCHEMA;
  const CATALOG = window.SMS_CATALOG;
  const OBJECTS = SCHEMA.objects;

  const TYPES = [
    { key: "table", label: "Tables", one: "table" },
    { key: "view", label: "Views", one: "view" },
    { key: "function", label: "Functions", one: "function" },
    { key: "procedure", label: "Stored procedures", one: "stored procedure" },
    { key: "trigger", label: "Triggers", one: "trigger" },
    { key: "type", label: "Table types", one: "table type" },
  ];
  const TYPE_LABEL = Object.fromEntries(TYPES.map(t => [t.key, t.label]));
  // catalog field that lists each object type
  const FIELD = { table: "tables", view: "views", function: "functions", procedure: "procedures", trigger: "triggers", type: "types" };

  // ---- Small helpers ------------------------------------------------------------

  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const href = name => "#/o/" + encodeURIComponent(name);
  const link = name => OBJECTS[name] ? `<a href="${href(name)}">${esc(name)}</a>` : esc(name);
  const badge = (type, text) => `<span class="badge ${type}">${esc(text || TYPES.find(t => t.key === type).one)}</span>`;
  const flag = text => `<span class="badge flag">${esc(text)}</span>`;
  const chip = (name, extra = "") => OBJECTS[name]
    ? `<a class="chip" href="${href(name)}">${esc(name)}${extra}</a>`
    : `<span class="chip">${esc(name)}${extra}</span>`;
  const chips = names => names && names.length ? `<div class="chips">${names.map(n => chip(n)).join("")}</div>` : "";
  const sortNames = names => [...names].sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));

  const storage = {
    get(key, fallback) { try { return localStorage.getItem(key) || fallback; } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (e) { /* private mode */ } },
  };

  // ---- Categories ----------------------------------------------------------------

  // Expands a catalog category into object lists by type (triggers of its own tables included).
  function resolve(cat) {
    const out = { related: [] };
    TYPES.forEach(t => { out[t.key] = []; });
    const add = (type, name) => {
      if (OBJECTS[name] && OBJECTS[name].type === type && !out[type].includes(name)) out[type].push(name);
    };
    TYPES.forEach(t => (cat[FIELD[t.key]] || []).forEach(name => {
      if (name === "*audit" || name === "*stock") {
        const flagName = name.slice(1);
        Object.values(OBJECTS).filter(o => o.type === "trigger" && o[flagName]).forEach(o => add("trigger", o.name));
      } else {
        add(t.key, name);
      }
    }));
    out.table.forEach(table => (OBJECTS[table].triggers || []).forEach(trg => add("trigger", trg)));
    const related = [...(cat.related || [])];
    if (cat.auditOf) {
      // audit triggers on the tables owned by the named groups / categories (or the tables named
      // directly), plus those tables and AuditTable for the lines
      const sources = [].concat(cat.auditOf);
      const owned = new Set([
        ...CATALOG.categories.filter(c => sources.includes(c.group) || sources.includes(c.id)).flatMap(c => c.tables || []),
        ...sources.filter(s => OBJECTS[s] && OBJECTS[s].type === "table"),
      ]);
      Object.values(OBJECTS).filter(o => o.type === "trigger" && o.audit && owned.has(o.table)).forEach(o => {
        add("trigger", o.name);
        related.push(o.table);
      });
      related.push("AuditTable");
    }
    out.related = [...new Set(related)].filter(n => OBJECTS[n] && !out.table.includes(n));
    TYPES.forEach(t => { out[t.key] = sortNames(out[t.key]); });
    out.related = sortNames(out.related);
    return out;
  }

  const RESOLVED = Object.fromEntries(CATALOG.categories.map(c => [c.id, resolve(c)]));
  const CATEGORY_OF = {};
  CATALOG.categories.forEach(c => [...TYPES.map(t => t.key), "related"].forEach(key => RESOLVED[c.id][key].forEach(name => {
    (CATEGORY_OF[name] = CATEGORY_OF[name] || []).push(c);
  })));

  // Names in the catalog that the schema does not have (typos or dropped objects).
  const UNKNOWN = sortNames(new Set(CATALOG.categories.flatMap(c =>
    [...Object.values(FIELD), "related"].flatMap(f => c[f] || []).filter(n => !n.startsWith("*") && !OBJECTS[n]))));
  const UNCATEGORISED = sortNames(Object.keys(OBJECTS).filter(n => !CATEGORY_OF[n]));

  function note(obj) {
    if (CATALOG.notes[obj.name]) return CATALOG.notes[obj.name];
    if (obj.type === "trigger" && obj.audit) return `Audit log of ${obj.table} changes.`;
    if (obj.type === "procedure" && obj.name.startsWith("Search") && obj.uses) {
      return `Search screen: returns rows of ${obj.uses.join(", ")} matching the screen's WHERE condition.`;
    }
    return "";
  }

  // ---- Short (overview) rendering -----------------------------------------------

  const params = obj => (obj.params || []).map(p => `${p.out ? "OUT " : ""}@${p.n} ${p.t}`).join(", ");

  // A table's essential columns as ERD rows; FK rows are where relation lines start.
  function columnRows(table) {
    const rows = table.essential.map(name => {
      const col = table.columns.find(c => c.n === name);
      if (!col) return "";
      const key = col.pk ? `<span class="key pk">PK</span>` : col.fk ? `<span class="key fk">FK</span>` : `<span class="key"></span>`;
      const target = col.fk ? ` <a class="to" href="${href(col.fk.table)}">→ ${esc(col.fk.table)}</a>` : "";
      return `<li data-col="${esc(col.n)}">${key}<span class="col">${esc(col.n)}</span>${target}</li>`;
    }).join("");
    const more = table.columns.length - table.essential.length;
    return `<ul class="erd-cols">${rows}</ul>${more > 0 ? `<div class="muted small">+ ${more} more columns</div>` : ""}`;
  }

  // The one or two lines that say what matters about an object.
  const ESSENTIALS = {
    table: o => columnRows(o),
    view: o => o.uses ? `<div class="sig">reads</div>${chips(o.uses.filter(n => OBJECTS[n].type === "table"))}` : "",
    function: o => `<div class="sig">${esc(o.kind)} (${esc(params(o))}) → ${o.columns ? `table of ${o.columns.length} columns` : esc(o.returns)}</div>`,
    procedure: o => `<div class="sig">(${esc(params(o))})</div>${o.writes ? `<div class="sig">writes</div>${chips(o.writes)}` : ""}`,
    trigger: o => `<div class="sig">on ${link(o.table)} · after ${o.events.join(", ").toLowerCase()}
      ${o.audit ? flag("audit") : ""} ${o.stock ? flag("moves stock") : ""}</div>
      ${o.writes && o.writes.some(w => w !== "AuditTable" && w !== "TableID") ? `<div class="sig">writes</div>${chips(o.writes.filter(w => w !== "AuditTable" && w !== "TableID"))}` : ""}`,
    type: o => `<div class="chips">${o.columns.map(c => `<span class="chip">${esc(c.n)}</span>`).join("")}</div>`,
  };

  // A table's essential columns as chips, for the list rows.
  function columnChips(table) {
    const chipsHtml = table.essential.map(name => {
      const col = table.columns.find(c => c.n === name);
      if (!col) return "";
      const key = col.pk ? `<span class="key pk">PK</span>` : col.fk ? `<span class="key fk">FK</span>` : "";
      return col.fk
        ? `<a class="chip" href="${href(col.fk.table)}" title="→ ${esc(col.fk.table)}">${esc(col.n)}${key}</a>`
        : `<span class="chip">${esc(col.n)}${key}</span>`;
    }).join("");
    const more = table.columns.length - table.essential.length;
    return `<div class="chips">${chipsHtml}</div>${more > 0 ? `<span class="muted">+ ${more} more columns</span>` : ""}`;
  }

  // One list row: name on the left, note and essentials on the right ("All objects" pages).
  function overviewRow(name) {
    const o = OBJECTS[name];
    const essentials = o.type === "table" ? columnChips(o) : ESSENTIALS[o.type](o);
    return `<div class="row">
      <div class="name">${link(name)}</div>
      <div class="what">${note(o) ? `<div>${esc(note(o))}</div>` : ""}${essentials}</div>
    </div>`;
  }

  // One diagram box. "other" marks a table that belongs to another category (as in the ERDs).
  function nodeBox(name, other) {
    const o = OBJECTS[name];
    return `<div class="node ${o.type}${other ? " other" : ""}" data-name="${esc(name)}">
      <div class="node-head"><a href="${href(name)}">${esc(name)}</a>${other ? `<span class="muted small">other category</span>` : badge(o.type)}</div>
      <div class="node-body">${note(o) ? `<p>${esc(note(o))}</p>` : ""}${ESSENTIALS[o.type](o)}</div>
    </div>`;
  }

  // ---- Overview diagram ----------------------------------------------------------

  // Left to right: code that reads and writes, views, tables, triggers fired by tables.
  const LANES = [
    { label: "Procedures & functions", types: ["procedure", "function", "type"] },
    { label: "Views", types: ["view"] },
    { label: "Tables", types: ["table"] },
    { label: "Triggers", types: ["trigger"] },
  ];
  const EDGE_KINDS = [
    { key: "fk", label: "foreign key" },
    { key: "writes", label: "writes" },
    { key: "uses", label: "reads / calls" },
    { key: "on", label: "trigger on table" },
  ];

  // Relations between the objects shown; lines only join boxes that are both on the page.
  function diagramEdges(names) {
    const shown = new Set(names);
    const edges = [];
    const add = (from, to, kind, col) => { if (from !== to && shown.has(to)) edges.push({ from, to, kind, col }); };
    names.forEach(name => {
      const o = OBJECTS[name];
      if (o.type === "table") o.columns.filter(c => c.fk).forEach(c => add(name, c.fk.table, "fk", c.n));
      if (o.type === "trigger") add(name, o.table, "on");
      const writes = new Set(o.writes || []);
      (o.uses || []).forEach(u => { if (!writes.has(u)) add(name, u, "uses"); });
      writes.forEach(w => add(name, w, "writes"));
    });
    return edges;
  }

  // Parents above the tables that reference them, so foreign-key lines stay short.
  function orderTables(tables) {
    const set = new Set(tables);
    const parents = t => OBJECTS[t].columns.filter(c => c.fk && set.has(c.fk.table) && c.fk.table !== t).map(c => c.fk.table);
    const children = t => sortNames(tables.filter(x => parents(x).includes(t)));
    const order = [];
    const visit = t => { if (order.includes(t)) return; order.push(t); children(t).forEach(visit); };
    sortNames(tables.filter(t => !parents(t).length)).forEach(visit);
    sortNames(tables).forEach(visit); // anything left in a cycle
    return order;
  }

  // Other lanes follow the tables: each box sits near the boxes it is joined to.
  function orderByNeighbours(names, edges, position) {
    const score = name => {
      const linked = edges.filter(e => e.from === name || e.to === name)
        .map(e => position[e.from === name ? e.to : e.from]).filter(p => p !== undefined);
      return linked.length ? linked.reduce((a, b) => a + b, 0) / linked.length : Infinity;
    };
    return [...names].sort((a, b) => score(a) - score(b) || a.toLowerCase().localeCompare(b.toLowerCase()));
  }

  function diagram(byType, related) {
    const other = new Set(related || []);
    const lanes = LANES.map(l => ({ ...l, names: l.types.flatMap(t => byType[t] || []) }));
    lanes[2].names = [...lanes[2].names, ...(related || [])];
    const all = lanes.flatMap(l => l.names);
    if (!all.length) return `<p class="muted">Nothing to show.</p>`;
    const edges = diagramEdges(all);

    const position = {};
    const place = names => names.forEach((n, i) => { position[n] = i / Math.max(names.length - 1, 1); });
    lanes[2].names = orderTables(lanes[2].names); place(lanes[2].names);
    [1, 3, 0].forEach(i => { lanes[i].names = orderByNeighbours(lanes[i].names, edges, position); place(lanes[i].names); });

    const legend = EDGE_KINDS.filter(k => edges.some(e => e.kind === k.key))
      .map(k => `<span class="legend-item"><svg width="28" height="10"><line class="edge ${k.key}" x1="0" y1="5" x2="28" y2="5"/></svg>${k.label}</span>`).join("");
    const shownLanes = lanes.filter(l => l.names.length);
    const columns = shownLanes.map(l => `
      <div class="lane"><div class="lane-head">${l.label} <span class="muted">(${l.names.length})</span></div>
        ${l.names.map(n => nodeBox(n, other.has(n))).join("")}</div>`).join("");
    return `<div class="legend">${legend}<span class="muted small">Hover a box to follow its lines.</span></div>
      <div class="diagram-scroll"><div class="diagram" style="grid-template-columns: repeat(${shownLanes.length}, minmax(240px, 1fr))"
        data-edges="${esc(JSON.stringify(edges))}">
        <svg class="edges" aria-hidden="true"></svg>${columns}
      </div></div>`;
  }

  // Lines are drawn after layout, from the boxes' real positions.
  function drawDiagrams() {
    document.querySelectorAll(".diagram").forEach(d => {
      const svg = d.querySelector("svg.edges");
      const edges = JSON.parse(d.dataset.edges);
      const origin = d.getBoundingClientRect();
      const box = name => d.querySelector(`.node[data-name="${CSS.escape(name)}"]`);
      svg.setAttribute("width", d.scrollWidth);
      svg.setAttribute("height", d.scrollHeight);
      const markers = EDGE_KINDS.map(k =>
        `<marker id="end-${k.key}" class="edge-end ${k.key}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z"/></marker>`).join("");
      const paths = edges.map(e => {
        const a = box(e.from), b = box(e.to);
        if (!a || !b) return "";
        const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
        const row = e.col && a.querySelector(`li[data-col="${CSS.escape(e.col)}"]`);
        const ya = (row ? row.getBoundingClientRect() : a.querySelector(".node-head").getBoundingClientRect());
        const yb = b.querySelector(".node-head").getBoundingClientRect();
        const y1 = ya.top + ya.height / 2 - origin.top, y2 = yb.top + yb.height / 2 - origin.top;
        let x1, x2, c1, c2;
        if (Math.abs(ra.left - rb.left) < 5) {
          // same lane: loop out on the right, like an ERD self-relation
          x1 = ra.right - origin.left; x2 = rb.right - origin.left;
          const bulge = 30 + Math.min(Math.abs(y2 - y1) / 6, 60);
          c1 = x1 + bulge; c2 = x2 + bulge;
        } else {
          const leftToRight = ra.left < rb.left;
          x1 = (leftToRight ? ra.right : ra.left) - origin.left;
          x2 = (leftToRight ? rb.left : rb.right) - origin.left;
          const dx = Math.max(40, Math.abs(x2 - x1) / 2) * (leftToRight ? 1 : -1);
          c1 = x1 + dx; c2 = x2 - dx;
        }
        return `<path class="edge ${e.kind}" data-a="${esc(e.from)}" data-b="${esc(e.to)}"
          d="M${x1},${y1} C${c1},${y1} ${c2},${y2} ${x2},${y2}" marker-end="url(#end-${e.kind})"/>`;
      }).join("");
      svg.innerHTML = `<defs>${markers}</defs>${paths}`;
    });
  }

  // Hovering a box lights up its lines and the boxes at their other ends.
  document.addEventListener("mouseover", e => {
    const node = e.target.closest && e.target.closest(".diagram .node");
    const d = node && node.closest(".diagram");
    document.querySelectorAll(".diagram.focus").forEach(x => {
      if (x === d) return;
      x.classList.remove("focus");
      x.querySelectorAll(".lit").forEach(el => el.classList.remove("lit"));
    });
    if (!d || d.dataset.focused === node.dataset.name) return;
    d.dataset.focused = node.dataset.name;
    d.querySelectorAll(".lit").forEach(el => el.classList.remove("lit"));
    d.classList.add("focus");
    node.classList.add("lit");
    d.querySelectorAll("path.edge").forEach(p => {
      if (p.dataset.a !== node.dataset.name && p.dataset.b !== node.dataset.name) return;
      p.classList.add("lit");
      const otherEnd = p.dataset.a === node.dataset.name ? p.dataset.b : p.dataset.a;
      const n = d.querySelector(`.node[data-name="${CSS.escape(otherEnd)}"]`);
      if (n) n.classList.add("lit");
    });
  });
  document.addEventListener("mouseout", e => {
    const d = e.target.closest && e.target.closest(".diagram");
    if (d && !(e.relatedTarget && d.contains(e.relatedTarget) && e.relatedTarget.closest(".node"))) {
      d.classList.remove("focus");
      delete d.dataset.focused;
      d.querySelectorAll(".lit").forEach(el => el.classList.remove("lit"));
    }
  });
  let resizeTimer;
  window.addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(drawDiagrams, 150); });

  // ---- Full rendering --------------------------------------------------------------

  function columnsTable(o) {
    if (!o.columns || !o.columns.length) return "";
    const isTable = o.type === "table";
    const essential = new Set(o.essential || []);
    const head = isTable ? "<th>Column</th><th>Type</th><th>Null</th><th>Key</th><th>Default</th>" : "<th>Column</th><th>Type</th>";
    const rows = o.columns.map(c => {
      if (!isTable) return `<tr><td>${esc(c.n)}</td><td>${esc(c.t)}</td></tr>`;
      const keys = [c.pk && `<span class="key pk">PK</span>`, c.uq && `<span class="key">UQ</span>`, c.id && `<span class="key">identity</span>`,
        c.fk && `<span class="key fk">FK</span> → ${link(c.fk.table)}.${esc(c.fk.column)}${c.fk.cascade ? " (cascade delete)" : ""}`]
        .filter(Boolean).join(" ");
      return `<tr class="${essential.has(c.n) ? "essential" : ""}"><td>${esc(c.n)}</td><td>${esc(c.t)}</td>
        <td>${c.nn ? "" : "null"}</td><td>${keys}</td><td>${esc(c.def || "")}</td></tr>`;
    }).join("");
    const title = o.type === "function" ? "Returns" : "Columns";
    return `<h3>${title} (${o.columns.length})</h3><div class="scroll"><table class="cols"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function paramsTable(o) {
    if (!o.params || !o.params.length) return "";
    const rows = o.params.map(p => `<tr><td>@${esc(p.n)}</td><td>${OBJECTS[p.t] ? link(p.t) : esc(p.t)}</td><td>${p.out ? "OUTPUT" : ""}</td></tr>`).join("");
    return `<h3>Parameters</h3><div class="scroll"><table class="cols"><thead><tr><th>Name</th><th>Type</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`;
  }

  function relations(o) {
    const fkTargets = o.type === "table" ? [...new Set(o.columns.filter(c => c.fk).map(c => c.fk.table))] : [];
    const referencedBy = o.referencedBy ? [...new Set(o.referencedBy.map(r => r.table))] : [];
    const items = [
      ["References", fkTargets],
      ["Referenced by", referencedBy],
      ["Triggers", o.triggers],
      ["Uses", o.uses],
      ["Writes", o.writes],
      ["Used by", o.usedBy],
      ["Written by", o.writtenBy],
      ["Categories", null],
    ];
    // each category link opens that category page at this object
    const cats = (CATEGORY_OF[o.name] || []).map(c =>
      `<a class="chip" href="#/c/${c.id}/${encodeURIComponent(o.name)}">${esc(c.title)}</a>`).join("");
    const rows = items.map(([label, names]) => {
      if (label === "Categories") return cats ? `<dt>${label}</dt><dd><div class="chips">${cats}</div></dd>` : "";
      return names && names.length ? `<dt>${label}</dt><dd>${chips(sortNames(names))}</dd>` : "";
    }).join("");
    return rows ? `<dl class="relations">${rows}</dl>` : "";
  }

  function objectCard(name) {
    const o = OBJECTS[name];
    const kind = o.type === "trigger" ? `after ${o.events.join(", ").toLowerCase()} on ${link(o.table)}` : esc(o.kind || "");
    const returns = o.returns ? ` · returns <code>${esc(o.returns)}</code>` : "";
    return `<article class="object" id="obj-${esc(name)}">
      <header><a class="name" href="${href(name)}">${esc(name)}</a>${badge(o.type)}
        <span class="muted">${kind}${returns}</span>
        ${o.audit ? flag("audit") : ""}${o.stock ? flag("moves stock") : ""}</header>
      ${note(o) ? `<p class="note">${esc(note(o))}</p>` : ""}
      ${relations(o)}
      ${paramsTable(o)}
      ${columnsTable(o)}
      ${o.unique && o.unique.length ? `<h3>Unique keys</h3><div class="chips">${o.unique.map(u => `<span class="chip">${esc(u.join(", "))}</span>`).join("")}</div>` : ""}
      ${o.sql ? `<details class="sql" data-name="${esc(name)}"><summary>Original T-SQL</summary><pre><code></code></pre></details>` : ""}
    </article>`;
  }

  // T-SQL is escaped and linked only when its <details> is opened (it is large).
  let nameRegex;
  function linkedSql(sql) {
    if (!nameRegex) {
      const names = sortNames(Object.keys(OBJECTS)).sort((a, b) => b.length - a.length)
        .map(n => n.replace(/[.*+?^${}()|[\]\\-]/g, "\\$&"));
      nameRegex = new RegExp(`(?<![\\w@#-])(${names.join("|")})(?![\\w-])`, "g");
    }
    return esc(sql).replace(nameRegex, n => `<a href="${href(n)}">${n}</a>`);
  }
  document.addEventListener("toggle", e => {
    const d = e.target;
    if (d.matches && d.matches("details.sql") && d.open && !d.dataset.filled) {
      d.querySelector("code").innerHTML = linkedSql(OBJECTS[d.dataset.name].sql);
      d.dataset.filled = "1";
    }
  }, true);

  // ---- Pages -----------------------------------------------------------------------

  // ?mode=full in the address opens a shared link in that mode; otherwise the last choice is kept
  const MODES = ["overview", "full"];
  const urlMode = new URLSearchParams(location.search).get("mode");
  let mode = MODES.includes(urlMode) ? urlMode : storage.get("smsdb.mode", "overview");

  // Overview: one diagram of all the objects (or a plain list, for the "All objects" pages).
  // Full: their cards, grouped by type.
  function objectSections(byType, related, asList) {
    if (mode !== "full" && !asList) return diagram(byType, related);
    let html = "";
    TYPES.forEach(t => {
      const names = byType[t.key];
      if (!names || !names.length) return;
      html += `<h2>${t.label} <span class="muted">(${names.length})</span></h2>`;
      html += mode === "full" ? names.map(objectCard).join("") : `<div class="rows">${names.map(overviewRow).join("")}</div>`;
      if (t.key === "table" && related && related.length) {
        html += `<h3>Related tables from other categories</h3>${chips(related)}`;
      }
    });
    if (related && related.length && !(byType.table || []).length) {
      html = `<h2>Related tables</h2>${related.map(objectCard).join("")}` + html;
    }
    return html;
  }

  const countLabel = (t, n) => `${n} ${n === 1 ? t.one : t.label.toLowerCase()}`;
  const countBadges = byType => TYPES.filter(t => byType[t.key].length)
    .map(t => badge(t.key, countLabel(t, byType[t.key].length))).join("");

  function homePage() {
    const groups = CATALOG.groups.map(g => {
      const cards = CATALOG.categories.filter(c => c.group === g.id).map(c => `
        <a class="card" href="#/c/${c.id}">
          <div class="title">${esc(c.title)}</div>
          <div class="desc">${esc(c.description)}</div>
          <div class="stats">${countBadges(RESOLVED[c.id])}</div>
        </a>`).join("");
      return `<h2>${esc(g.title)}</h2><div class="cards">${cards}</div>`;
    }).join("");
    const warnings = [
      UNKNOWN.length && `<div class="notice"><strong>In catalog.js but not in the database:</strong> ${UNKNOWN.map(esc).join(", ")}</div>`,
      UNCATEGORISED.length && `<div class="notice"><strong>Not in any category yet:</strong> ${chips(UNCATEGORISED)}</div>`,
    ].filter(Boolean).join("");
    return `<h1>SMS database</h1>
      <p class="lead">Every table, view, function, stored procedure and trigger of the SMS SQL Server database, grouped by business area.
      An object can belong to several categories. <strong>Overview</strong> shows names, the essential columns and what each object does;
      <strong>Full</strong> shows every column, parameter, dependency and the original T-SQL. Every name is a link.</p>      ${warnings}${groups}`;
  }

  function categoryPage(id) {
    const cat = CATALOG.categories.find(c => c.id === id);
    if (!cat) return notFound();
    const group = CATALOG.groups.find(g => g.id === cat.group);
    return `<p class="muted">${esc(group ? group.title : "")}</p><h1>${esc(cat.title)}</h1>
      <p class="lead">${esc(cat.description)}</p><div class="stats">${countBadges(RESOLVED[id])}</div>
      ${objectSections(RESOLVED[id], RESOLVED[id].related)}`;
  }

  function typePage(type) {
    if (!TYPE_LABEL[type]) return notFound();
    const names = sortNames(Object.keys(OBJECTS).filter(n => OBJECTS[n].type === type));
    return `<h1>${TYPE_LABEL[type]}</h1><p class="lead">All ${names.length} ${TYPE_LABEL[type].toLowerCase()}.</p>
      ${objectSections({ [type]: names }, null, true)}`;
  }

  function objectPage(name) {
    if (!OBJECTS[name]) return notFound();
    return objectCard(name);
  }

  function searchPage(query) {
    const q = query.trim().toLowerCase();
    const hits = sortNames(Object.keys(OBJECTS).filter(n => {
      const o = OBJECTS[n];
      return n.toLowerCase().includes(q) || note(o).toLowerCase().includes(q) ||
        (o.columns || []).some(c => c.n.toLowerCase().includes(q)) || (o.params || []).some(p => p.n.toLowerCase().includes(q));
    }));
    const byType = {};
    TYPES.forEach(t => { byType[t.key] = hits.filter(n => OBJECTS[n].type === t.key); });
    return `<h1>Search: “${esc(query)}”</h1><p class="lead">${hits.length} objects match the name, a note, a column or a parameter.</p>
      ${objectSections(byType)}`;
  }

  const notFound = () => `<h1>Not found</h1><p><a href="#/">Back to the overview</a></p>`;

  // ---- Shell -----------------------------------------------------------------------

  function sidebar() {
    const groups = CATALOG.groups.map(g => `<div class="group">${esc(g.title)}</div>` +
      CATALOG.categories.filter(c => c.group === g.id).map(c => {
        const total = TYPES.reduce((n, t) => n + RESOLVED[c.id][t.key].length, 0);
        return `<a href="#/c/${c.id}" data-route="c/${c.id}"><span>${esc(c.title)}</span><span class="n">${total}</span></a>`;
      }).join("")).join("");
    const types = TYPES.map(t => `<a href="#/t/${t.key}" data-route="t/${t.key}"><span>${t.label}</span><span class="n">${SCHEMA.counts[t.key] || 0}</span></a>`).join("");
    return `<a href="#/" data-route=""><span>Overview</span></a>${groups}<div class="group">All objects</div>${types}`;
  }

  const content = document.getElementById("content");
  const search = document.getElementById("search");

  // keepY: scroll position to restore (switching mode keeps the place); otherwise start at the top
  function route(keepY) {
    const path = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
    const [kind, ...rest] = path.split("/");
    // #/c/<category>/<object> opens a category at one of its objects
    const focus = kind === "c" && rest.length > 1 ? rest.slice(1).join("/") : "";
    const arg = focus ? rest[0] : rest.join("/");
    const pages = { c: categoryPage, t: typePage, o: objectPage, s: searchPage };
    content.innerHTML = pages[kind] ? pages[kind](arg) : homePage();
    if (kind !== "s") search.value = "";
    document.querySelectorAll("#sidebar a").forEach(a => a.classList.toggle("active", a.dataset.route === (kind ? `${kind}/${arg}` : "")));
    requestAnimationFrame(() => {
      drawDiagrams();
      const target = focus && (document.getElementById("obj-" + focus) ||
        content.querySelector(`.node[data-name="${CSS.escape(focus)}"]`) ||
        content.querySelector(`a.chip[href="${CSS.escape(href(focus))}"]`)); // a related table shown as a chip
      if (target) {
        target.scrollIntoView({ block: "center" });
        target.classList.add("target");
      } else {
        window.scrollTo(0, typeof keepY === "number" ? keepY : 0);
      }
    });
  }

  function setMode(next) {
    mode = next;
    storage.set("smsdb.mode", mode);
    document.querySelectorAll(".mode button").forEach(b => b.classList.toggle("active", b.dataset.mode === mode));
    route(window.scrollY);
  }

  document.getElementById("sidebar").innerHTML = sidebar();
  document.getElementById("counts").textContent = TYPES.map(t => `${SCHEMA.counts[t.key] || 0} ${t.label.toLowerCase()}`).join(" · ");
  document.querySelectorAll(".mode button").forEach(b => b.addEventListener("click", () => setMode(b.dataset.mode)));
  let searchTimer;
  search.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const q = search.value.trim();
      location.hash = q ? "#/s/" + encodeURIComponent(q) : "#/";
    }, 200);
  });
  window.addEventListener("hashchange", route);
  setMode(mode);
})();
