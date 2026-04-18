/* =========================================================================
   ROS 2 Roadmap — client
   Single-file controller. Loads data, renders phases, persists progress to
   localStorage. No frameworks, no build step.
   ========================================================================= */

(function () {
  "use strict";

  const STORAGE_KEY = "ros2_roadmap_progress_v1";
  const EXPANDED_KEY = "ros2_roadmap_expanded_v1";
  const DATA_URL = "assets/js/roadmap-data.json";

  const statusSymbol = {
    done: "✓",
    deep: "◆",
    know: "○",
    shortcut: "⚡",
  };

  const statusLabel = {
    done: "done",
    deep: "deep",
    know: "know",
    shortcut: "shortcut",
  };

  // ===== State =====================================================

  let data = null;
  let state = loadState();
  let expanded = loadExpanded();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      console.warn("Failed to load progress:", e);
      return {};
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      updateLastSaved();
    } catch (e) {
      console.warn("Failed to save progress:", e);
    }
  }

  function loadExpanded() {
    try {
      const raw = localStorage.getItem(EXPANDED_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveExpanded() {
    try {
      localStorage.setItem(EXPANDED_KEY, JSON.stringify(expanded));
    } catch (e) {}
  }

  function updateLastSaved() {
    const el = document.getElementById("last-saved");
    if (el) {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, "0");
      const mm = String(now.getMinutes()).padStart(2, "0");
      el.textContent = `saved locally · ${hh}:${mm}`;
    }
  }

  // ===== Helpers ===================================================

  function h(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === "className") el.className = v;
      else if (k === "onClick") el.addEventListener("click", v);
      else if (k === "onChange") el.addEventListener("change", v);
      else if (k.startsWith("data-")) el.setAttribute(k, v);
      else el.setAttribute(k, v);
    }
    for (const child of [].concat(children)) {
      if (child == null) continue;
      if (typeof child === "string") el.appendChild(document.createTextNode(child));
      else el.appendChild(child);
    }
    return el;
  }

  // "done" items (status=done) count as auto-complete for the roll-up stats.
  function isItemComplete(item) {
    if (item.status === "done") return true;
    return !!state[item.id];
  }

  function phaseProgress(phase) {
    const total = phase.items.length;
    const done = phase.items.filter(isItemComplete).length;
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0 };
  }

  function overallProgress() {
    let total = 0, done = 0, phasesStarted = 0;
    for (const p of data.phases) {
      const pp = phaseProgress(p);
      total += pp.total;
      done += pp.done;
      if (pp.done > 0 && p.number > 0) phasesStarted += 1;
    }
    return { done, total, pct: total ? Math.round((done / total) * 100) : 0, phasesStarted };
  }

  // ===== Renderers =================================================

  function renderPhaseNav() {
    const nav = document.getElementById("phase-nav");
    nav.innerHTML = "";
    for (const phase of data.phases) {
      const pp = phaseProgress(phase);
      const link = h("a", {
        className: "phase-nav__item",
        href: `#${phase.id}`,
      }, [
        h("span", { className: "phase-nav__item-num" }, String(phase.number).padStart(2, "0")),
        h("span", {}, phase.title),
        h("span", { className: "phase-nav__item-progress" }, `${pp.done}/${pp.total}`),
      ]);
      nav.appendChild(link);
    }
  }

  function renderItem(item, phase) {
    const autoDone = item.status === "done";
    const checked = autoDone || !!state[item.id];

    const checkbox = h("input", {
      type: "checkbox",
      className: "item__check",
      "aria-label": `Mark "${item.title}" complete`,
    });
    checkbox.checked = checked;
    if (autoDone) {
      checkbox.disabled = true;
      checkbox.title = "Already covered — auto-marked complete";
    }
    checkbox.addEventListener("change", (e) => {
      e.stopPropagation();
      state[item.id] = checkbox.checked;
      saveState();
      refreshProgress();
      itemEl.classList.toggle("item--checked", checkbox.checked);
    });

    const chips = [
      h("span", {
        className: `status-chip status-chip--${item.status}`,
        title: statusLabel[item.status],
      }, `${statusSymbol[item.status]} ${statusLabel[item.status]}`),
    ];

    const head = h("div", { className: "item__head" }, [
      checkbox,
      h("h3", { className: "item__title" }, item.title),
      h("div", { className: "item__chips" }, chips),
    ]);
    head.addEventListener("click", (e) => {
      if (e.target.closest(".item__check")) return;
      if (item.detail || item.project || item.resources) {
        toggleExpand(item.id);
      }
    });

    const children = [head];

    const hasBody = !!(item.detail || item.project || item.resources);
    if (hasBody) {
      const toggleBtn = h("button", {
        className: "item__toggle",
        type: "button",
        "aria-expanded": expanded[item.id] ? "true" : "false",
      }, "details");
      toggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleExpand(item.id);
      });
      children.push(toggleBtn);

      const body = h("div", { className: "item__body" });

      if (item.detail) {
        body.appendChild(h("p", { className: "item__detail" }, item.detail));
      }

      if (item.project) {
        const proj = h("div", { className: "item__project" }, [
          h("span", { className: "item__project-label" }, "Mini-project"),
          h("p", { className: "item__project-text" }, item.project),
        ]);
        body.appendChild(proj);
      }

      if (item.resources && item.resources.length) {
        body.appendChild(h("span", { className: "item__resources-label" }, "Resources"));
        const ul = h("ul", { className: "item__resources" });
        for (const r of item.resources) {
          const li = h("li", {}, [
            h("a", { href: r.url, target: "_blank", rel: "noopener" }, r.label),
          ]);
          ul.appendChild(li);
        }
        body.appendChild(ul);
      }

      children.push(body);
    }

    const itemEl = h("article", {
      className: "item" + (checked ? " item--checked" : ""),
      "data-status": item.status,
      "data-expanded": expanded[item.id] ? "true" : "false",
      "data-item-id": item.id,
    }, children);

    return itemEl;
  }

  function toggleExpand(itemId) {
    expanded[itemId] = !expanded[itemId];
    saveExpanded();
    const el = document.querySelector(`[data-item-id="${itemId}"]`);
    if (el) {
      el.setAttribute("data-expanded", expanded[itemId] ? "true" : "false");
      const toggleBtn = el.querySelector(".item__toggle");
      if (toggleBtn) toggleBtn.setAttribute("aria-expanded", expanded[itemId] ? "true" : "false");
    }
  }

  function renderPhase(phase) {
    const pp = phaseProgress(phase);

    const header = h("header", { className: "phase__header" }, [
      h("div", { className: "phase__num" }, String(phase.number).padStart(2, "0")),
      h("div", { className: "phase__title-group" }, [
        h("h2", { className: "phase__title" }, phase.title),
        h("p", { className: "phase__subtitle" }, phase.subtitle),
      ]),
      h("div", { className: "phase__meta" }, [
        h("div", { className: "phase__duration" }, phase.duration),
        h("div", { className: "phase__progress", "data-phase-progress": phase.id }, `${pp.done}/${pp.total} · ${pp.pct}%`),
      ]),
    ]);

    const desc = h("p", { className: "phase__desc" }, phase.description);

    const items = h("div", { className: "phase__items" });
    for (const item of phase.items) {
      items.appendChild(renderItem(item, phase));
    }

    return h("section", { className: "phase", id: phase.id }, [header, desc, items]);
  }

  function renderPhases() {
    const container = document.getElementById("phases");
    container.innerHTML = "";
    for (const phase of data.phases) {
      container.appendChild(renderPhase(phase));
    }
  }

  function renderFastTrack() {
    const ft = data.fastTrack;
    document.getElementById("fast-track-title").textContent = ft.title;
    document.getElementById("fast-track-subtitle").textContent = ft.subtitle;
    const list = document.getElementById("fast-track-list");
    list.innerHTML = "";
    for (const week of ft.weeks) {
      const li = h("li", {}, [
        h("div", { className: "fast-track__week" }, [
          `wk ${week.range}`,
          h("small", {}, "weeks"),
        ]),
        h("div", {}, [
          h("span", { className: "fast-track__week-focus" }, week.focus),
          h("span", { className: "fast-track__week-detail" }, week.detail),
        ]),
      ]);
      list.appendChild(li);
    }
    document.getElementById("fast-track-outcome").textContent = ft.outcome;
  }

  function refreshProgress() {
    const op = overallProgress();
    document.getElementById("stat-percent").textContent = op.pct + "%";
    document.getElementById("stat-done").textContent = op.done;
    document.getElementById("stat-total").textContent = op.total;
    document.getElementById("stat-phases").textContent = op.phasesStarted;
    const bar = document.getElementById("stat-bar");
    if (bar) {
      bar.style.width = op.pct + "%";
      bar.parentElement.setAttribute("aria-valuenow", String(op.pct));
    }

    // refresh per-phase progress badges and sticky nav
    for (const phase of data.phases) {
      const pp = phaseProgress(phase);
      const badge = document.querySelector(`[data-phase-progress="${phase.id}"]`);
      if (badge) badge.textContent = `${pp.done}/${pp.total} · ${pp.pct}%`;
    }
    renderPhaseNav();
  }

  function wireReset() {
    const btn = document.getElementById("reset-btn");
    if (!btn) return;
    btn.addEventListener("click", () => {
      const really = confirm(
        "Reset all progress? This clears every check-mark stored locally on this machine. Cannot be undone."
      );
      if (!really) return;
      state = {};
      expanded = {};
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(EXPANDED_KEY);
      renderPhases();
      refreshProgress();
      updateLastSaved();
    });
  }

  // ===== Boot ======================================================

  async function boot() {
    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) throw new Error("Failed to load roadmap data: " + res.status);
      data = await res.json();
    } catch (e) {
      document.getElementById("phases").innerHTML =
        `<div style="padding:2rem;background:#fef3c7;border-left:6px solid #92400e">
          <strong>Could not load roadmap data.</strong><br/>
          ${e.message}<br/><br/>
          If you're opening this file directly with <code>file://</code> your browser may block <code>fetch()</code>.
          Start a local server instead: <code>python3 -m http.server 8000</code> and open
          <code>http://localhost:8000</code>.
        </div>`;
      return;
    }

    renderPhases();
    renderFastTrack();
    refreshProgress();
    wireReset();
    updateLastSaved();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
