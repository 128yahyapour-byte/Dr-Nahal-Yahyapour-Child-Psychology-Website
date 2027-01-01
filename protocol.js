(() => {
  const config = window.ASSESSMENT_CONFIG || {};
  const status = document.getElementById("protocol-status");
  const content = document.getElementById("protocol-content");
  const docHost = document.getElementById("protocol-doc");
  const printButton = document.getElementById("protocol-print");
  if (!status || !content || !docHost) return;

  const setStatus = (message, state = "") => {
    status.textContent = message;
    status.dataset.state = state;
    status.hidden = false;
  };

  const formatDate = (value) => {
    if (!value) return "—";
    try {
      const date = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? new Date(`${value}T12:00:00Z`) : new Date(value);
      if (Number.isNaN(date.getTime())) return String(value);
      return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        dateStyle: "medium",
        timeZone: "Asia/Tehran",
      }).format(date);
    } catch {
      return String(value || "");
    }
  };

  const friendlyError = (error) => {
    const messages = {
      protocol_unavailable: "این پیوند معتبر نیست، مهلت آن به پایان رسیده یا دسترسی به آن باطل شده است.",
      backend_not_configured: "اتصال امن پروتکل هنوز آماده نشده است؛ اطلاعاتی نمایش داده نشد.",
      backend_not_ready: "سامانهٔ ارزیابی هنوز آماده نیست؛ کمی بعد دوباره تلاش کنید.",
      request_too_large: "درخواست بزرگ‌تر از حد مجاز بود.",
    };
    if (messages[error?.message]) return messages[error.message];
    return "ارتباط با سامانه برقرار نشد؛ کمی بعد دوباره تلاش کنید.";
  };

  const callBackend = async (payload) => {
    if (!config.endpoint || !config.publishableKey) throw new Error("backend_not_configured");
    const response = await fetch(config.endpoint, {
      method: "POST",
      headers: {
        apikey: config.publishableKey,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify(payload),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "request_failed");
    return body;
  };

  const appendSection = (title, body) => {
    const hasList = Array.isArray(body) && body.length > 0;
    const hasText = typeof body === "string" && body.trim().length > 0;
    if (!hasList && !hasText) return;
    const section = document.createElement("section");
    section.className = "protocol-section";
    const heading = document.createElement("h3");
    heading.textContent = title;
    section.append(heading);
    if (hasList) {
      const list = document.createElement("ul");
      body.forEach((item) => {
        const entry = document.createElement("li");
        entry.textContent = String(item);
        list.append(entry);
      });
      section.append(list);
    } else {
      const paragraph = document.createElement("p");
      paragraph.textContent = body;
      section.append(paragraph);
    }
    docHost.append(section);
  };

  const renderProtocol = (protocol) => {
    docHost.replaceChildren();
    const header = document.createElement("header");
    header.className = "protocol-doc-header";
    const badge = document.createElement("span");
    badge.className = "protocol-badge";
    badge.textContent = "پروتکل تأییدشده";
    const title = document.createElement("h2");
    title.id = "protocol-doc-title";
    title.textContent = protocol.title || "پروتکل مداخلهٔ شناختی–رفتاری (CBT)";
    const meta = document.createElement("p");
    meta.textContent = `${protocol.instrumentTitle || "ابزار ارزیابی"} · تاریخ تأیید: ${formatDate(protocol.approvedAt)}`;
    header.append(badge, title, meta);
    docHost.append(header);

    appendSection("خلاصهٔ ارزیابی", protocol.assessmentSummary || "");
    appendSection("اهداف کوتاه‌مدت", protocol.shortTermGoals);
    appendSection("اهداف بلندمدت", protocol.longTermGoals);
    appendSection("تکنیک‌ها", protocol.techniques);
    appendSection("تمرین خانه", protocol.homework);
    appendSection("آموزش والدین", protocol.parentTraining);
    appendSection("شاخص‌های پیشرفت", protocol.progressIndicators);
    if (protocol.reviewTiming) appendSection("زمان بازبینی", protocol.reviewTiming);
    if (protocol.reviewDate) {
      const reviewDate = document.createElement("p");
      reviewDate.className = "protocol-review-date";
      reviewDate.textContent = `تاریخ بازبینی: ${formatDate(protocol.reviewDate)}`;
      docHost.append(reviewDate);
    }

    const footer = document.createElement("footer");
    footer.className = "protocol-doc-footer";
    const validity = document.createElement("p");
    validity.textContent = `اعتبار این پیوند تا ${formatDate(protocol.expiresAt)} است و پس از آن یا با حذف پرونده از کار می‌افتد.`;
    const privacy = document.createElement("p");
    privacy.textContent = "این صفحه پاسخ‌های خام ارزیابی، داده‌های هویتی یا یادداشت‌های داخلی درمانگر را نمایش نمی‌دهد.";
    const disclaimer = document.createElement("p");
    disclaimer.textContent = "این سند برنامهٔ توافق‌شده با درمانگر است و جای ارزیابی یا درمان تخصصی را نمی‌گیرد.";
    footer.append(validity, privacy, disclaimer);
    docHost.append(footer);
  };

  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const token = (params.get("k") || "").trim();

  if (!/^[a-f0-9]{64}$/i.test(token)) {
    setStatus("پیوند پروتکل کامل یا معتبر نیست. پیوند امن نمایش‌داده‌شده توسط درمانگر را دوباره باز کنید.", "error");
    return;
  }

  if (printButton) printButton.addEventListener("click", () => window.print());

  (async () => {
    try {
      const data = await callBackend({ action: "protocol", token });
      if (!data.protocol) throw new Error("protocol_unavailable");
      renderProtocol(data.protocol);
      status.hidden = true;
      content.hidden = false;
    } catch (error) {
      setStatus(friendlyError(error), "error");
    }
  })();
})();
