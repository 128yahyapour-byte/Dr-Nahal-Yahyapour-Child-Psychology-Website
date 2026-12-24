(() => {
  const root = document.documentElement;
  root.classList.add("has-js");

  const themeButton = document.getElementById("theme-toggle");
  const themeColor = document.querySelector('meta[name="theme-color"]');
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const themeKey = "nahal-site-theme";
  const readStoredTheme = () => {
    try { return localStorage.getItem(themeKey); } catch { return null; }
  };
  const writeStoredTheme = (theme) => {
    try { localStorage.setItem(themeKey, theme); } catch { /* Storage can be unavailable in private browsing. */ }
  };
  const applyTheme = (theme) => {
    const selectedTheme = theme === "light" || theme === "dark" ? theme : null;
    if (selectedTheme) root.dataset.theme = selectedTheme;
    else root.removeAttribute("data-theme");
    const dark = selectedTheme === "dark" || (!selectedTheme && systemTheme.matches);
    if (themeColor) themeColor.content = dark ? "#1A1816" : "#F7F4EF";
    if (!themeButton) return;
    themeButton.setAttribute("aria-label", dark ? "فعال‌کردن زمینه روشن" : "فعال‌کردن زمینه تاریک");
    themeButton.setAttribute("aria-pressed", String(dark));
  };
  applyTheme(readStoredTheme());
  systemTheme.addEventListener?.("change", () => {
    if (!readStoredTheme()) applyTheme(null);
  });
  themeButton?.addEventListener("click", () => {
    const current = root.dataset.theme || (systemTheme.matches ? "dark" : "light");
    const next = current === "dark" ? "light" : "dark";
    writeStoredTheme(next);
    applyTheme(next);
  });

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

  const revealTargets = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const observer = new IntersectionObserver((entries, currentObserver) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          currentObserver.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -24px 0px" });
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
    const updateScreeningList = () => {
      let visible = 0;
      cards.forEach((card) => {
        const matchesAge = !ageFilter.value || card.dataset.age === ageFilter.value;
        const matchesTopic = !topicFilter.value || card.dataset.topic === topicFilter.value;
        card.hidden = !(matchesAge && matchesTopic);
        if (!card.hidden) visible += 1;
      });
      emptyState.hidden = visible > 0;
      count.textContent = `${new Intl.NumberFormat("fa-IR").format(visible)} ابزار در فهرست هستند.`;
    };
    ageFilter.addEventListener("change", updateScreeningList);
    topicFilter.addEventListener("change", updateScreeningList);
    updateScreeningList();
  }

  /* Interactive screeners: answers stay in the page, nothing is sent or stored. */
  const screenForms = document.querySelectorAll("[data-screen-form]");
  if (screenForms.length) {
    const faNumber = (value) => new Intl.NumberFormat("fa-IR").format(value);
    const reversePssItems = [4, 5, 7, 8];

    const scoreScreener = (tool, answers) => {
      if (tool === "phq15") {
        const total = answers.reduce((sum, value) => sum + value, 0);
        let band = "شدت بالا (۱۵ تا ۳۰)";
        if (total <= 4) band = "زیر آستانه‌ی خفیف (۰ تا ۴)";
        else if (total <= 9) band = "شدت خفیف (۵ تا ۹)";
        else if (total <= 14) band = "شدت متوسط (۱۰ تا ۱۴)";
        return {
          score: `مجموع امتیاز: ${faNumber(total)} از ۳۰`,
          band,
          note: "این نتیجه غربالگری است، نه تشخیص. این امتیاز شدت علائم جسمانی را نشان می‌دهد و درباره‌ی علت آن‌ها چیزی نمی‌گوید؛ علائم جسمانی می‌توانند علت پزشکی داشته باشند، پس بررسی پزشکی را کنار نگذارید.",
          source: "منبع پرسش‌ها و آستانه‌ها: PHQ‑15، Kroenke و همکاران (۲۰۰۲). نسخه‌ی فارسی: Dadfar و همکاران (۲۰۲۰).",
        };
      }
      if (tool === "pss10") {
        const total = answers.reduce((sum, value, index) => sum + (reversePssItems.includes(index + 1) ? 4 - value : value), 0);
        let band = "استرس ادراک‌شده‌ی بالا (۲۷ تا ۴۰)";
        if (total <= 13) band = "استرس ادراک‌شده‌ی پایین (۰ تا ۱۳)";
        else if (total <= 26) band = "استرس ادراک‌شده‌ی متوسط (۱۴ تا ۲۶)";
        return {
          score: `مجموع امتیاز: ${faNumber(total)} از ۴۰`,
          band,
          note: "این نتیجه غربالگری است، نه تشخیص. استرس ادراک‌شده به شرایط زندگی و رویدادهای اخیر وابسته است؛ امتیاز بالا نشانه‌ی تشخیص اختلال اضطراب یا افسردگی نیست و امتیاز پایین هم به معنای نبود فشار روانی در همه‌ی ابعاد زندگی نیست.",
          source: "منبع پرسش‌ها و نمره‌گذاری: مقیاس استرس ادراک‌شده‌ی کوهن (Cohen و همکاران، ۱۹۸۳). نسخه‌ی فارسی: Maroufizadeh و همکاران (۲۰۱۴).",
        };
      }
      const positives = answers.reduce((count, value, index) => {
        const threshold = index < 3 ? 2 : 3;
        return value >= threshold ? count + 1 : count;
      }, 0);
      return {
        score: `موارد مثبت: ${faNumber(positives)} از ۶`,
        band: positives >= 4
          ? "الگوی پاسخ‌ها با نشانه‌های ADHD در بزرگسالان سازگار است (۴ مورد مثبت یا بیشتر)"
          : "تعداد موارد مثبت به آستانه‌ی ۴ نرسید",
        note: positives >= 4
          ? "این نتیجه غربالگری است، نه تشخیص. برای بررسی بیشتر، ارزیابی تخصصی با مصاحبه‌ی بالینی و بررسی سابقه‌ی کودکی توصیه می‌شود؛ نشانه‌های توجه و تمرکز می‌توانند منشأ دیگری مانند خواب، اضطراب یا خلق پایین داشته باشند."
          : "این نتیجه غربالگری است، نه تشخیص. رسیدن نکردن به آستانه، ADHD را رد نمی‌کند؛ اگر نشانه‌ها در کار، درس یا روابط آزارتان می‌دهد، با متخصص مطرح کنید.",
        source: "منبع پرسش‌ها و قاعده‌ی مثبت‌شمردن: ASRS‑v1.1 Screener، سازمان جهانی بهداشت (Kessler و همکاران، ۲۰۰۷). نسخه‌ی فارسی: Mousavi و همکاران (۲۰۲۰).",
      };
    };

    screenForms.forEach((form) => {
      const tool = form.dataset.screenForm;
      const prefix = form.dataset.screenPrefix;
      const itemCount = Number(form.dataset.screenItems);
      const result = document.getElementById(form.dataset.screenResult);
      if (!result) return;

      const clearResult = () => {
        result.hidden = true;
        result.textContent = "";
        delete result.dataset.state;
      };

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const answers = [];
        let firstMissing = null;
        for (let index = 1; index <= itemCount; index += 1) {
          const name = `${prefix}-${String(index).padStart(2, "0")}`;
          const checked = form.querySelector(`input[name="${name}"]:checked`);
          if (!checked && !firstMissing) firstMissing = form.querySelector(`input[name="${name}"]`);
          answers.push(checked ? Number(checked.value) : null);
        }
        if (firstMissing) {
          result.dataset.state = "incomplete";
          result.textContent = "برای دیدن نتیجه، به همه‌ی پرسش‌ها پاسخ دهید.";
          result.hidden = false;
          firstMissing.focus();
          return;
        }
        const outcome = scoreScreener(tool, answers);
        result.dataset.state = "complete";
        result.innerHTML = `<p class="screen-result-score">${outcome.score}</p><p class="screen-result-band">${outcome.band}</p><p class="screen-result-note">${outcome.note}</p><p class="screen-result-source">${outcome.source}</p>`;
        result.hidden = false;
      });

      form.addEventListener("reset", () => { window.setTimeout(clearResult, 0); });
      form.addEventListener("change", clearResult);
    });
  }
})();
