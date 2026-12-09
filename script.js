(() => {
  const header = document.querySelector(".site-header");
  const progress = document.querySelector(".scroll-progress");
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("menu");
  const timeline = document.getElementById("timeline");
  const form = document.getElementById("booking-form");
  const note = document.getElementById("form-note");

  // Mobile menu
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    menu.classList.toggle("open", !open);
  });

  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", "false");
      menu.classList.remove("open");
    });
  });

  // Scroll: progress bar, header shadow, timeline line
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? window.scrollY / max : 0;
    progress.style.setProperty("--progress", ratio.toFixed(4));
    header.classList.toggle("scrolled", window.scrollY > 10);

    if (timeline) {
      const rect = timeline.getBoundingClientRect();
      const start = window.innerHeight * 0.8;
      const filled = (start - rect.top) / (rect.height || 1);
      timeline.style.setProperty("--line", Math.min(Math.max(filled, 0), 1).toFixed(3));
    }
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Reveal elements as they enter the viewport, with a staggered delay
  const items = document.querySelectorAll(".reveal");
  items.forEach((el, i) => {
    el.style.setProperty("--delay", `${(i % 4) * 0.12}s`);
  });

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
    );
    items.forEach((el) => observer.observe(el));
  } else {
    items.forEach((el) => el.classList.add("is-visible"));
  }

  // Booking form (front-end only: no server yet, so it just confirms the input)
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = form.parent.value.trim();
    note.textContent = `ممنون ${name}، درخواست شما ثبت شد. به‌زودی با شما تماس گرفته می‌شود.`;
    form.reset();
  });
})();
