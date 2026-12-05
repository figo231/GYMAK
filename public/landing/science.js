(function () {
  "use strict";
  var root = document.getElementById("science");
  if (!root) return;
  var DATA_URL = "/landing/science-data.json";
  var PAGE = 12;
  var FIELDS = [
    ["nutrition", "التغذية والسعرات", "M12 7c-1.5-1.5-5-1.5-6.5 1.5C4 12 6 19 8.5 19c1.2 0 1.8-.6 3.5-.6s2.3.6 3.5.6c2.5 0 4.5-7 3-10.5C17 5.5 13.5 5.5 12 7zM12 7c0-2 1-3.5 3-4"],
    ["weight", "الوزن وفقدان الدهون", "M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 10a4 4 0 0 1 8 0M12 10l2-2.5"],
    ["protein", "البروتين", "M14.5 3.5a5 5 0 0 1 6 6l-4 4-6-6zM10 13l-5 5M5 15l-2 2M9 19l-2 2"],
    ["hydration", "الترطيب", "M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"],
    ["supplements", "المكملات", "M4.5 14.5l10-10a4.2 4.2 0 0 1 6 6l-10 10a4.2 4.2 0 0 1-6-6zM9 9l6 6"],
    ["body", "BMI والصحة العامة", "M3 12h4l2-5 4 10 2-5h6"],
    ["injury", "الإصابات", "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"],
    ["training", "التدريب بالأثقال", "M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"],
    ["cardio", "الكارديو والنشاط", "M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"],
    ["sleep", "النوم", "M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"],
    ["habits", "العادات والسلوك", "M5 13l4 4L19 7"],
    ["ramadan", "رمضان", "M17 4a8 8 0 1 0 3 12 6.5 6.5 0 0 1-3-12zM19.5 4.5v3M18 6h3"]
  ];
  var FMAP = {};
  FIELDS.forEach(function (f) { FMAP[f[0]] = f; });
  var state = { all: [], q: "", field: "all", kind: "all", sort: "new", limit: PAGE, open: {} };
  var els = {
    list: root.querySelector("#sl-list"), q: root.querySelector("#sl-q"), chips: root.querySelector("#sl-chips"),
    kinds: root.querySelector("#sl-kinds"), sort: root.querySelector("#sl-sort"), all: root.querySelector("#sl-all"),
    more: root.querySelector("#sl-more"), status: root.querySelector("#sl-status"), count: root.querySelector("#sl-count"),
    nStudy: root.querySelector("#sl-n-study"), nOfficial: root.querySelector("#sl-n-official"), nFields: root.querySelector("#sl-n-fields")
  };

  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه")
      .replace(/\s+/g, " ").trim();
  }
  function h(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === "text") e.textContent = attrs[k]; else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(c); });
    return e;
  }
  function svg(path) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("width", "22"); s.setAttribute("height", "22");
    s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "1.7");
    s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); s.setAttribute("aria-hidden", "true");
    var p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", path); s.appendChild(p);
    return s;
  }
  function visible() {
    var q = norm(state.q);
    var rows = state.all.filter(function (r) {
      if (state.field !== "all" && r.field !== state.field) return false;
      if (state.kind !== "all" && r.kind !== state.kind) return false;
      return !q || r._idx.indexOf(q) !== -1;
    });
    rows.sort(function (a, b) {
      var ay = a.year == null ? null : a.year, by = b.year == null ? null : b.year;
      if (ay == null && by == null) return a.title < b.title ? -1 : 1;
      if (ay == null) return 1;
      if (by == null) return -1;
      return state.sort === "old" ? ay - by : by - ay;
    });
    return rows;
  }
  function card(r) {
    var f = FMAP[r.field] || ["", r.field, "M5 13l4 4L19 7"];
    var open = !!state.open[r.id];
    var pid = "sl-p-" + r.id;
    var art = h("article", { "class": "sl-card" + (open ? " is-open" : ""), "data-field": r.field, "data-kind": r.kind });
    var top = h("div", { "class": "sl-top" }, [
      h("span", { "class": "sl-ico" }, [svg(f[2])]),
      h("span", { "class": "sl-field", text: f[1] }),
      h("span", { "class": "sl-kind sl-kind-" + r.kind, text: r.kind === "official" ? "إرشاد رسمي" : "دراسة علمية" })
    ]);
    var title = h("h3", { "class": "sl-title", dir: "ltr", lang: "en", text: r.title });
    var meta = h("div", { "class": "sl-meta" }, [
      h("span", { dir: "ltr", lang: "en", text: r.authors }),
      h("span", { "class": "sl-year", text: r.year == null ? "السنة غير مؤكدة" : String(r.year) })
    ]);
    var typ = h("div", { "class": "sl-type", text: r.type });
    var sum = h("p", { "class": "sl-sum", text: r.summary });
    var panel = h("div", { "class": "sl-panel", id: pid }, [
      h("div", { "class": "sl-box" }, [h("b", { text: "ما نستفيده داخل GYMAK" }), h("p", { text: r.used })]),
      r.note ? h("div", { "class": "sl-box sl-warn" }, [h("b", { text: "حدود المصدر" }), h("p", { text: r.note })]) : null,
      h("div", { "class": "sl-src" }, [h("span", { text: "الجهة: " }), h("span", { dir: "ltr", lang: "en", text: r.org + " | " + r.venue })])
    ]);
    if (!open) panel.setAttribute("hidden", "");
    if (!open) sum.classList.add("sl-clamp");
    var tgl = h("button", { type: "button", "class": "sl-toggle", "aria-expanded": open ? "true" : "false", "aria-controls": pid, text: open ? "إخفاء التفاصيل" : "التفاصيل" });
    tgl.addEventListener("click", function () {
      var o = !state.open[r.id]; state.open[r.id] = o;
      art.classList.toggle("is-open", o); tgl.setAttribute("aria-expanded", o ? "true" : "false");
      tgl.textContent = o ? "إخفاء التفاصيل" : "التفاصيل";
      if (o) panel.removeAttribute("hidden"); else panel.setAttribute("hidden", "");
      sum.classList.toggle("sl-clamp", !o);
    });
    var a = h("a", { "class": "sl-read", href: r.url, target: "_blank", rel: "noopener noreferrer", "aria-label": "اقرأ البحث الأصلي: " + r.title + " (يفتح في نافذة جديدة)" , text: "اقرأ البحث الأصلي" });
    var acts = h("div", { "class": "sl-acts" }, [a, tgl]);
    if (r.extra) {
      panel.appendChild(h("a", { "class": "sl-extra", href: r.extra, target: "_blank", rel: "noopener noreferrer", text: "رابط إضافي للتحقق من الرقم" }));
    }
    [top, title, meta, typ, sum, panel, acts].forEach(function (n) { art.appendChild(n); });
    return art;
  }
  function render() {
    var rows = visible();
    var shown = rows.slice(0, state.limit);
    els.list.textContent = "";
    var frag = document.createDocumentFragment();
    shown.forEach(function (r) { frag.appendChild(card(r)); });
    els.list.appendChild(frag);
    if (!rows.length) els.list.appendChild(h("p", { "class": "sl-empty", text: "ما لقيناش مرجع بالاسم ده. جرّب كلمة تانية أو اضغط عرض جميع المراجع." }));
    els.status.textContent = "عدد المراجع المعروضة: " + shown.length + " من " + rows.length + (rows.length !== state.all.length ? " (من إجمالي " + state.all.length + ")" : "");
    var rest = rows.length - shown.length;
    els.more.hidden = rest <= 0;
    els.more.textContent = "عرض " + rest + " مرجع إضافي";
    Array.prototype.forEach.call(els.chips.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-f") === state.field ? "true" : "false");
    });
    Array.prototype.forEach.call(els.kinds.querySelectorAll("button"), function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-k") === state.kind ? "true" : "false");
    });
  }
  function buildChips() {
    var present = {};
    state.all.forEach(function (r) { present[r.field] = (present[r.field] || 0) + 1; });
    var mk = function (key, label, n, ico) {
      var b = h("button", { type: "button", "class": "sl-chip", "data-f": key, "aria-pressed": "false" }, [
        ico ? h("span", { "class": "sl-chip-i" }, [svg(ico)]) : null,
        h("span", { text: label }), h("em", { text: String(n) })
      ]);
      b.addEventListener("click", function () { state.field = key; state.limit = PAGE; render(); });
      return b;
    };
    els.chips.textContent = "";
    els.chips.appendChild(mk("all", "الكل", state.all.length, null));
    FIELDS.forEach(function (f) { if (present[f[0]]) els.chips.appendChild(mk(f[0], f[1], present[f[0]], f[2])); });
    Array.prototype.forEach.call(els.kinds.querySelectorAll("button"), function (b) {
      b.addEventListener("click", function () { state.kind = b.getAttribute("data-k"); state.limit = PAGE; render(); });
    });
    return Object.keys(present).length;
  }
  function init(rows) {
    rows.forEach(function (r) {
      var f = FMAP[r.field];
      r._idx = norm([r.title, r.authors, r.org, r.venue, f ? f[1] : "", r.year == null ? "" : r.year].join(" "));
    });
    state.all = rows;
    var nf = buildChips();
    els.count.textContent = String(rows.length);
    els.nStudy.textContent = String(rows.filter(function (r) { return r.kind === "study"; }).length);
    els.nOfficial.textContent = String(rows.filter(function (r) { return r.kind === "official"; }).length);
    els.nFields.textContent = String(nf);
    render();
  }
  els.q.addEventListener("input", function () { state.q = els.q.value; state.limit = PAGE; render(); });
  els.sort.addEventListener("change", function () { state.sort = els.sort.value; render(); });
  els.more.addEventListener("click", function () { state.limit += PAGE; render(); });
  els.all.addEventListener("click", function () {
    state.q = ""; state.field = "all"; state.kind = "all"; state.limit = 1e9; els.q.value = ""; render();
  });
  var started = false;
  function load() {
    if (started) return; started = true;
    els.status.textContent = "جاري تحميل المراجع...";
    fetch(DATA_URL, { credentials: "same-origin" }).then(function (r) {
      if (!r.ok) throw new Error("http " + r.status); return r.json();
    }).then(init).catch(function () {
      started = false; els.status.textContent = "تعذر تحميل المراجع. حدّث الصفحة وحاول تاني.";
    });
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); load(); }
    }, { rootMargin: "800px 0px" });
    io.observe(root);
  } else { load(); }
  els.q.addEventListener("focus", load);
  window.addEventListener("hashchange", function () { if (location.hash === "#science") load(); });
  if (location.hash === "#science") load();
})();
