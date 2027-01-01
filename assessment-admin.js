(() => {
  const config = window.ASSESSMENT_CONFIG || {};
  const authBase = String(config.endpoint || "").split("/functions/v1/")[0];
  const $ = (id) => document.getElementById(id);
  const state = {
    session: null, user: null, currentView: "overview", currentAssessmentId: null,
    cbtSessionId: null, cbtData: null,
    progressSessionId: null, progressData: null, progressGoalKey: null,
    templates: [],
  };
  const roleLabels = { intake: "پذیرش", clinician: "درمانگر", administrator: "مدیر" };
  const viewLabels = {
    overview: ["نمای کلی", "نمای محدود به نقش شما از کارهای مجاز امروز."],
    assessments: ["پرونده‌های ارزیابی", "پرونده‌های معتبر و حذف‌نشده را با شناسه، تاریخ یا ابزار جست‌وجو کنید."],
    progress: ["پیشرفت CBT", "ثبت جلسه‌به‌جلسه و مرور روند اهداف و تمرین‌های خانهٔ پروتکل تأییدشده."],
    templates: ["کتابخانهٔ قالب‌ها", "مدیریت قالب‌های تمرین خانه و آموزش والدین برای ساخت پیش‌نویس پروتکل."],
    bookings: ["درخواست‌های رزرو", "درخواست‌های دارای رضایت را پیگیری کنید؛ متن موضوع نگهداری نمی‌شود."],
    instruments: ["ابزارها و نسخه‌ها", "نسخه‌های پرسش‌نامه و نمره‌گذاری را ثبت و با دروازهٔ تأیید مدیریت کنید."],
    retention: ["نگهداری داده", "مهلت نگهداری پرونده‌ها، درخواست‌ها و گزارش دسترسی را تنظیم کنید."],
    audit: ["گزارش دسترسی", "رویدادهای دسترسی و تغییرات کارکنان را بازبینی کنید."],
    staff: ["کارکنان و نقش‌ها", "دسترسی پذیرش، درمانگر و مدیر را با اصل حداقل دسترسی مدیریت کنید."],
    cbt: ["پیش‌نویس پروتکل CBT", "ساخت، ویرایش، تأیید یا رد پیش‌نویس مداخلهٔ شناختی–رفتاری بر پایهٔ نتیجهٔ نسخه‌بندی‌شده."],
  };
  const errors = {
    authentication_required: "نشست ورود معتبر نیست؛ دوباره پیوند یک‌بارمصرف بگیرید.",
    staff_access_not_granted: "این نشانی ایمیل برای سامانه مجاز نشده است.",
    role_not_permitted: "نقش شما اجازهٔ این کار را نمی‌دهد.",
    storage_request_failed: "دریافت امن داده‌ها ممکن نشد. سامانه آماده نیست یا دسترسی ثبت نشد.",
    storage_unavailable: "اتصال امن برقرار نشد. دوباره تلاش کنید.",
    backend_not_ready: "پیکربندی سامانه کامل نشده است.",
    assessment_not_found: "پرونده پیدا نشد یا مهلت نگهداری آن پایان یافته است.",
    booking_not_found: "درخواست پیدا نشد یا مهلت نگهداری آن پایان یافته است.",
    invalid_assessment_id: "شناسه باید UUID کامل پرونده یا شناسهٔ ۳۲ نویسهٔ ارزیابی باشد.",
    invalid_date: "تاریخ واردشده معتبر نیست.",
    invalid_date_range: "تاریخ شروع باید پیش از تاریخ پایان باشد.",
    assessment_filter_required: "برای محدودکردن نمایش، دست‌کم یک فیلتر شناسه، ابزار یا تاریخ وارد کنید.",
    instrument_approval_requirements_missing: "فعال‌سازی ممکن نیست؛ حقوق، اعتبارسنجی، پرسش‌ها و نمره‌گذاری را بررسی کنید.",
    approval_references_required: "برای تأیید حقوق، مرجع حقوق و مرجع اعتبارسنجی لازم است.",
    last_administrator_required: "دست‌کم یک مدیر فعال باید باقی بماند.",
    retention_policy_out_of_range: "مهلت خارج از بازهٔ مجاز است.",
    retention_policy_missing: "سیاست نگهداری در سامانه پیدا نشد.",
    invalid_retention_policy: "مقادیر مهلت نگهداری باید عدد صحیح باشند.",
    invalid_instrument_code: "کد ابزار فقط با حروف کوچک انگلیسی، عدد، خط تیره و زیرخط ساخته شود.",
    invalid_version: "شناسهٔ نسخهٔ ابزار و در ابزار استاندارد شناسهٔ نمره‌گذاری را با حروف لاتین، عدد، نقطه، خط تیره یا زیرخط وارد کنید.",
    invalid_instrument_kind: "نوع رکورد انتخاب‌شده معتبر نیست.",
    invalid_translation_status: "وضعیت ترجمهٔ فارسی معتبر نیست.",
    invalid_rights_status: "وضعیت حقوق استفاده معتبر نیست.",
    invalid_educational_activity: "فعالیت آموزشی باید بدون پرسش، نمره‌گذاری و بازهٔ سنی آزمون ثبت شود.",
    invalid_instrument_metadata: "فرادادهٔ ابزار کامل یا در محدودهٔ مجاز نیست.",
    translation_evidence_required: "برای وضعیت ترجمهٔ انتخاب‌شده، مدرک ترجمه لازم است.",
    working_translation_rights_required: "ترجمهٔ کاری فقط پس از تأیید مستند حقوق استفاده ثبت می‌شود.",
    invalid_title: "عنوان ابزار را وارد کنید.",
    invalid_group: "گروه انتخاب‌شده معتبر نیست.",
    invalid_reference: "نشانی منبع باید با https شروع شود و طول ارجاع‌ها حداکثر ۵۰۰ نویسه باشد.",
    invalid_instrument_action: "درخواست تغییر وضعیت ابزار معتبر نیست.",
    instrument_not_found: "نسخهٔ ابزار پیدا نشد.",
    instrument_version_exists: "این ترکیب کد ابزار، نسخهٔ پرسش‌نامه و نسخهٔ نمره‌گذاری از قبل ثبت شده است.",
    invalid_questions: "ساختار پرسش‌ها یا گزینه‌ها معتبر نیست.",
    invalid_scoring_config: "ساختار نمره‌گذاری یا شناسهٔ پرسش‌ها معتبر نیست.",
    invalid_age_bands: "بازهٔ سنی را انتخاب کنید.",
    age_group_mismatch: "بازهٔ سنی با گروه انتخاب‌شده هم‌خوانی ندارد.",
    invalid_booking_id: "شناسهٔ درخواست رزرو معتبر نیست.",
    invalid_booking_status: "وضعیت درخواست رزرو معتبر نیست.",
    invalid_staff_entry: "ایمیل یا نقش انتخاب‌شده معتبر نیست.",
    invalid_note: "یادداشت باید بین ۱ تا ۶۰۰۰ نویسه باشد.",
    authentication_unavailable: "سرویس ورود موقتاً در دسترس نیست؛ کمی بعد دوباره تلاش کنید.",
    insufficient_data: "برای ساخت پیش‌نویس داده کافی نیست؛ سیستم متوقف شد.",
    invalid_cbt_input: "ورودی‌های پروتکل معتبر نیستند.",
    invalid_protocol_content: "متن پروتکل کامل یا معتبر نیست.",
    invalid_review_date: "زمان بازبینی معتبر و مربوط به امروز یا آینده نیست.",
    protocol_not_found: "پیش‌نویس پروتکلی برای این پرونده ثبت نشده است.",
    protocol_approved_locked: "این پروتکل تأیید شده و قفل است؛ ویرایش یا ساخت پیش‌نویس تازه ممکن نیست.",
    protocol_conflict: "پیش‌نویس این پرونده هم‌زمان تغییر کرده است؛ دوباره تلاش کنید.",
    protocol_not_approved: "این اقدام فقط برای پروتکل تأییدشده ممکن است.",
    invalid_protocol_id: "شناسهٔ پروتکل معتبر نیست.",
    invalid_share_expiry: "مدت اعتبار پیوند باید بین ۱ تا ۳۰ روز باشد.",
    invalid_share: "درخواست پیوند اشتراک معتبر نیست.",
    share_not_found: "پیوند اشتراک پیدا نشد.",
    share_conflict: "ساخت پیوند هم‌زمان با درخواست دیگری برخورد کرد؛ دوباره تلاش کنید.",
    invalid_progress_entry: "اطلاعات ثبت پیشرفت کامل یا معتبر نیست.",
    invalid_progress_goal: "هدف انتخاب‌شده در پروتکل تأییدشده پیدا نشد.",
    progress_conflict: "برای این هدف در این تاریخ قبلاً پیشرفتی ثبت شده است.",
    invalid_template: "اطلاعات قالب کامل یا معتبر نیست؛ متن باید حداکثر ۲۰ خط و هر خط حداکثر ۴۰۰ نویسه باشد.",
    template_not_found: "قالب پیدا نشد.",
    email_delivery_not_active: "ارسال ایمیل هنوز فعال نشده است؛ پیکربندی سرویس ایمیل و آزمون انتهابه‌انتها لازم است.",
    email_delivery_failed: "ارسال ایمیل از سرویس ممکن نشد؛ کمی بعد دوباره تلاش کنید.",
    reminder_recipient_unavailable: "ایمیل درمانگر مسئول در دسترس نیست.",
  };
  const groupLabels = { children: "کودک یا نوجوان", parents: "والد یا سرپرست", adults: "بزرگسال" };
  const ageLabels = { under_7: "کمتر از ۷ سال", "7_11": "۷ تا ۱۱ سال", "12_17": "۱۲ تا ۱۷ سال", "18_24": "۱۸ تا ۲۴ سال", "25_44": "۲۵ تا ۴۴ سال", "45_64": "۴۵ تا ۶۴ سال", "65_plus": "۶۵ سال و بیشتر" };
  const channelLabels = { whatsapp: "واتس‌اپ", phone: "تلفن", instagram: "دایرکت اینستاگرام", telegram: "تلگرام" };
  const bookingStatuses = { new: "تازه", contacted: "تماس‌گرفته‌شده", booked: "رزرو‌شده", closed: "بسته‌شده" };
  const templateKindLabels = { homework: "تمرین خانه", parent_training: "آموزش والدین" };
  const templateGroupLabels = { child: "کودک", adolescent: "نوجوان", parent: "والدین", adult: "بزرگسال" };
  const templateGroupOrder = ["child", "adolescent", "parent", "adult"];
  const templateKindOrder = ["homework", "parent_training"];
  const homeworkStatusLabels = { done: "انجام شد", partial: "تا حدی انجام شد", not_done: "انجام نشد" };
  const shareStatusLabels = { active: "فعال", expired: "منقضی", revoked: "باطل‌شده" };

  function setStatus(element, message, type = "") {
    if (!element) return;
    element.textContent = message;
    element.hidden = !message;
    if (type) element.dataset.state = type;
    else delete element.dataset.state;
  }

  function formatDate(value) {
    if (!value) return "—";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Tehran" }).format(date);
  }

  function formatDateOnly(value) {
    if (!value) return "—";
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? new Date(`${value}T12:00:00Z`) : new Date(value);
    if (Number.isNaN(date.getTime())) return String(value);
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { dateStyle: "medium", timeZone: "Asia/Tehran" }).format(date);
  }

  function formatDateShort(value) {
    if (!value) return "";
    const date = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? new Date(`${value}T12:00:00Z`) : new Date(value);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { month: "short", day: "numeric", timeZone: "Asia/Tehran" }).format(date);
  }

  function textCell(value, direction = "") {
    const cell = document.createElement("td");
    const content = document.createElement("span");
    content.textContent = value === null || value === undefined || value === "" ? "—" : String(value);
    if (direction) content.dir = direction;
    cell.append(content);
    return cell;
  }

  function button(label, className, onClick) {
    const item = document.createElement("button");
    item.type = "button";
    item.className = `button ${className || ""}`.trim();
    item.textContent = label;
    item.addEventListener("click", onClick);
    return item;
  }

  async function authRequest(path, body, method = "POST") {
    if (!authBase || !config.publishableKey) throw new Error("backend_not_ready");
    let response;
    try {
      response = await fetch(`${authBase}/auth/v1/${path}`, {
        method,
        headers: { apikey: config.publishableKey, "Content-Type": "application/json" },
        cache: "no-store",
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw new Error("authentication_unavailable");
    }
    const result = response.status === 204 ? {} : await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = String(result.error_description || result.msg || result.error || "");
      throw new Error(response.status === 429 ? "auth_rate_limited" : `auth_failed${detail ? `:${detail}` : ""}`);
    }
    return result;
  }

  async function refreshSession() {
    if (!state.session?.refreshToken) throw new Error("authentication_required");
    let result;
    try {
      result = await authRequest("token?grant_type=refresh_token", { refresh_token: state.session.refreshToken });
    } catch {
      throw new Error("authentication_required");
    }
    if (!result.access_token) throw new Error("authentication_required");
    state.session.accessToken = result.access_token;
    state.session.refreshToken = result.refresh_token || state.session.refreshToken;
    state.session.expiresAt = Date.now() + (Number(result.expires_in) || 3600) * 1000;
  }

  async function api(action, data = {}) {
    if (!state.session?.accessToken || !config.adminEndpoint || !config.publishableKey) throw new Error("authentication_required");
    if (state.session.expiresAt && state.session.expiresAt - Date.now() < 60000) await refreshSession();
    const response = await fetch(config.adminEndpoint, {
      method: "POST",
      headers: {
        apikey: config.publishableKey,
        Authorization: `Bearer ${state.session.accessToken}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
      body: JSON.stringify({ action, ...data }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(result.error || "request_failed");
      if (result.details) error.details = result.details;
      throw error;
    }
    return result;
  }

  function showError(error) {
    return errors[error?.message] || "اقدام کامل نشد. وضعیت را تازه کنید یا با مدیر سامانه تماس بگیرید.";
  }

  async function sendLoginLink(event) {
    event.preventDefault();
    const email = $("login-email").value.trim().toLowerCase();
    const submit = $("login-submit");
    setStatus($("login-status"), "در حال بررسی و فرستادن پیوند امن…");
    submit.disabled = true;
    try {
      await authRequest(`otp?redirect_to=${encodeURIComponent(`${location.origin}${location.pathname}`)}`, { email, create_user: false });
      setStatus($("login-status"), "اگر این ایمیل در سامانهٔ ورود و فهرست کارکنان مجاز باشد، پیوند یک‌بارمصرف فرستاده می‌شود.", "success");
    } catch (error) {
      if (error?.message === "auth_rate_limited") {
        setStatus($("login-status"), "درخواست پیوند ورود زیاد بوده است؛ کمی بعد دوباره تلاش کنید.", "error");
      } else if (error?.message === "authentication_unavailable" || error?.message === "backend_not_ready") {
        setStatus($("login-status"), showError(error), "error");
      } else {
        setStatus($("login-status"), "ارسال پیوند ورود ممکن نشد؛ ایمیل و فعال‌بودن سرویس ورود را بررسی کنید.", "error");
      }
    } finally {
      submit.disabled = false;
    }
  }

  function captureMagicLink() {
    const fragment = new URLSearchParams(location.hash.replace(/^#/, ""));
    const accessToken = fragment.get("access_token");
    const refreshToken = fragment.get("refresh_token");
    if (accessToken && refreshToken) {
      const expiresIn = Number(fragment.get("expires_in")) || 3600;
      state.session = { accessToken, refreshToken, expiresAt: Date.now() + expiresIn * 1000 };
      history.replaceState(null, document.title, `${location.pathname}${location.search}`);
      return true;
    }
    const authError = fragment.get("error_description") || fragment.get("error");
    if (authError) {
      history.replaceState(null, document.title, `${location.pathname}${location.search}`);
      setStatus($("login-status"), "پیوند ورود معتبر نیست یا منقضی شده است؛ پیوند تازه بگیرید.", "error");
    }
    return false;
  }

  function configureRoleNavigation() {
    document.querySelectorAll("[data-roles]").forEach((item) => {
      const roles = item.dataset.roles.split(",");
      item.hidden = !roles.includes(state.user.role);
    });
    $("staff-email").textContent = state.user.email;
    $("staff-role").textContent = roleLabels[state.user.role] || state.user.role;
  }

  function activateView(name) {
    if (!viewLabels[name]) return false;
    const navItem = document.querySelector(`[data-view="${name}"]`);
    if (navItem?.hidden) return false;
    state.currentView = name;
    document.querySelectorAll(".view").forEach((view) => { view.hidden = view.id !== `view-${name}`; });
    document.querySelectorAll("[data-view]").forEach((item) => item.classList.toggle("is-active", item.dataset.view === name));
    $("view-title").textContent = viewLabels[name][0];
    $("view-description").textContent = viewLabels[name][1];
    return true;
  }

  function setView(name) {
    if (!activateView(name)) return;
    loadView(name).catch((error) => setStatus($("admin-status"), showError(error), "error"));
  }

  async function enterApp() {
    const response = await api("whoami");
    state.user = response.user;
    $("login-shell").hidden = true;
    $("app-shell").hidden = false;
    configureRoleNavigation();
    setView("overview");
    $("admin-main").focus({ preventScroll: true });
  }

  async function loadView(name) {
    setStatus($("admin-status"), "");
    if (name === "overview") return loadDashboard();
    if (name === "assessments") {
      await loadInstrumentOptions();
      return searchAssessments();
    }
    if (name === "progress") return loadProgressView();
    if (name === "templates") return loadTemplates();
    if (name === "bookings") return loadBookings();
    if (name === "instruments") return loadInstruments();
    if (name === "retention") return loadRetention();
    if (name === "audit") return loadAudit();
    if (name === "staff") return loadStaff();
    if (name === "cbt") return loadCbtView();
  }

  async function loadDashboard() {
    const container = $("dashboard-metrics");
    container.replaceChildren();
    const result = await api("dashboard");
    (result.metrics || []).forEach((metric) => {
      const card = document.createElement("article");
      card.className = "metric-card";
      const title = document.createElement("span");
      title.textContent = metric.label;
      const value = document.createElement("strong");
      value.textContent = String(metric.value ?? 0);
      card.append(title, value);
      container.append(card);
    });
    if (!container.childElementCount) container.append(emptyMessage("اطلاعاتی برای نمایش نیست."));
    renderReviewReminders(result);
  }

  function renderReviewReminders(result) {
    const panel = $("cbt-review-panel");
    if (!panel) return;
    const isClinician = state.user?.role === "clinician";
    panel.hidden = !isClinician;
    if (!isClinician) return;
    const body = $("cbt-review-list");
    body.replaceChildren();
    const emailActive = result.reminderEmailActive === true;
    $("cbt-reminder-email-note").textContent = emailActive
      ? "سرویس ایمیل پیکربندی‌شده است؛ می‌توانید برای درمانگر مسئول یادآور بدون محتوای بالینی بفرستید."
      : "ارسال ایمیل یادآور هنوز فعال نشده است؛ پس از پیکربندی سرویس ایمیل و آزمون انتهابه‌انتها، دکمهٔ ارسال یادآور فعال می‌شود.";
    const reviews = Array.isArray(result.reviews) ? result.reviews : [];
    if (!reviews.length) {
      body.append(tableMessage(6, "بازبینی نزدیک یا سررسیدشده‌ای وجود ندارد."));
      return;
    }
    reviews.forEach((review) => {
      const row = document.createElement("tr");
      const caseCell = document.createElement("td");
      const ref = document.createElement("code");
      ref.className = "case-id";
      ref.textContent = review.reportId || review.sessionId;
      caseCell.append(ref);
      row.append(caseCell);
      row.append(textCell(review.instrumentTitle || "—"));
      row.append(textCell(formatDateOnly(review.reviewDate)));
      const statusText = review.status === "overdue"
        ? `سررسیدشده (${Math.abs(Number(review.daysUntil) || 0)} روز)`
        : review.daysUntil === 0 ? "امروز" : `${review.daysUntil} روز مانده`;
      row.append(textCell(statusText));
      row.append(textCell(review.responsibleEmail || "نامشخص"));
      const actionCell = document.createElement("td");
      const wrap = document.createElement("div");
      wrap.className = "table-actions";
      wrap.append(button("بازکردن پرونده", "button--secondary", () => {
        activateView("assessments");
        openAssessment(review.sessionId).catch((error) => setStatus($("admin-status"), showError(error), "error"));
      }));
      const remind = button("ارسال یادآور", "button--primary", async (event) => {
        const target = event.currentTarget;
        target.disabled = true;
        try {
          const sent = await api("cbt.reminder.send", { protocolId: review.protocolId });
          setStatus($("admin-status"), `یادآور برای درمانگر مسئول فرستاده شد (${formatDate(sent.sentAt)}).`, "success");
        } catch (error) {
          setStatus($("admin-status"), showError(error), "error");
        } finally {
          target.disabled = false;
        }
      });
      remind.disabled = !emailActive || !review.responsibleEmail;
      if (!review.responsibleEmail) remind.title = "ایمیل درمانگر مسئول در دسترس نیست.";
      wrap.append(remind);
      actionCell.append(wrap);
      row.append(actionCell);
      body.append(row);
    });
  }

  function emptyMessage(message) {
    const item = document.createElement("p");
    item.className = "empty-state";
    item.textContent = message;
    return item;
  }

  async function loadInstrumentOptions() {
    const select = $("assessment-instrument-filter");
    const current = select.value;
    const result = await api("instruments.options");
    const options = new Map();
    (result.instruments || []).forEach((item) => {
      if (!options.has(item.assessment_code)) options.set(item.assessment_code, item.title);
    });
    select.replaceChildren(new Option("همهٔ ابزارها", ""));
    options.forEach((title, code) => select.add(new Option(`${title} (${code})`, code)));
    if (options.has(current)) select.value = current;
  }

  function getAssessmentFilters() {
    const form = new FormData($("assessment-search-form"));
    const filters = {};
    ["id", "instrumentCode", "fromDate", "toDate"].forEach((key) => {
      const value = String(form.get(key) || "").trim();
      if (value) filters[key] = value;
    });
    return filters;
  }

  async function searchAssessments(event) {
    if (event) event.preventDefault();
    const body = $("assessment-results");
    body.replaceChildren(tableMessage(6, "در حال جست‌وجوی پرونده‌های مجاز…"));
    try {
      const filters = getAssessmentFilters();
      if (!Object.keys(filters).length) {
        body.replaceChildren(tableMessage(6, errors.assessment_filter_required));
        return;
      }
      const result = await api("assessments.search", { filters });
      body.replaceChildren();
      const records = result.assessments || [];
      if (!records.length) body.append(tableMessage(6, "پروندهٔ منطبقی پیدا نشد."));
      records.forEach((record) => {
        const row = document.createElement("tr");
        const idCell = document.createElement("td");
        const id = document.createElement("code");
        id.className = "case-id";
        id.textContent = record.id;
        idCell.append(id);
        if (record.report_id) {
          const reportId = document.createElement("span");
          reportId.className = "field-hint";
          reportId.dir = "ltr";
          reportId.textContent = `شناسهٔ ارزیابی: ${record.report_id}`;
          idCell.append(reportId);
        }
        row.append(idCell);
        row.append(textCell(`${record.assessment_code} · ${record.instrument_version}`));
        row.append(textCell(`${groupLabels[record.audience_group] || record.audience_group} · ${ageLabels[record.age_band] || record.age_band}`));
        row.append(textCell(record.status === "completed" ? "تکمیل‌شده" : "در حال انجام"));
        row.append(textCell(formatDate(record.created_at)));
        const actionCell = document.createElement("td");
        actionCell.append(button("مشاهده", "button--secondary", () => openAssessment(record.id).catch((error) => setStatus($("admin-status"), showError(error), "error"))));
        row.append(actionCell);
        body.append(row);
      });
    } catch (error) {
      body.replaceChildren(tableMessage(6, showError(error)));
      throw error;
    }
  }

  function tableMessage(columns, message) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");
    cell.colSpan = columns;
    cell.className = "table-empty";
    cell.textContent = message;
    row.append(cell);
    return row;
  }

  async function openAssessment(id) {
    setStatus($("admin-status"), "در حال دریافت جزئیات پرونده…");
    const result = await api("assessments.get", { id });
    const item = result.assessment;
    state.currentAssessmentId = item.id;
    $("assessment-detail").hidden = false;
    $("assessment-detail-title").textContent = item.instrumentTitle || "جزئیات پرونده";
    $("assessment-detail-meta").textContent = `شناسهٔ پرونده: ${item.id}`;
    const content = $("assessment-detail-content");
    content.replaceChildren();
    const metadata = [
      ["کد ابزار", item.assessmentCode], ["نسخهٔ ابزار", item.instrumentVersion], ["نسخهٔ نمره‌گذاری", item.scoringVersion],
      ["شناسهٔ ارزیابی (گزارش)", item.reportId],
      ["گروه", groupLabels[item.group] || item.group], ["بازهٔ سنی", ageLabels[item.ageBand] || item.ageBand],
      ["نقش پاسخ‌دهنده", item.respondentRole === "parent_guardian" ? "والد یا سرپرست" : "خود فرد"],
      ["نسخهٔ رضایت", item.consentVersion],
      ["رضایت والد یا سرپرست", item.isMinor ? (item.guardianConsent ? `ثبت‌شده (${item.guardianRelationship === "legal_guardian" ? "سرپرست قانونی" : "والد"})` : "ثبت نشده") : "موضوعیت ندارد"],
      ["موافقت کودک یا نوجوان", item.isMinor ? (item.participantAssent ? "ثبت‌شده" : "ثبت نشده") : "موضوعیت ندارد"],
      ["رضایت ارسال ایمیل گزارش", item.emailConsent ? `ثبت‌شده (${formatDate(item.emailConsentedAt)})` : "ثبت نشده"],
      ["زمان ارسال ایمیل گزارش", item.reportEmailedAt ? formatDate(item.reportEmailedAt) : "ارسال نشده"],
      ["رضایت ثبت‌شده", formatDate(item.consentedAt)], ["وضعیت", item.status === "completed" ? "تکمیل‌شده" : "در حال انجام"],
      ["آخرین مهلت نگهداری", formatDate(item.expiresAt)],
    ];
    const list = document.createElement("dl");
    list.className = "detail-meta";
    metadata.forEach(([label, value]) => {
      const wrapper = document.createElement("div");
      const term = document.createElement("dt");
      term.textContent = label;
      const definition = document.createElement("dd");
      definition.textContent = value === null || value === undefined ? "—" : String(value);
      wrapper.append(term, definition);
      list.append(wrapper);
    });
    content.append(list);
    if (item.score && typeof item.score === "object") {
      const scoreHeading = document.createElement("h3");
      scoreHeading.textContent = "نمرهٔ ثبت‌شده";
      const scoreText = document.createElement("p");
      scoreText.textContent = typeof item.score.total === "number" && typeof item.score.maximum === "number"
        ? `${item.score.total} از ${item.score.maximum}`
        : "نمره برای این پرونده ثبت نشده است.";
      content.append(scoreHeading, scoreText);
    }
    const answerHeading = document.createElement("h3");
    answerHeading.textContent = "پاسخ‌ها";
    content.append(answerHeading);
    const answers = document.createElement("div");
    answers.className = "answer-list";
    (item.answers || []).forEach((answer, index) => {
      const card = document.createElement("article");
      card.className = "answer-item";
      const prompt = document.createElement("strong");
      prompt.textContent = `${index + 1}. ${answer.prompt}`;
      const response = document.createElement("p");
      response.textContent = answer.answer;
      card.append(prompt, response);
      answers.append(card);
    });
    if (!answers.childElementCount) answers.append(emptyMessage("پاسخی برای نمایش ثبت نشده است."));
    content.append(answers);
    const notesSection = $("case-notes-section");
    notesSection.hidden = state.user.role !== "clinician";
    const cbtButton = $("assessment-open-cbt");
    if (cbtButton) cbtButton.hidden = !(state.user.role === "clinician" && item.status === "completed");
    if (state.user.role === "clinician") await loadNotes(item.id);
    setStatus($("admin-status"), "پرونده باز شد؛ دسترسی در گزارش ثبت شد.", "success");
    $("assessment-detail").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function loadNotes(sessionId) {
    const list = $("case-notes-list");
    list.replaceChildren(emptyMessage("در حال دریافت یادداشت‌ها…"));
    const result = await api("notes.list", { sessionId });
    list.replaceChildren();
    const notes = result.notes || [];
    if (!notes.length) list.append(emptyMessage("یادداشتی ثبت نشده است."));
    notes.forEach((note) => {
      const card = document.createElement("article");
      card.className = "note-card";
      const date = document.createElement("time");
      date.dateTime = note.created_at;
      date.textContent = formatDate(note.created_at);
      const text = document.createElement("div");
      text.textContent = note.note_text;
      card.append(date, text);
      list.append(card);
    });
  }

  async function addCaseNote(event) {
    event.preventDefault();
    if (!state.currentAssessmentId) return;
    const input = $("case-note-input");
    const submit = event.currentTarget.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await api("notes.add", { sessionId: state.currentAssessmentId, note: input.value });
      input.value = "";
      await loadNotes(state.currentAssessmentId);
      setStatus($("admin-status"), "یادداشت تخصصی ثبت شد؛ دسترسی آن به درمانگران محدود است.", "success");
    } catch (error) {
      setStatus($("admin-status"), showError(error), "error");
    } finally {
      submit.disabled = false;
    }
  }

  async function deleteAssessment() {
    if (!state.currentAssessmentId || !window.confirm("پرونده و یادداشت‌های تخصصی وابسته برای همیشه حذف شوند؟ این کار قابل بازگشت نیست.")) return;
    const id = state.currentAssessmentId;
    $("assessment-delete").disabled = true;
    try {
      await api("assessments.delete", { id });
      state.currentAssessmentId = null;
      $("assessment-detail").hidden = true;
      await searchAssessments();
      setStatus($("admin-status"), "پرونده و یادداشت‌های وابسته حذف شدند.", "success");
    } catch (error) {
      setStatus($("admin-status"), showError(error), "error");
    } finally {
      $("assessment-delete").disabled = false;
    }
  }

  async function loadBookings() {
    const body = $("booking-results");
    body.replaceChildren(tableMessage(7, "در حال دریافت درخواست‌ها…"));
    const result = await api("bookings.list");
    body.replaceChildren();
    const bookings = result.bookings || [];
    if (!bookings.length) body.append(tableMessage(7, "درخواست فعالی با رضایت معتبر وجود ندارد."));
    bookings.forEach((booking) => {
      const row = document.createElement("tr");
      row.append(textCell(booking.name));
      row.append(textCell(groupLabels[booking.audience_group] || booking.audience_group));
      row.append(textCell(channelLabels[booking.channel] || booking.channel));
      row.append(textCell(booking.contact_detail, "ltr"));
      const statusCell = document.createElement("td");
      const select = document.createElement("select");
      select.setAttribute("aria-label", `وضعیت درخواست ${booking.name}`);
      Object.entries(bookingStatuses).forEach(([value, label]) => select.add(new Option(label, value)));
      select.value = booking.status;
      statusCell.append(select);
      row.append(statusCell, textCell(formatDate(booking.created_at)));
      const actions = document.createElement("td");
      const actionWrap = document.createElement("div");
      actionWrap.className = "table-actions";
      actionWrap.append(button("ذخیره", "button--secondary", async (event) => {
        const target = event.currentTarget;
        target.disabled = true;
        try {
          await api("bookings.update", { id: booking.id, status: select.value });
          setStatus($("admin-status"), "وضعیت درخواست به‌روز شد و دسترسی ثبت شد.", "success");
        } catch (error) {
          setStatus($("admin-status"), showError(error), "error");
        } finally {
          target.disabled = false;
        }
      }));
      actionWrap.append(button("حذف", "button--danger", async (event) => {
        if (!window.confirm("این درخواست رزرو و راه تماس ذخیره‌شده حذف شود؟")) return;
        const target = event.currentTarget;
        target.disabled = true;
        try {
          await api("bookings.delete", { id: booking.id });
          await loadBookings();
          setStatus($("admin-status"), "درخواست رزرو حذف شد.", "success");
        } catch (error) {
          setStatus($("admin-status"), showError(error), "error");
        } finally {
          target.disabled = false;
        }
      }));
      actions.append(actionWrap);
      row.append(actions);
      body.append(row);
    });
  }

  async function loadInstruments() {
    const container = $("instrument-list");
    container.replaceChildren(emptyMessage("در حال دریافت نسخه‌ها…"));
    const result = await api("instruments.list");
    container.replaceChildren();
    const instruments = result.instruments || [];
    if (!instruments.length) container.append(emptyMessage("نسخه‌ای ثبت نشده است."));
    instruments.forEach((instrument) => {
      const card = document.createElement("article");
      card.className = "instrument-card";
      const description = document.createElement("div");
      const title = document.createElement("h3");
      title.textContent = `${instrument.title} · ${instrument.assessmentCode}`;
      const detail = document.createElement("p");
      const scoringLabel = instrument.instrumentKind === "educational_activity" ? "بدون نمره‌گذاری" : `نمره‌گذاری ${instrument.scoringVersion}`;
      detail.textContent = `نسخه ${instrument.instrumentVersion} · ${scoringLabel} · ${groupLabels[instrument.group] || instrument.group} · ${instrument.questions?.length || 0} پرسش`;
      const status = document.createElement("span");
      status.className = `instrument-state${instrument.isActive ? " is-active" : ""}`;
      status.textContent = instrument.isActive ? "فعال برای شروع جدید" : instrument.disabledReason || "غیرفعال";
      description.append(title, detail, status);
      const action = button(instrument.isActive ? "غیرفعال‌کردن" : "فعال‌کردن", instrument.isActive ? "button--secondary" : "button--primary", async (event) => {
        const next = !instrument.isActive;
        if (next && !window.confirm("این نسخه برای شروع ارزیابی‌های جدید فعال شود؟ مطمئن شوید حقوق، اعتبارسنجی، پرسش‌ها و نمره‌گذاری بررسی شده‌اند.")) return;
        const target = event.currentTarget;
        target.disabled = true;
        try {
          await api("instruments.set-active", { id: instrument.id, active: next });
          await loadInstruments();
          setStatus($("admin-status"), next ? "نسخه فعال شد؛ نسخهٔ فعال قبلی همان کد غیرفعال شد." : "نسخه غیرفعال شد.", "success");
        } catch (error) {
          setStatus($("admin-status"), showError(error), "error");
        } finally {
          target.disabled = false;
        }
      });
      card.append(description, action);
      container.append(card);
    });
  }

  function syncInstrumentKindFields() {
    const isEducationalActivity = $("instrument-kind").value === "educational_activity";
    const scoringVersion = $("scoring-version");
    const scoringVersionField = $("instrument-scoring-version-field");
    $("instrument-question-field").hidden = isEducationalActivity;
    $("instrument-scoring-field").hidden = isEducationalActivity;
    $("instrument-age-band-field").hidden = isEducationalActivity;
    scoringVersionField.hidden = isEducationalActivity;
    $("instrument-questions").required = !isEducationalActivity;
    $("instrument-scoring").required = !isEducationalActivity;
    scoringVersion.required = !isEducationalActivity;
    scoringVersion.disabled = isEducationalActivity;
    $("instrument-translation-status").disabled = isEducationalActivity;

    if (isEducationalActivity) {
      if (scoringVersion.value !== "not-applicable") scoringVersion.dataset.standardizedValue = scoringVersion.value;
      scoringVersion.value = "not-applicable";
      $("instrument-questions").value = "[]";
      $("instrument-scoring").value = "{}";
      $("instrument-translation-status").value = "not_applicable";
      $("instrument-age-band-field").querySelectorAll('input[name="ageBands"]').forEach((input) => { input.checked = false; });
    } else {
      if (scoringVersion.value === "not-applicable") scoringVersion.value = scoringVersion.dataset.standardizedValue || "";
      if ($("instrument-translation-status").value === "not_applicable") $("instrument-translation-status").value = "unknown";
    }
  }

  async function createInstrument(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    const isEducationalActivity = $("instrument-kind").value === "educational_activity";
    setStatus($("instrument-form-status"), "");
    let questions = [];
    let scoringConfig = {};
    if (!isEducationalActivity) {
      try {
        questions = JSON.parse($("instrument-questions").value);
        scoringConfig = JSON.parse($("instrument-scoring").value);
      } catch {
        setStatus($("instrument-form-status"), "JSON پرسش‌ها یا نمره‌گذاری قابل خواندن نیست.", "error");
        return;
      }
    }
    const ageBands = Array.from(form.querySelectorAll('input[name="ageBands"]:checked')).map((input) => input.value);
    const payload = {
      assessmentCode: $("instrument-code").value.trim(),
      title: $("instrument-title").value.trim(),
      instrumentVersion: $("instrument-version").value.trim(),
      scoringVersion: $("scoring-version").value.trim(),
      group: $("instrument-group").value,
      instrumentKind: $("instrument-kind").value,
      translationStatus: $("instrument-translation-status").value,
      ageBands,
      ageDescription: $("instrument-age-description").value.trim(),
      respondentDescription: $("instrument-respondent").value.trim(),
      administrationMethod: $("instrument-method").value.trim(),
      estimatedDuration: $("instrument-duration").value.trim(),
      publicLimitations: $("instrument-limitations").value.trim(),
      questions,
      scoringConfig,
      sourceUrl: $("instrument-source").value.trim() || null,
      versionEvidence: $("instrument-version-evidence").value.trim() || null,
      translationEvidence: $("instrument-translation-evidence").value.trim() || null,
      validationReference: $("instrument-validation").value.trim() || null,
      validationEvidence: $("instrument-validation-evidence").value.trim() || null,
      ageFitEvidence: $("instrument-age-fit-evidence").value.trim() || null,
      rightsStatus: $("instrument-rights-status").value,
      rightsReference: $("instrument-rights").value.trim() || null,
      rightsEvidence: $("instrument-rights-evidence").value.trim() || null,
      scoringGuideReference: $("instrument-scoring-guide").value.trim() || null,
      publicAttribution: $("instrument-attribution").value.trim() || null,
      disabledReason: $("instrument-disabled-reason").value.trim() || null,
    };
    submit.disabled = true;
    try {
      await api("instruments.create", payload);
      form.reset();
      syncInstrumentKindFields();
      setStatus($("instrument-form-status"), "نسخه به‌صورت غیرفعال ثبت شد. برای استفاده، آن را جداگانه بازبینی و فعال کنید.", "success");
      await loadInstruments();
    } catch (error) {
      setStatus($("instrument-form-status"), showError(error), "error");
    } finally {
      submit.disabled = false;
    }
  }

  async function loadRetention() {
    const result = await api("retention.get");
    $("retention-assessments").value = result.policy.assessment_retention_days;
    $("retention-bookings").value = result.policy.booking_retention_days;
    $("retention-audit").value = result.policy.audit_retention_days;
  }

  async function saveRetention(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    submit.disabled = true;
    setStatus($("retention-status"), "در حال ذخیرهٔ سیاست…");
    try {
      await api("retention.set", {
        assessmentDays: Number($("retention-assessments").value),
        bookingDays: Number($("retention-bookings").value),
        auditDays: Number($("retention-audit").value),
      });
      setStatus($("retention-status"), "سیاست نگهداری به‌روز شد. انقضای رکوردهای موجود نیز طبق سیاست کوتاه‌تر می‌شود.", "success");
    } catch (error) {
      setStatus($("retention-status"), showError(error), "error");
    } finally {
      submit.disabled = false;
    }
  }

  async function loadAudit() {
    const body = $("audit-results");
    body.replaceChildren(tableMessage(6, "در حال دریافت رویدادها…"));
    const result = await api("audit.list");
    body.replaceChildren();
    const events = result.events || [];
    if (!events.length) body.append(tableMessage(6, "رویدادی برای نمایش نیست."));
    events.forEach((event) => {
      const row = document.createElement("tr");
      row.append(textCell(formatDate(event.created_at)));
      row.append(textCell(roleLabels[event.actor_role] || event.actor_role || "کاربر بدون نقش"));
      row.append(textCell(event.action));
      row.append(textCell(event.target_type));
      row.append(textCell(event.target_id, "ltr"));
      row.append(textCell(event.outcome === "allowed" ? "مجاز" : "ردشده"));
      body.append(row);
    });
  }

  async function loadStaff() {
    const container = $("staff-list");
    container.replaceChildren(emptyMessage("در حال دریافت فهرست…"));
    const result = await api("staff.list");
    container.replaceChildren();
    const staff = result.staff || [];
    if (!staff.length) container.append(emptyMessage("کارمندی ثبت نشده است."));
    staff.forEach((person) => {
      const card = document.createElement("article");
      card.className = "staff-card";
      const details = document.createElement("div");
      const email = document.createElement("strong");
      email.textContent = person.email;
      email.dir = "ltr";
      const status = document.createElement("p");
      status.textContent = `${roleLabels[person.role] || person.role} · ${person.is_active ? "فعال" : "غیرفعال"}`;
      details.append(email, status);
      const edit = button("ویرایش نقش", "button--secondary", () => {
        $("staff-email-input").value = person.email;
        $("staff-role-input").value = person.role;
        $("staff-active-input").checked = person.is_active;
        $("staff-email-input").focus();
      });
      card.append(details, edit);
      container.append(card);
    });
  }

  async function saveStaff(event) {
    event.preventDefault();
    const submit = event.currentTarget.querySelector('button[type="submit"]');
    submit.disabled = true;
    try {
      await api("staff.set", {
        email: $("staff-email-input").value.trim(),
        role: $("staff-role-input").value,
        isActive: $("staff-active-input").checked,
      });
      setStatus($("admin-status"), "دسترسی کارکنان به‌روز شد و در گزارش ثبت شد.", "success");
      await loadStaff();
    } catch (error) {
      setStatus($("admin-status"), showError(error), "error");
    } finally {
      submit.disabled = false;
    }
  }

  function linesFromText(value) {
    return String(value || "").split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  }

  function textFromLines(value) {
    return Array.isArray(value) ? value.join("\n") : "";
  }

  function openCbtView(sessionId) {
    if (state.cbtSessionId !== sessionId) {
      $("cbt-builder-form")?.reset();
      $("cbt-editor-form")?.reset();
      $("cbt-builder-status").hidden = true;
      $("cbt-editor-status").hidden = true;
    }
    state.cbtSessionId = sessionId;
    setView("cbt");
  }

  function hasCbtSource(session) {
    const score = session?.score && typeof session.score === "object" ? session.score : null;
    return Boolean(
      session && session.status === "completed" && score &&
      typeof score.total === "number" && typeof score.maximum === "number" &&
      session.scoringVersion && session.instrumentVersion &&
      (!score.scoringVersion || score.scoringVersion === session.scoringVersion)
    );
  }

  function showCbtInsufficient(messages) {
    const list = $("cbt-insufficient-list");
    list.replaceChildren();
    (messages || []).forEach((message) => {
      const item = document.createElement("li");
      item.textContent = String(message);
      list.append(item);
    });
    $("cbt-insufficient").hidden = !(messages && messages.length);
  }

  function renderCbtCase(session) {
    const score = session.score && typeof session.score === "object" ? session.score : null;
    const scoreText = score && typeof score.total === "number" && typeof score.maximum === "number"
      ? `${score.total} از ${score.maximum}`
      : "ثبت نشده";
    const parts = [
      session.instrumentTitle || session.assessmentCode,
      `کد ابزار: ${session.assessmentCode}`,
      `نسخهٔ پرسش‌نامه: ${session.instrumentVersion} · نسخهٔ نمره‌گذاری: ${session.scoringVersion}`,
      `گروه: ${groupLabels[session.group] || session.group} · بازهٔ سنی: ${ageLabels[session.ageBand] || session.ageBand}`,
      `نتیجهٔ خام: ${scoreText}`,
      session.reportId ? `شناسهٔ ارزیابی: ${session.reportId}` : "",
      `وضعیت پرونده: ${session.status === "completed" ? "تکمیل‌شده" : "در حال انجام"}`,
      session.completedAt ? `زمان تکمیل: ${formatDate(session.completedAt)}` : "",
    ].filter(Boolean);
    $("cbt-case-meta").textContent = parts.join(" · ");
  }

  function renderCbtGoalOptions(meta) {
    const fill = (hostId, options) => {
      const host = $(hostId);
      if (!host) return;
      host.replaceChildren();
      (Array.isArray(options) ? options : []).forEach((option) => {
        if (!option || typeof option.code !== "string" || typeof option.label !== "string") return;
        const label = document.createElement("label");
        const input = document.createElement("input");
        input.type = "checkbox";
        input.value = option.code;
        label.append(input, document.createTextNode(` ${option.label}`));
        host.append(label);
      });
    };
    fill("cbt-short-goals", meta.shortTermGoals);
    fill("cbt-long-goals", meta.longTermGoals);
  }

  function renderCbtBuilderStart(session) {
    const builder = $("cbt-builder");
    const missing = [];
    if (session.status !== "completed") missing.push("ارزیابی هنوز تکمیل نشده است.");
    if (!hasCbtSource(session)) missing.push("نتیجهٔ نسخه‌بندی‌شدهٔ ارزیابی در دسترس یا با نسخهٔ نمره‌گذاری هم‌خوان نیست.");
    if (missing.length) {
      showCbtInsufficient(missing);
      builder.hidden = true;
      return;
    }
    showCbtInsufficient([]);
    builder.hidden = false;
    if (!$("cbt-review-date").value) {
      $("cbt-review-date").value = new Date(Date.now() + 28 * 86400000).toISOString().slice(0, 10);
    }
  }

  function renderCbtEditor(protocol) {
    const content = protocol.content && typeof protocol.content === "object" ? protocol.content : {};
    $("cbt-edit-summary").value = typeof content.assessmentSummary === "string" ? content.assessmentSummary : "";
    $("cbt-edit-clinical").value = typeof content.clinicalNotes === "string" ? content.clinicalNotes : "";
    $("cbt-edit-short").value = textFromLines(content.shortTermGoals);
    $("cbt-edit-long").value = textFromLines(content.longTermGoals);
    $("cbt-edit-techniques").value = textFromLines(content.techniques);
    $("cbt-edit-homework").value = textFromLines(content.homework);
    $("cbt-edit-parent").value = textFromLines(content.parentTraining);
    $("cbt-edit-progress").value = textFromLines(content.progressIndicators);
    $("cbt-edit-review-date").value = protocol.reviewDate || content.reviewDate || "";
    $("cbt-edit-review-timing").value = typeof content.reviewTiming === "string" ? content.reviewTiming : "";
    $("cbt-reject-reason").value = protocol.rejectionReason || "";
    const badge = $("cbt-status-badge");
    badge.textContent = protocol.status === "rejected" ? "ردشده" : "پیش‌نویس";
    $("cbt-status-detail").textContent = protocol.status === "rejected"
      ? `این پیش‌نویس در ${formatDate(protocol.rejectedAt)} رد شده است${protocol.rejectionReason ? ` — دلیل: ${protocol.rejectionReason}` : ""}. می‌توانید ویرایش کنید و دوباره تأیید یا رد کنید.`
      : `آخرین ویرایش: ${formatDate(protocol.updatedAt)}. این متن تا تأیید نهایی فقط در همین پنل است.`;
    setStatus($("cbt-editor-status"), "");
  }

  function appendPrintSection(article, title, body) {
    const section = document.createElement("section");
    section.className = "cbt-doc-section";
    const heading = document.createElement("h3");
    heading.textContent = title;
    section.append(heading);
    if (Array.isArray(body)) {
      const list = document.createElement("ul");
      body.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = String(item);
        list.append(li);
      });
      section.append(list);
    } else {
      const paragraph = document.createElement("p");
      paragraph.textContent = String(body || "");
      section.append(paragraph);
    }
    article.append(section);
  }

  function renderCbtPrintable(protocol) {
    const content = protocol.content && typeof protocol.content === "object" ? protocol.content : {};
    const article = $("cbt-printable");
    article.replaceChildren();
    const header = document.createElement("header");
    header.className = "cbt-doc-header";
    const heading = document.createElement("h2");
    heading.id = "cbt-print-title";
    heading.textContent = content.title || "پروتکل مداخلهٔ شناختی–رفتاری (CBT)";
    const meta = document.createElement("p");
    meta.textContent = `نسخهٔ تأییدشده · زمان تأیید: ${formatDate(protocol.approvedAt)} · زمان بازبینی: ${formatDate(protocol.reviewDate || content.reviewDate)}`;
    header.append(heading, meta);
    article.append(header);
    appendPrintSection(article, "خلاصهٔ ارزیابی و نتیجهٔ نسخه‌بندی‌شده", content.assessmentSummary || "");
    appendPrintSection(article, "اطلاعات بالینی تکمیلی", content.clinicalNotes || "");
    appendPrintSection(article, "اهداف کوتاه‌مدت", content.shortTermGoals || []);
    appendPrintSection(article, "اهداف بلندمدت", content.longTermGoals || []);
    appendPrintSection(article, "تکنیک‌ها", content.techniques || []);
    appendPrintSection(article, "تمرین خانه متناسب با سن", content.homework || []);
    appendPrintSection(article, "آموزش والدین", content.parentTraining || []);
    appendPrintSection(article, "شاخص‌های پیشرفت", content.progressIndicators || []);
    appendPrintSection(article, "زمان بازبینی", content.reviewTiming || `تاریخ بازبینی: ${formatDate(protocol.reviewDate)}`);
    const disclaimer = document.createElement("p");
    disclaimer.className = "field-hint cbt-doc-disclaimer";
    disclaimer.textContent = content.disclaimer || "این سند پیش‌نویس حرفه‌ای است و تشخیص قطعی محسوب نمی‌شود.";
    article.append(disclaimer);
  }

  function renderCbtTemplateOptions(data) {
    const templates = Array.isArray(data?.templates) ? data.templates : [];
    const fillSelect = (selectId, kind) => {
      const select = $(selectId);
      if (!select) return;
      select.replaceChildren(new Option("بدون قالب کتابخانه", ""));
      templates.filter((template) => template.kind === kind).forEach((template) => {
        select.add(new Option(template.title, template.id));
      });
    };
    fillSelect("cbt-homework-template", "homework");
    fillSelect("cbt-parent-template", "parent_training");
    if ($("cbt-builder-homework") && !$("cbt-builder-homework").value.trim()) {
      $("cbt-builder-homework").value = textFromLines(data?.defaults?.homework || []);
    }
    if ($("cbt-builder-parent") && !$("cbt-builder-parent").value.trim()) {
      $("cbt-builder-parent").value = textFromLines(data?.defaults?.parentTraining || []);
    }
  }

  function applyCbtTemplate(kind, templateId) {
    const templates = Array.isArray(state.cbtData?.templates) ? state.cbtData.templates : [];
    const template = templates.find((item) => item.id === templateId);
    if (kind === "homework") {
      $("cbt-builder-homework").value = template ? template.body : textFromLines(state.cbtData?.defaults?.homework || []);
    } else {
      $("cbt-builder-parent").value = template ? template.body : textFromLines(state.cbtData?.defaults?.parentTraining || []);
    }
  }

  function renderCbtShares(result) {
    const protocol = result?.protocol;
    const panel = $("cbt-share-panel");
    if (!panel) return;
    const approved = protocol && protocol.status === "approved";
    panel.hidden = !approved;
    if (!approved) return;
    if (result?.session?.expiresAt) {
      $("cbt-share-session-expiry").textContent = `پیوند حداکثر تا پایان مهلت نگهداری پرونده (${formatDate(result.session.expiresAt)}) معتبر است.`;
    }
    const list = $("cbt-share-list");
    list.replaceChildren();
    const shares = Array.isArray(result.shares) ? result.shares : [];
    if (!shares.length) {
      list.append(emptyMessage("هنوز پیوند اشتراکی ساخته نشده است."));
      return;
    }
    shares.forEach((share) => {
      const card = document.createElement("article");
      card.className = "share-card";
      const info = document.createElement("div");
      const status = document.createElement("strong");
      status.textContent = shareStatusLabels[share.status] || share.status;
      const detail = document.createElement("p");
      detail.textContent = `ساخته‌شده: ${formatDate(share.createdAt)} · اعتبار تا: ${formatDate(share.expiresAt)}${share.revokedAt ? ` · ابطال: ${formatDate(share.revokedAt)}` : ""}`;
      info.append(status, detail);
      card.append(info);
      if (share.status === "active") {
        card.append(button("ابطال پیوند", "button--danger", async (event) => {
          if (!window.confirm("این پیوند از کار بیفتد و دیگر برای مراجع نمایش داده نشود؟")) return;
          const target = event.currentTarget;
          target.disabled = true;
          try {
            await api("cbt.share.revoke", { sessionId: state.cbtSessionId, shareId: share.id });
            await loadCbtView();
            setStatus($("cbt-share-status"), "پیوند اشتراک باطل شد.", "success");
          } catch (error) {
            setStatus($("cbt-share-status"), showError(error), "error");
            target.disabled = false;
          }
        }));
      }
      list.append(card);
    });
  }

  async function submitCbtShare(event) {
    event.preventDefault();
    if (!state.cbtSessionId) return;
    const submit = event.currentTarget.querySelector('button[type="submit"]');
    const days = Number($("cbt-share-days").value);
    submit.disabled = true;
    setStatus($("cbt-share-status"), "");
    try {
      const result = await api("cbt.share.create", { sessionId: state.cbtSessionId, expiresInDays: days });
      $("cbt-share-link").value = `${location.origin}/protocol.html#k=${result.token}`;
      $("cbt-share-result-note").textContent = `اعتبار پیوند تا ${formatDate(result.share.expiresAt)} است؛ این نشانی فقط یک بار نمایش داده می‌شود و پس از آن قابل بازیابی نیست.`;
      if (state.cbtData) {
        state.cbtData.shares = [result.share, ...(Array.isArray(state.cbtData.shares) ? state.cbtData.shares : [])];
        renderCbtShares(state.cbtData);
      }
      $("cbt-share-result").hidden = false;
      setStatus($("cbt-share-status"), "پیوند زمان‌دار ساخته شد؛ آن را برای مراجع رونوشت کنید.", "success");
    } catch (error) {
      setStatus($("cbt-share-status"), showError(error), "error");
    } finally {
      submit.disabled = false;
    }
  }

  async function copyCbtShareLink() {
    const input = $("cbt-share-link");
    if (!input.value) return;
    try {
      await navigator.clipboard.writeText(input.value);
      setStatus($("cbt-share-status"), "پیوند رونوشت شد.", "success");
    } catch {
      input.focus();
      input.select();
      try {
        document.execCommand("copy");
        setStatus($("cbt-share-status"), "پیوند رونوشت شد.", "success");
      } catch {
        setStatus($("cbt-share-status"), "رونوشت خودکار ممکن نشد؛ متن پیوند را دستی انتخاب و رونوشت کنید.", "error");
      }
    }
  }

  async function loadCbtView() {
    if (!state.cbtSessionId) {
      setStatus($("admin-status"), "پرونده‌ای برای پروتکل انتخاب نشده است.", "error");
      return;
    }
    setStatus($("admin-status"), "");
    $("cbt-case-meta").textContent = "در حال دریافت پرونده…";
    showCbtInsufficient([]);
    $("cbt-builder").hidden = true;
    $("cbt-editor").hidden = true;
    $("cbt-printable").hidden = true;
    $("cbt-printable").replaceChildren();
    $("cbt-toolbar").hidden = true;
    $("cbt-share-panel").hidden = true;
    $("cbt-share-result").hidden = true;
    $("cbt-share-link").value = "";
    $("cbt-share-list").replaceChildren();
    setStatus($("cbt-share-status"), "");
    setStatus($("cbt-builder-status"), "");
    setStatus($("cbt-editor-status"), "");
    const result = await api("cbt.get", { sessionId: state.cbtSessionId });
    state.cbtData = result;
    renderCbtCase(result.session);
    renderCbtGoalOptions(result.meta || {});
    renderCbtTemplateOptions(result);
    const protocol = result.protocol;
    if (protocol) {
      if (protocol.status === "approved") {
        renderCbtPrintable(protocol);
        $("cbt-printable").hidden = false;
        $("cbt-toolbar").hidden = false;
        renderCbtShares(result);
      } else {
        renderCbtEditor(protocol);
        $("cbt-editor").hidden = false;
      }
      return;
    }
    renderCbtBuilderStart(result.session);
  }

  function openProgressView(sessionId) {
    state.progressSessionId = sessionId || null;
    state.progressGoalKey = null;
    setView("progress");
  }

  async function loadProgressView() {
    setStatus($("progress-status"), "");
    const select = $("progress-case-select");
    select.replaceChildren(new Option("در حال دریافت…", ""));
    const result = await api("cbt.progress.cases");
    const cases = Array.isArray(result.cases) ? result.cases : [];
    select.replaceChildren();
    if (!cases.length) {
      select.add(new Option("پروتکل تأییدشده‌ای موجود نیست", ""));
      select.disabled = true;
      $("progress-case-meta").textContent = "برای پیگیری پیشرفت، ابتدا پروتکل CBT را تأیید کنید.";
      $("progress-entry-panel").hidden = true;
      $("progress-layout").hidden = true;
      state.progressSessionId = null;
      state.progressData = null;
      return;
    }
    select.disabled = false;
    cases.forEach((item) => {
      const ref = item.reportId ? `ارزیابی ${item.reportId}` : `پروندهٔ ${item.sessionId}`;
      select.add(new Option(`${ref} · ${item.instrumentTitle || item.assessmentCode} · بازبینی ${formatDateOnly(item.reviewDate)}`, item.sessionId));
    });
    const selected = cases.some((item) => item.sessionId === state.progressSessionId) ? state.progressSessionId : cases[0].sessionId;
    state.progressSessionId = selected;
    select.value = selected;
    await loadProgressCase(selected);
  }

  async function loadProgressCase(sessionId) {
    setStatus($("progress-status"), "");
    const result = await api("cbt.progress.list", { sessionId });
    state.progressData = result;
    renderProgressCase(result);
  }

  function renderProgressCase(data) {
    const info = data?.case || {};
    const goals = Array.isArray(data?.goals) ? data.goals : [];
    const entries = Array.isArray(data?.entries) ? data.entries : [];
    $("progress-case-meta").textContent = [
      info.instrumentTitle || info.assessmentCode || "",
      info.reportId ? `شناسهٔ ارزیابی: ${info.reportId}` : `شناسهٔ پرونده: ${info.sessionId}`,
      `زمان بازبینی: ${formatDateOnly(info.reviewDate)}`,
    ].filter(Boolean).join(" · ");
    if (!goals.length) {
      $("progress-entry-panel").hidden = true;
      $("progress-layout").hidden = true;
      setStatus($("progress-status"), "این پروتکل تأییدشده هدفی برای پیگیری ندارد.", "error");
      return;
    }
    if (!state.progressGoalKey || !goals.some((goal) => goal.goalKey === state.progressGoalKey)) {
      state.progressGoalKey = goals[0].goalKey;
    }
    const goalSelect = $("progress-goal");
    goalSelect.replaceChildren();
    const shortGroup = document.createElement("optgroup");
    shortGroup.label = "اهداف کوتاه‌مدت";
    const longGroup = document.createElement("optgroup");
    longGroup.label = "اهداف بلندمدت";
    goals.forEach((goal) => {
      const option = new Option(goal.goalLabel, goal.goalKey);
      (goal.kind === "long" ? longGroup : shortGroup).append(option);
    });
    if (shortGroup.childElementCount) goalSelect.append(shortGroup);
    if (longGroup.childElementCount) goalSelect.append(longGroup);
    goalSelect.value = state.progressGoalKey;
    const today = new Date().toISOString().slice(0, 10);
    $("progress-date").max = today;
    if (!$("progress-date").value) $("progress-date").value = today;
    $("progress-entry-panel").hidden = false;
    $("progress-layout").hidden = false;
    $("progress-review-date").textContent = `زمان بازبینی: ${formatDateOnly(info.reviewDate)}`;
    const list = $("progress-goal-list");
    list.replaceChildren();
    ["short", "long"].forEach((kind) => {
      const groupGoals = goals.filter((goal) => goal.kind === kind);
      if (!groupGoals.length) return;
      const heading = document.createElement("h3");
      heading.textContent = kind === "short" ? "اهداف کوتاه‌مدت" : "اهداف بلندمدت";
      list.append(heading);
      groupGoals.forEach((goal) => {
        const goalEntries = entries.filter((entry) => entry.goalKey === goal.goalKey);
        const latest = goalEntries.length ? goalEntries[goalEntries.length - 1] : null;
        const item = document.createElement("button");
        item.type = "button";
        item.className = `progress-goal-item${goal.goalKey === state.progressGoalKey ? " is-selected" : ""}`;
        const label = document.createElement("span");
        label.textContent = goal.goalLabel;
        const meta = document.createElement("small");
        meta.textContent = latest ? `آخرین امتیاز: ${latest.score} · ${goalEntries.length} ثبت` : "بدون ثبت";
        item.append(label, meta);
        item.addEventListener("click", () => {
          state.progressGoalKey = goal.goalKey;
          goalSelect.value = goal.goalKey;
          renderProgressCase(data);
        });
        list.append(item);
      });
    });
    renderProgressSelection(data);
  }

  function renderProgressSelection(data) {
    const goal = (data?.goals || []).find((item) => item.goalKey === state.progressGoalKey);
    const entries = (data?.entries || []).filter((entry) => entry.goalKey === state.progressGoalKey);
    $("progress-chart-caption").textContent = goal
      ? `${goal.kind === "short" ? "هدف کوتاه‌مدت" : "هدف بلندمدت"}: ${goal.goalLabel}`
      : "—";
    renderProgressChart(entries);
    renderProgressTable(entries, data?.case?.sessionId);
  }

  function renderProgressChart(entries) {
    const host = $("progress-chart");
    host.replaceChildren();
    if (!entries.length) {
      host.append(emptyMessage("هنوز داده‌ای برای نمایش روند این هدف ثبت نشده است."));
      return;
    }
    const width = 640;
    const height = 260;
    const pad = { top: 26, right: 26, bottom: 42, left: 44 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const points = entries.map((entry, index) => ({
      x: entries.length === 1 ? pad.left + plotW / 2 : pad.left + (index / (entries.length - 1)) * plotW,
      y: pad.top + ((10 - Math.max(0, Math.min(10, Number(entry.score) || 0))) / 10) * plotH,
      entry,
    }));
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", `نمودار روند امتیازها از ${entries[0].score} تا ${entries[entries.length - 1].score} در ${entries.length} ثبت`);
    const add = (tag, attrs, text) => {
      const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
      Object.entries(attrs || {}).forEach(([key, value]) => node.setAttribute(key, String(value)));
      if (text !== undefined) node.textContent = text;
      svg.append(node);
      return node;
    };
    [0, 5, 10].forEach((value) => {
      const y = pad.top + ((10 - value) / 10) * plotH;
      add("line", { x1: pad.left, y1: y, x2: width - pad.right, y2: y, class: "chart-grid" });
      add("text", { x: pad.left - 10, y: y + 4, class: "chart-axis-label", "text-anchor": "end" }, String(value));
    });
    if (points.length > 1) {
      add("polyline", {
        points: points.map((point) => `${point.x},${point.y}`).join(" "),
        class: "chart-line",
        fill: "none",
      });
    }
    const labelIndexes = points.length <= 6 ? points.map((_, index) => index) : [0, points.length - 1];
    points.forEach((point, index) => {
      add("circle", { cx: point.x, cy: point.y, r: 5, class: "chart-point" });
      add("text", { x: point.x, y: point.y - 12, class: "chart-value", "text-anchor": "middle" }, String(point.entry.score));
      if (labelIndexes.includes(index)) {
        add("text", { x: point.x, y: height - 14, class: "chart-axis-label", "text-anchor": "middle" }, formatDateShort(point.entry.recordedOn));
      }
    });
    host.append(svg);
  }

  function renderProgressTable(entries, sessionId) {
    const body = $("progress-table");
    body.replaceChildren();
    if (!entries.length) {
      body.append(tableMessage(5, "برای این هدف هنوز پیشرفتی ثبت نشده است."));
      return;
    }
    [...entries].reverse().forEach((entry) => {
      const row = document.createElement("tr");
      row.append(textCell(formatDateOnly(entry.recordedOn)));
      row.append(textCell(String(entry.score)));
      row.append(textCell(homeworkStatusLabels[entry.homeworkStatus] || entry.homeworkStatus));
      row.append(textCell(entry.note || "—"));
      const actionCell = document.createElement("td");
      actionCell.append(button("حذف", "button--danger", async (event) => {
        if (!window.confirm("این ثبت پیشرفت حذف شود؟")) return;
        const target = event.currentTarget;
        target.disabled = true;
        try {
          await api("cbt.progress.delete", { sessionId, entryId: entry.id });
          await loadProgressCase(sessionId);
          setStatus($("progress-status"), "ثبت پیشرفت حذف شد.", "success");
        } catch (error) {
          setStatus($("progress-status"), showError(error), "error");
          target.disabled = false;
        }
      }));
      row.append(actionCell);
      body.append(row);
    });
  }

  async function submitProgressEntry(event) {
    event.preventDefault();
    if (!state.progressSessionId) return;
    const submit = event.currentTarget.querySelector('button[type="submit"]');
    const scoreValue = $("progress-score").value.trim();
    submit.disabled = true;
    setStatus($("progress-status"), "");
    try {
      state.progressGoalKey = $("progress-goal").value;
      await api("cbt.progress.add", {
        sessionId: state.progressSessionId,
        goalKey: state.progressGoalKey,
        recordedOn: $("progress-date").value,
        score: scoreValue === "" ? null : Number(scoreValue),
        homeworkStatus: $("progress-homework").value,
        note: $("progress-note").value,
      });
      $("progress-note").value = "";
      $("progress-score").value = "";
      await loadProgressCase(state.progressSessionId);
      setStatus($("progress-status"), "ثبت پیشرفت ذخیره شد.", "success");
    } catch (error) {
      setStatus($("progress-status"), showError(error), "error");
    } finally {
      submit.disabled = false;
    }
  }

  async function loadTemplates() {
    const container = $("template-list");
    container.replaceChildren(emptyMessage("در حال دریافت قالب‌ها…"));
    const result = await api("templates.list");
    state.templates = Array.isArray(result.templates) ? result.templates : [];
    renderTemplateList();
  }

  function renderTemplateList() {
    const container = $("template-list");
    container.replaceChildren();
    if (!state.templates.length) {
      container.append(emptyMessage("هنوز قالبی ثبت نشده است؛ با «قالب تازه» نخستین قالب را بسازید."));
      return;
    }
    templateKindOrder.forEach((kind) => {
      templateGroupOrder.forEach((group) => {
        const items = state.templates
          .filter((template) => template.kind === kind && template.targetGroup === group)
          .sort((a, b) => Number(b.isActive) - Number(a.isActive) || String(a.title).localeCompare(String(b.title), "fa"));
        if (!items.length) return;
        const section = document.createElement("section");
        section.className = "template-group";
        const heading = document.createElement("h3");
        heading.textContent = `${templateKindLabels[kind] || kind} · ${templateGroupLabels[group] || group}`;
        section.append(heading);
        items.forEach((template) => {
          const card = document.createElement("article");
          card.className = `template-card${template.isActive ? "" : " is-inactive"}`;
          const info = document.createElement("div");
          const title = document.createElement("strong");
          title.textContent = template.title;
          const meta = document.createElement("p");
          meta.textContent = `${template.isActive ? "فعال" : "غیرفعال"} · ${linesFromText(template.body).length} خط`;
          info.append(title, meta);
          const actions = document.createElement("div");
          actions.className = "table-actions";
          actions.append(button("ویرایش", "button--secondary", () => fillTemplateForm(template)));
          actions.append(button(template.isActive ? "غیرفعال‌کردن" : "فعال‌کردن", template.isActive ? "button--secondary" : "button--primary", async (event) => {
            const target = event.currentTarget;
            target.disabled = true;
            try {
              await api("templates.set-active", { id: template.id, active: !template.isActive });
              await loadTemplates();
              setStatus($("template-status"), template.isActive ? "قالب غیرفعال شد؛ پروتکل‌های قبلی دست‌نخورده می‌مانند." : "قالب دوباره فعال شد.", "success");
            } catch (error) {
              setStatus($("template-status"), showError(error), "error");
              target.disabled = false;
            }
          }));
          card.append(info, actions);
          section.append(card);
        });
        container.append(section);
      });
    });
  }

  function fillTemplateForm(template) {
    $("template-id").value = template?.id || "";
    $("template-kind").value = template?.kind || "homework";
    $("template-group").value = template?.targetGroup || "child";
    $("template-title").value = template?.title || "";
    $("template-body").value = template?.body || "";
    $("template-form-title").textContent = template ? "ویرایش قالب" : "قالب تازه";
    setStatus($("template-status"), "");
    updateTemplatePreview();
  }

  function updateTemplatePreview() {
    const host = $("template-preview");
    host.replaceChildren();
    const title = $("template-title").value.trim();
    const body = $("template-body").value.trim();
    if (!title && !body) {
      host.append(emptyMessage("برای دیدن پیش‌نمایش، عنوان و متن قالب را وارد کنید."));
      return;
    }
    const heading = document.createElement("h3");
    heading.textContent = title || "بدون عنوان";
    const meta = document.createElement("p");
    meta.className = "field-hint";
    meta.textContent = `${templateKindLabels[$("template-kind").value] || ""} · ${templateGroupLabels[$("template-group").value] || ""}`;
    host.append(heading, meta);
    const lines = linesFromText(body);
    if (!lines.length) {
      const paragraph = document.createElement("p");
      paragraph.textContent = "متنی وارد نشده است.";
      host.append(paragraph);
      return;
    }
    const list = document.createElement("ul");
    lines.forEach((line) => {
      const item = document.createElement("li");
      item.textContent = line;
      list.append(item);
    });
    host.append(list);
  }

  async function submitTemplate(event) {
    event.preventDefault();
    const submit = event.currentTarget.querySelector('button[type="submit"]');
    submit.disabled = true;
    setStatus($("template-status"), "");
    try {
      const id = $("template-id").value.trim();
      const result = await api("templates.save", {
        id: id || null,
        kind: $("template-kind").value,
        targetGroup: $("template-group").value,
        title: $("template-title").value,
        body: $("template-body").value,
      });
      await loadTemplates();
      if (result.template) fillTemplateForm(result.template);
      setStatus($("template-status"), "قالب ذخیره شد؛ تغییرات فقط بر پیش‌نویس‌های تازه اثر دارد و پروتکل‌های قبلی دست‌نخورده می‌مانند.", "success");
    } catch (error) {
      setStatus($("template-status"), showError(error), "error");
    } finally {
      submit.disabled = false;
    }
  }

  async function submitCbtBuilder(event) {
    event.preventDefault();
    if (!state.cbtSessionId) return;
    showCbtInsufficient([]);
    setStatus($("cbt-builder-status"), "");
    const form = event.currentTarget;
    const submit = form.querySelector('button[type="submit"]');
    const shortCodes = Array.from(form.querySelectorAll('#cbt-short-goals input[type="checkbox"]:checked')).map((input) => input.value);
    const longCodes = Array.from(form.querySelectorAll('#cbt-long-goals input[type="checkbox"]:checked')).map((input) => input.value);
    submit.disabled = true;
    try {
      await api("cbt.generate", {
        sessionId: state.cbtSessionId,
        clinicalNotes: $("cbt-clinical-notes").value,
        shortTermGoalCodes: shortCodes,
        longTermGoalCodes: longCodes,
        customShortTermGoals: linesFromText($("cbt-custom-short").value),
        customLongTermGoals: linesFromText($("cbt-custom-long").value),
        homework: linesFromText($("cbt-builder-homework").value),
        parentTraining: linesFromText($("cbt-builder-parent").value),
        reviewDate: $("cbt-review-date").value,
      });
      await loadCbtView();
      setStatus($("admin-status"), "پیش‌نویس ساخته شد؛ متن را بازبینی و در صورت نیاز ویرایش کنید.", "success");
    } catch (error) {
      if (error?.message === "insufficient_data" && Array.isArray(error.details?.missing)) {
        showCbtInsufficient(error.details.missing);
        setStatus($("cbt-builder-status"), "ساخت پیش‌نویس متوقف شد؛ داده‌های لازم کامل نیست.", "error");
      } else {
        setStatus($("cbt-builder-status"), showError(error), "error");
      }
    } finally {
      submit.disabled = false;
    }
  }

  async function saveCbtEditor(event) {
    event.preventDefault();
    if (!state.cbtSessionId) return;
    const submit = $("cbt-save");
    submit.disabled = true;
    setStatus($("cbt-editor-status"), "");
    try {
      await api("cbt.update", {
        sessionId: state.cbtSessionId,
        content: {
          assessmentSummary: $("cbt-edit-summary").value,
          clinicalNotes: $("cbt-edit-clinical").value,
          shortTermGoals: linesFromText($("cbt-edit-short").value),
          longTermGoals: linesFromText($("cbt-edit-long").value),
          techniques: linesFromText($("cbt-edit-techniques").value),
          homework: linesFromText($("cbt-edit-homework").value),
          parentTraining: linesFromText($("cbt-edit-parent").value),
          progressIndicators: linesFromText($("cbt-edit-progress").value),
          reviewTiming: $("cbt-edit-review-timing").value,
          reviewDate: $("cbt-edit-review-date").value,
        },
      });
      await loadCbtView();
      setStatus($("admin-status"), "ویرایش ذخیره شد؛ پیش‌نویس همچنان تأییدنشده است.", "success");
    } catch (error) {
      setStatus($("cbt-editor-status"), showError(error), "error");
    } finally {
      submit.disabled = false;
    }
  }

  async function approveCbt() {
    if (!state.cbtSessionId) return;
    if (!window.confirm("پس از تأیید، متن قفل می‌شود و نسخهٔ تأییدشده قابل چاپ خواهد بود. تأیید می‌کنید؟")) return;
    const button = $("cbt-approve");
    button.disabled = true;
    try {
      await api("cbt.approve", { sessionId: state.cbtSessionId });
      await loadCbtView();
      setStatus($("admin-status"), "پروتکل تأیید و قفل شد؛ اکنون نسخهٔ تأییدشده قابل چاپ است.", "success");
    } catch (error) {
      setStatus($("cbt-editor-status"), showError(error), "error");
    } finally {
      button.disabled = false;
    }
  }

  async function rejectCbt() {
    if (!state.cbtSessionId) return;
    if (!window.confirm("این پیش‌نویس رد شود؟ می‌توانید بعداً آن را ویرایش و دوباره تأیید کنید.")) return;
    const button = $("cbt-reject");
    button.disabled = true;
    try {
      await api("cbt.reject", { sessionId: state.cbtSessionId, reason: $("cbt-reject-reason").value });
      await loadCbtView();
      setStatus($("admin-status"), "پیش‌نویس رد شد؛ متن همچنان قابل ویرایش است و تا تأیید دوباره به مراجع نمایش داده نمی‌شود.", "success");
    } catch (error) {
      setStatus($("cbt-editor-status"), showError(error), "error");
    } finally {
      button.disabled = false;
    }
  }

  function clearSensitiveViews() {
    [
      "dashboard-metrics", "assessment-results", "assessment-detail-content", "case-notes-list",
      "booking-results", "instrument-list", "audit-results", "staff-list", "cbt-printable",
      "cbt-short-goals", "cbt-long-goals", "cbt-insufficient-list",
      "cbt-review-list", "cbt-share-list", "progress-goal-list", "progress-chart", "progress-table",
      "template-list", "template-preview", "template-id",
    ].forEach((id) => $(id)?.replaceChildren());
    ["assessment-search-form", "case-note-form", "instrument-form", "retention-form", "staff-form",
      "cbt-builder-form", "cbt-editor-form", "cbt-share-form", "progress-form", "template-form",
    ].forEach((id) => $(id)?.reset());
    [
      "cbt-builder", "cbt-editor", "cbt-printable", "cbt-toolbar", "cbt-insufficient", "assessment-open-cbt",
      "assessment-detail", "case-notes-section", "cbt-review-panel", "cbt-share-panel", "cbt-share-result",
      "progress-entry-panel", "progress-layout",
    ].forEach((id) => {
      const item = $(id);
      if (item) item.hidden = true;
    });
    $("assessment-detail-meta").textContent = "";
    $("cbt-case-meta").textContent = "";
    $("cbt-status-badge").textContent = "";
    $("cbt-status-detail").textContent = "";
    $("cbt-share-link").value = "";
    $("cbt-share-result-note").textContent = "";
    $("cbt-share-session-expiry").textContent = "";
    $("cbt-reminder-email-note").textContent = "";
    $("progress-case-meta").textContent = "";
    $("progress-review-date").textContent = "";
    $("progress-chart-caption").textContent = "";
    $("progress-case-select").replaceChildren();
    $("progress-goal").replaceChildren();
    $("cbt-homework-template").replaceChildren();
    $("cbt-parent-template").replaceChildren();
    $("template-form-title").textContent = "قالب تازه";
    setStatus($("template-status"), "");
    setStatus($("progress-status"), "");
    setStatus($("cbt-share-status"), "");
    state.cbtSessionId = null;
    state.cbtData = null;
    state.progressSessionId = null;
    state.progressData = null;
    state.progressGoalKey = null;
    state.templates = [];
    $("staff-email").textContent = "";
    $("staff-role").textContent = "";
    setStatus($("admin-status"), "");
  }

  async function logout() {
    const session = state.session;
    if (session?.accessToken && authBase && config.publishableKey) {
      try {
        await fetch(`${authBase}/auth/v1/logout?scope=local`, {
          method: "POST",
          headers: { apikey: config.publishableKey, Authorization: `Bearer ${session.accessToken}` },
          cache: "no-store",
        });
      } catch {
        // Local credentials are still discarded if the revocation request cannot reach Auth.
      }
    }
    state.session = null;
    state.user = null;
    state.currentAssessmentId = null;
    state.currentView = "overview";
    clearSensitiveViews();
    $("app-shell").hidden = true;
    $("login-shell").hidden = false;
    $("login-form").reset();
    setStatus($("login-status"), "از سامانه خارج شدید.", "success");
    $("login-email").focus();
  }

  $("login-form").addEventListener("submit", sendLoginLink);
  $("logout-button").addEventListener("click", logout);
  $("admin-nav").addEventListener("click", (event) => {
    const item = event.target.closest("[data-view]");
    if (item && !item.hidden) setView(item.dataset.view);
  });
  $("assessment-search-form").addEventListener("submit", (event) => searchAssessments(event).catch((error) => setStatus($("admin-status"), showError(error), "error")));
  $("assessment-results").addEventListener("click", (event) => {
    const item = event.target.closest("[data-case-id]");
    if (item) openAssessment(item.dataset.caseId).catch((error) => setStatus($("admin-status"), showError(error), "error"));
  });
  $("assessment-detail-close").addEventListener("click", () => { $("assessment-detail").hidden = true; state.currentAssessmentId = null; });
  $("assessment-open-cbt").addEventListener("click", () => {
    if (state.currentAssessmentId) openCbtView(state.currentAssessmentId);
  });
  $("cbt-back-to-case").addEventListener("click", () => setView("assessments"));
  $("cbt-builder-form").addEventListener("submit", submitCbtBuilder);
  $("cbt-editor-form").addEventListener("submit", saveCbtEditor);
  $("cbt-approve").addEventListener("click", approveCbt);
  $("cbt-reject").addEventListener("click", rejectCbt);
  $("cbt-print").addEventListener("click", () => {
    if (!$("cbt-printable").hidden) window.print();
  });
  $("cbt-open-progress").addEventListener("click", () => {
    if (state.cbtSessionId) openProgressView(state.cbtSessionId);
  });
  $("cbt-share-form").addEventListener("submit", submitCbtShare);
  $("cbt-share-copy").addEventListener("click", copyCbtShareLink);
  $("cbt-homework-template").addEventListener("change", (event) => applyCbtTemplate("homework", event.target.value));
  $("cbt-parent-template").addEventListener("change", (event) => applyCbtTemplate("parent_training", event.target.value));
  $("progress-refresh").addEventListener("click", () => loadProgressView().catch((error) => setStatus($("progress-status"), showError(error), "error")));
  $("progress-case-select").addEventListener("change", (event) => {
    state.progressSessionId = event.target.value || null;
    state.progressGoalKey = null;
    if (state.progressSessionId) {
      loadProgressCase(state.progressSessionId).catch((error) => setStatus($("progress-status"), showError(error), "error"));
    } else {
      $("progress-entry-panel").hidden = true;
      $("progress-layout").hidden = true;
    }
  });
  $("progress-goal").addEventListener("change", (event) => {
    state.progressGoalKey = event.target.value;
    if (state.progressData) renderProgressCase(state.progressData);
  });
  $("progress-form").addEventListener("submit", submitProgressEntry);
  $("template-form").addEventListener("submit", submitTemplate);
  $("template-new").addEventListener("click", () => { fillTemplateForm(null); $("template-title").focus(); });
  $("template-reset").addEventListener("click", () => { fillTemplateForm(null); $("template-title").focus(); });
  ["template-kind", "template-group", "template-title", "template-body"].forEach((id) => {
    $(id).addEventListener("input", updateTemplatePreview);
    $(id).addEventListener("change", updateTemplatePreview);
  });
  $("assessment-delete").addEventListener("click", deleteAssessment);
  $("case-note-form").addEventListener("submit", addCaseNote);
  $("bookings-refresh").addEventListener("click", () => loadBookings().catch((error) => setStatus($("admin-status"), showError(error), "error")));
  $("instruments-refresh").addEventListener("click", () => loadInstruments().catch((error) => setStatus($("admin-status"), showError(error), "error")));
  $("instrument-kind").addEventListener("change", syncInstrumentKindFields);
  $("instrument-form").addEventListener("submit", createInstrument);
  $("retention-form").addEventListener("submit", saveRetention);
  $("audit-refresh").addEventListener("click", () => loadAudit().catch((error) => setStatus($("admin-status"), showError(error), "error")));
  $("staff-refresh").addEventListener("click", () => loadStaff().catch((error) => setStatus($("admin-status"), showError(error), "error")));
  $("staff-form").addEventListener("submit", saveStaff);

  syncInstrumentKindFields();
  captureMagicLink();
  if (state.session) {
    enterApp().catch((error) => {
      state.session = null;
      setStatus($("login-status"), showError(error), "error");
    });
  }
})();
