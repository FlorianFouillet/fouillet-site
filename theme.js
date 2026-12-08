/* florianfouillet.com: the light/dark switch. The visitor's system decides until they choose; the choice is kept on this device only. */
(function () {
  var root = document.documentElement, key = "theme", saved = null;
  try { saved = localStorage.getItem(key); } catch (e) {}
  if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);

  function current() {
    var t = root.getAttribute("data-theme");
    if (t) return t;
    return window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }
  function label(b) {
    b.setAttribute("aria-label", current() === "light" ? "Switch to the dark theme" : "Switch to the light theme");
  }
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.querySelector(".theme-toggle");
    if (!b) return;
    b.hidden = false;
    label(b);
    b.addEventListener("click", function () {
      var next = current() === "light" ? "dark" : "light";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem(key, next); } catch (e) {}
      label(b);
    });
  });
})();
