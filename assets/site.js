// Progressive enhancement: without JS every section shows in order and the
// tab bar works as in-page links. With JS it becomes an ARIA tab interface,
// synced to the URL hash so each tab can be linked and the back button works.
(function () {
  "use strict";
  document.documentElement.classList.add("js");

  // ---------- Tabs ----------
  var list = document.querySelector("[data-tabs]");
  var tabs = Array.prototype.slice.call(list.querySelectorAll("a"));
  var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute("href").slice(1)); });

  list.setAttribute("role", "tablist");
  list.setAttribute("aria-label", "Resume sections");
  tabs.forEach(function (tab, i) {
    tab.parentElement.setAttribute("role", "presentation");
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", panels[i].id);
    panels[i].setAttribute("role", "tabpanel");
    panels[i].setAttribute("aria-labelledby", tab.id);
    panels[i].setAttribute("tabindex", "0");
  });

  function indexFor(hash) {
    var id = (hash || "").replace(/^#/, "");
    for (var i = 0; i < panels.length; i++) if (panels[i].id === id) return i;
    return 0;
  }

  function select(i, opts) {
    opts = opts || {};
    tabs.forEach(function (tab, j) {
      var on = i === j;
      tab.setAttribute("aria-selected", on ? "true" : "false");
      tab.setAttribute("tabindex", on ? "0" : "-1");
      panels[j].hidden = !on;
    });
    if (opts.push) history.pushState(null, "", "#" + panels[i].id);
    if (opts.focusTab) tabs[i].focus();
    if (opts.scroll) {
      var bar = document.querySelector(".tabbar");
      var top = bar.getBoundingClientRect().top + window.scrollY;
      if (window.scrollY > top) window.scrollTo({ top: top });
    }
    document.title = (i === 0 ? "" : tabs[i].textContent + " | ") + "Drake Smith | AI Engineer and Software Engineer";
  }

  list.addEventListener("click", function (e) {
    var tab = e.target.closest("[role=tab]");
    if (!tab) return;
    e.preventDefault();
    select(tabs.indexOf(tab), { push: true, scroll: true });
  });

  list.addEventListener("keydown", function (e) {
    var i = tabs.indexOf(document.activeElement);
    if (i < 0) return;
    var next = null;
    if (e.key === "ArrowRight") next = (i + 1) % tabs.length;
    else if (e.key === "ArrowLeft") next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = tabs.length - 1;
    if (next === null) return;
    e.preventDefault();
    select(next, { push: true, focusTab: true });
  });

  // In-page links to a tab (the Overview highlights) switch tabs too.
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a[href^='#']");
    if (!a || a.getAttribute("role") === "tab" || a.classList.contains("skip")) return;
    var id = a.getAttribute("href").slice(1);
    var i = panels.findIndex(function (p) { return p.id === id; });
    if (i < 0) return;
    e.preventDefault();
    select(i, { push: true, scroll: true });
    panels[i].focus({ preventScroll: true });
  });

  window.addEventListener("popstate", function () { select(indexFor(location.hash)); });
  select(indexFor(location.hash));

  // Printing shows every section (see the print styles); restore after.
  window.addEventListener("beforeprint", function () { panels.forEach(function (p) { p.hidden = false; }); });
  window.addEventListener("afterprint", function () { select(indexFor(location.hash)); });

  // ---------- Project filters ----------
  var filterBar = document.querySelector("[data-filters]");
  if (filterBar) {
    var buttons = Array.prototype.slice.call(filterBar.querySelectorAll("button"));
    var projects = Array.prototype.slice.call(document.querySelectorAll(".project"));
    var empty = document.querySelector("[data-empty]");
    filterBar.hidden = false;
    filterBar.addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var kind = btn.getAttribute("data-filter");
      buttons.forEach(function (b) { b.setAttribute("aria-pressed", b === btn ? "true" : "false"); });
      var shown = 0;
      projects.forEach(function (p) {
        var on = kind === "all" || p.getAttribute("data-kind") === kind;
        p.hidden = !on;
        if (on) shown++;
      });
      empty.hidden = shown !== 0;
    });
  }

  // ---------- Lightbox ----------
  var dialog = document.querySelector(".lightbox");
  if (dialog && typeof dialog.showModal === "function") {
    var big = dialog.querySelector("img");
    var cap = dialog.querySelector("figcaption");
    var count = dialog.querySelector(".lb-count");
    var set = [];
    var pos = 0;
    var opener = null;

    function show(k) {
      pos = (k + set.length) % set.length;
      var link = set[pos];
      var thumb = link.querySelector("img");
      big.src = link.getAttribute("href");
      big.alt = thumb.alt;
      cap.textContent = thumb.alt;
      count.textContent = (pos + 1) + " of " + set.length;
    }

    document.querySelectorAll("[data-gallery]").forEach(function (gallery) {
      var links = Array.prototype.slice.call(gallery.querySelectorAll("a"));
      links.forEach(function (link, k) {
        link.setAttribute("aria-label", "View larger: " + link.querySelector("img").alt);
        link.addEventListener("click", function (e) {
          e.preventDefault();
          set = links;
          opener = link;
          show(k);
          dialog.showModal();
        });
      });
    });

    dialog.querySelectorAll("[data-step]").forEach(function (b) {
      b.addEventListener("click", function () { show(pos + Number(b.getAttribute("data-step"))); });
    });
    dialog.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); show(pos + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(pos - 1); }
    });
    // Click on the dimmed backdrop closes the viewer.
    dialog.addEventListener("click", function (e) { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("close", function () { if (opener) opener.focus(); });
  }
})();
