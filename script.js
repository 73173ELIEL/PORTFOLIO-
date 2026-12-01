// Année du pied de page
document.getElementById("year").textContent = new Date().getFullYear();

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- Menu mobile ----------
const burger = document.getElementById("burger");
const navLinks = document.getElementById("navLinks");

function setMenu(open) {
  navLinks.classList.toggle("open", open);
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
  document.body.style.overflow = open ? "hidden" : "";
}
burger.addEventListener("click", () => setMenu(!navLinks.classList.contains("open")));
navLinks.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

// ---------- Lien actif selon la section visible ----------
const links = [...navLinks.querySelectorAll("a")];
const sectionObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((l) => l.classList.toggle("active", l.hash === "#" + entry.target.id));
    });
  },
  { rootMargin: "-40% 0px -55% 0px" }
);
document.querySelectorAll("main section[id]").forEach((s) => sectionObserver.observe(s));

// ---------- Rôle qui s'écrit en boucle ----------
const roles = [
  "Développeur Front-end",
  "Intégrateur Web",
  "Développeur Full-stack Junior",
  "Créateur de sites web",
];
const roleEl = document.getElementById("role");
if (!reduceMotion) {
  let r = 0, i = roles[0].length, deleting = true;
  const tick = () => {
    const word = roles[r];
    roleEl.textContent = word.slice(0, i);
    let wait = deleting ? 35 : 70;
    if (deleting && i === 0) { deleting = false; r = (r + 1) % roles.length; wait = 300; }
    else if (!deleting && i === roles[r].length) { deleting = true; wait = 1800; }
    else i += deleting ? -1 : 1;
    setTimeout(tick, wait);
  };
  setTimeout(tick, 1800);
}

// ---------- Onglets Réalisations ----------
const tabs = [...document.querySelectorAll('[role="tab"]')];
function selectTab(tab) {
  tabs.forEach((t) => {
    const on = t === tab;
    t.setAttribute("aria-selected", String(on));
    t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
  });
}
tabs.forEach((t, idx) => {
  t.addEventListener("click", () => selectTab(t));
  t.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = tabs[(idx + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
    selectTab(next);
    next.focus();
  });
});

// ---------- Apparition au défilement ----------
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); revealObserver.unobserve(e.target); }
    });
  },
  { threshold: 0.12 }
);
document.querySelectorAll(".reveal").forEach((el) => revealObserver.observe(el));

// ---------- Formulaire : ouvre la messagerie avec le message prérempli ----------
document.getElementById("contactForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const d = new FormData(e.target);
  const subject = encodeURIComponent(d.get("subject") || "Contact depuis le portfolio");
  const body = encodeURIComponent(`${d.get("message")}\n\n${d.get("name")} — ${d.get("email")}`);
  window.location.href = `mailto:elielyao33@gmail.com?subject=${subject}&body=${body}`;
  document.getElementById("formNote").textContent = "Votre messagerie va s'ouvrir avec le message prêt à envoyer.";
  e.target.reset();
});
