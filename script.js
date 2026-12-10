(() => {
  document.documentElement.classList.add("js");

  // Booking form: opens WhatsApp with the request filled in.
  const WHATSAPP_NUMBER = "989358424402";

  const header = document.querySelector(".site-header");
  const toggle = document.querySelector(".nav-toggle");
  const menu = document.getElementById("menu");
  const chips = document.querySelectorAll(".chip");
  const panel = document.getElementById("emotion-panel");
  const stepsWrap = document.querySelector(".method-steps");
  const stepList = document.querySelector(".method-list");
  const steps = document.querySelectorAll(".step");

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

  // Emotion chips: the panel answers each choice
  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
      panel.style.setProperty("--c", chip.style.getPropertyValue("--c"));
      panel.querySelector(".panel-title").textContent = chip.textContent;
      panel.querySelector(".panel-text").textContent = chip.dataset.desc;
      panel.querySelector(".panel-tip-text").textContent = chip.dataset.tip;
      panel.classList.remove("swap");
      void panel.offsetWidth;
      panel.classList.add("swap");
    });
  });

  // Method line fills as the reader scrolls; each step lights up when reached
  const onScroll = () => {
    header.classList.toggle("scrolled", window.scrollY > 10);

    const rect = stepList.getBoundingClientRect();
    const reach = window.innerHeight * 0.6;
    const progress = Math.min(Math.max((reach - rect.top) / rect.height, 0), 1);
    stepsWrap.style.setProperty("--p", progress.toFixed(3));

    steps.forEach((step) => {
      step.classList.toggle("is-lit", step.getBoundingClientRect().top < reach);
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Reveal the contact blocks once they enter the viewport
  const revealItems = document.querySelectorAll(".reveal");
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
      { threshold: 0.15 }
    );
    revealItems.forEach((el) => observer.observe(el));
  } else {
    revealItems.forEach((el) => el.classList.add("is-visible"));
  }

  // Booking form
  const form = document.getElementById("booking-form");
  const note = document.getElementById("form-note");
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const text = [
      "درخواست رزرو وقت مشاوره",
      `نام والد: ${data.get("parent")}`,
      `سن کودک: ${data.get("age")}`,
      `شماره تماس: ${data.get("phone")}`,
      `توضیح: ${data.get("message") || "-"}`,
    ].join("\n");

    window.open(
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`,
      "_blank",
      "noopener"
    );
    note.textContent = "پیام آماده شد و در واتس‌اپ باز می‌شود. لطفاً آن را ارسال کنید.";
    form.reset();
  });
})();
