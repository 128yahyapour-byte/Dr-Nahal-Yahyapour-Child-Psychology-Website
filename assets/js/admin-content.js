/* Content management panel for the static site.
   Reads/writes repository files through the GitHub Contents API with the
   admin's own fine-grained token. Drafts stay in this browser until publish. */
(() => {
  "use strict";

  const TOKEN_KEY = "nahal-content-token-v1";
  const REPO_KEY = "nahal-content-repo-v1";
  const DRAFT_KEY = "nahal-content-draft-v1";
  const DEFAULT_REPO = "128yahyapour-byte/Dr-Nahal-Yahyapour-Child-Psychology-Website";
  const BRANCH = "main";
  const SITE_URL = "https://drnahaly.ir";

  const SERVICES = [
    { slug: "child-assessment", label: "ارزیابی روان‌شناختی کودک و نوجوان" },
    { slug: "child-counseling", label: "مشاوره و همراهی کودک و نوجوان" },
    { slug: "parenting-counseling", label: "مشاوره فرزندپروری و همراهی والدین" },
    { slug: "family-sessions", label: "جلسه‌های خانواده‌محور" },
    { slug: "adult-counseling", label: "مشاوره فردی بزرگسالان" },
    { slug: "adult-assessment", label: "ارزیابی روان‌شناختی بزرگسالان" },
    { slug: "cbt", label: "مشاوره شناختی–رفتاری (CBT)" },
    { slug: "feedback-session", label: "جلسه بازخورد نتایج ارزیابی" }
  ];
  const PAGES = [
    { id: "for-children", label: "برای فرزندم نگرانم" },
    { id: "for-adults", label: "برای خودم آماده‌ام" },
    { id: "resources", label: "منابع و راهنماهای کوتاه" }
  ];
  const TAB_META = {
    resume: { title: "رزومه و سوابق", subtitle: "متن معرفی، سوابق، تدریس، مهارت‌ها و دوره‌ها" },
    services: { title: "خدمات", subtitle: "ویرایش متن خدمت‌ها در فهرست و صفحه‌های اختصاصی" },
    pages: { title: "صفحه‌های آموزشی", subtitle: "متن و موضوع‌های صفحه‌های کودک، بزرگسال و منابع" },
    articles: { title: "مقاله‌ها", subtitle: "نوشتن، پیش‌نمایش، انتشار و اصلاح مقاله‌ها" },
    credentials: { title: "مدارک و گواهی‌ها", subtitle: "بارگذاری فایل واقعی و جداسازی وضعیت تأیید از متن عمومی" },
    contact: { title: "تماس و رزرو", subtitle: "نگهداری اطلاعات تماس و مسیر رزرو در همهٔ صفحه‌ها" }
  };
  const EMPTY_CONTACT = {
    phoneE164: "+989330962728",
    phoneDisplay: "۰۹۳۳ ۰۹۶ ۲۷۲۸",
    whatsapp: "https://wa.me/989330962728",
    instagram: "https://www.instagram.com/nahalyahyapoor/",
    instagramDirect: "https://ig.me/m/nahalyahyapoor",
    telegram: "https://t.me/Nahal_yhp",
    bookingHref: "index.html#booking"
  };
  const ROW_CONFIG = {
    experience: [
      { key: "period", label: "بازهٔ زمانی" },
      { key: "title", label: "عنوان نقش یا سابقه" },
      { key: "place", label: "محل فعالیت" },
      { key: "description", label: "توضیح", type: "textarea" }
    ],
    teaching: [
      { key: "title", label: "عنوان دوره یا کارگاه" },
      { key: "place", label: "برگزارکننده" },
      { key: "period", label: "زمان" },
      { key: "description", label: "توضیح", type: "textarea" }
    ],
    skills: [
      { key: "title", label: "عنوان دسته" },
      { key: "description", label: "توضیح", type: "textarea" }
    ],
    courses: [
      { key: "title", label: "عنوان دوره" },
      { key: "place", label: "برگزارکننده" },
      { key: "period", label: "سال یا زمان" },
      { key: "description", label: "توضیح", type: "textarea" }
    ]
  };

  const state = {
    token: null,
    repo: null,
    content: null,
    articles: [],
    credentials: [],
    localDrafts: [],
    pendingCertFiles: new Map(),
    pageCache: new Map(),
    activeTab: "resume",
    serviceSlug: SERVICES[0].slug,
    pageId: PAGES[0].id,
    currentService: null,
    currentPage: null,
    workingArticle: null,
    contentEdited: false,
    credentialsEdited: false,
    dirty: false,
    busy: false
  };

  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));

  const utf8ToBase64 = (text) => {
    const bytes = new TextEncoder().encode(text);
    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    return btoa(binary);
  };

  const base64ToUtf8 = (value) => {
    const binary = atob(String(value || "").replace(/\s/g, ""));
    const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  };

  const normalizeContent = (raw) => {
    const data = raw && typeof raw === "object" ? raw : {};
    const resume = data.resume && typeof data.resume === "object" ? data.resume : {};
    return {
      contact: { ...EMPTY_CONTACT, ...(data.contact && typeof data.contact === "object" ? data.contact : {}) },
      resume: {
        intro: typeof resume.intro === "string" ? resume.intro : "",
        experience: Array.isArray(resume.experience) ? resume.experience : [],
        teaching: Array.isArray(resume.teaching) ? resume.teaching : [],
        skills: Array.isArray(resume.skills) ? resume.skills : [],
        courses: Array.isArray(resume.courses) ? resume.courses : [],
        certificates: Array.isArray(resume.certificates) ? resume.certificates : []
      },
      services: data.services && typeof data.services === "object" ? data.services : {},
      pages: data.pages && typeof data.pages === "object" ? data.pages : {}
    };
  };

  const normalizeArticles = (raw) => {
    const list = raw && Array.isArray(raw.articles) ? raw.articles : [];
    return list.filter((item) => item && typeof item === "object" && item.id);
  };

  const normalizeCredentials = (raw, content) => {
    const list = raw && Array.isArray(raw.credentials) ? raw.credentials : [];
    if (list.length) {
      return list.map((item) => ({
        id: item.id || `cred-${Date.now().toString(36)}`,
        title: item.title || "",
        issuer: item.issuer || "",
        year: item.year || "",
        alt: item.alt || "",
        file: item.file || "",
        public: item.public !== false,
        status: ["pending", "verified", "rejected"].includes(item.status) ? item.status : "pending",
        note: item.note || ""
      }));
    }
    return (content?.resume?.certificates || []).map((item, index) => ({
      id: item.id || `cred-${index + 1}`,
      title: item.title || "",
      issuer: item.issuer || "",
      year: item.year || "",
      alt: item.alt || "",
      file: item.file || "",
      public: item.public !== false,
      status: "pending",
      note: ""
    }));
  };

  const setStatus = (element, type, text, timeout = 4200) => {
    if (!element) return;
    element.className = `status ${type}`;
    element.textContent = text;
    element.hidden = false;
    if (timeout) window.setTimeout(() => { if (element.textContent === text) element.hidden = true; }, timeout);
  };

  const setGlobalStatus = (type, text, timeout) => setStatus($("#global-status"), type, text, timeout);
  const setLoginStatus = (type, text) => setStatus($("#login-status"), type, text, 0);

  const syncBadge = () => {
    const badge = $("#draft-badge");
    if (badge) badge.hidden = !(state.dirty || state.contentEdited || state.credentialsEdited || state.localDrafts.length);
  };
  const markDirty = (kind) => {
    const scope = kind || state.activeTab;
    if (scope === "credentials") state.credentialsEdited = true;
    else if (scope !== "articles") state.contentEdited = true;
    state.dirty = true;
    syncBadge();
  };
  const clearDirty = () => {
    state.dirty = false;
    syncBadge();
  };

  const persistDraft = (silent = false) => {
    try {
      if (!state.contentEdited && !state.credentialsEdited && !state.localDrafts.length) {
        localStorage.removeItem(DRAFT_KEY);
      } else {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({
          repo: state.repo,
          content: state.content,
          localDrafts: state.localDrafts,
          credentials: state.credentials,
          contentEdited: state.contentEdited,
          credentialsEdited: state.credentialsEdited
        }));
      }
      if (!silent) setGlobalStatus("ok", "پیش‌نویس در همین مرورگر ذخیره شد؛ تا انتشار روی سایت اعمال نمی‌شود.");
      return true;
    } catch {
      if (!silent) setGlobalStatus("err", "ذخیرهٔ پیش‌نویس در این مرورگر ممکن نشد.");
      return false;
    }
  };

  const saveDraft = () => persistDraft(false);
  const clearDraft = () => persistDraft(true);

  const readDraft = () => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.repo === state.repo ? parsed : null;
    } catch { return null; }
  };

  /* ───────── GitHub API ───────── */
  async function gh(path, options = {}) {
    const url = path.startsWith("http") ? path : `https://api.github.com/repos/${state.repo}/${path}`;
    const response = await fetch(url, {
      ...options,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${state.token}`,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(options.headers || {})
      }
    });
    if (response.status === 401 || response.status === 403) {
      throw new Error("دسترسی رد شد (۴۰۱/۴۰۳). توکن را بررسی کنید: باید Fine-grained با دسترسی Contents: Read and write برای همین مخزن باشد.");
    }
    return response;
  }

  async function getRepoFile(path) {
    const response = await gh(`contents/${path}?ref=${BRANCH}`);
    if (response.status === 404) return { text: null, sha: null };
    if (!response.ok) throw new Error(`خواندن ${path} انجام نشد (${response.status}).`);
    const json = await response.json();
    return { text: base64ToUtf8(json.content || ""), sha: json.sha || null };
  }

  async function putRepoFile(path, content, message, isBase64 = false) {
    const existing = await getRepoFile(path);
    const body = {
      message,
      content: isBase64 ? content : utf8ToBase64(content),
      branch: BRANCH
    };
    if (existing.sha) body.sha = existing.sha;
    const response = await gh(`contents/${path}`, { method: "PUT", body: JSON.stringify(body) });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(`ذخیرهٔ ${path} ناموفق بود (${response.status}): ${text.slice(0, 160)}`);
    }
    return response.json();
  }

  async function fetchPageDoc(file) {
    if (state.pageCache.has(file)) return state.pageCache.get(file);
    try {
      const response = await fetch(file, { cache: "no-store" });
      if (!response.ok) return null;
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, "text/html");
      state.pageCache.set(file, doc);
      return doc;
    } catch {
      return null;
    }
  }

  /* ───────── defaults extracted from current public HTML ───────── */
  async function loadServiceDefaults(slug) {
    const doc = await fetchPageDoc(`${slug}.html`);
    const indexDoc = await fetchPageDoc("services.html");
    const card = indexDoc?.querySelector(`[data-service-card="${slug}"]`);
    const panels = doc ? $$(".content-grid .content-panel", doc) : [];
    const steps = doc
      ? $$(".referral-steps > li", doc).map((li) => {
          const strong = li.querySelector("strong");
          const title = strong ? strong.textContent.trim() : "";
          const text = strong ? li.textContent.replace(strong.textContent, "").trim() : li.textContent.trim();
          return { title, text };
        })
      : [];
    const limits = doc
      ? $$(".section-shell--raised[aria-labelledby='limits-title'] .prose p", doc).map((p) => p.textContent.trim())
      : [];
    return {
      title: doc?.querySelector("#page-title")?.textContent.trim() || "",
      kicker: card?.querySelector(".pathway-kicker")?.textContent.trim() || "",
      summary: card?.querySelector("h3 + p")?.textContent.trim() || "",
      intro: doc?.querySelector(".page-hero .section-intro")?.textContent.trim() || "",
      audience: panels[0]?.querySelector("p")?.textContent.trim() || "",
      use: panels[1]?.querySelector("p")?.textContent.trim() || "",
      what: panels[2]?.querySelector("p")?.textContent.trim() || "",
      not: panels[3]?.querySelector("p")?.textContent.trim() || "",
      steps,
      limits,
      note: doc?.querySelector(".section-shell--raised[aria-labelledby='limits-title'] .soft-note")?.textContent.trim() || ""
    };
  }

  async function getService(slug) {
    const defaults = await loadServiceDefaults(slug);
    const saved = state.content.services?.[slug] || {};
    return {
      ...defaults,
      ...saved,
      steps: Array.isArray(saved.steps) && saved.steps.length ? saved.steps : defaults.steps,
      limits: Array.isArray(saved.limits) && saved.limits.length ? saved.limits : defaults.limits
    };
  }

  async function loadPageDefaults(id) {
    const doc = await fetchPageDoc(`${id}.html`);
    const isResources = id === "resources";
    const items = doc
      ? (isResources
          ? $$(".resource-cards .resource-card", doc)
          : $$(".content-grid .content-panel", doc)
        ).map((node) => ({
          title: node.querySelector("h3")?.textContent.trim() || "",
          body: node.querySelector("p")?.textContent.trim() || ""
        }))
      : [];
    return {
      eyebrow: doc?.querySelector(".page-hero .eyebrow")?.textContent.trim() || "",
      title: doc?.querySelector("#page-title")?.textContent.trim() || "",
      intro: doc?.querySelector(".page-hero .section-intro")?.textContent.trim() || "",
      topics: isResources ? [] : items,
      tips: isResources ? items : [],
      note: doc?.querySelector("[data-page-note]")?.textContent.trim() || doc?.querySelector(".soft-note")?.textContent.trim() || ""
    };
  }

  async function getPage(id) {
    const defaults = await loadPageDefaults(id);
    const saved = state.content.pages?.[id] || {};
    const key = id === "resources" ? "tips" : "topics";
    return {
      ...defaults,
      ...saved,
      [key]: Array.isArray(saved[key]) && saved[key].length ? saved[key] : defaults[key]
    };
  }

  /* ───────── login / data loading ───────── */
  const openPanel = async () => {
    $("#login-shell").hidden = true;
    $("#admin-shell").hidden = false;
    $("#repo-label").textContent = state.repo;
    await loadAll();
  };

  async function tryLogin(token, repo) {
    state.token = token;
    state.repo = repo;
    const probe = await fetch("https://api.github.com/user", {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" }
    });
    if (!probe.ok) throw new Error("توکن پذیرفته نشد. یک Fine-grained PAT با دسترسی Contents: Read and write بسازید.");
    try {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(REPO_KEY, repo);
    } catch { /* private mode */ }
    await openPanel();
  }

  async function loadAll() {
    const [contentFile, articlesFile] = await Promise.all([
      getRepoFile("data/content.json"),
      getRepoFile("data/articles.json")
    ]);
    let baseContent = normalizeContent(contentFile.text ? JSON.parse(contentFile.text) : {});
    const baseArticles = normalizeArticles(articlesFile.text ? JSON.parse(articlesFile.text) : {});
    const baseCredentials = normalizeCredentials({}, baseContent);
    const draft = readDraft();
    if (draft) {
      state.content = normalizeContent(draft.content || baseContent);
      state.localDrafts = Array.isArray(draft.localDrafts) ? draft.localDrafts : [];
      state.credentials = Array.isArray(draft.credentials) ? draft.credentials : baseCredentials;
      state.articles = baseArticles;
      state.contentEdited = draft.contentEdited !== false;
      state.credentialsEdited = Boolean(draft.credentialsEdited);
      setGlobalStatus("info", "پیش‌نویس ذخیره‌شده در این مرورگر بازیابی شد؛ برای اعمال محتوای عمومی، انتشار را جداگانه انجام دهید.", 6000);
    } else {
      state.content = baseContent;
      state.articles = baseArticles;
      state.credentials = baseCredentials;
      state.localDrafts = [];
      state.contentEdited = false;
      state.credentialsEdited = false;
      clearDirty();
    }
    renderAll();
  }

  /* ───────── resume tab ───────── */
  const renderResumeRows = (listName) => {
    const host = $(`#resume-${listName}`);
    if (!host) return;
    const list = state.content.resume[listName] || (state.content.resume[listName] = []);
    host.innerHTML = "";
    if (!list.length) {
      host.append(Object.assign(document.createElement("p"), { className: "hint", textContent: "موردی ثبت نشده است؛ با دکمهٔ بالا اضافه کنید." }));
      return;
    }
    list.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "row";
      row.dataset.rowList = listName;
      row.dataset.rowIndex = String(index);
      const head = document.createElement("div");
      head.className = "row-head";
      const label = document.createElement("strong");
      label.textContent = `مورد ${index + 1}`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn btn-small btn-danger";
      remove.dataset.removeRow = listName;
      remove.dataset.rowIndex = String(index);
      remove.textContent = "حذف";
      head.append(label, remove);
      row.append(head);
      const grid = document.createElement("div");
      grid.className = "grid-2";
      ROW_CONFIG[listName].forEach((field) => {
        const wrap = document.createElement("div");
        wrap.className = "field";
        const fieldLabel = document.createElement("label");
        const id = `${listName}-${index}-${field.key}`;
        fieldLabel.setAttribute("for", id);
        fieldLabel.textContent = field.label;
        const input = document.createElement(field.type === "textarea" ? "textarea" : "input");
        if (field.type !== "textarea") input.type = "text";
        input.id = id;
        input.dataset.rowField = field.key;
        input.value = item[field.key] || "";
        wrap.append(fieldLabel, input);
        grid.append(wrap);
      });
      row.append(grid);
      host.append(row);
    });
  };

  const renderResume = () => {
    const intro = $("#resume-intro");
    if (intro) intro.value = state.content.resume.intro || "";
    ["experience", "teaching", "skills", "courses"].forEach(renderResumeRows);
  };

  /* ───────── services tab ───────── */
  const renderServiceSteps = (steps) => {
    const host = $("#service-steps");
    host.innerHTML = "";
    const list = Array.isArray(steps) && steps.length ? steps : [{ title: "", text: "" }];
    list.forEach((step, index) => {
      const row = document.createElement("div");
      row.className = "row";
      row.dataset.stepIndex = String(index);
      const head = document.createElement("div");
      head.className = "row-head";
      const label = document.createElement("strong");
      label.textContent = `مرحله ${index + 1}`;
      head.append(label);
      row.append(head);
      const grid = document.createElement("div");
      grid.className = "grid-2";
      [["title", "عنوان مرحله"], ["text", "توضیح مرحله"]].forEach(([key, text]) => {
        const field = document.createElement("div");
        field.className = "field";
        const lab = document.createElement("label");
        lab.textContent = text;
        const input = document.createElement(key === "text" ? "textarea" : "input");
        if (key === "title") input.type = "text";
        else input.rows = 2;
        input.dataset.stepField = key;
        input.value = step?.[key] || "";
        field.append(lab, input);
        grid.append(field);
      });
      row.append(grid);
      host.append(row);
    });
  };

  const renderService = async (slug) => {
    state.serviceSlug = slug;
    const item = await getService(slug);
    state.currentService = item;
    const bindings = {
      "service-title": "title",
      "service-kicker": "kicker",
      "service-summary": "summary",
      "service-intro": "intro",
      "service-audience": "audience",
      "service-use": "use",
      "service-what": "what",
      "service-not": "not",
      "service-note": "note"
    };
    Object.entries(bindings).forEach(([id, key]) => {
      const input = $(`#${id}`);
      if (input) input.value = item[key] || "";
    });
    const limits = $("#service-limits");
    if (limits) limits.value = (item.limits || []).join("\n");
    renderServiceSteps(item.steps);
  };

  /* ───────── pages tab ───────── */
  const renderPageItems = () => {
    const id = state.pageId;
    const key = id === "resources" ? "tips" : "topics";
    const page = state.content.pages[id] || state.currentPage;
    const host = $("#page-items");
    const title = $("#page-items-title");
    if (title) title.textContent = id === "resources" ? "پیشنهادهای کوتاه" : "موضوع‌ها";
    host.innerHTML = "";
    const list = page?.[key] || [];
    if (!list.length) {
      host.append(Object.assign(document.createElement("p"), { className: "hint", textContent: "موردی ثبت نشده است." }));
      return;
    }
    list.forEach((item, index) => {
      const row = document.createElement("div");
      row.className = "row";
      row.dataset.pageItemIndex = String(index);
      const head = document.createElement("div");
      head.className = "row-head";
      const label = document.createElement("strong");
      label.textContent = `مورد ${index + 1}`;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn btn-small btn-danger page-remove-item";
      remove.dataset.pageItemIndex = String(index);
      remove.textContent = "حذف";
      head.append(label, remove);
      row.append(head);
      const grid = document.createElement("div");
      grid.className = "grid-2";
      const titleField = document.createElement("div");
      titleField.className = "field";
      const titleLabel = document.createElement("label");
      titleLabel.textContent = "عنوان";
      const titleInput = document.createElement("input");
      titleInput.type = "text";
      titleInput.dataset.pageItemField = "title";
      titleInput.value = item.title || "";
      titleField.append(titleLabel, titleInput);
      const bodyField = document.createElement("div");
      bodyField.className = "field";
      const bodyLabel = document.createElement("label");
      bodyLabel.textContent = "متن";
      const bodyInput = document.createElement("textarea");
      bodyInput.rows = 2;
      bodyInput.dataset.pageItemField = "body";
      bodyInput.value = item.body || "";
      bodyField.append(bodyLabel, bodyInput);
      grid.append(titleField, bodyField);
      row.append(grid);
      host.append(row);
    });
  };

  const renderPage = async (id) => {
    state.pageId = id;
    const data = await getPage(id);
    state.currentPage = data;
    const map = {
      "page-eyebrow": data.eyebrow || "",
      "page-title": data.title || "",
      "page-intro": data.intro || "",
      "page-note": data.note || ""
    };
    Object.entries(map).forEach(([fieldId, value]) => {
      const input = $(`#${fieldId}`);
      if (input) input.value = value;
    });
    renderPageItems();
  };

  /* ───────── articles tab ───────── */
  const publishedArticleById = (id) => state.articles.find((item) => item.id === id) || null;
  const draftById = (id) => state.localDrafts.find((item) => item.id === id) || null;

  const renderArticleList = () => {
    const host = $("#article-list");
    if (!host) return;
    host.innerHTML = "";
    const entries = [];
    state.localDrafts.forEach((draft) => entries.push({ article: draft, draft: true, published: Boolean(publishedArticleById(draft.id)) }));
    state.articles.forEach((article) => {
      if (!draftById(article.id)) entries.push({ article, draft: false, published: article.status === "published" });
    });
    if (!entries.length) {
      host.append(Object.assign(document.createElement("p"), { className: "hint", textContent: "هنوز مقاله‌ای ثبت نشده است." }));
      return;
    }
    entries.forEach(({ article, draft, published }) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `article-item${state.workingArticle && state.workingArticle.id === article.id ? " is-active" : ""}`;
      const strong = document.createElement("strong");
      strong.textContent = article.title || "بدون عنوان";
      const small = document.createElement("small");
      small.textContent = article.path || (article.slug ? `articles/${article.slug}.html` : "بدون نشانی");
      const tags = document.createElement("div");
      tags.className = "tags";
      const tag = document.createElement("span");
      tag.className = `tag ${published ? "published" : "draft"}`;
      tag.textContent = draft ? (published ? "ویرایش پیش‌نویس" : "پیش‌نویس محلی") : "منتشرشده";
      tags.append(tag);
      button.append(strong, small, tags);
      button.addEventListener("click", () => openArticle(article.id));
      host.append(button);
    });
  };

  const updateArticlePathHint = () => {
    const slug = ($("#article-slug")?.value || "").trim();
    const hint = $("#article-path-hint");
    if (hint) hint.textContent = slug ? `نشانی نهایی: articles/${slug}.html` : "نشانی نهایی: articles/…html";
  };

  const renderArticleEditor = () => {
    const article = state.workingArticle;
    const editor = $("#article-editor");
    if (!article) {
      editor.hidden = true;
      return;
    }
    editor.hidden = false;
    const published = publishedArticleById(article.id);
    $("#article-title").value = article.title || "";
    $("#article-slug").value = article.slug || "";
    const slugInput = $("#article-slug");
    slugInput.readOnly = Boolean(published);
    $("#article-slug-lock").hidden = !published;
    $("#article-meta").value = article.metaDescription || "";
    $("#article-image").value = article.image || "";
    $("#article-alt").value = article.altText || "";
    $("#article-excerpt").value = article.excerpt || "";
    $("#article-body").value = article.body || "";
    $("#article-editor-title").textContent = published ? "ویرایش مقالهٔ منتشرشده" : "مقالهٔ جدید";
    const stateBadge = $("#article-state-badge");
    stateBadge.hidden = false;
    stateBadge.textContent = published ? "منتشرشده" : "پیش‌نویس";
    stateBadge.className = `badge${published ? "" : " draft"}`;
    updateArticlePathHint();
  };

  const openArticle = (id) => {
    const draft = draftById(id);
    const published = publishedArticleById(id);
    const source = draft || published;
    if (!source) return;
    state.workingArticle = { ...source };
    renderArticleList();
    renderArticleEditor();
  };

  const newArticle = () => {
    state.workingArticle = {
      id: `art-${Date.now().toString(36)}`,
      slug: "",
      title: "",
      metaDescription: "",
      altText: "",
      image: "",
      excerpt: "",
      body: "",
      status: "draft",
      path: ""
    };
    renderArticleList();
    renderArticleEditor();
    $("#article-title")?.focus();
  };

  const validateArticle = (article) => {
    if (!(article.title || "").trim()) return "عنوان مقاله را وارد کنید.";
    if (!(article.slug || "").trim()) return "نشانی یکتا (slug) را وارد کنید.";
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(article.slug)) return "نشانی یکتا فقط از حروف کوچک انگلیسی، عدد و خط تیره ساخته شود؛ مثلاً child-sleep-routine.";
    if (!(article.metaDescription || "").trim()) return "توضیح متا (meta description) را وارد کنید.";
    if (!(article.altText || "").trim()) return "متن جایگزین تصویر (alt) را وارد کنید.";
    if (!(article.body || "").trim()) return "متن مقاله را وارد کنید.";
    const duplicate = [...state.articles, ...state.localDrafts].find((item) => item.id !== article.id && item.slug === article.slug);
    if (duplicate) return "این نشانی یکتا برای مقالهٔ دیگری استفاده شده است.";
    return "";
  };

  const renderArticleBody = (text) => escapeHtml(text || "")
    .split(/\n{2,}/)
    .map((block) => {
      const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
      if (!lines.length) return "";
      if (lines.every((line) => line.startsWith("- "))) {
        return `<ul>${lines.map((line) => `<li>${line.slice(2)}</li>`).join("")}</ul>`;
      }
      if (lines[0].startsWith("## ")) {
        const heading = lines[0].slice(3);
        const rest = lines.slice(1).map((line) => line.replace(/^- /, "")).join(" ");
        return `<h2>${heading}</h2>${rest ? `<p>${rest}</p>` : ""}`;
      }
      return `<p>${lines.join("<br>")}</p>`;
    })
    .join("\n");

  const articleImageForPage = (image) => {
    const value = String(image || "").trim();
    if (!value) return "";
    if (/^(https?:)?\/\//.test(value) || value.startsWith("data:")) return value;
    if (value.startsWith("../")) return value;
    return `../${value.replace(/^\/+/, "")}`;
  };

  const articleImageAbsolute = (image) => {
    const value = String(image || "").trim();
    if (!value) return `${SITE_URL}/assets/images/nahal-yahyapour.jpg`;
    if (/^https?:\/\//.test(value)) return value;
    if (value.startsWith("data:")) return `${SITE_URL}/assets/images/nahal-yahyapour.jpg`;
    return `${SITE_URL}/${value.replace(/^\.\.\//, "").replace(/^\/+/, "")}`;
  };

  const buildArticleHtml = (article, preview = false) => {
    const path = article.path || `articles/${article.slug}.html`;
    const canonical = `${SITE_URL}/${path.replace(/^\/+/, "")}`;
    const h1 = escapeHtml(article.title);
    const meta = escapeHtml(article.metaDescription);
    const alt = escapeHtml(article.altText);
    const imgSrc = articleImageForPage(article.image);
    const imageBlock = imgSrc
      ? `<figure style="margin:0 0 1.5rem"><img src="${escapeHtml(imgSrc)}" alt="${alt}" style="width:100%;max-height:420px;object-fit:cover;border-radius:20px;border:1px solid var(--line)"></figure>`
      : "";
    const baseTag = preview ? `<base href="${escapeHtml(location.origin)}/">` : "";
    const prefix = preview ? "" : "../";
    const date = article.publishedAt
      ? new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", day: "numeric" }).format(new Date(article.publishedAt))
      : "";
    return `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#F7F6F0">
  <meta name="color-scheme" content="light">
  <title>${h1} | نهال یحیی‌پور</title>
  <meta name="description" content="${meta}">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  ${baseTag}
  <link rel="icon" type="image/png" href="${prefix}favicon.png">
  <link rel="apple-touch-icon" href="${prefix}apple-touch-icon.png">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="نهال یحیی‌پور">
  <meta property="og:locale" content="fa_IR">
  <meta property="og:title" content="${h1} | نهال یحیی‌پور">
  <meta property="og:description" content="${meta}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(articleImageAbsolute(article.image))}">
  <meta property="og:image:alt" content="${alt}">
  <meta name="twitter:card" content="summary_large_image">
  <link rel="preload" href="${prefix}assets/fonts/vazirmatn-variable.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="${prefix}styles.css?v=18">
</head>
<body>
  <a class="skip-link" href="#main">رفتن به محتوای اصلی</a>
  <header class="site-header" id="top">
    <div class="wrap nav-shell">
      <a class="brand" href="${prefix}index.html" aria-label="نهال یحیی‌پور، صفحه اصلی"><span class="brand-mark" aria-hidden="true">ن</span><span class="brand-name">نهال یحیی‌پور<small>روان‌شناسی کودک و بزرگسال</small></span></a>
      <button class="nav-toggle" id="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="باز کردن منو"><span></span><span></span></button>
      <nav class="site-nav" id="site-nav" aria-label="منوی اصلی">
        <a href="${prefix}index.html#paths">مسیرها</a><a href="${prefix}services.html">خدمات</a><a href="${prefix}index.html#process">روند گفت‌وگو</a><a href="${prefix}about.html">درباره من</a><a href="${prefix}screening.html">آزمون‌های روان‌شناختی</a><a href="${prefix}resources.html">منابع</a><a href="${prefix}referrals.html">برای همکاران</a><a href="${prefix}index.html#booking">تماس با من</a>
      </nav>
      <div class="nav-actions">
        <a class="nav-phone" href="tel:+989330962728" aria-label="تماس تلفنی با نهال یحیی‌پور"><bdi dir="ltr">۰۹۳۳ ۰۹۶ ۲۷۲۸</bdi></a>
        <a class="button button--small button--primary" href="${prefix}index.html#booking">رزرو گفت‌وگوی رایگان</a>
      </div>
    </div>
  </header>

  <main id="main">
    <section class="page-hero section-shell" aria-labelledby="article-title">
      <div class="wrap">
        <p class="eyebrow">مقاله${date ? ` · ${escapeHtml(date)}` : ""}</p>
        <h1 id="article-title" style="max-inline-size:24ch">${h1}</h1>
        <p class="section-intro">${meta}</p>
      </div>
    </section>
    <article class="section-shell section-shell--raised">
      <div class="wrap">
        <div class="prose" style="max-inline-size:74ch">
          ${imageBlock}
          ${renderArticleBody(article.body)}
        </div>
        <div class="section-cta"><a class="button button--primary" href="${prefix}index.html#booking">رزرو گفت‌وگوی اولیه</a> <a class="button button--secondary" href="${prefix}services.html">دیدن خدمات</a></div>
      </div>
    </article>
    <section class="crisis-strip" aria-labelledby="crisis-title"><div class="wrap crisis-inner"><h2 id="crisis-title">اگر کمک فوری لازم است</h2><p>این وب‌سایت خدمات اورژانسی ارائه نمی‌دهد. در خطر فوری با اورژانس پزشکی <a href="tel:115">۱۱۵</a> یا اورژانس اجتماعی <a href="tel:123">۱۲۳</a> تماس بگیرید یا به نزدیک‌ترین مرکز درمانی مراجعه کنید.</p></div></section>
  </main>

  <footer class="site-footer">
    <div class="wrap footer-main">
      <div class="footer-brand"><a class="brand" href="${prefix}index.html"><span class="brand-mark" aria-hidden="true">ن</span><span class="brand-name">نهال یحیی‌پور<small>شماره نظام روان‌شناسی: ۶۱۵۲۴</small></span></a><p>راهی برای شروع گفت‌وگو، نه وعده‌ی نتیجه‌ی فوری.</p></div>
      <div class="footer-links"><h2>مسیرها</h2><a href="${prefix}services.html">خدمات</a><a href="${prefix}for-children.html">برای فرزندم نگرانم</a><a href="${prefix}for-adults.html">برای خودم آماده‌ام</a><a href="${prefix}about.html">درباره من</a><a href="${prefix}referrals.html">برای همکاران</a><a href="${prefix}screening.html">آزمون‌های روان‌شناختی</a><a href="${prefix}resources.html">منابع</a></div>
      <div class="footer-links"><h2>راه‌های ارتباط</h2><a class="contact-link" href="tel:+989330962728"><span>تلفن <bdi>۰۹۳۳ ۰۹۶ ۲۷۲۸</bdi></span></a><a class="contact-link" href="https://wa.me/989330962728" target="_blank" rel="noopener noreferrer"><span>واتس‌اپ</span></a><a class="contact-link" href="https://www.instagram.com/nahalyahyapoor/" target="_blank" rel="noopener noreferrer"><span>اینستاگرام</span></a><a class="contact-link" href="https://t.me/Nahal_yhp" target="_blank" rel="noopener noreferrer"><span>تلگرام</span></a></div>
    </div>
    <div class="wrap footer-bottom"><p>اطلاعات این وب‌سایت جایگزین ارزیابی یا درمان تخصصی نیست.</p><a href="#top">بازگشت به بالا ↑</a><p class="footer-credit">طراحی شده توسط <bdi dir="ltr">۱۲۸Y</bdi></p></div>
  </footer>
  <script src="${prefix}script.js?v=14" defer></script>
  <script src="${prefix}assets/js/content.js?v=1" defer></script>
</body>
</html>`;
  };

  /* ───────── credentials ───────── */
  const newCredentialId = () => `cred-${Date.now().toString(36)}`;

  const renderCredentialList = () => {
    const host = $("#cred-list");
    if (!host) return;
    host.innerHTML = "";
    if (!state.credentials.length) {
      host.append(Object.assign(document.createElement("p"), { className: "hint", textContent: "هنوز مدرکی ثبت نشده است." }));
      return;
    }
    const statusLabels = { pending: "در انتظار بررسی", verified: "تأییدشده", rejected: "ردشده" };
    state.credentials.forEach((cred, index) => {
      const row = document.createElement("div");
      row.className = "row";
      row.dataset.credIndex = String(index);
      const head = document.createElement("div");
      head.className = "row-head";
      const label = document.createElement("strong");
      label.textContent = cred.title || "مدرک بدون عنوان";
      const actions = document.createElement("div");
      actions.className = "tags";
      const statusTag = document.createElement("span");
      statusTag.className = "tag";
      statusTag.textContent = statusLabels[cred.status] || cred.status;
      const publicTag = document.createElement("span");
      publicTag.className = `tag ${cred.public ? "published" : "draft"}`;
      publicTag.textContent = cred.public ? "عمومی" : "فقط داخلی";
      actions.append(statusTag, publicTag);
      head.append(label, actions);
      row.append(head);
      const meta = document.createElement("p");
      meta.className = "hint";
      meta.textContent = [cred.issuer, cred.year, cred.file || "بدون فایل"].filter(Boolean).join(" · ");
      row.append(meta);
      if (cred.note) {
        const note = document.createElement("p");
        note.className = "hint";
        note.textContent = `یادداشت داخلی: ${cred.note}`;
        row.append(note);
      }
      const pending = state.pendingCertFiles.get(cred.id);
      const img = document.createElement("img");
      img.className = "cred-thumb";
      img.alt = cred.alt || cred.title || "تصویر مدرک";
      if (pending?.dataUrl) img.src = pending.dataUrl;
      else if (cred.file) img.src = cred.file;
      if (img.src) {
        img.addEventListener("error", () => img.remove());
        row.append(img);
      }
      const buttons = document.createElement("div");
      buttons.className = "actions";
      const edit = document.createElement("button");
      edit.type = "button";
      edit.className = "btn btn-small";
      edit.dataset.editCred = String(index);
      edit.textContent = "ویرایش";
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "btn btn-small btn-danger";
      remove.dataset.removeCred = String(index);
      remove.textContent = "حذف از فهرست";
      buttons.append(edit, remove);
      row.append(buttons);
      host.append(row);
    });
  };

  const loadCredentialForm = (index) => {
    const cred = state.credentials[index];
    if (!cred) return;
    $("#cred-id").value = cred.id;
    $("#cred-title").value = cred.title || "";
    $("#cred-issuer").value = cred.issuer || "";
    $("#cred-year").value = cred.year || "";
    $("#cred-alt").value = cred.alt || "";
    $("#cred-status").value = cred.status || "pending";
    $("#cred-public").checked = cred.public !== false;
    $("#cred-note").value = cred.note || "";
    $("#cred-file").value = "";
    const hint = $("#cred-file-hint");
    if (hint) hint.textContent = cred.file ? `فایل فعلی: ${cred.file}` : "فایل تا زمان انتشار در همین نشست نگه داشته می‌شود.";
  };

  const clearCredentialForm = () => {
    $("#cred-id").value = "";
    ["cred-title", "cred-issuer", "cred-year", "cred-alt", "cred-note"].forEach((id) => { $(`#${id}`).value = ""; });
    $("#cred-status").value = "pending";
    $("#cred-public").checked = true;
    $("#cred-file").value = "";
    $("#cred-file-hint").textContent = "فایل تا زمان انتشار در همین نشست نگه داشته می‌شود.";
  };

  const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("خواندن فایل ممکن نشد."));
    reader.readAsDataURL(file);
  });

  /* ───────── preview ───────── */
  const showPreview = (title, bodyHtml) => {
    const modal = $("#preview-modal");
    const frame = $("#preview-frame");
    $("#preview-title").textContent = title;
    frame.srcdoc = `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
      body{margin:0;padding:22px;font-family:Vazirmatn,Tahoma,sans-serif;line-height:1.8;background:#f7f6f0;color:#1f2a24}
      h1{font-size:1.5rem;line-height:1.5;margin:0 0 .6rem} h2{font-size:1.15rem;margin:1.4rem 0 .5rem} h3{font-size:1rem;margin:0 0 .4rem}
      p{margin:0 0 .8rem;color:#425046} .card{padding:16px 18px;border:1px solid rgba(31,42,36,.14);border-radius:16px;background:#fff;margin-bottom:12px}
      .kicker{font-size:.75rem;font-weight:800;color:#2f6b4f} .note{padding:12px 14px;border-radius:12px;background:#fbf1dc;color:#6d4d17}
      img{max-width:100%;height:auto;border-radius:14px}
    </style></head><body>${bodyHtml}</body></html>`;
    modal.hidden = false;
  };

  const previewResume = () => {
    const resume = state.content.resume;
    const sections = [];
    sections.push(`<div class="card"><div class="kicker">معرفی</div><p>${escapeHtml(resume.intro || "")}</p></div>`);
    const block = (title, items) => `<div class="card"><h2>${escapeHtml(title)}</h2>${(items || []).length
      ? items.map((item) => `<h3>${escapeHtml([item.title, item.period].filter(Boolean).join(" · "))}</h3><p>${escapeHtml([item.place, item.description].filter(Boolean).join(" — "))}</p>`).join("")
      : "<p>موردی ثبت نشده است؛ متن پیش‌فرض صفحه نمایش داده می‌شود.</p>"}</div>`;
    sections.push(block("سوابق حرفه‌ای", resume.experience));
    sections.push(block("تدریس و فعالیت آموزشی", resume.teaching));
    sections.push(block("دوره‌های تخصصی", resume.courses));
    sections.push(`<div class="card"><h2>مهارت‌ها</h2>${(resume.skills || []).map((item) => `<h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p>`).join("")}</div>`);
    showPreview("پیش‌نمایش رزومه و سوابق", sections.join(""));
  };

  const previewService = async () => {
    const item = state.content.services[state.serviceSlug] || state.currentService;
    if (!item) return;
    const steps = (item.steps || []).map((step) => `<li><strong>${escapeHtml(step.title)}</strong><br>${escapeHtml(step.text)}</li>`).join("");
    const limits = (item.limits || []).map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join("");
    showPreview(`پیش‌نمایش خدمت: ${item.title || ""}`, `
      <div class="card"><div class="kicker">${escapeHtml(item.kicker || "")}</div><h1>${escapeHtml(item.title || "")}</h1><p>${escapeHtml(item.intro || "")}</p></div>
      <div class="card"><h2>مخاطب</h2><p>${escapeHtml(item.audience || "")}</p><h2>کاربرد</h2><p>${escapeHtml(item.use || "")}</p><h2>چه اتفاقی می‌افتد؟</h2><p>${escapeHtml(item.what || "")}</p><h2>چه چیزی نیست؟</h2><p>${escapeHtml(item.not || "")}</p></div>
      <div class="card"><h2>روند دریافت خدمت</h2><ol>${steps}</ol></div>
      <div class="card"><h2>محدودیت‌ها</h2>${limits}<div class="note">${escapeHtml(item.note || "")}</div></div>`);
  };

  const previewPage = () => {
    const data = state.content.pages[state.pageId] || state.currentPage;
    if (!data) return;
    const key = state.pageId === "resources" ? "tips" : "topics";
    const items = (data[key] || []).map((item) => `<div class="card"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.body)}</p></div>`).join("");
    showPreview("پیش‌نمایش صفحهٔ آموزشی", `<div class="card"><div class="kicker">${escapeHtml(data.eyebrow || "")}</div><h1>${escapeHtml(data.title || "")}</h1><p>${escapeHtml(data.intro || "")}</p></div>${items}<div class="note">${escapeHtml(data.note || "")}</div>`);
  };

  const previewCredentials = () => {
    const visible = state.credentials.filter((cred) => cred.public !== false && (cred.file || state.pendingCertFiles.get(cred.id)));
    const html = visible.length
      ? visible.map((cred) => {
          const pending = state.pendingCertFiles.get(cred.id);
          const src = pending?.dataUrl || cred.file;
          return `<div class="card"><img src="${escapeHtml(src || "")}" alt="${escapeHtml(cred.alt || cred.title)}"><h3>${escapeHtml(cred.title)}</h3><p>${escapeHtml([cred.issuer, cred.year].filter(Boolean).join(" · "))}</p></div>`;
        }).join("")
      : "<div class=\"card\"><p>مدرک عمومی‌ای برای نمایش ثبت نشده است.</p></div>";
    showPreview("پیش‌نمایش مدارک عمومی", html);
  };

  const previewContact = () => {
    const contact = state.content.contact;
    showPreview("پیش‌نمایش تماس و رزرو", `<div class="card"><h1>اطلاعات تماس</h1><p>تلفن نمایشی: ${escapeHtml(contact.phoneDisplay || "")}</p><p>لینک تلفن: ${escapeHtml(contact.phoneE164 || "")}</p><p>واتس‌اپ: ${escapeHtml(contact.whatsapp || "")}</p><p>اینستاگرام: ${escapeHtml(contact.instagram || "")}</p><p>تلگرام: ${escapeHtml(contact.telegram || "")}</p><p>مسیر رزرو: ${escapeHtml(contact.bookingHref || "")}</p></div>`);
  };

  /* ───────── publishing ───────── */
  const publishContentFile = async (message) => {
    await putRepoFile("data/content.json", JSON.stringify(state.content, null, 2) + "\n", message);
  };

  const publishArticle = async () => {
    if (state.busy) return;
    const article = state.workingArticle;
    if (!article) return;
    const error = validateArticle(article);
    if (error) { setGlobalStatus("err", error, 6000); return; }
    state.busy = true;
    $("#article-publish").disabled = true;
    try {
      const now = new Date().toISOString();
      const existing = publishedArticleById(article.id);
      const published = {
        ...article,
        slug: article.slug.trim(),
        title: article.title.trim(),
        metaDescription: article.metaDescription.trim(),
        altText: article.altText.trim(),
        image: article.image.trim(),
        excerpt: article.excerpt.trim(),
        body: article.body,
        status: "published",
        path: `articles/${article.slug.trim()}.html`,
        createdAt: existing?.createdAt || article.createdAt || now,
        updatedAt: now,
        publishedAt: existing?.publishedAt || now
      };
      const html = buildArticleHtml(published, false);
      await putRepoFile(published.path, html, `انتشار مقاله: ${published.title}`);
      const next = state.articles.filter((item) => item.id !== published.id);
      next.push(published);
      state.articles = next;
      state.localDrafts = state.localDrafts.filter((item) => item.id !== published.id);
      await putRepoFile("data/articles.json", JSON.stringify({ articles: state.articles }, null, 2) + "\n", `به‌روزرسانی فهرست مقاله‌ها: ${published.title}`);
      state.workingArticle = { ...published };
      clearDraft();
      clearDirty();
      renderArticleList();
      renderArticleEditor();
      setGlobalStatus("ok", existing ? "مقاله اصلاح و دوباره منتشر شد." : "مقاله منتشر شد و در صفحهٔ اصلی نمایش داده می‌شود.", 6000);
    } catch (err) {
      setGlobalStatus("err", err instanceof Error ? err.message : "انتشار مقاله ناموفق بود.", 8000);
    } finally {
      state.busy = false;
      $("#article-publish").disabled = false;
    }
  };

  const publishCredentials = async () => {
    if (state.busy) return;
    const publicFilesPending = state.credentials.some((cred) => cred.public !== false && state.pendingCertFiles.has(cred.id));
    if (publicFilesPending && !window.confirm("این فایل در مخزن عمومی GitHub بارگذاری می‌شود و برای همگان قابل دسترسی خواهد بود. فقط مدرکی را ادامه دهید که انتشار عمومی آن مجاز و تأیید شده است.")) return;
    state.busy = true;
    const button = $('[data-publish="credentials"]');
    if (button) button.disabled = true;
    try {
      for (const cred of state.credentials) {
        const pending = state.pendingCertFiles.get(cred.id);
        if (!pending || cred.public === false) continue;
        const extMatch = /\.([a-zA-Z0-9]+)$/.exec(pending.name || "");
        const ext = extMatch ? `.${extMatch[1].toLowerCase()}` : ".jpg";
        const safeBase = String(pending.name || "certificate").replace(/\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "") || "certificate";
        const path = `assets/certificates/${cred.id}-${safeBase}${ext}`;
        await putRepoFile(path, pending.base64, `بارگذاری گواهی: ${cred.title}`, true);
        cred.file = path;
        state.pendingCertFiles.delete(cred.id);
      }
      state.content.resume.certificates = state.credentials
        .filter((cred) => cred.public !== false && cred.file)
        .map((cred) => ({
          id: cred.id,
          title: cred.title,
          issuer: cred.issuer,
          year: cred.year,
          alt: cred.alt,
          file: cred.file,
          public: true
        }));
      await publishContentFile("به‌روزرسانی مدارک عمومی صفحهٔ درباره من");
      state.contentEdited = false;
      const privateDraftSaved = state.credentialsEdited ? persistDraft(true) : clearDraft();
      clearDirty();
      renderCredentialList();
      if (privateDraftSaved) {
        setGlobalStatus("ok", state.credentialsEdited
          ? "مدارک عمومی منتشر شدند؛ وضعیت تأیید و یادداشت فقط در پیش‌نویس همین مرورگر ذخیره‌اند و به مخزن ارسال نشدند."
          : "مدارک عمومی منتشر شدند.", 7000);
      } else {
        setGlobalStatus("err", "مدارک عمومی منتشر شدند، اما پیش‌نویس وضعیت داخلی در این مرورگر ذخیره نشد؛ این اطلاعات را فقط پس از فراهم‌شدن فضای خصوصی ثبت کنید.", 8000);
      }
    } catch (err) {
      setGlobalStatus("err", err instanceof Error ? err.message : "انتشار مدارک ناموفق بود.", 8000);
    } finally {
      state.busy = false;
      if (button) button.disabled = false;
    }
  };

  const publishContent = async () => {
    if (state.busy) return;
    state.busy = true;
    $$('[data-publish="content"]').forEach((button) => { button.disabled = true; });
    try {
      await publishContentFile("به‌روزرسانی محتوای سایت از پنل مدیریت");
      state.contentEdited = false;
      clearDraft();
      clearDirty();
      setGlobalStatus("ok", "تغییرات محتوا منتشر شد؛ صفحه‌های سایت پس از به‌روزرسانی گیت‌هاب آن را نشان می‌دهند.", 6000);
    } catch (err) {
      setGlobalStatus("err", err instanceof Error ? err.message : "انتشار محتوا ناموفق بود.", 8000);
    } finally {
      state.busy = false;
      $$('[data-publish="content"]').forEach((button) => { button.disabled = false; });
    }
  };

  /* ───────── tab + form bindings ───────── */
  const switchTab = (tab) => {
    state.activeTab = tab;
    $$("#side-nav button").forEach((button) => button.classList.toggle("is-active", button.dataset.tab === tab));
    $$(".view").forEach((view) => { view.hidden = view.id !== `view-${tab}`; });
    const meta = TAB_META[tab];
    if (meta) {
      $("#admin-title").textContent = meta.title;
      $("#admin-subtitle").textContent = meta.subtitle;
    }
  };

  const bindEvents = () => {
    $("#login-btn").addEventListener("click", async () => {
      const token = $("#login-token").value.trim();
      const repo = $("#login-repo").value.trim() || DEFAULT_REPO;
      if (!token) { setLoginStatus("err", "توکن را وارد کنید."); return; }
      setLoginStatus("info", "در حال بررسی توکن…");
      try {
        await tryLogin(token, repo);
      } catch (err) {
        state.token = null;
        setLoginStatus("err", err instanceof Error ? err.message : "ورود ناموفق بود.");
      }
    });
    $("#logout-btn").addEventListener("click", () => {
      try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* ignore */ }
      location.reload();
    });
    $("#side-nav").addEventListener("click", (event) => {
      const button = event.target.closest("button[data-tab]");
      if (button) switchTab(button.dataset.tab);
    });
    $("#preview-close").addEventListener("click", () => { $("#preview-modal").hidden = true; });
    $("#preview-modal").addEventListener("click", (event) => {
      if (event.target === event.currentTarget) $("#preview-modal").hidden = true;
    });

    /* resume */
    $("#resume-intro").addEventListener("input", (event) => { state.content.resume.intro = event.target.value; markDirty(); });
    $$("[data-add-row]").forEach((button) => {
      button.addEventListener("click", () => {
        const listName = button.dataset.addRow;
        (state.content.resume[listName] || (state.content.resume[listName] = [])).push({});
        renderResumeRows(listName);
        markDirty();
      });
    });
    $("#view-resume").addEventListener("click", (event) => {
      const button = event.target.closest("[data-remove-row]");
      if (!button) return;
      const listName = button.dataset.removeRow;
      const index = Number(button.dataset.rowIndex);
      state.content.resume[listName]?.splice(index, 1);
      renderResumeRows(listName);
      markDirty();
    });
    $("#view-resume").addEventListener("input", (event) => {
      const row = event.target.closest("[data-row-list]");
      if (!row) return;
      const listName = row.dataset.rowList;
      const index = Number(row.dataset.rowIndex);
      const field = event.target.dataset.rowField;
      if (!field) return;
      state.content.resume[listName][index][field] = event.target.value;
      markDirty();
    });

    /* services */
    const serviceSelect = $("#service-select");
    SERVICES.forEach((item) => {
      const option = document.createElement("option");
      option.value = item.slug;
      option.textContent = item.label;
      serviceSelect.append(option);
    });
    serviceSelect.addEventListener("change", async () => {
      await renderService(serviceSelect.value);
    });
    $("#view-services").addEventListener("input", (event) => {
      const item = state.content.services[state.serviceSlug]
        || (state.currentService ? (state.content.services[state.serviceSlug] = state.currentService) : null);
      if (!item) return;
      const bindings = {
        "service-title": "title", "service-kicker": "kicker", "service-summary": "summary",
        "service-intro": "intro", "service-audience": "audience", "service-use": "use",
        "service-what": "what", "service-not": "not", "service-note": "note"
      };
      if (bindings[event.target.id]) {
        item[bindings[event.target.id]] = event.target.value;
        markDirty();
        return;
      }
      if (event.target.id === "service-limits") {
        item.limits = event.target.value.split("\n").map((line) => line.trim()).filter(Boolean);
        markDirty();
        return;
      }
      const stepRow = event.target.closest("[data-step-index]");
      if (stepRow && event.target.dataset.stepField) {
        const index = Number(stepRow.dataset.stepIndex);
        item.steps = item.steps || [];
        item.steps[index] = item.steps[index] || { title: "", text: "" };
        item.steps[index][event.target.dataset.stepField] = event.target.value;
        markDirty();
      }
    });

    /* pages */
    const pageSelect = $("#page-select");
    pageSelect.addEventListener("change", async () => {
      await renderPage(pageSelect.value);
    });
    $("#page-add-item").addEventListener("click", () => {
      const key = state.pageId === "resources" ? "tips" : "topics";
      const page = state.content.pages[state.pageId]
        || (state.currentPage ? (state.content.pages[state.pageId] = state.currentPage) : null);
      if (!page) return;
      page[key] = page[key] || [];
      page[key].push({ title: "", body: "" });
      renderPageItems();
      markDirty();
    });
    $("#view-pages").addEventListener("click", (event) => {
      const button = event.target.closest(".page-remove-item");
      if (!button) return;
      const key = state.pageId === "resources" ? "tips" : "topics";
      const page = state.content.pages[state.pageId] || state.currentPage;
      page?.[key]?.splice(Number(button.dataset.pageItemIndex), 1);
      renderPageItems();
      markDirty();
    });
    $("#view-pages").addEventListener("input", (event) => {
      const page = state.content.pages[state.pageId]
        || (state.currentPage ? (state.content.pages[state.pageId] = state.currentPage) : null);
      if (!page) return;
      const bindings = { "page-eyebrow": "eyebrow", "page-title": "title", "page-intro": "intro", "page-note": "note" };
      if (bindings[event.target.id]) {
        page[bindings[event.target.id]] = event.target.value;
        markDirty();
        return;
      }
      const row = event.target.closest("[data-page-item-index]");
      if (row && event.target.dataset.pageItemField) {
        const key = state.pageId === "resources" ? "tips" : "topics";
        const index = Number(row.dataset.pageItemIndex);
        page[key][index][event.target.dataset.pageItemField] = event.target.value;
        markDirty();
      }
    });

    /* articles */
    $("#article-new").addEventListener("click", newArticle);
    $("#article-slug").addEventListener("input", () => {
      if (state.workingArticle) {
        state.workingArticle.slug = $("#article-slug").value.trim();
        markDirty();
      }
      updateArticlePathHint();
    });
    const articleBindings = {
      "article-title": "title", "article-meta": "metaDescription", "article-image": "image",
      "article-alt": "altText", "article-excerpt": "excerpt", "article-body": "body"
    };
    Object.entries(articleBindings).forEach(([id, key]) => {
      $(`#${id}`).addEventListener("input", (event) => {
        if (!state.workingArticle) return;
        state.workingArticle[key] = event.target.value;
        markDirty();
      });
    });
    $("#article-draft").addEventListener("click", () => {
      if (!state.workingArticle) return;
      const article = { ...state.workingArticle };
      if (!article.title || !article.slug) { setGlobalStatus("err", "برای ذخیرهٔ پیش‌نویس، عنوان و نشانی یکتا را وارد کنید.", 5000); return; }
      const existingDraft = draftById(article.id);
      if (existingDraft) Object.assign(existingDraft, article);
      else state.localDrafts.push(article);
      state.workingArticle = { ...article };
      saveDraft();
      renderArticleList();
      renderArticleEditor();
      clearDirty();
    });
    $("#article-preview").addEventListener("click", () => {
      if (!state.workingArticle) return;
      const previewHtml = buildArticleHtml(state.workingArticle, true);
      const modal = $("#preview-modal");
      $("#preview-title").textContent = "پیش‌نمایش مقاله";
      $("#preview-frame").srcdoc = previewHtml;
      modal.hidden = false;
    });
    $("#article-publish").addEventListener("click", publishArticle);

    /* credentials */
    $("#cred-save").addEventListener("click", async () => {
      let id = $("#cred-id").value || newCredentialId();
      const title = $("#cred-title").value.trim();
      const alt = $("#cred-alt").value.trim();
      const isPublic = $("#cred-public").checked;
      if (!title) { setGlobalStatus("err", "عنوان مدرک را وارد کنید.", 5000); return; }
      const fileInput = $("#cred-file");
      const existing = state.credentials.find((cred) => cred.id === id);
      if (fileInput.files && fileInput.files[0]) {
        try {
          const dataUrl = await readFileAsDataUrl(fileInput.files[0]);
          const base64 = dataUrl.split(",")[1] || "";
          state.pendingCertFiles.set(id, { name: fileInput.files[0].name, base64, dataUrl });
        } catch (err) {
          setGlobalStatus("err", err instanceof Error ? err.message : "خواندن فایل ممکن نشد.", 5000);
          return;
        }
      }
      const hasFile = Boolean(existing?.file || state.pendingCertFiles.get(id));
      if (isPublic && !hasFile) { setGlobalStatus("err", "برای نمایش عمومی، فایل واقعی مدرک را انتخاب کنید.", 5000); return; }
      if (isPublic && !alt) { setGlobalStatus("err", "متن جایگزین تصویر مدرک را وارد کنید.", 5000); return; }
      const record = {
        id,
        title,
        issuer: $("#cred-issuer").value.trim(),
        year: $("#cred-year").value.trim(),
        alt,
        file: existing?.file || "",
        public: isPublic,
        status: $("#cred-status").value,
        note: $("#cred-note").value.trim()
      };
      if (existing) Object.assign(existing, record);
      else state.credentials.push(record);
      renderCredentialList();
      clearCredentialForm();
      markDirty();
      setGlobalStatus("ok", "مدرک در فهرست ثبت شد؛ برای بارگذاری فایل و انتشار، دکمهٔ «بارگذاری و انتشار» را بزنید.", 5000);
    });
    $("#cred-clear").addEventListener("click", clearCredentialForm);
    $("#cred-list").addEventListener("click", (event) => {
      const edit = event.target.closest("[data-edit-cred]");
      if (edit) { loadCredentialForm(Number(edit.dataset.editCred)); return; }
      const remove = event.target.closest("[data-remove-cred]");
      if (remove) {
        const index = Number(remove.dataset.removeCred);
        const cred = state.credentials[index];
        if (cred) state.pendingCertFiles.delete(cred.id);
        state.credentials.splice(index, 1);
        renderCredentialList();
        markDirty();
      }
    });

    /* contact */
    const contactBindings = {
      "contact-phone": "phoneE164", "contact-display": "phoneDisplay", "contact-whatsapp": "whatsapp",
      "contact-instagram": "instagram", "contact-instagram-direct": "instagramDirect",
      "contact-telegram": "telegram", "contact-booking": "bookingHref"
    };
    Object.entries(contactBindings).forEach(([id, key]) => {
      $(`#${id}`).addEventListener("input", (event) => {
        state.content.contact[key] = event.target.value.trim();
        markDirty();
      });
    });

    /* shared actions */
    $$("[data-save-draft]").forEach((button) => {
      button.addEventListener("click", () => { saveDraft(); clearDirty(); });
    });
    $$("[data-publish]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.publish === "credentials") publishCredentials();
        else publishContent();
      });
    });
    $$("[data-preview]").forEach((button) => {
      button.addEventListener("click", () => {
        const type = button.dataset.preview;
        if (type === "resume") previewResume();
        else if (type === "service") previewService();
        else if (type === "page") previewPage();
        else if (type === "credentials") previewCredentials();
        else if (type === "contact") previewContact();
      });
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") $("#preview-modal").hidden = true;
    });
  };

  const renderAll = async () => {
    renderResume();
    const serviceSelect = $("#service-select");
    if (serviceSelect) {
      serviceSelect.value = state.serviceSlug;
      await renderService(state.serviceSlug);
    }
    const pageSelect = $("#page-select");
    if (pageSelect) {
      pageSelect.value = state.pageId;
      await renderPage(state.pageId);
    }
    if ($("#contact-phone")) {
      const contactBindings = {
        "contact-phone": "phoneE164", "contact-display": "phoneDisplay", "contact-whatsapp": "whatsapp",
        "contact-instagram": "instagram", "contact-instagram-direct": "instagramDirect",
        "contact-telegram": "telegram", "contact-booking": "bookingHref"
      };
      Object.entries(contactBindings).forEach(([id, key]) => { $(`#${id}`).value = state.content.contact[key] || ""; });
    }
    renderArticleList();
    renderArticleEditor();
    renderCredentialList();
    clearDirty();
  };

  const boot = () => {
    bindEvents();
    try {
      state.token = sessionStorage.getItem(TOKEN_KEY) || null;
      localStorage.removeItem(TOKEN_KEY);
      state.repo = localStorage.getItem(REPO_KEY) || DEFAULT_REPO;
    } catch {
      state.repo = DEFAULT_REPO;
    }
    if ($("#login-repo")) $("#login-repo").value = state.repo;
    if (state.token) {
      setLoginStatus("info", "بازکردن پنل…");
      tryLogin(state.token, state.repo).catch(() => {
        state.token = null;
        setLoginStatus("info", "برای ورود، توکن را دوباره وارد کنید.");
        $("#login-shell").hidden = false;
        $("#admin-shell").hidden = true;
      });
    } else {
      $("#login-shell").hidden = false;
      $("#admin-shell").hidden = true;
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
