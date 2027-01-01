(() => {
  const config = window.ASSESSMENT_CONFIG || {};
  const status = document.getElementById("report-status");
  const content = document.getElementById("report-content");
  const resultHost = document.getElementById("report-result");
  if (!status || !content || !resultHost) return;

  const setStatus = (message, state = "") => {
    status.textContent = message;
    status.dataset.state = state;
    status.hidden = false;
  };

  const formatDate = (value) => {
    try {
      return new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "Asia/Tehran",
      }).format(new Date(value));
    } catch {
      return "";
    }
  };

  const friendlyError = (error) => {
    const messages = {
      report_unavailable: "این پیوند گزارش معتبر نیست یا مهلت آن به پایان رسیده است. برای دریافت پیوند تازه، ارزیابی باید دوباره کامل شود.",
      backend_not_configured: "اتصال امن گزارش هنوز آماده نشده است؛ اطلاعاتی نمایش داده نشد.",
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

  const fa = (value) => {
    try {
      return new Intl.NumberFormat("fa-IR").format(value);
    } catch {
      return String(value);
    }
  };

  const renderReport = (report) => {
    resultHost.replaceChildren();
    const heading = document.createElement("p");
    heading.className = "assessment-result-score";
    heading.textContent = report.toolTitle || "گزارش ارزیابی";
    resultHost.append(heading);

    const addLine = (label, value) => {
      if (!value) return;
      const line = document.createElement("p");
      line.textContent = `${label}: ${value}`;
      resultHost.append(line);
    };
    addLine("شناسهٔ ارزیابی", report.id);
    addLine("گروه و بازهٔ سنی", [report.groupLabel, report.ageBandLabel].filter(Boolean).join(" · "));
    addLine("زمان تکمیل", formatDate(report.completedAt));
    if (report.score && typeof report.score.total === "number" && typeof report.score.maximum === "number") {
      addLine("نتیجهٔ خام", `${fa(report.score.total)} از ${fa(report.score.maximum)}`);
    }
    const interpretation = report.score && report.score.interpretation;
    if (interpretation && typeof interpretation.label === "string" && interpretation.label.trim()) {
      const description = typeof interpretation.description === "string" && interpretation.description.trim()
        ? ` — ${interpretation.description}` : "";
      addLine("تفسیر غربالگری", `${interpretation.label}${description}`);
    }
    if (report.score && Array.isArray(report.score.subscales)) {
      report.score.subscales.forEach((subscale) => {
        if (!subscale || typeof subscale.label !== "string" || typeof subscale.total !== "number" || typeof subscale.maximum !== "number") return;
        const band = subscale.interpretation && typeof subscale.interpretation.label === "string"
          ? ` — ${subscale.interpretation.label}` : "";
        addLine(subscale.label, `${fa(subscale.total)} از ${fa(subscale.maximum)}${band}`);
      });
    }
    addLine("نسخهٔ نمره‌گذاری", report.scoringVersion);
    addLine("اعتبار این پیوند تا", formatDate(report.expiresAt));

    const disclaimer = document.createElement("p");
    disclaimer.className = "field-hint";
    disclaimer.textContent = report.disclaimer || "این گزارش نتیجهٔ یک ابزار غربالگری است و تشخیص قطعی نیست.";
    resultHost.append(disclaimer);

    const privacy = document.createElement("p");
    privacy.className = "field-hint";
    privacy.textContent = "این گزارش پاسخ‌های خام آزمون را نمایش نمی‌دهد. برای تفسیر آن می‌توانید با متخصص واجد صلاحیت گفت‌وگو کنید.";
    resultHost.append(privacy);
  };

  const params = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const reportId = (params.get("id") || "").trim().toLowerCase();
  const reportToken = (hash.get("k") || "").trim();

  if (!/^[a-f0-9]{32}$/.test(reportId) || !/^[a-f0-9]{64}$/i.test(reportToken)) {
    setStatus("پیوند گزارش کامل یا معتبر نیست. پیوند امن نمایش‌داده‌شده پس از تکمیل ارزیابی را دوباره باز کنید.", "error");
    return;
  }

  (async () => {
    try {
      const data = await callBackend({ action: "report", reportId, reportToken });
      if (!data.report || !data.report.id) throw new Error("report_unavailable");
      renderReport(data.report);
      status.hidden = true;
      content.hidden = false;
    } catch (error) {
      setStatus(friendlyError(error), "error");
    }
  })();
})();
