(() => {
  document.documentElement.classList.add("js");

  // Booking form: creates a WhatsApp link after an explicit user action.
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

  // Booking form: prepare the message first, then let the user open WhatsApp directly.
  const form = document.getElementById("booking-form");
  const phoneField = document.getElementById("phone");
  const whatsappActions = document.getElementById("whatsapp-actions");
  const whatsappLink = document.getElementById("whatsapp-link");
  const copyMessageButton = document.getElementById("copy-message");
  const note = document.getElementById("form-note");
  let preparedMessage = "";

  const normalizeDigits = (value) => value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
  });

  const clearPreparedMessage = () => {
    whatsappActions.hidden = true;
    note.hidden = true;
    note.textContent = "";
  };

  form.addEventListener("invalid", (event) => {
    whatsappActions.hidden = true;
    note.hidden = false;
    note.textContent = event.target === phoneField
      ? "لطفاً شماره تماس را وارد یا اصلاح کنید."
      : "لطفاً نام والد را وارد کنید.";
  }, true);

  form.querySelectorAll("input").forEach((input) => {
    input.addEventListener("input", () => {
      if (input === phoneField) phoneField.setCustomValidity("");
      clearPreparedMessage();
    });
  });

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearPreparedMessage();
    const data = new FormData(form);
    const phone = normalizeDigits(data.get("phone") || "").replace(/[\s().-]/g, "");

    if (!/^\+?\d{7,15}$/.test(phone)) {
      phoneField.setCustomValidity("لطفاً شماره تماس را به‌صورت معتبر وارد کنید.");
      note.textContent = "شماره تماس معتبر نیست؛ فقط شماره و پیش‌شماره را وارد کنید.";
      note.hidden = false;
      phoneField.reportValidity();
      return;
    }

    phoneField.setCustomValidity("");
    preparedMessage = [
      "درخواست رزرو وقت مشاوره",
      `نام والد: ${data.get("parent").trim()}`,
      `شماره تماس: ${phone}`,
    ].join("\n");

    whatsappLink.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(preparedMessage)}`;
    whatsappActions.hidden = false;
    note.textContent = "پیام آماده شد. برای باز کردن واتس‌اپ روی دکمه‌ی زیر بزنید؛ ارسال نهایی را در واتس‌اپ انجام دهید.";
    note.hidden = false;
    whatsappLink.focus();
  });

  copyMessageButton.addEventListener("click", async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(preparedMessage);
      } else {
        const copyField = document.createElement("textarea");
        copyField.value = preparedMessage;
        copyField.setAttribute("readonly", "");
        copyField.style.position = "fixed";
        copyField.style.opacity = "0";
        document.body.append(copyField);
        copyField.select();
        const copied = document.execCommand("copy");
        copyField.remove();
        if (!copied) throw new Error("Clipboard is unavailable");
      }
      note.textContent = "متن پیام کپی شد؛ می‌توانید آن را در واتس‌اپ جای‌گذاری کنید.";
    } catch {
      note.textContent = "کپی خودکار در این مرورگر در دسترس نیست؛ از دکمه‌ی ادامه در واتس‌اپ استفاده کنید.";
    }
  });
})();
