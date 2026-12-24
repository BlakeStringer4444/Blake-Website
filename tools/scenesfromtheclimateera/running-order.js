/* ── SCENES FROM THE CLIMATE ERA · RUNNING ORDER ──────────────────────────
   David Finnigan's note (script p.10) invites each production to re-order,
   add and cut scenes. This builds that re-ordered script from script.pdf in
   the browser: drag scenes between "In the show" and "Not in the show", see
   the estimated running time, save the order, read it, download it as a PDF.

   Page numbers here are the script's PRINTED page numbers (what's on the
   page), which are the PDF page number minus 2: printed p.11 = PDF page 13.
   Every scene starts at the top of a page, so scenes move as whole pages.

   Running time: word counts, scaled so the Belvoir order (every non-bonus
   scene) = 80 minutes, which is David's hard limit. Words were counted from
   the PDF's text with speaker letters (A, B, C…) and page numbers removed.

   Saving: the order is stored in the same Cloudflare Worker as the to-do list
   (workers/sftce-todo-worker.js, route /order), so it's the same on every
   device and is what everyone sees when they open the script. Editing is
   locked behind a passcode. The page only checks a hash of it to unlock the
   controls; the Worker checks the passcode itself before it will save, so
   the order can't be overwritten from outside the page either.
   ───────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';

  var SCENES = [
    { id: "a-difficult-conversation", title: "A difficult conversation", from: 11, to: 12, words: 446 },
    { id: "beginners-guide", title: "Beginner’s guide", from: 13, to: 14, words: 462 },
    { id: "scientists-discuss-a-climate-model", title: "Scientists discuss a climate model", from: 15, to: 16, words: 528 },
    { id: "bushfires-93", title: "Bushfires ‘93", from: 17, to: 17, words: 328 },
    { id: "three-field-recordings", title: "Three field recordings", from: 18, to: 18, words: 137 },
    { id: "kyoto-protocols", title: "Kyoto protocols", from: 19, to: 20, words: 437 },
    { id: "the-last-plane-flight-you-ever-took", title: "The last plane flight you ever took", from: 21, to: 21, words: 317 },
    { id: "a-vigil", title: "A vigil", from: 22, to: 23, words: 381 },
    { id: "post-show-discussion", title: "Post-show discussion", from: 24, to: 24, words: 193 },
    { id: "focus-group", title: "Focus group", from: 25, to: 27, words: 993 },
    { id: "climate-therapy", title: "Climate therapy", from: 28, to: 28, words: 366 },
    { id: "new-reef", title: "New reef", from: 29, to: 30, words: 622 },
    { id: "budj-bim", title: "Budj Bim", from: 31, to: 31, words: 234 },
    { id: "a-nightclub", title: "A nightclub", from: 32, to: 33, words: 413 },
    { id: "nub-par-waves-on-sand", title: "Nub par: waves on sand", from: 34, to: 37, words: 1147 },
    { id: "banks-and-net-zero", title: "Banks and net zero", from: 38, to: 39, words: 361 },
    { id: "x-shredder-mouse", title: "X-shredder mouse", from: 40, to: 41, words: 561 },
    { id: "rice-fields", title: "Rice fields", from: 42, to: 42, words: 37 },
    { id: "pipeline-attacks", title: "Pipeline attacks", from: 43, to: 44, words: 341 },
    { id: "backtail-was-heavy", title: "Backtail was heavy", from: 45, to: 45, words: 181 },
    { id: "hope-is-the-enemy", title: "Hope is the enemy", from: 46, to: 47, words: 670 },
    { id: "evac-bingo", title: "Evac Bingo", from: 48, to: 53, words: 2213 },
    { id: "snapshots", title: "Snapshots", from: 54, to: 55, words: 630 },
    { id: "post-everything", title: "Post-everything", from: 56, to: 56, words: 160 },
    { id: "living-through-extinction", title: "Living through extinction", from: 58, to: 58, words: 260, bonus: true },
    { id: "getting-home-safely", title: "Getting home safely", from: 59, to: 59, words: 269, bonus: true },
    { id: "interludes", title: "Interludes", from: 60, to: 60, words: 295, bonus: true },
    { id: "the-end-of-earth-science", title: "The end of earth science", from: 61, to: 62, words: 547, bonus: true },
    { id: "shooting-a-wolf", title: "Shooting a wolf", from: 63, to: 63, words: 287, bonus: true },
    { id: "fossil-fuel-paramilitaries", title: "Fossil fuel paramilitaries", from: 64, to: 64, words: 364, bonus: true },
    { id: "first-fire", title: "First fire", from: 65, to: 65, words: 374, bonus: true },
    { id: "shark-fin", title: "Shark fin", from: 66, to: 66, words: 323, bonus: true },
    { id: "tearing-up-dams", title: "Tearing up dams", from: 67, to: 67, words: 361, bonus: true },
    { id: "antarctic-seawalls", title: "Antarctic seawalls", from: 68, to: 69, words: 562, bonus: true },
    { id: "radiant-bucks", title: "Radiant bucks", from: 70, to: 70, words: 154, bonus: true },
    { id: "hair-tournament", title: "Hair tournament", from: 71, to: 71, words: 220, bonus: true }
  ];
  var BYID = {};
  SCENES.forEach(function (s) { BYID[s.id] = s; });
  var BELVOIR = SCENES.filter(function (s) { return !s.bonus; }).map(function (s) { return s.id; });
  var BELVOIR_WORDS = BELVOIR.reduce(function (n, id) { return n + BYID[id].words; }, 0);
  var LIMIT_MIN = 80;
  var MIN_PER_WORD = LIMIT_MIN / BELVOIR_WORDS;   /* Belvoir order = 80 min */

  /* PDF pages (1-based) kept around the scenes in a built script. */
  var FRONT_PAGES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];   /* cover … title page */
  var CONTENTS_PAGE = 11;                              /* replaced by a new one */
  /* PDF page 12 (printed p.10), David's note that this is the Belvoir order,
     is left out of a re-ordered script: it no longer is. */
  var LEAD = FRONT_PAGES.length + 1;                   /* pages before the first scene */
  var BACK_PAGES = [74, 75];                           /* back cover */
  var BONUS_PAGE = 59;                                 /* "BONUS SCENES!" divider (printed p.57) */
  var DIRECTOR_CREDIT = 'director Blake Stringer of Malvern Theatre Company';
  var PDF_OFFSET = 2;                                  /* printed + 2 = PDF page */

  var API = 'https://sftce-todo.blakestringer.workers.dev/order';
  var PASS_HASH = '86270c3fce7ef292fb48bc8c6b9363c7d8c87ccea3c4b58fb7b7fe730bdb787d';
  var LS_SAVED  = 'sftce-order-saved-v1';     /* last saved order (offline copy) */
  var LS_DRAFT  = 'sftce-order-draft-v1';     /* unsaved edits on this device   */
  var LS_PASS   = 'sftce-order-pass-v1';      /* unlocked on this device        */

  var PDFLIB_URL   = 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js';
  var SORTABLE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.2/Sortable.min.js';

  var esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); };
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { return null; }
  }
  function clean(list) {
    var seen = {};
    return (Array.isArray(list) ? list : []).filter(function (id) {
      if (!BYID[id] || seen[id]) return false;
      seen[id] = 1; return true;
    });
  }
  function same(a, b) { return a.length === b.length && a.every(function (x, i) { return x === b[i]; }); }
  function pages(s) { return s.to - s.from + 1; }
  function mins(words) { return words * MIN_PER_WORD; }
  function fmtMin(m) { return m < 1 ? '<1' : (Math.round(m * 10) / 10).toFixed(m < 10 ? 1 : 0); }

  /* ── state ── */
  var saved = null;        /* { order: [...], savedAt: ISO } — the production's order */
  var order = BELVOIR.slice();   /* what's in the builder right now */
  var passcode = ls(LS_PASS);    /* set while unlocked on this device */
  var version = 'order';         /* Script tab: 'order' (running order) or 'original' */
  var built = { key: null, bytes: null, url: null };
  var sortables = [];

  (function loadLocal() {
    try { saved = JSON.parse(ls(LS_SAVED) || 'null'); } catch (e) { saved = null; }
    if (saved) saved.order = clean(saved.order);
    var draft = null;
    try { draft = JSON.parse(ls(LS_DRAFT) || 'null'); } catch (e) {}
    draft = passcode ? clean(draft) : [];
    order = draft.length ? draft : (saved ? saved.order.slice() : BELVOIR.slice());
  })();

  function hasRunningOrder() { return !!(saved && saved.order.length && !same(saved.order, BELVOIR)); }
  function dirty() { return !same(order, saved ? saved.order : BELVOIR); }
  function unlocked() { return !!passcode; }

  /* ── remote ── */
  var remoteLoaded = null;
  function pullSaved() {
    if (remoteLoaded) return remoteLoaded;
    remoteLoaded = fetch(API, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        /* The old Worker answers any path with the to-do list (an array), so
           only an object with an order array counts as a saved order. */
        if (!d || Array.isArray(d) || !Array.isArray(d.order)) return;
        var hadDraft = dirty();
        saved = { order: clean(d.order), savedAt: d.savedAt || null };
        ls(LS_SAVED, JSON.stringify(saved));
        if (!hadDraft) order = saved.order.slice();
      })
      .catch(function () { /* offline or not set up: keep the local copy */ });
    return remoteLoaded;
  }

  function pushSaved() {
    var body = { order: order.slice(), savedAt: new Date().toISOString() };
    return fetch(API, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'X-Passcode': passcode || '' },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (r.status === 401 || r.status === 403) { var e = new Error('passcode'); e.code = 'pass'; throw e; }
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return body;
    });
  }

  /* ── libraries, loaded on first use ── */
  var scriptsLoading = {};
  function loadScript(url, globalName) {
    if (window[globalName]) return Promise.resolve(window[globalName]);
    if (!scriptsLoading[url]) scriptsLoading[url] = new Promise(function (res, rej) {
      var el = document.createElement('script');
      el.src = url; el.async = true;
      el.onload = function () { window[globalName] ? res(window[globalName]) : rej(new Error('no ' + globalName)); };
      el.onerror = function () { delete scriptsLoading[url]; rej(new Error('load ' + url)); };
      document.head.appendChild(el);
    });
    return scriptsLoading[url];
  }

  /* ── building the PDF ── */
  var srcBytes = null;
  function getSource() {
    if (srcBytes) return Promise.resolve(srcBytes);
    return fetch(SCRIPT_PDF).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.arrayBuffer();
    }).then(function (b) { srcBytes = b; return b; });
  }

  function buildPdf(list) {
    var key = list.join(',');
    if (built.key === key && built.bytes) return Promise.resolve(built);
    return Promise.all([loadScript(PDFLIB_URL, 'PDFLib'), getSource()]).then(function (r) {
      var L = r[0], bytes = r[1];
      return L.PDFDocument.load(bytes).then(function (src) {
        return L.PDFDocument.create().then(function (out) {
          return Promise.all([out.embedFont(L.StandardFonts.Courier), out.embedFont(L.StandardFonts.TimesRomanBold),
                              out.embedFont(L.StandardFonts.CourierOblique)]).then(function (f) {
            var mono = f[0], serif = f[1], monoIt = f[2];
            var grey = L.rgb(0.42, 0.42, 0.42);

            /* Which source page goes where, in order. 0 = the new contents page. */
            var plan = FRONT_PAGES.slice(), entries = [];
            plan.push(0);
            list.forEach(function (id) {
              var s = BYID[id];
              entries.push({ s: s, printed: plan.length + 1 - PDF_OFFSET });
              for (var p = s.from; p <= s.to; p++) plan.push(p + PDF_OFFSET);
            });
            /* Every scene not chosen follows, in the script's own order, behind
               the original "BONUS SCENES!" page with a note added to it. */
            var unused = SCENES.filter(function (s) { return list.indexOf(s.id) === -1; });
            var bonusPos = 0;
            if (unused.length) {
              plan.push(BONUS_PAGE + 0); bonusPos = plan.length;
              entries.push({ heading: 'BONUS SCENES!', printed: bonusPos - PDF_OFFSET });
              unused.forEach(function (s) {
                entries.push({ s: s, printed: plan.length + 1 - PDF_OFFSET });
                for (var p = s.from; p <= s.to; p++) plan.push(p + PDF_OFFSET);
              });
            }
            var lastScenePos = plan.length;
            BACK_PAGES.forEach(function (p) { plan.push(p); });

            var wanted = plan.filter(function (p) { return p > 0; }).map(function (p) { return p - 1; });
            return out.copyPages(src, wanted).then(function (copied) {
              var ci = 0;
              plan.forEach(function (p, i) {
                if (p === 0) { drawContents(out, L, mono, serif, grey, entries, i + 1 - PDF_OFFSET); return; }
                var page = out.addPage(copied[ci++]);
                if (i + 1 === bonusPos) drawBonusNote(page, monoIt, L);
                /* Renumber scene pages to follow on from each other: cover the
                   old number with white and print the new one in its place. */
                var pos = i + 1;
                if (pos > LEAD && pos <= lastScenePos) {
                  var n = String(pos - PDF_OFFSET);
                  page.drawRectangle({ x: 268, y: 10, width: 60, height: 22, color: L.rgb(1, 1, 1) });
                  var w = mono.widthOfTextAtSize(n, 8);
                  page.drawText(n, { x: 297.6 - w / 2, y: 18.6, size: 8, font: mono, color: grey });
                }
              });
              out.setTitle('Scenes from the Climate Era — running order');
              out.setAuthor('David Finnigan');
              return out.save();
            });
          });
        });
      });
    }).then(function (pdfBytes) {
      if (built.url) URL.revokeObjectURL(built.url);
      built = { key: key, bytes: pdfBytes, url: URL.createObjectURL(new Blob([pdfBytes], { type: 'application/pdf' })) };
      return built;
    });
  }

  function centred(page, text, font, size, y, color, W) {
    page.drawText(text, { x: (W - font.widthOfTextAtSize(text, size)) / 2, y: y, size: size, font: font, color: color });
  }
  /* Break text into lines no wider than maxW at this size. */
  function wrapText(text, font, size, maxW) {
    var lines = [], line = '';
    text.split(' ').forEach(function (w) {
      var trial = line ? line + ' ' + w : w;
      if (font.widthOfTextAtSize(trial, size) > maxW && line) { lines.push(line); line = w; }
      else line = trial;
    });
    if (line) lines.push(line);
    return lines;
  }

  /* The note added under the original "BONUS SCENES!" page's own line. */
  function drawBonusNote(page, font, L) {
    var W = 595.276, size = 9.5;
    var lines = wrapText('Scenes not chosen for this production by ' + DIRECTOR_CREDIT + '.', font, size, 420);
    lines.forEach(function (ln, k) { centred(page, ln, font, size, 345 - k * 14, L.rgb(0.25, 0.25, 0.25), W); });
  }

  function drawContents(out, L, mono, serif, grey, entries, printedNo) {
    var page = out.addPage([595.276, 841.89]);
    var W = 595.276, ink = L.rgb(0.1, 0.1, 0.1);
    var head = 'SCENES FROM THE CLIMATE ERA';
    var hs = 6.5, hw = mono.widthOfTextAtSize(head, hs) + (head.length - 1) * 2.2;
    var x = (W - hw) / 2;
    for (var i = 0; i < head.length; i++) {
      page.drawText(head[i], { x: x, y: 803, size: hs, font: mono, color: grey });
      x += mono.widthOfTextAtSize(head[i], hs) + 2.2;
    }
    centred(page, 'Contents', serif, 24, 740, ink, W);
    var sub = wrapText('This production\u2019s running order, selected by ' + DIRECTOR_CREDIT + '.', mono, 8.5, 440);
    sub.forEach(function (ln, k) { centred(page, ln, mono, 8.5, 718 - k * 12, grey, W); });

    /* Two columns, filled top to bottom: the running order, then (if any)
       the unchosen scenes under their own heading, as the original contents
       page does with its bonus scenes. */
    var top = 690 - (sub.length - 1) * 12, bottom = 50;
    var perCol = Math.ceil(entries.length / 2);
    var rowH = Math.min(26, (top - bottom) / Math.max(perCol, 1));
    var colX = [62, 316], size = 9.5;
    entries.forEach(function (e, k) {
      var col = Math.floor(k / perCol), row = k % perCol;
      var y = top - row * rowH, cx = colX[col];
      if (e.heading) {
        /* letter-spaced, like the original contents page's BONUS SCENES! */
        var hx = cx + 28;
        page.drawText(String(e.printed), { x: cx, y: y, size: size, font: mono, color: ink });
        for (var c = 0; c < e.heading.length; c++) {
          page.drawText(e.heading[c], { x: hx, y: y, size: size, font: mono, color: ink });
          hx += mono.widthOfTextAtSize(e.heading[c], size) + 1.6;
        }
        return;
      }
      page.drawText(String(e.printed), { x: cx, y: y, size: size, font: mono, color: ink });
      wrapText(e.s.title, mono, size, 216).forEach(function (ln, k2) {
        page.drawText(ln, { x: cx + 28, y: y - k2 * 11, size: size, font: mono, color: ink });
      });
    });
    var n = String(printedNo), nw = mono.widthOfTextAtSize(n, 8);
    page.drawText(n, { x: 297.6 - nw / 2, y: 18.6, size: 8, font: mono, color: grey });
  }

  /* ── the viewer ── */
  function viewer() { return pdfViewersLoaded.pdf || null; }
  function showVersion(v, startPage) {
    version = v;
    var dl = document.getElementById('pdf-download');
    var verEl = document.getElementById('so-version');
    verEl.hidden = !hasRunningOrder();
    verEl.querySelectorAll('.so-ver').forEach(function (b) {
      var on = b.getAttribute('data-ver') === v;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on));
    });
    if (v === 'original' || !hasRunningOrder()) {
      dl.href = SCRIPT_PDF;
      dl.setAttribute('download', 'Scenes From the Climate Era - David Finnigan.pdf');
      var vw = viewer();
      if (!vw) loadPDF('pdf', SCRIPT_PDF, { startPage: startPage });
      else if (vw.current !== 'original') vw.open(SCRIPT_PDF, startPage);
      else if (startPage) vw.goTo(startPage);
      if (viewer()) viewer().current = 'original';
      return Promise.resolve();
    }
    var wrap = document.getElementById('pdf-canvas-wrap');
    if (!viewer()) wrap.innerHTML = '<div class="sched-loading">Building the running order…</div>';
    return buildPdf(saved.order).then(function (b) {
      if (version !== 'order') return;
      dl.href = b.url;
      dl.setAttribute('download', 'Scenes From the Climate Era - Running Order.pdf');
      var vw = viewer();
      var key = 'order:' + b.key;
      if (!vw) { loadPDF('pdf', { data: b.bytes.slice() }, { startPage: startPage }); viewer().current = key; return; }
      if (vw.current !== key) { vw.open({ data: b.bytes.slice() }, startPage); vw.current = key; }
      else if (startPage) vw.goTo(startPage);
    }).catch(function () {
      wrap.innerHTML = '<div class="sched-loading">Couldn\u2019t build the running order — showing the original.</div>';
      version = 'original';
      return showVersion('original');
    });
  }

  /* ── tabs ── */
  var tabRead, tabOrder, pane, pdfBody, pdfNav;
  function setTab(t) {
    var order_ = t === 'order';
    tabRead.classList.toggle('on', !order_); tabRead.setAttribute('aria-selected', String(!order_));
    tabOrder.classList.toggle('on', order_); tabOrder.setAttribute('aria-selected', String(order_));
    pane.hidden = !order_;
    pdfBody.hidden = order_;
    pdfNav.classList.toggle('so-hide', order_);
    document.getElementById('so-version').style.display = order_ ? 'none' : '';
    if (order_) renderPane();
  }

  /* ── the builder pane ── */
  function totals(list) {
    var w = 0, p = 0;
    list.forEach(function (id) { w += BYID[id].words; p += pages(BYID[id]); });
    return { words: w, pages: p, mins: mins(w) };
  }

  function card(id, i, inShow) {
    var s = BYID[id];
    return '<li class="so-card' + (s.bonus ? ' bonus' : '') + '" data-id="' + id + '">' +
      '<button class="so-grip" type="button" aria-label="Move ' + esc(s.title) + ' — drag, or use the arrow keys" title="Drag to move">' +
        '<svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">' +
        '<circle cx="9" cy="6" r="1.8"/><circle cx="9" cy="12" r="1.8"/><circle cx="9" cy="18" r="1.8"/>' +
        '<circle cx="15" cy="6" r="1.8"/><circle cx="15" cy="12" r="1.8"/><circle cx="15" cy="18" r="1.8"/></svg></button>' +
      (inShow ? '<span class="so-num">' + (i + 1) + '</span>' : '') +
      '<div class="so-main">' +
        '<button class="so-title" type="button" data-act="read" title="Read this scene">' + esc(s.title) + '</button>' +
        (s.bonus ? '<span class="so-tag">Bonus</span>' : '') +
        '<div class="so-meta">p.' + s.from + (s.to > s.from ? '\u2013' + s.to : '') + ' \u00b7 ' + pages(s) + (pages(s) === 1 ? ' page' : ' pages') +
          ' \u00b7 ' + (mins(s.words) < 1 ? 'under 1 min' : '\u2248' + fmtMin(mins(s.words)) + ' min') + '</div>' +
      '</div>' +
      '<button class="so-move" type="button" data-act="' + (inShow ? 'out' : 'in') + '" aria-label="' +
        (inShow ? 'Take ' + esc(s.title) + ' out of the show' : 'Add ' + esc(s.title) + ' to the end of the show') + '" title="' +
        (inShow ? 'Take out' : 'Add to the end') + '">' + (inShow ? '\u00d7' : '+') + '</button>' +
    '</li>';
  }

  function headHtml() {
    var t = totals(order), over = t.mins > LIMIT_MIN + 0.05;
    var pct = Math.min(100, t.mins / 100 * 100), mark = LIMIT_MIN;
    return '<div class="so-head">' +
      '<div class="so-time' + (over ? ' over' : '') + '">\u2248' + Math.round(t.mins) + '<small>min</small></div>' +
      '<div class="so-meter-wrap">' +
        '<div class="so-meter" role="img" aria-label="About ' + Math.round(t.mins) + ' minutes of an 80 minute limit"><i style="width:' + pct + '%"></i><b style="left:' + mark + '%"></b></div>' +
        '<div class="so-sub">' + (over
          ? '<strong>' + Math.round(t.mins - LIMIT_MIN) + ' min over</strong> David\u2019s 80-minute limit. '
          : '<strong>' + Math.max(0, Math.round(LIMIT_MIN - t.mins)) + ' min under</strong> David\u2019s 80-minute limit. ') +
          order.length + ' scenes \u00b7 ' + t.pages + ' pages</div>' +
      '</div></div>';
  }

  function statusText() {
    if (!unlocked()) return { t: 'Locked \u2014 view only', c: '' };
    if (dirty()) return { t: 'Unsaved changes', c: 'dirty' };
    if (saved && saved.savedAt) {
      var d = new Date(saved.savedAt);
      return { t: 'Saved ' + d.toLocaleDateString('en-AU', { day: 'numeric', month: 'short' }) + ', ' +
        d.toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' }), c: '' };
    }
    return { t: hasRunningOrder() ? 'Saved' : 'Belvoir order', c: '' };
  }

  var lockFormOpen = false;
  function barHtml() {
    var st = statusText();
    var lock = unlocked()
      ? '<button class="so-btn" type="button" data-act="lock" title="Lock editing on this device">\ud83d\udd13 Lock</button>'
      : (lockFormOpen
        ? '<form class="so-lockform" id="so-lockform"><input id="so-pass" type="password" inputmode="numeric" autocomplete="off" maxlength="12" placeholder="\u2022\u2022\u2022\u2022\u2022\u2022" aria-label="Passcode">' +
          '<button class="so-btn primary" type="submit">Unlock</button><button class="so-btn" type="button" data-act="cancel-lock">Cancel</button></form>'
        : '<button class="so-btn" type="button" data-act="unlock">\ud83d\udd12 Unlock to edit</button>');
    var edit = unlocked()
      ? '<button class="so-btn primary" type="button" data-act="save"' + (dirty() ? '' : ' disabled') + '>Save</button>' +
        '<button class="so-btn" type="button" data-act="revert"' + (dirty() ? '' : ' disabled') + ' title="Undo changes since the last save">Undo changes</button>'
      : '';
    return '<div class="so-bar">' + lock + edit +
      '<button class="so-btn" type="button" data-act="view"' + (order.length ? '' : ' disabled') + '>Read this order</button>' +
      '<button class="so-btn" type="button" data-act="pdf"' + (order.length ? '' : ' disabled') + '>Save as PDF</button>' +
      '<span class="so-status ' + st.c + '" id="so-status" role="status">' + esc(st.t) + '</span></div>';
  }

  function renderPane() {
    var out = SCENES.filter(function (s) { return order.indexOf(s.id) === -1; }).map(function (s) { return s.id; });
    var tOut = totals(out);
    pane.classList.toggle('so-locked', !unlocked());
    pane.innerHTML = headHtml() + barHtml() +
      '<div class="so-cols">' +
        '<div class="so-col"><h3><span>In the show</span><span>' + order.length + '</span></h3>' +
          '<ol class="so-list" id="so-in">' + (order.length ? order.map(function (id, i) { return card(id, i, true); }).join('')
            : '<li class="so-empty">Drag scenes here</li>') + '</ol></div>' +
        '<div class="so-col"><h3><span>Not in the show</span><span>' + out.length + ' \u00b7 \u2248' + Math.round(tOut.mins) + ' min</span></h3>' +
          '<ul class="so-list" id="so-out">' + (out.length ? out.map(function (id, i) { return card(id, i, false); }).join('')
            : '<li class="so-empty">Every scene is in</li>') + '</ul></div>' +
      '</div>' +
      '<p class="so-note">' + (unlocked()
        ? 'Drag scenes by their handle to re-order them, or between the two lists to add and cut. On a phone, + adds a scene to the end, then drag it up. Tap a title to read that scene. Save makes this the running order everyone sees when they open the script.'
        : 'This is the running order the Script tab shows. Tap a title to read that scene.') +
      ' The running time is estimated from word counts, scaled so the Belvoir order (every scene except the bonus ones, ' +
      BELVOIR_WORDS.toLocaleString() + ' words) comes to 80 minutes \u2014 this order is ' + totals(order).words.toLocaleString() + ' words.' +
      ' The PDF keeps the cover, foreword and author\u2019s notes, with a new contents page and the scene pages renumbered; scenes not chosen follow at the back, behind the Bonus Scenes page.</p>';
    if (unlocked()) wireSortable();
    var pass = document.getElementById('so-pass');
    if (pass) setTimeout(function () { pass.focus(); }, 30);
  }

  function readDom() {
    var ids = [];
    pane.querySelectorAll('#so-in .so-card').forEach(function (li) { ids.push(li.getAttribute('data-id')); });
    return ids;
  }
  function changed(newOrder) {
    order = clean(newOrder);
    ls(LS_DRAFT, dirty() ? JSON.stringify(order) : null);
    renderPane();
  }

  function wireSortable() {
    sortables.forEach(function (s) { s.destroy(); }); sortables = [];
    loadScript(SORTABLE_URL, 'Sortable').then(function (Sortable) {
      ['so-in', 'so-out'].forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        sortables.push(Sortable.create(el, {
          group: 'scenes', handle: '.so-grip', draggable: '.so-card', animation: 150,
          /* Pointer-event dragging rather than the browser's native drag and
             drop: the same behaviour with a mouse and a finger, and it can
             scroll the modal while you drag. */
          forceFallback: true, fallbackOnBody: true, fallbackTolerance: 3,
          ghostClass: 'so-ghost', chosenClass: 'so-chosen', scroll: true, bubbleScroll: true,
          onEnd: function () { changed(readDom()); }
        }));
      });
    }).catch(function () { /* no drag without the library; the +/× buttons and arrow keys still work */ });
  }

  function flash(msg, cls) {
    var el = document.getElementById('so-status');
    if (!el) return;
    el.textContent = msg; el.className = 'so-status ' + (cls || '');
  }

  function sha256(text) {
    var data = new TextEncoder().encode(text);
    return crypto.subtle.digest('SHA-256', data).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    });
  }

  function onPaneClick(e) {
    var btn = e.target.closest('[data-act]');
    if (!btn || !pane.contains(btn)) return;
    var act = btn.getAttribute('data-act');
    var li = btn.closest('.so-card'), id = li && li.getAttribute('data-id');
    if (act === 'read') return readScene(id);
    if (act === 'unlock') { lockFormOpen = true; return renderPane(); }
    if (act === 'cancel-lock') { lockFormOpen = false; return renderPane(); }
    if (act === 'lock') {
      /* Unsaved edits stay in this device's draft for next time; the locked
         view shows the saved order. */
      passcode = null; ls(LS_PASS, null); lockFormOpen = false;
      order = saved ? saved.order.slice() : BELVOIR.slice();
      return renderPane();
    }
    if (act === 'view') return viewOrder();
    if (act === 'pdf') return downloadOrder(btn);
    if (!unlocked()) return;
    if (act === 'in')  return changed(order.concat([id]));
    if (act === 'out') return changed(order.filter(function (x) { return x !== id; }));
    if (act === 'revert') { ls(LS_DRAFT, null); return changed(saved ? saved.order.slice() : BELVOIR.slice()); }
    if (act === 'save') return save(btn);
  }

  function onPaneSubmit(e) {
    if (e.target.id !== 'so-lockform') return;
    e.preventDefault();
    var input = document.getElementById('so-pass'), v = (input.value || '').trim();
    sha256(v).then(function (h) {
      if (h === PASS_HASH) {
        passcode = v; ls(LS_PASS, v); lockFormOpen = false;
        var draft = null;
        try { draft = clean(JSON.parse(ls(LS_DRAFT) || 'null')); } catch (x) {}
        if (draft && draft.length) order = draft;
        renderPane();
      } else {
        var f = document.getElementById('so-lockform');
        f.classList.add('bad'); input.value = ''; input.focus();
        flash('Wrong passcode', 'err');
      }
    });
  }

  /* Arrow keys on a grip move that scene up or down within its list. */
  function onPaneKey(e) {
    var grip = e.target.closest && e.target.closest('.so-grip');
    if (!grip || !unlocked() || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
    var li = grip.closest('.so-card'), id = li.getAttribute('data-id');
    var i = order.indexOf(id);
    if (i === -1) return;   /* the "not in" list has no order to keep */
    e.preventDefault();
    var j = i + (e.key === 'ArrowUp' ? -1 : 1);
    if (j < 0 || j >= order.length) return;
    var next = order.slice(); next.splice(i, 1); next.splice(j, 0, id);
    changed(next);
    var g = pane.querySelector('.so-card[data-id="' + id + '"] .so-grip');
    if (g) g.focus();
  }

  function save(btn) {
    btn.disabled = true; flash('Saving\u2026');
    pushSaved().then(function (body) {
      saved = { order: body.order, savedAt: body.savedAt };
      ls(LS_SAVED, JSON.stringify(saved)); ls(LS_DRAFT, null);
      built.key = null;  /* rebuild with the new order next time */
      renderPane(); flash('Saved for everyone');
      showVersion('order');
    }).catch(function (err) {
      btn.disabled = false;
      if (err && err.code === 'pass') {
        passcode = null; ls(LS_PASS, null); renderPane();
        flash('The passcode was refused \u2014 unlock again', 'err');
        return;
      }
      /* Worker not updated yet, or offline: keep it on this device so nothing is lost. */
      saved = { order: order.slice(), savedAt: new Date().toISOString(), local: true };
      ls(LS_SAVED, JSON.stringify(saved)); ls(LS_DRAFT, null);
      renderPane(); flash('Saved on this device only \u2014 couldn\u2019t reach the online save', 'err');
    });
  }

  function viewOrder() {
    var useSaved = !dirty();
    if (!useSaved) {
      /* Preview the unsaved order without saving it. */
      return buildPdf(order).then(function (b) {
        setTab('read');
        var vw = viewer() || loadPDF('pdf', { data: b.bytes.slice() });
        if (vw.current !== 'draft:' + b.key) vw.open({ data: b.bytes.slice() });
        vw.current = 'draft:' + b.key;
        var dl = document.getElementById('pdf-download');
        dl.href = b.url; dl.setAttribute('download', 'Scenes From the Climate Era - Running Order.pdf');
        var verEl = document.getElementById('so-version');
        verEl.querySelectorAll('.so-ver').forEach(function (x) { x.classList.remove('on'); x.setAttribute('aria-pressed', 'false'); });
      }).catch(function () { flash('Couldn\u2019t build the script', 'err'); });
    }
    setTab('read');
    showVersion(hasRunningOrder() ? 'order' : 'original');
  }

  function downloadOrder(btn) {
    var label = btn.textContent;
    btn.disabled = true; btn.textContent = 'Building\u2026';
    buildPdf(order).then(function (b) {
      var a = document.createElement('a');
      a.href = b.url; a.download = 'Scenes From the Climate Era - Running Order.pdf';
      document.body.appendChild(a); a.click(); a.remove();
    }).catch(function () { flash('Couldn\u2019t build the PDF', 'err'); })
      .then(function () { btn.disabled = false; btn.textContent = label; });
  }

  /* Read one scene: in the running order if it's in the saved one, otherwise
     in the original script. */
  function readScene(id) {
    var s = BYID[id];
    setTab('read');
    if (hasRunningOrder() && !dirty() && saved.order.indexOf(id) !== -1) {
      var pos = LEAD + 1;
      for (var k = 0; k < saved.order.length && saved.order[k] !== id; k++) pos += pages(BYID[saved.order[k]]);
      return showVersion('order', pos);
    }
    showVersion('original', s.from + PDF_OFFSET);
  }

  /* ── entry point: the Script button ── */
  function openScript() {
    setTab('read');
    var vw = viewer();
    if (vw) return;                 /* already showing something; keep the reader's place */
    showVersion(hasRunningOrder() ? 'order' : 'original');
    pullSaved().then(function () {
      if (hasRunningOrder() && version !== 'order') return;
      if (hasRunningOrder()) showVersion('order');
      else if (viewer() && viewer().current !== 'original') showVersion('original');
    });
  }

  function init() {
    tabRead = document.getElementById('so-tab-read');
    tabOrder = document.getElementById('so-tab-order');
    pane = document.getElementById('so-pane');
    pdfBody = document.getElementById('pdf-body');
    pdfNav = document.getElementById('pdf-nav');
    if (!tabRead || !pane) return;
    tabRead.addEventListener('click', function () { setTab('read'); });
    tabOrder.addEventListener('click', function () { setTab('order'); pullSaved().then(function () { if (!pane.hidden) renderPane(); }); });
    document.getElementById('so-version').addEventListener('click', function (e) {
      var b = e.target.closest('.so-ver'); if (!b) return;
      showVersion(b.getAttribute('data-ver'));
    });
    pane.addEventListener('click', onPaneClick);
    pane.addEventListener('submit', onPaneSubmit);
    pane.addEventListener('keydown', onPaneKey);
    pullSaved();
  }
  init();

  window.sceneOrder = { openScript: openScript, _scenes: SCENES, _build: buildPdf };
})();
