const Motion = (() => {
  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  let observer = null;

  if (!reducedQuery.matches) document.documentElement.classList.add("motion-ready");

  function prefersReduced() {
    return reducedQuery.matches;
  }

  function setStaggerIndexes(root) {
    [...root.children].forEach((child, index) => {
      child.style.setProperty("--i", String(index));
    });
  }

  function splitHeadline(heading) {
    if (!heading || heading.dataset.motionSplit === "true") return 0;
    heading.dataset.motionSplit = "true";

    const wrapToken = (text, extraClass = "") =>
      text
        .split(/(\s+)/)
        .map((token) => {
          if (!token) return "";
          if (/^\s+$/.test(token)) return token;
          const cls = extraClass ? `hero-word ${extraClass}` : "hero-word";
          return `<span class="${cls}"><span>${token}</span></span>`;
        })
        .join("");

    heading.setAttribute("aria-label", heading.textContent.trim().replace(/\s+/g, " "));
    heading.innerHTML = [...heading.childNodes]
      .map((node) => {
        if (node.nodeType === Node.TEXT_NODE) return wrapToken(node.textContent || "");
        if (node.nodeType === Node.ELEMENT_NODE) {
          const extra = node.classList.contains("hero-accent") ? "hero-accent" : "";
          return wrapToken(node.textContent || "", extra);
        }
        return "";
      })
      .join("");
    [...heading.children].forEach((child) => child.setAttribute("aria-hidden", "true"));

    const words = heading.querySelectorAll(".hero-word");
    words.forEach((word, index) => word.style.setProperty("--i", String(index)));
    return words.length;
  }

  function splitHeroHeadline() {
    const heading = document.querySelector(".hero h1");
    const count = splitHeadline(heading);
    if (count) heading.closest(".hero")?.style.setProperty("--hero-words", String(count));
  }

  /* Any heading marked [data-split] gets the same word-by-word rise as the home hero. */
  function splitHeadlines() {
    document.querySelectorAll("[data-split]").forEach((heading) => {
      const count = splitHeadline(heading);
      if (count) heading.style.setProperty("--split-words", String(count));
      requestAnimationFrame(() => requestAnimationFrame(() => heading.classList.add("is-in")));
    });
  }

  function animateCount(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = "true";
    const target = Number(el.dataset.count);
    const decimals = (el.dataset.count.split(".")[1] || "").length;
    const suffix = el.dataset.suffix || "";
    if (prefersReduced()) {
      el.textContent = target.toFixed(decimals) + suffix;
      return;
    }
    const duration = 1400;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function initParallax(hero) {
    if (prefersReduced() || !window.matchMedia("(pointer: fine)").matches) return;
    const visual = hero.querySelector(".hero-visual");
    if (!visual) return;

    const max = 8;
    hero.addEventListener("mousemove", (event) => {
      const rect = hero.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
      const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
      visual.style.transform = `translate(${(x * max).toFixed(2)}px, ${(y * max).toFixed(2)}px)`;
    });
    hero.addEventListener("mouseleave", () => {
      visual.style.transform = "";
    });
  }

  function initHero() {
    const hero = document.querySelector(".hero");
    if (!hero) return;
    splitHeroHeadline();
    requestAnimationFrame(() => hero.classList.add("is-in"));
    initParallax(hero);
  }

  function initNewsletter() {
    const form = document.querySelector("[data-newsletter]");
    const paw = document.querySelector("[data-newsletter-paw]");
    const input = form?.querySelector("input[type='email']");
    if (!form || !paw || !input || prefersReduced()) return;

    input.addEventListener("focus", () => paw.classList.add("is-seeking"));
    input.addEventListener("blur", () => {
      if (!form.closest(".newsletter-aside")?.classList.contains("is-done")) {
        paw.classList.remove("is-seeking");
      }
    });
  }

  function revealTargets() {
    const staggered = [...document.querySelectorAll(".motion-stagger")].flatMap((grid) => {
      setStaggerIndexes(grid);
      return [...grid.children];
    });
    document.querySelectorAll(".story-lines").forEach(setStaggerIndexes);

    return [
      ...document.querySelectorAll(".motion-reveal"),
      ...document.querySelectorAll(".story-lines"),
      ...document.querySelectorAll("[data-count]"),
      ...staggered,
    ];
  }

  function refresh() {
    const targets = revealTargets();
    if (prefersReduced()) {
      targets.forEach((el) => {
        el.classList.add("is-in");
        if (el.dataset.count) animateCount(el);
      });
      document.querySelector(".hero")?.classList.add("is-in");
      document.querySelectorAll("[data-split]").forEach((el) => el.classList.add("is-in"));
      return;
    }
    if (!observer) return;
    targets.forEach((el) => {
      if (el.classList.contains("is-in")) return;
      observer.observe(el);
    });
  }

  function init() {
    try {
      if (!observer) {
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting) return;
              entry.target.classList.add("is-in");
              if (entry.target.dataset.count) animateCount(entry.target);
              observer.unobserve(entry.target);
            });
          },
          { threshold: 0.18, rootMargin: "0px 0px -8% 0px" }
        );
      }

      initHero();
      splitHeadlines();
      initNewsletter();
      refresh();
    } catch (error) {
      document.documentElement.classList.remove("motion-ready");
      console.error(error);
    }
  }

  return { init, refresh, splitHeadlines };
})();

window.Motion = Motion;

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => Motion.init());
} else {
  Motion.init();
}
