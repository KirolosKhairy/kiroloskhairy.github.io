(() => {
  function ready(callback) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", callback);
    } else {
      callback();
    }
  }

  ready(() => {
    const more = document.querySelector('.nav-more');
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && more?.open) { more.open = false; more.querySelector('summary').focus(); } });
    document.addEventListener('pointerdown', e => { if (more?.open && !more.contains(e.target)) more.open = false; });
    more?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { more.open = false; }));
    const sectionLinks = [...document.querySelectorAll('.nav-menu a')].filter(a => {
      const url = new URL(a.href); return url.pathname === location.pathname && url.hash;
    });
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        const current = entries.find(e => e.isIntersecting);
        if (!current) return;
        sectionLinks.forEach(a => { if (a.hash === '#' + current.target.id) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      }, {rootMargin:'-15% 0px -65% 0px'});
      sectionLinks.forEach(a => { const target = document.querySelector(a.hash); if (target) observer.observe(target); });
    }
    const toggle = document.getElementById("menu-toggle");
    const menu = document.getElementById("primary-nav");
    const scrollTop = document.getElementById("scroll-to-top");
    const openMenuLabel = toggle?.dataset.openLabel || "Open navigation menu";
    const closeMenuLabel = toggle?.dataset.closeLabel || "Close navigation menu";

    function closeMenu(restoreFocus = false) {
      if (!toggle || !menu) return;
      menu.classList.remove("is-open");
      document.body.classList.remove("menu-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", openMenuLabel);
      if (restoreFocus) toggle.focus();
    }

    if (toggle && menu) {
      toggle.addEventListener("click", () => {
        const isOpen = menu.classList.toggle("is-open");
        document.body.classList.toggle("menu-open", isOpen);
        toggle.setAttribute("aria-expanded", String(isOpen));
        toggle.setAttribute("aria-label", isOpen ? closeMenuLabel : openMenuLabel);
      });

      menu.querySelectorAll("a").forEach((link) => {
        link.addEventListener("click", () => closeMenu());
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && menu.classList.contains("is-open")) closeMenu(true);
      });
      document.addEventListener("pointerdown", (event) => {
        if (menu.classList.contains("is-open") && !toggle.closest("header").contains(event.target)) closeMenu();
      });
      document.addEventListener("focusin", (event) => {
        if (menu.classList.contains("is-open") && !toggle.closest("header").contains(event.target)) closeMenu();
      });

      const wideScreen = window.matchMedia("(min-width: 901px)");
      wideScreen.addEventListener("change", () => closeMenu());
    }

    if (scrollTop) {
      let ticking = false;
      const updateScrollButton = () => {
        scrollTop.classList.toggle("is-visible", window.scrollY > 500);
        ticking = false;
      };

      window.addEventListener("scroll", () => {
        if (!ticking) {
          window.requestAnimationFrame(updateScrollButton);
          ticking = true;
        }
      }, { passive: true });

      updateScrollButton();

      scrollTop.addEventListener("click", () => {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: reducedMotion ? "instant" : "smooth" });
      });
    }
  });
})();
