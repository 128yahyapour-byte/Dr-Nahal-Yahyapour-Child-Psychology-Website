(() => {
  const root = document.documentElement;
  root.classList.add("has-js");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Reading progress bar and the raised state of the floating header. */
  const progress = document.createElement("div");
  progress.className = "scroll-progress";
  progress.setAttribute("aria-hidden", "true");
  document.body.prepend(progress);
  const header = document.querySelector(".site-header");
  let scrollTicking = false;
  const onScroll = () => {
    scrollTicking = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    progress.style.transform = `scaleX(${ratio.toFixed(4)})`;
    header?.classList.toggle("is-scrolled", window.scrollY > 12);
  };
  window.addEventListener("scroll", () => {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(onScroll);
  }, { passive: true });
  onScroll();

  const menuButton = document.getElementById("nav-toggle");
  const menu = document.getElementById("site-nav");
  const closeMenu = () => {
    menuButton?.setAttribute("aria-expanded", "false");
    menuButton?.setAttribute("aria-label", "باز کردن منو");
    menu?.classList.remove("is-open");
  };
  menuButton?.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!open));
    menuButton.setAttribute("aria-label", open ? "باز کردن منو" : "بستن منو");
    menu?.classList.toggle("is-open", !open);
  });
  menu?.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Node) || !menu?.classList.contains("is-open")) return;
    if (!menu.contains(target) && !menuButton?.contains(target)) closeMenu();
  });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape") closeMenu(); });

  /* Sections rise into view once; siblings arrive one after another. */
  const revealSelectors = [
    ".section-heading", ".pathway", ".process-step", ".service-path",
    ".about-visual", ".about-copy", ".practical-grid article", ".resource-teaser",
    ".faq-list details", ".booking-copy", ".booking-form", ".content-panel",
    ".resource-card", ".page-hero-art", ".screening-principle",
    ".screening-filter-panel", ".screening-entry", ".referral-steps li",
    ".resource-check"
  ];
  document.querySelectorAll(revealSelectors.join(",")).forEach((element) => {
    if (!element.hasAttribute("data-reveal")) element.setAttribute("data-reveal", "");
  });
  const revealTargets = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const siblings = entry.target.parentElement
          ? Array.from(entry.target.parentElement.children).filter((child) => child.hasAttribute("data-reveal"))
          : [];
        const index = Math.max(0, siblings.indexOf(entry.target));
        entry.target.style.setProperty("--reveal-delay", `${Math.min(index, 4) * 70}ms`);
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -32px 0px" });
    revealTargets.forEach((target) => observer.observe(target));
  } else {
    revealTargets.forEach((target) => target.classList.add("is-visible"));
  }

  const bookingForm = document.getElementById("booking-form");
  if (bookingForm) {
    const status = document.getElementById("form-status");
    const actions = document.getElementById("booking-actions");
    const continueLink = document.getElementById("booking-link");
    const copyButton = document.getElementById("copy-booking");
    const submitButton = document.getElementById("booking-submit");
    const errorFor = {
      "booking-name": document.getElementById("name-error"),
      "contact-detail": document.getElementById("contact-error"),
    };
    let preparedText = "";
    let prepareTimer = null;

    const setStatus = (text, state = "") => {
      status.textContent = text;
      status.hidden = !text;
      if (state) status.dataset.state = state;
      else delete status.dataset.state;
    };
    const clearPrepared = () => {
      if (prepareTimer) window.clearTimeout(prepareTimer);
      actions.hidden = true;
      continueLink.removeAttribute("href");
      preparedText = "";
      bookingForm.setAttribute("aria-busy", "false");
      submitButton.disabled = false;
      submitButton.textContent = "آماده‌سازی پیام رزرو";
      if (status.dataset.state === "success" || status.dataset.state === "error") setStatus("");
    };

    bookingForm.addEventListener("invalid", (event) => {
      actions.hidden = true;
      const error = errorFor[event.target.id];
      if (error) error.hidden = false;
      if (event.target.name === "audience") {
        document.getElementById("audience-error").hidden = false;
      }
      setStatus("برای ادامه، فیلدهای مشخص‌شده را کامل کنید.", "error");
      event.target.setAttribute("aria-invalid", "true");
    }, true);

    bookingForm.querySelectorAll("input, textarea, select").forEach((field) => {
      field.addEventListener("input", () => {
        field.removeAttribute("aria-invalid");
        if (errorFor[field.id]) errorFor[field.id].hidden = true;
        document.getElementById("audience-error").hidden = !bookingForm.querySelector('input[name="audience"]:checked');
        clearPrepared();
      });
      field.addEventListener("change", () => {
        field.removeAttribute("aria-invalid");
        if (errorFor[field.id]) errorFor[field.id].hidden = true;
        if (field.name === "audience") document.getElementById("audience-error").hidden = true;
        clearPrepared();
      });
    });

    const toLatinDigits = (value) => value.replace(/[۰-۹٠-٩]/g, (digit) => {
      const code = digit.charCodeAt(0);
      return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
    });
    const channelInfo = {
      whatsapp: { label: "واتس‌اپ", href: (text) => `https://wa.me/989330962728?text=${encodeURIComponent(text)}`, cta: "ادامه در واتس‌اپ", target: "_blank" },
      phone: { label: "تماس تلفنی", href: () => "tel:+989330962728", cta: "تماس با نهال یحیی‌پور", target: "_self" },
      instagram: { label: "دایرکت اینستاگرام", href: () => "https://ig.me/m/nahalyahyapoor", cta: "بازکردن دایرکت اینستاگرام", target: "_blank" },
      telegram: { label: "تلگرام", href: () => "https://t.me/Nahal_yhp", cta: "بازکردن تلگرام", target: "_blank" },
    };

    bookingForm.addEventListener("submit", (event) => {
      event.preventDefault();
      clearPrepared();
      const data = new FormData(bookingForm);
      const selected = data.get("audience");
      const channel = channelInfo[data.get("channel")];
      if (!selected || !channel) {
        setStatus("برای ساخت پیام، مسیر مراجعه و راه ارتباطی را انتخاب کنید.", "error");
        return;
      }

      submitButton.disabled = true;
      submitButton.textContent = "در حال آماده‌سازی پیام…";
      bookingForm.setAttribute("aria-busy", "true");
      setStatus("پیام در همین مرورگر آماده می‌شود؛ اطلاعات شما ذخیره نمی‌شود.");

      prepareTimer = window.setTimeout(() => {
        try {
          const name = String(data.get("name") || "").trim();
          const contact = toLatinDigits(String(data.get("contact") || "").trim());
          const topic = String(data.get("topic") || "").trim();
          preparedText = [
            "درخواست گفت‌وگوی اولیه ۱۵ دقیقه‌ای",
            `نام: ${name}`,
            `برای: ${selected}`,
            `راه ارتباطی ترجیحی: ${channel.label}`,
            `شماره یا شناسه: ${contact}`,
            topic ? `موضوع کوتاه: ${topic}` : "",
          ].filter(Boolean).join("\n");
          continueLink.href = channel.href(preparedText);
          continueLink.target = channel.target;
          continueLink.textContent = channel.cta;
          actions.hidden = false;
          bookingForm.setAttribute("aria-busy", "false");
          submitButton.disabled = false;
          submitButton.textContent = "آماده‌سازی پیام رزرو";
          setStatus("پیام آماده شد. برای ارسال، دکمه‌ی کانال انتخابی را بزنید و پیام را خودتان ارسال کنید.", "success");
          continueLink.focus();
        } catch {
          bookingForm.setAttribute("aria-busy", "false");
          submitButton.disabled = false;
          submitButton.textContent = "تلاش دوباره برای آماده‌سازی";
          setStatus("پیام آماده نشد. اطلاعات را بررسی کنید یا از تماس تلفنی مستقیم استفاده کنید.", "error");
        }
      }, 140);
    });

    copyButton.addEventListener("click", async () => {
      if (!preparedText) return;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(preparedText);
        } else {
          const copyArea = document.createElement("textarea");
          copyArea.value = preparedText;
          copyArea.setAttribute("readonly", "");
          copyArea.style.position = "fixed";
          copyArea.style.opacity = "0";
          document.body.append(copyArea);
          copyArea.select();
          const copied = document.execCommand("copy");
          copyArea.remove();
          if (!copied) throw new Error("Clipboard is not available");
        }
        setStatus("متن پیام کپی شد. می‌توانید آن را در کانال انتخابی جای‌گذاری کنید.", "success");
      } catch {
        setStatus("کپی خودکار در این مرورگر در دسترس نیست؛ از دکمه‌ی کانال ارتباطی استفاده کنید.", "error");
      }
    });
  }

  const sleepCheck = document.getElementById("sleep-check");
  if (sleepCheck) {
    const result = document.getElementById("sleep-result");
    sleepCheck.addEventListener("submit", (event) => {
      event.preventDefault();
      const checked = sleepCheck.querySelectorAll('input[type="checkbox"]:checked').length;
      const message = checked === 0
        ? "موردی را انتخاب نکردید؛ همین هم یک نقطه‌ی شروع برای مشاهده است."
        : "این فهرست تشخیص نیست. اگر چند مورد برای چند شب تکرار شده، یک هفته زمان و شرایط خواب را یادداشت کنید و در گفت‌وگوی اولیه مطرح کنید.";
      result.textContent = message;
      result.hidden = false;
    });
  }

  const screeningFilters = document.getElementById("screening-filters");
  if (screeningFilters) {
    const ageFilter = document.getElementById("screening-age");
    const topicFilter = document.getElementById("screening-topic");
    const cards = Array.from(document.querySelectorAll("[data-screening-card]"));
    const emptyState = document.getElementById("screening-empty");
    const count = document.getElementById("screening-count");
    const list = document.getElementById("screening-list");
    const picker = document.createElement("div");
    picker.className = "screening-picker";
    picker.setAttribute("role", "group");
    picker.setAttribute("aria-label", "انتخاب ابزار غربالگری");
    let selectedCard = null;

    const entries = cards.map((card, index) => {
      const toolId = card.querySelector("[data-screener]")?.dataset.screener || `tool-${index + 1}`;
      const code = card.querySelector(".screening-code")?.textContent.trim() || "ابزار غربالگری";
      const titleText = card.querySelector(".screening-entry-body h3")?.textContent.trim() || code;
      const topicText = card.querySelector(".screening-label")?.textContent.trim() || "غربالگری";
      const audienceText = card.querySelector(".screening-audience")?.textContent.trim() || "";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "screening-picker-button";
      button.setAttribute("aria-pressed", "false");
      card.id = `screening-card-${toolId}`;
      button.setAttribute("aria-controls", card.id);
      button.setAttribute("aria-label", `انتخاب ${code}: ${titleText}؛ ${topicText}؛ ${audienceText}`);

      const top = document.createElement("span");
      top.className = "screening-picker-top";
      const codeLabel = document.createElement("span");
      codeLabel.className = "screening-picker-code";
      codeLabel.dir = "ltr";
      codeLabel.textContent = code;
      const topicLabel = document.createElement("span");
      topicLabel.className = "screening-picker-topic";
      topicLabel.textContent = topicText;
      top.append(codeLabel, topicLabel);

      const title = document.createElement("span");
      title.className = "screening-picker-title";
      title.textContent = titleText;
      const audience = document.createElement("span");
      audience.className = "screening-picker-audience";
      audience.textContent = audienceText;
      button.append(top, title, audience);

      const returnButton = document.createElement("button");
      returnButton.type = "button";
      returnButton.className = "screening-return button button--secondary";
      returnButton.textContent = "بازگشت به فهرست ابزارها";
      card.querySelector(".screening-entry-body")?.prepend(returnButton);
      card.hidden = true;

      button.addEventListener("click", () => {
        cards.forEach((entry) => { entry.hidden = entry !== card; });
        entries.forEach((entry) => entry.button.setAttribute("aria-pressed", String(entry.card === card)));
        selectedCard = card;
        count.textContent = `ابزار ${code} انتخاب شد؛ پرسش‌ها در همین صفحه نمایش داده می‌شوند.`;
        card.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
        const heading = card.querySelector(".screening-entry-body h3");
        if (heading) {
          heading.setAttribute("tabindex", "-1");
          heading.focus({ preventScroll: true });
        }
      });

      returnButton.addEventListener("click", () => {
        card.hidden = true;
        button.setAttribute("aria-pressed", "false");
        selectedCard = null;
        count.textContent = `${new Intl.NumberFormat("fa-IR").format(entries.filter((entry) => !entry.button.hidden).length)} ابزار در فهرست هستند. برای شروع، یک ابزار را انتخاب کنید.`;
        picker.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
        button.focus({ preventScroll: true });
      });

      picker.append(button);
      return { card, button };
    });

    list.before(picker);

    const updateScreeningList = () => {
      let visible = 0;
      entries.forEach(({ card, button }) => {
        const matchesAge = !ageFilter.value || card.dataset.age === ageFilter.value;
        const matchesTopic = !topicFilter.value || card.dataset.topic === topicFilter.value;
        button.hidden = !(matchesAge && matchesTopic);
        if (!button.hidden) visible += 1;
      });
      if (selectedCard) {
        const selectedEntry = entries.find((entry) => entry.card === selectedCard);
        if (selectedEntry?.button.hidden) {
          selectedCard.hidden = true;
          selectedEntry.button.setAttribute("aria-pressed", "false");
          selectedCard = null;
        }
      }
      emptyState.hidden = visible > 0;
      count.textContent = selectedCard
        ? `ابزار انتخاب‌شده باز است؛ ${new Intl.NumberFormat("fa-IR").format(visible)} ابزار با فیلترهای فعلی پیدا شد.`
        : `${new Intl.NumberFormat("fa-IR").format(visible)} ابزار در فهرست هستند. برای شروع، یک ابزار را انتخاب کنید.`;
    };
    ageFilter.addEventListener("change", updateScreeningList);
    topicFilter.addEventListener("change", updateScreeningList);
    updateScreeningList();
  }

  /* The screening questionnaires themselves are rendered and scored by
     assets/js/screeners.js on the screening page. */
})();
