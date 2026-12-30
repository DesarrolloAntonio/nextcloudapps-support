/* Apps for Nextcloud site: the demos of the home page, the palettes and the morphing shapes.
 * No dependencies. Without JavaScript every page still shows all its content. */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (selector, from) { return (from || document).querySelector(selector); };
  var $$ = function (selector, from) { return Array.prototype.slice.call((from || document).querySelectorAll(selector)); };

  /* ---------- First screen: one word for each app ---------- */
  var hero = $(".hero");
  if (hero) {
    var words = $$("[data-go]", hero), pause = $("[data-pause]", hero), timer = null, inView = true;
    var show = function (app) {
      hero.dataset.app = app;
      $$(".scene", hero).forEach(function (s) { s.classList.toggle("is-on", s.dataset.app === app); });
      words.forEach(function (w) { w.setAttribute("aria-pressed", String(w.dataset.go === app)); });
    };
    var next = function () {
      if (!inView || document.hidden) return;
      var i = words.findIndex(function (w) { return w.dataset.go === hero.dataset.app; });
      show(words[(i + 1) % words.length].dataset.go);
    };
    var stop = function () { clearInterval(timer); pause.hidden = true; };
    words.forEach(function (w) { w.addEventListener("click", function () { stop(); show(w.dataset.go); }); });
    pause.addEventListener("click", stop);
    // The other three pictures are fetched once the page is in, and only then do they take turns.
    window.addEventListener("load", function () {
      var later = $$(".scene img", hero);
      later.forEach(function (img) { img.loading = "eager"; });
      Promise.all(later.map(function (img) { return img.decode ? img.decode().catch(function () {}) : null; })).then(function () {
        if (reduce) return;
        pause.hidden = false;
        timer = setInterval(next, 3600);
      });
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { inView = e[0].isIntersecting; }, { threshold: 0.3 }).observe(hero);
    }
  }

  /* ---------- Deck: cards that move with the mouse, a finger or the arrow keys ---------- */
  var board = $("[data-board]");
  if (board) {
    var lists = $$(".list", board), status = $("[data-board-status]");
    var count = function () { lists.forEach(function (l) { $("header b", l).textContent = $$(".card", l).length; }); };
    var tell = function (card) { status.textContent = $("h3", card).textContent + ", " + card.closest(".list").getAttribute("aria-label"); };
    var settle = function (card, from) {
      if (reduce || !card.animate) return;
      var to = card.getBoundingClientRect();
      card.animate([{ transform: "translate(" + (from.left - to.left) + "px," + (from.top - to.top) + "px)", rotate: "3deg" }, { transform: "none", rotate: "0deg" }],
        { duration: 340, easing: "cubic-bezier(.2,1.2,.4,1)" });
    };
    var hold = function (card, x, y) {
      var r = card.getBoundingClientRect(), dx = x - r.left, dy = y - r.top, hole = document.createElement("li"), edge = 0, frame;
      hole.className = "hole";
      hole.style.height = r.height + "px";
      card.before(hole);
      card.classList.add("is-held");
      card.style.width = r.width + "px";
      board.classList.add("is-moving");
      var move = function (px, py) {
        card.style.left = px - dx + "px";
        card.style.top = py - dy + "px";
        edge = px < 50 ? -1 : px > innerWidth - 50 ? 1 : 0;
        var list = lists.find(function (l) { var q = l.getBoundingClientRect(); return px > q.left - 11 && px < q.right + 11; });
        if (!list) return;
        var before = $$(".card:not(.is-held)", list).find(function (c) { var q = c.getBoundingClientRect(); return py < q.top + q.height / 2; });
        $(".cards", list).insertBefore(hole, before || null);
      };
      // On a phone the lists are side by side off the screen: at an edge the board moves along.
      var slide = function () { board.scrollLeft += edge * 9; frame = requestAnimationFrame(slide); };
      slide();
      move(x, y);
      return { move: move, drop: function () {
        cancelAnimationFrame(frame);
        var from = { left: parseFloat(card.style.left), top: parseFloat(card.style.top) };
        hole.replaceWith(card);
        card.classList.remove("is-held");
        card.removeAttribute("style");
        board.classList.remove("is-moving");
        settle(card, from);
        count();
        tell(card);
      } };
    };
    $$(".card", board).forEach(function (card) {
      card.setAttribute("aria-roledescription", "card, moves with the arrow keys");
      card.addEventListener("pointerdown", function (e) {
        if (e.pointerType === "touch" || e.button) return;
        e.preventDefault();
        card.focus({ preventScroll: true });
        var held = hold(card, e.clientX, e.clientY);
        var move = function (m) { held.move(m.clientX, m.clientY); };
        var up = function () {
          removeEventListener("pointermove", move);
          removeEventListener("pointerup", up);
          removeEventListener("pointercancel", up);
          held.drop();
        };
        addEventListener("pointermove", move);
        addEventListener("pointerup", up);
        addEventListener("pointercancel", up);
      });
      // A finger has to wait on the card, so that a swipe still scrolls the page.
      var wait = null, held = null, start;
      card.addEventListener("touchstart", function (e) {
        if (e.touches.length > 1) return;
        start = e.touches[0];
        wait = setTimeout(function () { held = hold(card, start.clientX, start.clientY); if (navigator.vibrate) navigator.vibrate(12); }, 260);
      }, { passive: true });
      card.addEventListener("touchmove", function (e) {
        var t = e.touches[0];
        if (held) { e.preventDefault(); held.move(t.clientX, t.clientY); }
        else if (Math.abs(t.clientX - start.clientX) + Math.abs(t.clientY - start.clientY) > 12) clearTimeout(wait);
      }, { passive: false });
      var lift = function () { clearTimeout(wait); if (held) { held.drop(); held = null; } };
      card.addEventListener("touchend", lift);
      card.addEventListener("touchcancel", lift);
      card.addEventListener("contextmenu", function (e) { if (held) e.preventDefault(); });
      card.addEventListener("keydown", function (e) {
        var i = lists.indexOf(card.closest(".list")), from = card.getBoundingClientRect(), to;
        if (e.key === "ArrowRight" && lists[i + 1]) to = function () { $(".cards", lists[i + 1]).prepend(card); };
        else if (e.key === "ArrowLeft" && lists[i - 1]) to = function () { $(".cards", lists[i - 1]).prepend(card); };
        else if (e.key === "ArrowUp" && card.previousElementSibling) to = function () { card.previousElementSibling.before(card); };
        else if (e.key === "ArrowDown" && card.nextElementSibling) to = function () { card.nextElementSibling.after(card); };
        if (!to) return;
        e.preventDefault();
        to();
        card.focus();
        settle(card, from);
        count();
        tell(card);
      });
    });
  }

  /* ---------- Notes: the Markdown on the left is the note on the right ---------- */
  var note = $("[data-note]");
  if (note) {
    var source = $("textarea", note), out = $("[data-note-out]", note);
    // Bold, italics and code become elements; everything else stays text.
    var inline = function (parent, text) {
      text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/).forEach(function (piece) {
        var m = /^(\*\*|\*|`)([^]+)\1$/.exec(piece);
        if (!m) { parent.append(piece); return; }
        var el = document.createElement(m[1] === "**" ? "strong" : m[1] === "*" ? "em" : "code");
        el.textContent = m[2];
        parent.append(el);
      });
      return parent;
    };
    var render = function () {
      var list = null, kind = "";
      out.textContent = "";
      source.value.split("\n").forEach(function (line, n) {
        var todo = /^\s*[-*] \[([ xX])\] (.*)$/.exec(line), item = /^\s*[-*] (.+)$/.exec(line), head = /^(#{1,6}) (.+)$/.exec(line);
        if (todo || item) {
          var wanted = todo ? "todo" : "plain";
          if (!list || kind !== wanted) { list = document.createElement("ul"); list.className = kind = wanted; out.append(list); }
          var li = document.createElement("li");
          if (todo) {
            var label = document.createElement("label"), box = document.createElement("input");
            box.type = "checkbox";
            box.checked = todo[1] !== " ";
            box.addEventListener("change", function () {
              var lines = source.value.split("\n");
              lines[n] = lines[n].replace(/\[[ xX]\]/, box.checked ? "[x]" : "[ ]");
              source.value = lines.join("\n");
            });
            label.append(box, inline(document.createElement("span"), todo[2]));
            li.append(label);
          } else inline(li, item[1]);
          list.append(li);
          return;
        }
        list = null;
        if (head) out.append(inline(document.createElement(head[1].length === 1 ? "h3" : "h4"), head[2]));
        else if (line.trim()) out.append(inline(document.createElement("p"), line));
      });
    };
    source.addEventListener("input", render);
    render();
  }

  /* ---------- News: read as they go by ---------- */
  var articles = $$("[data-articles] .article"), unread = $("[data-unread]");
  if (articles.length) {
    var queued = false;
    var mark = function () {
      queued = false;
      var line = innerHeight * (innerWidth <= 820 ? 0.3 : 0.26), left = 0;
      articles.forEach(function (a) {
        var read = a.getBoundingClientRect().bottom < line;
        a.classList.toggle("is-read", read);
        if (!read) left++;
      });
      unread.textContent = left;
    };
    addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  }

  /* ---------- Bookmarks: one tag at a time ---------- */
  var tags = $("[data-tags]");
  if (tags) {
    var marks = $$("[data-marks] .mark"), total = $("[data-tags-count]");
    tags.hidden = false;
    tags.addEventListener("click", function (e) {
      var tag = e.target.closest("[data-tag]");
      if (!tag) return;
      var on = tag.getAttribute("aria-pressed") !== "true", left = 0;
      $$("[data-tag]", tags).forEach(function (t) { t.setAttribute("aria-pressed", String(on && t === tag)); });
      var was = marks.map(function (m) { return m.hidden ? null : m.getBoundingClientRect(); });
      marks.forEach(function (m) { m.hidden = on && m.dataset.tags.split(" ").indexOf(tag.dataset.tag) < 0; if (!m.hidden) left++; });
      total.textContent = left + (left === 1 ? " bookmark" : " bookmarks");
      if (reduce) return;
      marks.forEach(function (m, i) {
        if (m.hidden || !m.animate) return;
        var to = m.getBoundingClientRect();
        m.animate(was[i] ? [{ transform: "translate(" + (was[i].left - to.left) + "px," + (was[i].top - to.top) + "px)" }, { transform: "none" }]
          : [{ opacity: 0, transform: "scale(.9)" }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,1,.3,1)" });
      });
    });
  }

  /* ---------- Offline ---------- */
  var plane = $("[data-airplane]");
  if (plane) {
    plane.hidden = false;
    plane.addEventListener("click", function () {
      var off = plane.getAttribute("aria-checked") !== "true";
      plane.setAttribute("aria-checked", String(off));
      $("[data-offline]").classList.toggle("is-off", off);
      $("[data-offline-state]").textContent = off ? "One change is waiting. It uploads on its own when the network is back." : "Everything is on your server.";
    });
  }

  /* ---------- Palettes: the one chosen here colours the other pages too ---------- */
  var picker = $("[data-picker]");
  if (picker) {
    var paint = function (value) {
      $$("[data-colour]").forEach(function (img) { img.classList.toggle("is-on", img.dataset.colour === value); });
    };
    $$("input", picker).forEach(function (input) {
      input.checked = input.value === (root.dataset.accent || "terracotta");
      if (input.checked) paint(input.value);
      input.addEventListener("change", function () {
        if (input.value === "terracotta") delete root.dataset.accent;
        else root.dataset.accent = input.value;
        paint(input.value);
        try { localStorage.setItem("afn-accent", input.value); } catch (e) { /* storage blocked: the choice lasts this visit */ }
      });
    });
    picker.hidden = false;
    // The palettes that are not showing are fetched when the section gets near.
    if ("IntersectionObserver" in window) {
      var near = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return;
        near.disconnect();
        $$("[data-colour]").forEach(function (img) { img.loading = "eager"; });
      }, { rootMargin: "600px" });
      near.observe(picker);
    }
  }

  /* ---------- Copy buttons (press page) ---------- */
  $$("button[data-copy]").forEach(function (btn) {
    var target = document.getElementById(btn.getAttribute("data-copy"));
    if (!target || !navigator.clipboard) return;
    var label = btn.textContent;
    btn.hidden = false;
    btn.addEventListener("click", function () {
      var text = $$("p", target).map(function (p) { return p.textContent.replace(/\s+/g, " ").trim(); }).join("\n\n");
      navigator.clipboard.writeText(text).then(function () {
        btn.textContent = "\u2713";
        setTimeout(function () { btn.textContent = label; }, 1600);
      }, function () { /* clipboard refused: the text can still be selected by hand */ });
    });
  });

  // Tasks: how many things of the suitcase are done.
  var tasks = $("[data-tasks]");
  if (tasks) {
    var subtasks = $$(".subtasks input", tasks), tasksCount = $("[data-tasks-count]", tasks);
    var countTasks = function () {
      tasksCount.textContent = subtasks.filter(function (i) { return i.checked; }).length + " of " + subtasks.length;
    };
    tasks.addEventListener("change", countTasks);
    countTasks();
  }

  // Tripbook: the photos of a day come forward.
  var days = $("[data-days]"), trip = $("[data-trip]");
  if (days && trip) {
    days.hidden = false;
    days.addEventListener("click", function (e) {
      var b = e.target.closest("button");
      if (!b) return;
      $$("button", days).forEach(function (o) { o.setAttribute("aria-pressed", String(o === b)); });
      $$(".print", trip).forEach(function (f) {
        var all = b.dataset.day === "0", here = f.dataset.day === b.dataset.day;
        f.classList.toggle("is-here", !all && here);
        f.classList.toggle("is-away", !all && !here);
      });
    });
  }

  /* ---------- Shapes ----------
   * Polar outlines sampled at the same angles, so any two can be blended point by point.
   * Names follow the app's ExpressiveShape set (Home tiles: rest shape -> pressed shape). */
  var N = 96;
  var TAU = Math.PI * 2;
  function sample(fn) {
    var r = [], max = 0, i, v;
    for (i = 0; i < N; i++) { v = fn(i / N * TAU); r.push(v); if (v > max) max = v; }
    for (i = 0; i < N; i++) r[i] /= max;
    return r;
  }
  function petals(k, depth, p) {
    return function (t) { return 1 - depth * Math.pow(1 - Math.abs(Math.cos(k * t / 2)), p); };
  }
  function waves(k, amp) { return function (t) { return 1 + amp * Math.cos(k * t); }; }
  var SHAPES = {
    circle: sample(function () { return 1; }),
    clover: sample(petals(4, 0.34, 3)),
    flower: sample(petals(8, 0.2, 2.6)),
    cookie: sample(waves(9, 0.055)),
    sunny: sample(waves(8, 0.085)),
    burst: sample(waves(12, 0.11)),
    pentagon: sample(waves(5, 0.07)),
    squircle: sample(function (t) {
      return Math.pow(Math.pow(Math.abs(Math.cos(t)), 4) + Math.pow(Math.abs(Math.sin(t)), 4), -0.25);
    })
  };

  function pathFor(r, rotation) {
    var pts = [], i, a, n = r.length, rot = (rotation || 0) * Math.PI / 180;
    for (i = 0; i < n; i++) {
      a = i / n * TAU + rot - Math.PI / 2;
      pts.push([50 + 48 * r[i] * Math.cos(a), 50 + 48 * r[i] * Math.sin(a)]);
    }
    function f(v) { return v.toFixed(2); }
    var d = "M" + f(pts[0][0]) + " " + f(pts[0][1]);
    for (i = 0; i < n; i++) {
      var p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      d += "C" + f(p1[0] + (p2[0] - p0[0]) / 6) + " " + f(p1[1] + (p2[1] - p0[1]) / 6) + " " +
        f(p2[0] - (p3[0] - p1[0]) / 6) + " " + f(p2[1] - (p3[1] - p1[1]) / 6) + " " +
        f(p2[0]) + " " + f(p2[1]);
    }
    return d + "Z";
  }
  function blend(a, b, t) {
    var out = new Array(N);
    for (var i = 0; i < N; i++) out[i] = a[i] + (b[i] - a[i]) * t;
    return out;
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

  var morphs = [];
  Array.prototype.forEach.call(document.querySelectorAll("svg[data-shapes]"), function (svg) {
    var names = svg.getAttribute("data-shapes").split(",").filter(function (n) { return SHAPES[n]; });
    if (!names.length) return;
    var path = svg.querySelector("path");
    var m = {
      svg: svg, path: path, names: names,
      mode: svg.getAttribute("data-mode") || "cycle",
      spin: parseFloat(svg.getAttribute("data-spin") || "0"),
      offset: Math.random() * 2000, visible: true,
      from: SHAPES[names[0]], to: SHAPES[names[0]], t0: 0, dur: 1, rotation: 0
    };
    path.setAttribute("d", pathFor(m.from, 0));
    morphs.push(m);
  });
  root.classList.add("shapes-ready");

  if (!reduce && morphs.length) {
    var HOLD = 1800, MORPH = 1400;
    // Cycling shapes: hold one shape, then morph to the next, turning slowly.
    var cycling = morphs.filter(function (m) { return m.mode === "cycle"; });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          cycling.forEach(function (m) { if (m.svg === e.target) m.visible = e.isIntersecting; });
        });
      });
      cycling.forEach(function (m) { io.observe(m.svg); });
    }
    function frame(now) {
      cycling.forEach(function (m) {
        if (!m.visible || m.names.length < 2) return;
        var step = HOLD + MORPH, t = now + m.offset, idx = Math.floor(t / step), phase = t % step;
        var a = SHAPES[m.names[idx % m.names.length]], b = SHAPES[m.names[(idx + 1) % m.names.length]];
        var k = phase < HOLD ? 0 : ease((phase - HOLD) / MORPH);
        m.path.setAttribute("d", pathFor(blend(a, b, k), (t / 1000) * m.spin));
      });
      // Hover shapes: a short tween between the rest and the pressed shape.
      morphs.forEach(function (m) {
        if (m.mode !== "hover" || m.t0 === null) return;
        var k = Math.min(1, (now - m.t0) / m.dur);
        m.path.setAttribute("d", pathFor(blend(m.from, m.to, ease(k)), m.rotation * ease(k)));
        if (k >= 1) m.t0 = null;
      });
      if (document.hidden) { running = false; return; }
      requestAnimationFrame(frame);
    }
    var running = false;
    function start() { if (!running && !document.hidden) { running = true; requestAnimationFrame(frame); } }
    document.addEventListener("visibilitychange", start);
    start();

    morphs.filter(function (m) { return m.mode === "hover"; }).forEach(function (m) {
      m.t0 = null;
      var host = m.svg.closest("[data-hover-host], .swatch") || m.svg;
      var rest = SHAPES[m.names[0]], pressed = SHAPES[m.names[1] || m.names[0]];
      var current = rest;
      function go(target, rotation) {
        m.from = current; m.to = target; current = target; m.rotation = rotation;
        m.t0 = performance.now(); m.dur = 420;
      }
      host.addEventListener("pointerenter", function () { go(pressed, 0); });
      host.addEventListener("pointerleave", function () { go(rest, 0); });
      host.addEventListener("focusin", function () { go(pressed, 0); });
      host.addEventListener("focusout", function () { go(rest, 0); });
    });
  }
})();
