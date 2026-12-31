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
    let requestController = null;
    let requestVersion = 0;

    const setStatus = (text, state = "") => {
      status.textContent = text;
      status.hidden = !text;
      if (state) status.dataset.state = state;
      else delete status.dataset.state;
    };
    const clearPrepared = () => {
      if (prepareTimer) window.clearTimeout(prepareTimer);
      if (requestController) requestController.abort();
      requestController = null;
      requestVersion += 1;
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

    const audienceError = document.getElementById("audience-error");
    const clearAudienceError = () => {
      if (!bookingForm.querySelector('input[name="audience"]:checked')) return;
      audienceError.hidden = true;
      bookingForm.querySelectorAll('input[name="audience"]').forEach((choice) => choice.removeAttribute("aria-invalid"));
    };

    bookingForm.querySelectorAll("input, textarea, select").forEach((field) => {
      field.addEventListener("input", () => {
        field.removeAttribute("aria-invalid");
        if (errorFor[field.id]) errorFor[field.id].hidden = true;
        if (field.name === "audience") clearAudienceError();
        clearPrepared();
      });
      field.addEventListener("change", () => {
        field.removeAttribute("aria-invalid");
        if (errorFor[field.id]) errorFor[field.id].hidden = true;
        if (field.name === "audience") clearAudienceError();
        clearPrepared();
      });
    });

    const toLatinDigits = (value) => value.replace(/[۰-۹٠-٩]/g, (digit) => {
      const code = digit.charCodeAt(0);
      return String(code >= 0x06f0 ? code - 0x06f0 : code - 0x0660);
    });
    const liveContact = () => (window.__siteContent && window.__siteContent.contact) || {};
    const channelInfo = {
      whatsapp: { label: "واتس‌اپ", href: (text) => `${String(liveContact().whatsapp || "https://wa.me/989330962728").split("?")[0]}?text=${encodeURIComponent(text)}`, cta: "ادامه در واتس‌اپ", target: "_blank" },
      phone: { label: "تماس تلفنی", href: () => `tel:${liveContact().phoneE164 || "+989330962728"}`, cta: "تماس با نهال یحیی‌پور", target: "_self" },
      instagram: { label: "دایرکت اینستاگرام", href: () => liveContact().instagramDirect || "https://ig.me/m/nahalyahyapoor", cta: "بازکردن دایرکت اینستاگرام", target: "_blank" },
      telegram: { label: "تلگرام", href: () => liveContact().telegram || "https://t.me/Nahal_yhp", cta: "بازکردن تلگرام", target: "_blank" },
    };

    bookingForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      clearPrepared();
      const currentRequest = requestVersion;
      const data = new FormData(bookingForm);
      const selected = data.get("audience");
      const channel = channelInfo[data.get("channel")];
      const storeRequest = document.getElementById("booking-storage-consent").checked;
      if (!selected || !channel) {
        setStatus("برای ساخت پیام، مسیر مراجعه و راه ارتباطی را انتخاب کنید.", "error");
        return;
      }

      const name = String(data.get("name") || "").trim();
      const contact = toLatinDigits(String(data.get("contact") || "").trim());
      const topic = String(data.get("topic") || "").trim();
      let storageMessage = storeRequest
        ? "درخواست برای پیگیری ذخیره نشد؛ پیام را می‌توانید خودتان ارسال کنید."
        : "درخواست در سامانه ذخیره نمی‌شود؛ فقط متن پیام در همین مرورگر آماده می‌شود.";
      submitButton.disabled = true;
      submitButton.textContent = storeRequest ? "در حال ثبت و آماده‌سازی…" : "در حال آماده‌سازی پیام…";
      bookingForm.setAttribute("aria-busy", "true");
      setStatus(storeRequest ? "در حال ذخیرهٔ اطلاعات حداقلی با رضایت شما…" : "پیام در همین مرورگر آماده می‌شود؛ اطلاعاتی به سامانه فرستاده نمی‌شود.");

      if (storeRequest) {
        const config = window.ASSESSMENT_CONFIG || {};
        const controller = new AbortController();
        requestController = controller;
        const timeout = window.setTimeout(() => controller.abort(), 12000);
        try {
          if (!config.endpoint || !config.publishableKey) throw new Error("backend_not_configured");
          const response = await fetch(config.endpoint, {
            method: "POST",
            headers: { apikey: config.publishableKey, "Content-Type": "application/json" },
            cache: "no-store",
            signal: controller.signal,
            body: JSON.stringify({
              action: "booking",
              bookingConsent: true,
              name,
              audienceGroup: selected === "فرزندم" ? "children" : "adults",
              channel: data.get("channel"),
              contactDetail: contact,
              consentVersion: "booking-consent-fa-v1",
            }),
          });
          const result = await response.json().catch(() => ({}));
          if (!response.ok || result.stored !== true) throw new Error(result.error || "booking_request_failed");
          storageMessage = "اطلاعات حداقلی درخواست برای پیگیری ذخیره شد؛ متن موضوع فقط در پیام شماست.";
        } catch {
          storageMessage = "ذخیره‌سازی انجام نشد؛ پیام را می‌توانید خودتان ارسال کنید یا بعداً دوباره تلاش کنید.";
        } finally {
          window.clearTimeout(timeout);
          requestController = null;
        }
        if (currentRequest !== requestVersion) return;
      }

      prepareTimer = window.setTimeout(() => {
        if (currentRequest !== requestVersion) return;
        try {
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
          setStatus(`${storageMessage} برای ارسال، دکمهٔ کانال انتخابی را بزنید و پیام را خودتان بفرستید.`, storeRequest && storageMessage.startsWith("ذخیره‌سازی انجام نشد") ? "error" : "success");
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
    const categoryFilter = document.getElementById("screening-category");
    const topicFilter = document.getElementById("screening-topic");
    const searchField = document.getElementById("screening-search");
    const cards = Array.from(document.querySelectorAll("[data-screening-card]"));
    const sections = Array.from(document.querySelectorAll("[data-screening-section]"));
    const emptyState = document.getElementById("screening-empty");
    const count = document.getElementById("screening-count");
    const formatCount = new Intl.NumberFormat("fa-IR");
    const normalize = (value) => String(value || "")
      .toLocaleLowerCase("fa")
      .replace(/[\u064b-\u065f\u0670]/g, "")
      .replace(/[\s\u200c]+/g, " ")
      .trim();

    const updateScreeningDirectory = () => {
      const query = normalize(searchField.value);
      let visible = 0;
      cards.forEach((card) => {
        const matchesCategory = !categoryFilter.value || card.dataset.group === categoryFilter.value;
        const matchesTopic = !topicFilter.value || card.dataset.topic === topicFilter.value;
        const matchesSearch = !query || normalize(card.textContent).includes(query);
        card.hidden = !(matchesCategory && matchesTopic && matchesSearch);
        if (!card.hidden) visible += 1;
      });
      sections.forEach((section) => {
        section.hidden = !section.querySelector("[data-screening-card]:not([hidden])");
      });
      emptyState.hidden = visible > 0;
      count.textContent = visible
        ? `${formatCount.format(visible)} کارت برای مرور پیدا شد.`
        : "کارت منطبقی پیدا نشد؛ فیلترها را تغییر دهید.";
    };

    categoryFilter.addEventListener("change", updateScreeningDirectory);
    topicFilter.addEventListener("change", updateScreeningDirectory);
    searchField.addEventListener("input", updateScreeningDirectory);
    updateScreeningDirectory();
  }
})();
