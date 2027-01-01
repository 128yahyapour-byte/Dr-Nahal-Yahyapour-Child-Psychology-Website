(() => {
  const selectionForm = document.getElementById("assessment-selection");
  if (!selectionForm) return;

  const config = window.ASSESSMENT_CONFIG || {};
  const groups = Array.from(selectionForm.querySelectorAll('input[name="group"]'));
  const toolList = document.getElementById("assessment-tool-list");
  const continueButton = document.getElementById("assessment-continue");
  const selectionError = document.getElementById("assessment-selection-error");
  const status = document.getElementById("assessment-status");
  const progress = document.getElementById("assessment-progress");
  const progressFill = document.getElementById("assessment-progress-fill");
  const stepTitle = document.getElementById("assessment-step-title");
  const stepLabel = document.getElementById("assessment-step-label");
  const participantStage = document.getElementById("assessment-participant-stage");
  const participantForm = document.getElementById("assessment-participant-form");
  const participantError = document.getElementById("assessment-participant-error");
  const ageBandSelect = document.getElementById("assessment-age-band");
  const respondentNote = document.getElementById("assessment-respondent-note");
  const consentStage = document.getElementById("assessment-consent-stage");
  const consentForm = document.getElementById("assessment-consent-form");
  const consentError = document.getElementById("assessment-consent-error");
  const guardianWrap = document.getElementById("assessment-guardian-wrap");
  const guardianConsent = document.getElementById("assessment-guardian-consent");
  const guardianRelationship = document.getElementById("assessment-guardian-relationship");
  const assentWrap = document.getElementById("assessment-assent-wrap");
  const participantAssent = document.getElementById("assessment-participant-assent");
  const explicitConsent = document.getElementById("assessment-explicit-consent");
  const resumeForm = document.getElementById("assessment-resume-form");
  const resumeCodeField = document.getElementById("assessment-resume-code");
  const questionForm = document.getElementById("assessment-question-form");
  const questionContent = document.getElementById("assessment-question-content");
  const questionError = document.getElementById("assessment-question-error");
  const questionSubmit = document.getElementById("assessment-question-submit");
  const sessionStage = document.getElementById("assessment-session-stage");
  const resultStage = document.getElementById("assessment-result-stage");
  const tokenPanel = document.getElementById("assessment-token-panel");
  const tokenOutput = document.getElementById("assessment-resume-token");
  const resultOutput = document.getElementById("assessment-result");
  const reportPanel = document.getElementById("assessment-report-panel");
  const reportIdOutput = document.getElementById("assessment-report-id");
  const reportExpiry = document.getElementById("assessment-report-expiry");
  const reportOpenLink = document.getElementById("assessment-report-open");
  const reportCopyButton = document.getElementById("assessment-report-copy");
  const emailForm = document.getElementById("assessment-email-form");
  const emailInput = document.getElementById("assessment-report-email");
  const emailConsent = document.getElementById("assessment-email-consent");
  const emailError = document.getElementById("assessment-email-error");
  const emailStatus = document.getElementById("assessment-email-status");
  const emailSubmit = document.getElementById("assessment-email-submit");
  const emailNote = document.getElementById("assessment-email-note");
  const CONSENT_VERSION = "assessment-consent-fa-v5";
  const groupLabels = {
    children: "کودک یا نوجوان پاسخ می‌دهد",
    parents: "والد یا سرپرست دربارهٔ کودک پاسخ می‌دهد",
    adults: "بزرگسالان",
  };
  const ageBands = [
    { value: "under_7", label: "کمتر از ۷ سال" },
    { value: "7_11", label: "۷ تا ۱۱ سال" },
    { value: "12_17", label: "۱۲ تا ۱۷ سال" },
    { value: "18_24", label: "۱۸ تا ۲۴ سال" },
    { value: "25_44", label: "۲۵ تا ۴۴ سال" },
    { value: "45_64", label: "۴۵ تا ۶۴ سال" },
    { value: "65_plus", label: "۶۵ سال و بیشتر" },
  ];
  const knownUnavailable = [];
  const query = new URLSearchParams(window.location.search);
  const requestedGroup = (query.get("group") || "").trim();
  const requestedTool = (query.get("tool") || "").trim();
  const numberFormat = new Intl.NumberFormat("fa-IR");
  const fa = (value) => numberFormat.format(value);
  const range = (from, to) => Array.from({ length: to - from + 1 }, (_, index) => `q${from + index}`);
  // Client-side reading of the raw total and subscale sums, only for the exact scoring versions seeded on the backend.
  const scoreGuides = {
    "phq9-fa|phq9-total-v1": { min: 0, max: 3, total: [[0, 4, "حداقل یا هیچ"], [5, 9, "خفیف"], [10, 14, "متوسط"], [15, 19, "نسبتاً شدید"], [20, 27, "شدید"]] },
    "gad7-fa|gad7-total-v1": { min: 0, max: 3, total: [[0, 4, "حداقل"], [5, 9, "خفیف"], [10, 14, "متوسط"], [15, 21, "شدید"]] },
    "who5-fa|who5-total-v1": { min: 0, max: 5, total: [[0, 12, "بهزیستی نامطلوب"], [13, 25, "بهزیستی مطلوب"]], extra: "امتیاز ۰ تا ۱۰۰ برابر است با امتیاز خام ضربدر ۴." },
    "phq15-fa|phq15-total-v1": { min: 0, max: 2, total: [[0, 4, "زیر آستانهٔ خفیف"], [5, 9, "خفیف"], [10, 14, "متوسط"], [15, 30, "شدید"]] },
    "pss10-fa|pss10-total-v1": { min: 0, max: 4, reverse: ["q4", "q5", "q7", "q8"], total: [[0, 13, "استرس ادراک‌شدهٔ پایین"], [14, 26, "استرس ادراک‌شدهٔ متوسط"], [27, 40, "استرس ادراک‌شدهٔ بالا"]] },
    "bdi2-fa|bdi2-total-v1": { min: 0, max: 3, total: [[0, 13, "حداقل"], [14, 19, "خفیف"], [20, 28, "متوسط"], [29, 63, "شدید"]] },
    "bai-fa|bai-total-v1": { min: 0, max: 3, total: [[0, 7, "حداقل"], [8, 15, "خفیف"], [16, 25, "متوسط"], [26, 63, "شدید"]] },
    "fss-fa|fss-total-v1": { min: 1, max: 7, total: [[9, 35, "زیر آستانه"], [36, 63, "خستگی شدید"]] },
    "sapas-fa|sapas-total-v1": { min: 0, max: 1, reverse: ["q3"], total: [[0, 2, "زیر آستانه"], [3, 8, "بالای آستانه"]] },
    "crafft-21-fa|crafft-total-v1": { min: 0, max: 1, total: [[0, 1, "کمتر از دو امتیاز"], [2, 6, "دو امتیاز یا بیشتر"]] },
    "sdq-parent-fa|sdq-parent-total-v1": { min: 0, max: 2, reverse: ["q7", "q11", "q14", "q21", "q25"], scales: [
      { label: "نشانه‌های هیجانی", ids: ["q3", "q8", "q13", "q16", "q24"], bands: [[0, 3, "نزدیک به میانگین"], [4, 4, "مرزی"], [5, 10, "بالا"]] },
      { label: "مشکلات رفتاری", ids: ["q5", "q7", "q12", "q18", "q22"], reverse: ["q7"], bands: [[0, 2, "نزدیک به میانگین"], [3, 3, "مرزی"], [4, 10, "بالا"]] },
      { label: "بیش‌فعالی و بی‌توجهی", ids: ["q2", "q10", "q15", "q21", "q25"], reverse: ["q21", "q25"], bands: [[0, 5, "نزدیک به میانگین"], [6, 6, "مرزی"], [7, 10, "بالا"]] },
      { label: "مشکلات رابطه با همسالان", ids: ["q6", "q11", "q14", "q19", "q23"], reverse: ["q11", "q14"], bands: [[0, 2, "نزدیک به میانگین"], [3, 3, "مرزی"], [4, 10, "بالا"]] },
      { label: "رفتار اجتماعی مثبت", ids: ["q1", "q4", "q9", "q17", "q20"], bands: [[0, 4, "پایین"], [5, 5, "مرزی"], [6, 10, "نزدیک به میانگین"]] }
    ] },
    "scared-child-fa|scared-child-total-v1": { min: 0, max: 2, total: [[0, 24, "زیر آستانه"], [25, 30, "۲۵ یا بیشتر"], [31, 82, "بالای ۳۰"]], scales: [
      { label: "هراس و علائم جسمانی", ids: ["q1", "q6", "q9", "q12", "q15", "q18", "q19", "q22", "q24", "q27", "q30", "q34", "q38"], bands: [[0, 6, "زیر آستانه"], [7, 26, "بالای آستانه"]] },
      { label: "اضطراب فراگیر", ids: ["q5", "q7", "q14", "q21", "q23", "q28", "q33", "q35", "q37"], bands: [[0, 8, "زیر آستانه"], [9, 18, "بالای آستانه"]] },
      { label: "اضطراب جدایی", ids: ["q4", "q8", "q13", "q16", "q20", "q25", "q29", "q31"], bands: [[0, 4, "زیر آستانه"], [5, 16, "بالای آستانه"]] },
      { label: "اضطراب اجتماعی", ids: ["q3", "q10", "q26", "q32", "q39", "q40", "q41"], bands: [[0, 7, "زیر آستانه"], [8, 14, "بالای آستانه"]] },
      { label: "اجتناب از مدرسه", ids: ["q2", "q11", "q17", "q36"], bands: [[0, 2, "زیر آستانه"], [3, 8, "بالای آستانه"]] }
    ] },
    "psc17-parent-fa|psc17-total-v1": { min: 0, max: 2, total: [[0, 14, "زیر آستانه"], [15, 34, "بالای آستانه"]], scales: [
      { label: "درون‌سازی‌شده", ids: ["q2", "q6", "q9", "q11", "q15"], bands: [[0, 4, "زیر آستانه"], [5, 10, "بالای آستانه"]] },
      { label: "توجه", ids: ["q1", "q3", "q7", "q13", "q17"], bands: [[0, 6, "زیر آستانه"], [7, 10, "بالای آستانه"]] },
      { label: "برون‌سازی‌شده", ids: ["q4", "q5", "q8", "q10", "q12", "q14", "q16"], bands: [[0, 6, "زیر آستانه"], [7, 14, "بالای آستانه"]] }
    ] },
    "dass21-fa|dass21-total-v1": { min: 0, max: 3, scales: [
      { label: "افسردگی", ids: ["q3", "q5", "q10", "q13", "q16", "q17", "q21"], bands: [[0, 4, "طبیعی"], [5, 6, "خفیف"], [7, 10, "متوسط"], [11, 13, "شدید"], [14, 21, "بسیار شدید"]] },
      { label: "اضطراب", ids: ["q2", "q4", "q7", "q9", "q15", "q19", "q20"], bands: [[0, 3, "طبیعی"], [4, 4, "خفیف"], [5, 7, "متوسط"], [8, 9, "شدید"], [10, 21, "بسیار شدید"]] },
      { label: "استرس", ids: ["q1", "q6", "q8", "q11", "q12", "q14", "q18"], bands: [[0, 7, "طبیعی"], [8, 9, "خفیف"], [10, 12, "متوسط"], [13, 16, "شدید"], [17, 21, "بسیار شدید"]] }
    ], extra: "نمرهٔ هر زیرمقیاس نمرهٔ خام است؛ برای مقایسه با مرزهای نسخهٔ ۴۲ گویه‌ای در ۲ ضرب می‌شود." },
    "asrs-18-fa|asrs18-total-v1": { min: 0, max: 4, scales: [
      { label: "بی‌توجهی", ids: range(1, 9) },
      { label: "بیش‌فعالی و تکانش‌گری", ids: range(10, 18) }
    ] },
    "ysq-short-fa|ysq36-total-v1": { min: 0, max: 5, limit: 3, scales: [
      { label: "محرومیت هیجانی", ids: ["q1", "q2"] },
      { label: "رهاشدگی", ids: ["q3"] },
      { label: "بی‌اعتمادی و بدرفتاری", ids: ["q4", "q5"] },
      { label: "انزوای اجتماعی", ids: ["q6", "q7"] },
      { label: "وابستگی", ids: ["q8", "q9"] },
      { label: "آسیب‌پذیری", ids: ["q10", "q11"] },
      { label: "گرفتارشدن با والدین", ids: ["q12"] },
      { label: "شکست", ids: ["q13", "q29"] },
      { label: "نقص و شرم", ids: ["q24", "q30"] },
      { label: "استحقاق", ids: ["q15", "q16"] },
      { label: "خودکنترلی ناکافی", ids: ["q17", "q25"] },
      { label: "اطاعت و تسلیم", ids: ["q18", "q26"] },
      { label: "ایثار و فداکاری", ids: ["q19", "q35", "q36"] },
      { label: "سرکوب هیجانی", ids: ["q20", "q33"] },
      { label: "معیارهای سخت‌گیرانه", ids: ["q14", "q21", "q31"] },
      { label: "تأییدطلبی", ids: ["q22", "q32", "q34"] },
      { label: "بدبینی و منفی‌نگری", ids: ["q23"] },
      { label: "سخت‌گیری و تنبیه‌گری", ids: ["q27", "q28"] }
    ], extra: "سه طرحوارهٔ برتر بر پایهٔ نسبت نمره به بیشترین نمرهٔ همان طرحواره نمایش داده می‌شود." }
  };
  scoreGuides["sdq-self-fa|sdq-self-total-v1"] = scoreGuides["sdq-parent-fa|sdq-parent-total-v1"];
  scoreGuides["scared-parent-fa|scared-parent-total-v1"] = scoreGuides["scared-child-fa|scared-child-total-v1"];
  let pendingTool = requestedTool;
  let catalog = knownUnavailable;
  let selectedGroup = "";
  let selectedInstrument = null;
  let participant = null;
  let activeSession = null;
  let reportUrl = "";

  const stages = {
    selection: document.getElementById("assessment-selection-stage"),
    participant: participantStage,
    consent: consentStage,
    session: sessionStage,
    result: resultStage,
  };

  const setStatus = (message, state = "") => {
    status.textContent = message;
    status.dataset.state = state;
  };

  const setProgress = (value, maximum, title, label) => {
    const total = Math.max(1, maximum);
    const current = Math.max(0, Math.min(total, value));
    progress?.setAttribute("aria-valuemax", String(total));
    progress?.setAttribute("aria-valuenow", String(current));
    if (progressFill) progressFill.style.transform = `scaleX(${current / total})`;
    if (stepTitle) stepTitle.textContent = title;
    if (stepLabel) stepLabel.textContent = label;
  };

  const showStage = (name) => {
    Object.entries(stages).forEach(([key, element]) => {
      if (element) element.hidden = key !== name;
    });
    stages[name]?.focus({ preventScroll: true });
  };

  const setFormBusy = (form, busy) => {
    form?.querySelectorAll("button").forEach((button) => {
      button.disabled = busy;
    });
  };

  const friendlyError = (error) => {
    const messages = {
      backend_not_configured: "اتصال امن ارزیابی هنوز آماده نشده است. اطلاعاتی ارسال نشد.",
      backend_not_ready: "سامانهٔ ارزیابی هنوز آماده نیست. کمی بعد دوباره تلاش کنید.",
      no_authorized_online_instrument: "ابزار انتخاب‌شده مجوز یا محتوای لازم برای اجرای آنلاین ندارد؛ چیزی ذخیره نشد.",
      explicit_consent_required: "برای شروع باید رضایت آگاهانه را تأیید کنید.",
      legal_guardian_consent_required: "برای فرد زیر ۱۸ سال، تأیید والد یا سرپرست قانونی لازم است.",
      participant_assent_required: "برای این گروه سنی، موافقت کودک یا نوجوان نیز لازم است.",
      invalid_age_band: "بازهٔ سنی انتخاب‌شده معتبر نیست.",
      age_group_mismatch: "بازهٔ سنی با گروه انتخاب‌شده هم‌خوانی ندارد.",
      age_not_eligible: "این ابزار برای بازهٔ سنی انتخاب‌شده فعال نیست.",
      invalid_group: "گروه انتخاب‌شده معتبر نیست.",
      invalid_respondent: "نقش پاسخ‌دهنده با گروه انتخاب‌شده هم‌خوانی ندارد.",
      unexpected_guardian_consent: "برای بزرگسال، اطلاعات والد یا سرپرست نباید ثبت شود.",
      consent_version_mismatch: "متن رضایت تغییر کرده است؛ صفحه را تازه کنید و دوباره بخوانید.",
      invalid_resume_code: "کد ادامه معتبر نیست.",
      assessment_session_unavailable: "کد معتبر نیست یا مهلت نگهداری این ارزیابی به پایان رسیده است.",
      assessment_conflict_reload: "وضعیت ارزیابی تغییر کرده است. پیشرفت را دوباره بازیابی کنید.",
      unexpected_question: "ترتیب پرسش‌ها تغییر کرده است؛ پیشرفت را دوباره بازیابی کنید.",
      invalid_answer: "پاسخ انتخاب‌شده برای این پرسش معتبر نیست؛ دوباره تلاش کنید.",
      incomplete_or_invalid_answers: "پاسخ‌ها کامل یا معتبر نیستند؛ پیشرفت را دوباره بازیابی کنید.",
      scoring_version_unavailable: "نمره‌گذاری این نسخه در سامانه در دسترس نیست.",
      assessment_incomplete: "همهٔ پرسش‌ها هنوز پاسخ داده نشده‌اند.",
      instrument_unavailable: "این ابزار دیگر برای اجرای آنلاین فعال نیست.",
      email_delivery_not_active: "سرویس ایمیل هنوز فعال نشده است؛ ایمیلی ارسال نشد.",
      email_consent_required: "برای ارسال ایمیل، موافقت جداگانه را تأیید کنید.",
      invalid_email: "نشانی ایمیل معتبر نیست.",
      completed_assessment_unavailable: "ارزیابی کامل‌شدهٔ مرتبط با این صفحه پیدا نشد؛ صفحه را دوباره از ابتدا شروع کنید.",
      email_delivery_failed: "ارسال ایمیل انجام نشد؛ کمی بعد دوباره تلاش کنید.",
      report_unavailable: "پیوند امن گزارش معتبر نیست یا مهلت آن به پایان رسیده است.",
    };
    if (messages[error?.message]) return messages[error.message];
    return "ارتباط با سامانه برقرار نشد. اگر پاسخی ثبت شده باشد، با کد ادامه پیشرفت را بازیابی کنید.";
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

  const resetToolSelection = () => {
    selectedInstrument = null;
    continueButton.disabled = true;
    selectionError.hidden = true;
  };

  const selectInstrument = (tool, card, button) => {
    selectedInstrument = tool;
    toolList.querySelectorAll(".assessment-tool-card").forEach((item) => item.classList.remove("is-selected"));
    toolList.querySelectorAll('button[aria-pressed="true"]').forEach((item) => item.setAttribute("aria-pressed", "false"));
    card.classList.add("is-selected");
    button.setAttribute("aria-pressed", "true");
    continueButton.disabled = false;
    selectionError.hidden = true;
  };

  const renderTools = () => {
    resetToolSelection();
    toolList.replaceChildren();

    if (!selectedGroup) {
      const hint = document.createElement("p");
      hint.className = "field-hint";
      hint.textContent = "برای دیدن وضعیت ابزارها، یک گروه انتخاب کنید.";
      toolList.append(hint);
      setProgress(0, 1, "انتخاب گروه و ابزار", "هنوز ارزیابی‌ای آغاز نشده است.");
      return;
    }

    const heading = document.createElement("h3");
    heading.className = "assessment-tools-heading";
    heading.textContent = `ابزارهای ${groupLabels[selectedGroup]}`;
    toolList.append(heading);

    const groupTools = catalog.filter((tool) => tool.group === selectedGroup);
    if (groupTools.length === 0) {
      const unavailable = document.createElement("p");
      unavailable.className = "assessment-unavailable";
      unavailable.textContent = "در این گروه هنوز ابزار آنلاینِ تأییدشده‌ای فعال نیست؛ پاسخ یا اطلاعات پایه‌ای از شما دریافت نمی‌شود.";
      toolList.append(unavailable);
      return;
    }

    groupTools.forEach((tool) => {
      const card = document.createElement("article");
      card.className = `assessment-tool-card${tool.available ? " is-available" : " is-unavailable"}`;
      card.dataset.toolId = tool.id || "";
      const title = document.createElement("h4");
      title.textContent = tool.title;
      card.append(title);

      const explanation = document.createElement("p");
      explanation.textContent = tool.available
        ? `${Number(tool.questionCount) || 0} پرسش؛ مناسب برای بازه‌های سنی تعریف‌شده در سامانه.`
        : tool.reason || "نسخهٔ دقیق، تناسب سنی و شرایط استفاده برای اجرای آنلاین تأیید نشده است.";
      card.append(explanation);

      const detailParts = [];
      if (tool.ageDescription) detailParts.push(`سن: ${tool.ageDescription}`);
      if (tool.respondentDescription) detailParts.push(`پاسخ‌دهنده: ${tool.respondentDescription}`);
      if (tool.estimatedDuration) detailParts.push(`زمان: ${tool.estimatedDuration}`);
      if (tool.administrationMethod) detailParts.push(`روش اجرا: ${tool.administrationMethod}`);
      if (detailParts.length > 0) {
        const detail = document.createElement("p");
        detail.className = "field-hint assessment-tool-detail";
        detail.textContent = detailParts.join(" · ");
        card.append(detail);
      }
      if (tool.publicLimitations) {
        const limitation = document.createElement("p");
        limitation.className = "field-hint assessment-tool-detail";
        limitation.textContent = `محدودیت: ${tool.publicLimitations}`;
        card.append(limitation);
      }
      if (tool.publicAttribution) {
        const attribution = document.createElement("p");
        attribution.className = "field-hint assessment-tool-detail";
        attribution.textContent = `انتساب: ${tool.publicAttribution}`;
        card.append(attribution);
      }

      if (tool.source) {
        const source = document.createElement("a");
        source.href = tool.source;
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        source.textContent = "مشاهدهٔ منبع";
        card.append(source);
      }

      const hasEligibleAges = Array.isArray(tool.ageBands) && tool.ageBands.length > 0;
      const hasQuestions = Number(tool.questionCount) > 0;
      if (tool.available && hasEligibleAges && hasQuestions && config.endpoint && config.publishableKey) {
        const choose = document.createElement("button");
        choose.type = "button";
        choose.className = "button button--secondary";
        choose.textContent = "انتخاب این ابزار";
        choose.setAttribute("aria-pressed", "false");
        choose.addEventListener("click", () => {
          selectInstrument(tool, card, choose);
        });
        card.append(choose);
      } else {
        const badge = document.createElement("span");
        badge.className = "assessment-tool-status";
        badge.textContent = tool.available && (!hasEligibleAges || !hasQuestions)
          ? "اطلاعات لازم برای اجرا کامل نیست"
          : tool.available && (!config.endpoint || !config.publishableKey)
            ? "اتصال امن هنوز آماده نیست"
            : "فعلاً قابل اجرا نیست";
        card.append(badge);
      }
      toolList.append(card);
    });

    if (pendingTool) {
      const card = Array.from(toolList.querySelectorAll(".assessment-tool-card"))
        .find((item) => item.dataset.toolId === pendingTool);
      const choose = card?.querySelector("button");
      const tool = groupTools.find((item) => item.id === pendingTool);
      if (tool && card && choose) {
        selectInstrument(tool, card, choose);
        pendingTool = "";
        card.scrollIntoView({ block: "nearest" });
      }
    }
  };

  groups.forEach((choice) => choice.addEventListener("change", () => {
    selectedGroup = choice.value;
    renderTools();
  }));

  selectionForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!selectedGroup || !selectedInstrument) {
      selectionError.textContent = "برای ادامه، یک ابزار آنلاینِ فعال و مجاز را انتخاب کنید. در حال حاضر چنین ابزاری در این گروه موجود نیست.";
      selectionError.hidden = false;
      return;
    }

    const allowed = selectedInstrument.ageBands.filter((value) => {
      if (selectedGroup === "adults") return ["18_24", "25_44", "45_64", "65_plus"].includes(value);
      if (selectedGroup === "children") return ["7_11", "12_17"].includes(value);
      return ["under_7", "7_11", "12_17"].includes(value);
    });
    ageBandSelect.replaceChildren(new Option("انتخاب کنید", ""));
    allowed.forEach((value) => {
      const age = ageBands.find((item) => item.value === value);
      if (age) ageBandSelect.add(new Option(age.label, age.value));
    });
    if (allowed.length === 0) {
      selectionError.textContent = "برای این ابزار بازهٔ سنی مجاز تعریف نشده است؛ شروع ارزیابی ممکن نیست.";
      selectionError.hidden = false;
      return;
    }

    participant = null;
    participantForm.reset();
    document.getElementById("participant-intro").textContent = `ابزار انتخاب‌شده: ${selectedInstrument.title}. فقط بازهٔ سنی لازم است؛ نام یا راه تماس نپرسیده می‌شود.`;
    respondentNote.textContent = selectedGroup === "parents"
      ? "پاسخ‌دهنده باید والد یا سرپرست قانونی باشد و دربارهٔ کودک یا نوجوان پاسخ دهد."
      : selectedGroup === "children"
        ? "پاسخ‌دهنده خود کودک یا نوجوان است؛ برای این مسیر از ۷ سالگی به بالا امکان انتخاب وجود دارد."
        : "پاسخ‌دهنده خود فرد بزرگسال است.";
    setProgress(1, 3, "اطلاعات پایه", "مرحلهٔ ۲: بازهٔ سنی و نقش پاسخ‌دهنده");
    showStage("participant");
  });

  document.getElementById("assessment-back-to-selection").addEventListener("click", () => {
    showStage("selection");
  });

  participantForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const ageBand = ageBandSelect.value;
    if (!selectedInstrument || !selectedInstrument.ageBands.includes(ageBand)) {
      participantError.textContent = "بازهٔ سنی برای این ابزار مجاز نیست. بازهٔ دیگری را انتخاب کنید.";
      participantError.hidden = false;
      ageBandSelect.focus();
      return;
    }

    const isMinor = ["under_7", "7_11", "12_17"].includes(ageBand);
    participant = {
      group: selectedGroup,
      ageBand,
      respondentRole: selectedGroup === "parents" ? "parent_guardian" : "self",
      isMinor,
      needsAssent: ["7_11", "12_17"].includes(ageBand),
    };
    participantError.hidden = true;
    guardianWrap.hidden = !isMinor;
    guardianConsent.disabled = !isMinor;
    guardianConsent.required = isMinor;
    guardianConsent.checked = false;
    guardianRelationship.disabled = !isMinor;
    guardianRelationship.required = isMinor;
    guardianRelationship.value = "";
    assentWrap.hidden = !participant.needsAssent;
    participantAssent.disabled = !participant.needsAssent;
    participantAssent.required = participant.needsAssent;
    participantAssent.checked = false;
    document.getElementById("assessment-consent-summary").textContent = `${selectedInstrument.title} — ${groupLabels[selectedGroup]}، ${ageBands.find((item) => item.value === ageBand)?.label}.`;
    document.getElementById("assessment-assent-label").textContent = selectedGroup === "parents"
      ? "کودک یا نوجوان پس از توضیح متناسب با سن، از شرکت آگاه شده و با آن موافق است."
      : "کودک یا نوجوان پس از توضیح متناسب با سن، با شرکت در این ارزیابی موافق است.";
    consentForm.reset();
    guardianConsent.checked = false;
    guardianRelationship.value = "";
    participantAssent.checked = false;
    explicitConsent.checked = false;
    setProgress(2, 3, "رضایت آگاهانه", "مرحلهٔ ۳: بررسی شرایط و ثبت رضایت");
    showStage("consent");
  });

  document.getElementById("assessment-back-to-participant").addEventListener("click", () => {
    showStage("participant");
  });

  const showToken = (token) => {
    tokenOutput.textContent = token;
    tokenPanel.hidden = false;
  };

  const setActiveSession = (session, instrument, token) => {
    if (!instrument || !Array.isArray(instrument.questions) || instrument.questions.length === 0) {
      throw new Error("instrument_unavailable");
    }
    activeSession = { session, instrument, token };
    document.getElementById("assessment-active-instrument").textContent = instrument.title || selectedInstrument?.title || "ابزار ارزیابی";
    const guidance = document.getElementById("assessment-active-guidance");
    const guidanceText = instrument.administrationMethod || selectedInstrument?.administrationMethod;
    if (guidance) {
      guidance.textContent = guidanceText ? `راهنمای اجرا: ${guidanceText}` : "";
      guidance.hidden = !guidanceText;
    }
    showToken(token);
    showStage("session");
    renderQuestion();
  };

  const renderQuestion = () => {
    if (!activeSession) return;
    const { instrument, session } = activeSession;
    const questions = instrument.questions;
    const questionCount = questions.length;
    const currentStep = Math.max(0, Math.min(questionCount, Number(session.currentStep) || 0));
    const maximum = 3 + questionCount;
    questionError.hidden = true;
    questionContent.replaceChildren();

    if (currentStep >= questionCount) {
      const heading = document.createElement("h3");
      heading.className = "assessment-question-title";
      heading.textContent = "پاسخ‌ها کامل شد";
      const message = document.createElement("p");
      message.textContent = "برای محاسبهٔ امتیاز طبق راهنمای نسخهٔ همین ابزار، دکمهٔ زیر را بزنید. نتیجه فقط غربالگری است و تشخیص نیست.";
      questionContent.append(heading, message);
      questionSubmit.textContent = "محاسبه و نمایش نتیجه";
      setProgress(maximum, maximum, "پرسش‌ها کامل شد", `همهٔ ${questionCount} پرسش پاسخ داده شد.`);
      return;
    }

    const question = questions[currentStep];
    const fieldset = document.createElement("fieldset");
    fieldset.className = "assessment-question-fieldset";
    const legend = document.createElement("legend");
    legend.className = "assessment-question-title";
    legend.textContent = question.prompt;
    fieldset.append(legend);
    const options = document.createElement("div");
    options.className = "assessment-answer-options";
    question.options.forEach((option, index) => {
      const label = document.createElement("label");
      label.className = "choice assessment-answer-choice";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "answer";
      input.value = String(index);
      input.required = true;
      const text = document.createElement("span");
      text.textContent = option.label;
      label.append(input, text);
      options.append(label);
    });
    fieldset.append(options);
    questionContent.append(fieldset);
    questionSubmit.textContent = "ثبت پاسخ";
    setProgress(3 + currentStep, maximum, `پرسش ${currentStep + 1} از ${questionCount}`, "پاسخ ثبت‌شده پس از رضایت به‌صورت امن نگهداری می‌شود.");
  };

  const resumeSession = async (token) => {
    const data = await callBackend({ action: "resume", resumeToken: token });
    if (!data.session || !data.instrument) throw new Error("assessment_session_unavailable");
    setActiveSession(data.session, data.instrument, token);
    setStatus("پیشرفت ارزیابی بازیابی شد. پاسخ‌ها در دستگاه ذخیره نشده‌اند.", "success");
  };

  consentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    consentError.hidden = true;
    if (!participant || !selectedInstrument) {
      consentError.textContent = "اطلاعات پایهٔ ارزیابی در دسترس نیست؛ به مرحلهٔ انتخاب بازگردید.";
      consentError.hidden = false;
      return;
    }
    if (participant.isMinor && (!guardianConsent.checked || !guardianRelationship.value)) {
      consentError.textContent = "برای فرد زیر ۱۸ سال، تأیید والد یا سرپرست قانونی و انتخاب نسبت لازم است.";
      consentError.hidden = false;
      return;
    }
    if (participant.needsAssent && !participantAssent.checked) {
      consentError.textContent = "برای سنین ۷ تا ۱۷ سال، موافقت متناسب با سن خود کودک یا نوجوان نیز لازم است.";
      consentError.hidden = false;
      return;
    }
    if (!explicitConsent.checked) {
      consentError.textContent = "برای شروع باید رضایت آگاهانه را تأیید کنید.";
      consentError.hidden = false;
      explicitConsent.focus();
      return;
    }

    setFormBusy(consentForm, true);
    setStatus("در حال ثبت رضایت و آماده‌سازی ارزیابی…");
    try {
      const data = await callBackend({
        action: "start",
        assessmentId: selectedInstrument.id,
        group: participant.group,
        ageBand: participant.ageBand,
        respondentRole: participant.respondentRole,
        guardianConsent: participant.isMinor && guardianConsent.checked,
        guardianRelationship: participant.isMinor ? guardianRelationship.value : null,
        participantAssent: participant.needsAssent && participantAssent.checked,
        explicitConsent: explicitConsent.checked,
        consentVersion: CONSENT_VERSION,
      });
      if (!/^[a-fA-F0-9]{64}$/.test(data.resumeToken || "")) throw new Error("request_failed");
      const activeInstrument = { ...selectedInstrument, questions: data.questions, questionCount: data.questionCount };
      setActiveSession({ currentStep: data.currentStep, revision: data.session?.revision ?? 0, expiresAt: data.session?.expires_at }, activeInstrument, data.resumeToken);
      setStatus("رضایت ثبت شد. پاسخ‌ها فقط پس از همین تأیید به سامانهٔ اختصاصی فرستاده می‌شوند.", "success");
    } catch (error) {
      setStatus(friendlyError(error), "error");
    } finally {
      setFormBusy(consentForm, false);
    }
  });

  questionForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!activeSession) return;
    const questions = activeSession.instrument.questions;
    const currentStep = Number(activeSession.session.currentStep) || 0;
    if (currentStep >= questions.length) {
      setFormBusy(questionForm, true);
      try {
        const result = await callBackend({
          action: "finish",
          resumeToken: activeSession.token,
          revision: activeSession.session.revision,
        });
        activeSession.result = result;
        showResult(result);
      } catch (error) {
        setStatus(friendlyError(error), "error");
        questionError.textContent = friendlyError(error);
        questionError.hidden = false;
      } finally {
        setFormBusy(questionForm, false);
      }
      return;
    }

    if (!questionForm.reportValidity()) return;
    const selected = questionForm.querySelector('input[name="answer"]:checked');
    const answerIndex = Number(selected?.value);
    const question = questions[currentStep];
    if (!Number.isInteger(answerIndex) || !question?.options[answerIndex]) {
      questionError.textContent = "یک گزینه را انتخاب کنید.";
      questionError.hidden = false;
      return;
    }

    setFormBusy(questionForm, true);
    setStatus("در حال ثبت پاسخ امن…");
    try {
      const data = await callBackend({
        action: "answer",
        resumeToken: activeSession.token,
        revision: activeSession.session.revision,
        questionId: question.id,
        answer: question.options[answerIndex].value,
      });
      activeSession.session.currentStep = data.currentStep;
      activeSession.session.revision = data.revision;
      activeSession.answers = activeSession.answers || {};
      activeSession.answers[question.id] = question.options[answerIndex].value;
      renderQuestion();
      setStatus(data.currentStep >= questions.length
        ? "پاسخ آخر ثبت شد. برای محاسبهٔ امتیاز، دکمهٔ نمایش نتیجه را بزنید."
        : "پاسخ ثبت شد؛ می‌توانید به پرسش بعدی بروید.", "success");
    } catch (error) {
      setStatus(friendlyError(error), "error");
      questionError.textContent = friendlyError(error);
      questionError.hidden = false;
    } finally {
      setFormBusy(questionForm, false);
    }
  });

  document.getElementById("assessment-sync-session").addEventListener("click", async () => {
    if (!activeSession) return;
    try {
      await resumeSession(activeSession.token);
    } catch (error) {
      setStatus(friendlyError(error), "error");
    }
  });

  document.getElementById("assessment-copy-token").addEventListener("click", async () => {
    const token = tokenOutput.textContent;
    try {
      await navigator.clipboard.writeText(token);
      setStatus("کد ادامه کپی شد. آن را در جای امن نگه دارید.", "success");
    } catch {
      setStatus("کپی خودکار در دسترس نیست؛ کد را با انتخاب متن بردارید.", "error");
      tokenOutput.focus();
    }
  });

  const bandLabel = (bands, value) => {
    const band = (bands || []).find((item) => value >= item[0] && value <= item[1]);
    return band ? band[2] : "";
  };

  const readScore = (result) => {
    const score = result.score || {};
    if (typeof score.total !== "number" || !activeSession) return [];
    const instrument = activeSession.instrument || {};
    const guide = scoreGuides[`${instrument.id}|${result.scoringVersion || instrument.scoringVersion || ""}`];
    if (!guide) return [];
    const answers = activeSession.answers || {};
    const questionIds = (instrument.questions || []).map((question) => question.id);
    if (questionIds.length === 0 || questionIds.some((id) => !Number.isInteger(answers[id]))) return [];
    const reverse = new Set(guide.reverse || []);
    const adjusted = (id, extraReverse) => {
      const value = answers[id];
      return reverse.has(id) || extraReverse.has(id) ? guide.min + guide.max - value : value;
    };
    const computedTotal = questionIds.reduce((sum, id) => sum + adjusted(id, new Set()), 0);
    if (computedTotal !== score.total) return [];
    const lines = [];
    if (guide.total) {
      const label = bandLabel(guide.total, score.total);
      if (label) lines.push(`تفسیر امتیاز خام: ${label}`);
    }
    let scales = (guide.scales || []).map((scale) => {
      const scaleReverse = new Set(scale.reverse || []);
      const total = scale.ids.reduce((sum, id) => sum + adjusted(id, scaleReverse), 0);
      const maximum = scale.ids.length * guide.max;
      const label = bandLabel(scale.bands, total);
      return { label: scale.label, total, maximum, band: label, ratio: maximum ? total / maximum : 0 };
    });
    if (guide.limit) scales = scales.sort((a, b) => b.ratio - a.ratio).slice(0, guide.limit);
    scales.forEach((scale) => {
      lines.push(`${scale.label}: ${fa(scale.total)} از ${fa(scale.maximum)}${scale.band ? ` — ${scale.band}` : ""}`);
    });
    if (guide.extra) lines.push(guide.extra);
    return lines;
  };

  const serverScoreLines = (result) => {
    const score = result.score || {};
    const lines = [];
    if (score.interpretation && typeof score.interpretation.label === "string" && score.interpretation.label.trim()) {
      const description = typeof score.interpretation.description === "string" && score.interpretation.description.trim()
        ? ` — ${score.interpretation.description}` : "";
      lines.push(`تفسیر امتیاز خام: ${score.interpretation.label}${description}`);
    }
    if (Array.isArray(score.subscales)) {
      score.subscales.forEach((subscale) => {
        if (!subscale || typeof subscale.label !== "string" || typeof subscale.total !== "number" || typeof subscale.maximum !== "number") return;
        const band = subscale.interpretation && typeof subscale.interpretation.label === "string"
          ? ` — ${subscale.interpretation.label}` : "";
        lines.push(`${subscale.label}: ${fa(subscale.total)} از ${fa(subscale.maximum)}${band}`);
      });
    }
    return lines;
  };

  const answerInsights = () => {
    if (!activeSession?.answers) return [];
    const code = activeSession.instrument?.id;
    const answers = activeSession.answers;
    const answered = (id) => Number(answers[id]);
    const countAtLeast = (ids, threshold) => ids.filter((id) => answered(id) >= threshold).length;
    if (code === "phq9-fa") {
      const lines = [`در ${fa(countAtLeast(range(1, 9), 2))} گویه از ۹، نشانه در بیشتر از نیمهٔ روزهای دو هفتهٔ گذشته گزارش شده است.`];
      if (answered("q9") > 0) lines.push("به گویهٔ افکار خودآسیبی نمرهٔ بالاتر از صفر داده شده است؛ این گویه به‌تنهایی ارزیابی خطر نیست و در صورت نگرانی باید با متخصص مطرح شود.");
      return lines;
    }
    if (code === "gad7-fa") {
      return [`در ${fa(countAtLeast(range(1, 7), 2))} گویه از ۷، نشانه در بیشتر روزها گزارش شده است.`];
    }
    if (code === "bdi2-fa") {
      return answered("q9") > 0
        ? ["در گویهٔ ۹ (افکار خودکشی یا آسیب به خود) گزینه‌ای بالاتر از صفر انتخاب شده است؛ این گویه به‌تنهایی ارزیابی خطر نیست."]
        : [];
    }
    if (code === "asrs-6-fa") {
      const first = countAtLeast(["q1", "q2", "q3"], 2);
      const second = countAtLeast(["q4", "q5", "q6"], 3);
      return [`موارد مثبت طبق قاعدهٔ ASRS: ${fa(first + second)} از ۶ (سه گویهٔ نخست با نمرهٔ ۲ یا بیشتر: ${fa(first)}؛ سه گویهٔ بعدی با نمرهٔ ۳ یا بیشتر: ${fa(second)}).`];
    }
    if (code === "asrs-18-fa") {
      return [`نشانه‌های شاخص (نمرهٔ ۳ یا ۴): ${fa(countAtLeast(range(1, 9), 3))} از ۹ در بی‌توجهی و ${fa(countAtLeast(range(10, 18), 3))} از ۹ در بیش‌فعالی/تکانش‌گری.`];
    }
    if (code === "who5-fa") {
      const raw = range(1, 5).reduce((sum, id) => sum + (Number.isFinite(answered(id)) ? answered(id) : 0), 0);
      return [`امتیاز خام ${fa(raw)} از ۲۵ معادل ${fa(raw * 4)} از ۱۰۰ است.`];
    }
    if (code === "crafft-21-fa") {
      return [`پاسخ «بله» به ${fa(range(1, 6).filter((id) => answered(id) === 1).length)} پرسش از ۶.`];
    }
    return [];
  };

  const showResult = (result) => {
    resultOutput.replaceChildren();
    const score = result.score || {};
    if (typeof score.total === "number" && typeof score.maximum === "number") {
      const scoreLine = document.createElement("p");
      scoreLine.className = "assessment-result-score";
      scoreLine.textContent = `امتیاز خام: ${fa(score.total)} از ${fa(score.maximum)}`;
      resultOutput.append(scoreLine);
    }
    const serverLines = serverScoreLines(result);
    const lines = serverLines.length > 0 ? serverLines : readScore(result);
    const guide = scoreGuides[`${activeSession?.instrument?.id}|${result.scoringVersion || ""}`];
    if (guide?.extra) lines.push(guide.extra);
    [...lines, ...answerInsights()].forEach((line) => {
      const item = document.createElement("p");
      item.className = "assessment-result-interpretation";
      item.textContent = line;
      resultOutput.append(item);
    });
    const notice = document.createElement("p");
    notice.textContent = "این نمره فقط غربالگری است، تشخیص نیست و باید با متخصص واجد صلاحیت بررسی شود.";
    resultOutput.append(notice);
    if (result.scoringVersion) {
      const version = document.createElement("p");
      version.className = "field-hint";
      version.textContent = `نسخهٔ نمره‌گذاری: ${result.scoringVersion}`;
      resultOutput.append(version);
    }

    reportUrl = "";
    const report = result.report;
    if (
      reportPanel &&
      report &&
      /^[a-f0-9]{32}$/.test(report.id || "") &&
      /^[a-f0-9]{64}$/i.test(report.token || "")
    ) {
      const link = new URL("report.html", window.location.href);
      link.searchParams.set("id", report.id);
      link.hash = `k=${report.token}`;
      reportUrl = link.href;
      if (reportIdOutput) reportIdOutput.textContent = report.id;
      if (reportOpenLink) reportOpenLink.href = reportUrl;
      if (reportExpiry) {
        let expiryText = "";
        if (report.expiresAt) {
          try {
            expiryText = new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium", timeStyle: "short" })
              .format(new Date(report.expiresAt));
          } catch { expiryText = ""; }
        }
        reportExpiry.textContent = expiryText ? `این پیوند امن تا ${expiryText} معتبر است.` : "";
      }
      reportPanel.hidden = false;
      if (emailForm) {
        emailForm.reset();
        emailForm.hidden = false;
        if (emailError) emailError.hidden = true;
        if (emailStatus) emailStatus.hidden = true;
        if (emailSubmit) {
          emailSubmit.disabled = result.emailDeliveryActive === false;
          emailSubmit.textContent = "ارسال گزارش به ایمیل من";
        }
        if (emailNote) {
          emailNote.textContent = result.emailDeliveryActive === false
            ? "ارسال ایمیل هنوز فعال نشده است؛ تا پیکربندی سرویس ایمیل و تأیید نشانی فرستنده ایمیلی ارسال نمی‌شود. اختیاری است و گزارش غیرتشخیصی فقط با تأیید جداگانهٔ شما فرستاده می‌شود."
            : "اختیاری است. گزارش غیرتشخیصی فقط پس از تأیید جداگانهٔ شما به این ایمیل فرستاده می‌شود و پاسخ‌های خام آزمون را شامل نمی‌شود.";
        }
      }
    } else {
      if (reportPanel) reportPanel.hidden = true;
      if (emailForm) emailForm.hidden = true;
    }

    setProgress(3 + activeSession.instrument.questions.length, 3 + activeSession.instrument.questions.length, "ارزیابی کامل شد", "می‌توانید نتیجه را با متخصص در میان بگذارید یا داده‌ها را همین حالا حذف کنید.");
    showStage("result");
    setStatus("پیوند امن گزارش زمان‌دار است و تا ۷ روز یا پایان مهلت نگهداری داده‌ها معتبر می‌ماند؛ داده‌های منقضی‌شده در پاک‌سازی ساعتی حذف می‌شوند.", "success");
  };

  reportCopyButton?.addEventListener("click", async () => {
    if (!reportUrl) return;
    try {
      await navigator.clipboard.writeText(reportUrl);
      setStatus("پیوند امن گزارش کپی شد. آن را در جای امن نگه دارید.", "success");
    } catch {
      setStatus("کپی خودکار در دسترس نیست؛ پیوند را از دکمهٔ بازکردن گزارش در مرورگر کپی کنید.", "error");
    }
  });

  emailForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (emailError) emailError.hidden = true;
    if (emailStatus) emailStatus.hidden = true;
    if (!activeSession?.token) {
      if (emailError) {
        emailError.textContent = "نشست این ارزیابی در دسترس نیست؛ صفحه را تازه کنید یا از ابتدا شروع کنید.";
        emailError.hidden = false;
      }
      return;
    }
    if (!emailForm.reportValidity()) return;
    if (!emailConsent.checked) {
      if (emailError) {
        emailError.textContent = "برای ارسال ایمیل، موافقت جداگانه را تأیید کنید.";
        emailError.hidden = false;
      }
      emailConsent.focus();
      return;
    }
    const previousLabel = emailSubmit.textContent;
    emailSubmit.disabled = true;
    emailSubmit.textContent = "در حال ارسال…";
    try {
      const data = await callBackend({
        action: "email-report",
        resumeToken: activeSession.token,
        email: emailInput.value.trim(),
        emailConsent: emailConsent.checked,
      });
      if (!data.sent) throw new Error("email_delivery_failed");
      if (emailStatus) {
        emailStatus.textContent = data.alreadySent
          ? "این گزارش پیش‌تر به ایمیل شما ارسال شده بود."
          : "گزارش غیرتشخیصی به ایمیل شما ارسال شد.";
        emailStatus.dataset.state = "success";
        emailStatus.hidden = false;
      }
      emailSubmit.disabled = true;
      emailSubmit.textContent = "ارسال شد";
    } catch (error) {
      const message = friendlyError(error);
      if (emailError) {
        emailError.textContent = message;
        emailError.hidden = false;
      }
      emailSubmit.disabled = false;
      emailSubmit.textContent = previousLabel;
    }
  });

  document.querySelectorAll("[data-assessment-delete]").forEach((button) => button.addEventListener("click", async () => {
    if (!activeSession) return;
    if (!window.confirm("پاسخ‌ها و نتیجهٔ ذخیره‌شده برای این ارزیابی حذف شود؟ این کار قابل بازگشت نیست.")) return;
    button.disabled = true;
    try {
      const result = await callBackend({ action: "delete", resumeToken: activeSession.token });
      activeSession = null;
      reportUrl = "";
      tokenPanel.hidden = true;
      if (reportPanel) reportPanel.hidden = true;
      if (emailForm) emailForm.hidden = true;
      showStage("selection");
      setProgress(0, 1, "انتخاب گروه و ابزار", "ارزیابی حذف شد؛ اطلاعاتی در این مرورگر ذخیره نشده است.");
      setStatus(result.deleted
        ? "پاسخ‌ها و نتیجه از سامانه حذف شدند."
        : "داده‌ای با این کد در سامانه پیدا نشد؛ احتمالاً پیش‌تر حذف شده است.", "success");
    } catch (error) {
      setStatus(friendlyError(error), "error");
    } finally {
      button.disabled = false;
    }
  }));

  resumeForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const token = String(resumeCodeField.value || "").trim();
    if (!/^[a-fA-F0-9]{64}$/.test(token)) {
      setStatus("کد ادامه باید ۶۴ نویسهٔ لاتین باشد.", "error");
      resumeCodeField.focus();
      return;
    }
    const submitButton = resumeForm.querySelector('button[type="submit"]');
    submitButton.disabled = true;
    try {
      await resumeSession(token);
    } catch (error) {
      setStatus(friendlyError(error), "error");
    } finally {
      resumeCodeField.value = "";
      submitButton.disabled = false;
    }
  });

  document.getElementById("assessment-delete-by-code").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    const token = String(resumeCodeField.value || "").trim();
    if (!/^[a-fA-F0-9]{64}$/.test(token)) {
      setStatus("برای حذف، کد ۶۴ نویسه‌ای را وارد کنید.", "error");
      resumeCodeField.focus();
      return;
    }
    if (!window.confirm("همهٔ پاسخ‌ها و نتیجهٔ مربوط به این کد حذف شود؟ این کار قابل بازگشت نیست.")) return;
    button.disabled = true;
    try {
      const result = await callBackend({ action: "delete", resumeToken: token });
      if (activeSession?.token.toLowerCase() === token.toLowerCase()) {
        activeSession = null;
        reportUrl = "";
        tokenPanel.hidden = true;
        if (reportPanel) reportPanel.hidden = true;
        if (emailForm) emailForm.hidden = true;
        showStage("selection");
        setProgress(0, 1, "انتخاب گروه و ابزار", "ارزیابی حذف شد.");
      }
      setStatus(result.deleted ? "پاسخ‌ها و نتیجه از سامانه حذف شدند." : "کدی با دادهٔ قابل حذف پیدا نشد؛ پاسخ‌ها در مرورگر ذخیره نشده‌اند.", result.deleted ? "success" : "");
    } catch (error) {
      setStatus(friendlyError(error), "error");
    } finally {
      resumeCodeField.value = "";
      button.disabled = false;
    }
  });

  const loadCatalog = async () => {
    if (!config.endpoint || !config.publishableKey) {
      setStatus("اتصال امن ارزیابی هنوز پیکربندی نشده است؛ اطلاعات پایه یا پاسخ‌ها به سامانه فرستاده نمی‌شوند.", "error");
      return;
    }
    try {
      const data = await callBackend({ action: "catalog" });
      catalog = Array.isArray(data.instruments) ? data.instruments : knownUnavailable;
      if (pendingTool) {
        const linked = catalog.find((tool) => tool.id === pendingTool && tool.available);
        if (linked && ["children", "parents", "adults"].includes(linked.group)) {
          const radio = groups.find((item) => item.value === linked.group);
          if (radio) {
            radio.checked = true;
            selectedGroup = linked.group;
          }
        }
      } else if (requestedGroup) {
        const radio = groups.find((item) => item.value === requestedGroup);
        if (radio) {
          radio.checked = true;
          selectedGroup = requestedGroup;
        }
      }
      if (selectedGroup) renderTools();
      const activeCount = catalog.filter((tool) => tool.available && Number(tool.questionCount) > 0 && Array.isArray(tool.ageBands) && tool.ageBands.length > 0).length;
      if (activeCount === 0) setStatus("در حال حاضر هیچ ابزار مجاز و فعالی برای اجرای آنلاین وجود ندارد؛ اطلاعات پایه یا پاسخ‌ها به سامانه فرستاده نمی‌شوند.");
      else setStatus("فهرست ابزارهای آنلاین بارگذاری شد؛ گروه و ابزار را انتخاب کنید.");
      if (pendingTool) pendingTool = "";
    } catch {
      catalog = knownUnavailable;
      if (selectedGroup) renderTools();
      setStatus("فهرست ابزارهای مجاز از سامانه دریافت نشد؛ شروع و ذخیره‌سازی غیرفعال است.", "error");
    }
  };

  setProgress(0, 1, "انتخاب گروه و ابزار", "هنوز ارزیابی‌ای آغاز نشده است.");
  loadCatalog();
})();
