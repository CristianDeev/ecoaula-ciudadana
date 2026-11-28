// Progressive enhancement: content remains readable if animation is unsupported.
const media = window.matchMedia("(prefers-reduced-motion: reduce)");
let preference;
try {
  preference = localStorage.getItem("ecoaula-motion");
} catch {}
const control = document.createElement("button");
control.type = "button";
control.className = "motion-control";
document.body.append(control);
let revealObserver;
function updateMotion() {
  const reduced = preference ? preference === "reduced" : media.matches;
  document.documentElement.dataset.motion = reduced ? "reduced" : "full";
  control.textContent = reduced
    ? "▶ Activar movimiento"
    : "Ⅱ Pausar movimiento";
  control.setAttribute("aria-pressed", String(reduced));
  if (reduced)
    document.querySelectorAll("[data-reveal]").forEach((node) => {
      node.dataset.reveal = "visible";
    });
}
control.addEventListener("click", () => {
  preference =
    document.documentElement.dataset.motion === "full" ? "reduced" : "full";
  try {
    localStorage.setItem("ecoaula-motion", preference);
  } catch {}
  updateMotion();
});
media.addEventListener("change", () => {
  if (!preference) updateMotion();
});
updateMotion();
if ("IntersectionObserver" in window) {
  revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          target.dataset.reveal = "visible";
          revealObserver.unobserve(target);
        }
      });
    },
    { threshold: 0.08, rootMargin: "0px 0px -20px 0px" },
  );
}
function enhance() {
  document.querySelectorAll("table").forEach((table) => {
    const labels = [...table.querySelectorAll("thead th")].map(
      (th) => th.textContent,
    );
    table.querySelectorAll("tbody tr").forEach((row) =>
      [...row.cells].forEach((cell, index) => {
        if (!cell.hasAttribute("data-label") && cell.colSpan === 1)
          cell.setAttribute("data-label", labels[index] || "Dato");
      }),
    );
  });
  document
    .querySelectorAll(
      "main .card, main .stat, main .section-head, main .banner, main .hero > div, main .panel, main .how-card, main .category-tile",
    )
    .forEach((node) => {
      if (node.hasAttribute("data-reveal")) return;
      node.dataset.reveal =
        revealObserver && document.documentElement.dataset.motion === "full"
          ? "pending"
          : "visible";
      revealObserver?.observe(node);
    });
  const current = (location.hash || "#home").split("/")[0];
  document.querySelectorAll("header nav a, .mobile-nav a").forEach((link) => {
    if (link.getAttribute("href") === current)
      link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}
let frame;
new MutationObserver(() => {
  cancelAnimationFrame(frame);
  frame = requestAnimationFrame(enhance);
}).observe(document.querySelector("main"), { childList: true, subtree: true });
window.addEventListener("hashchange", enhance);
enhance();
