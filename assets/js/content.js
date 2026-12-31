/* Public content hydrator.
   The static HTML keeps the original content as a fallback; this file applies
   published edits from data/content.json and renders latest published articles
   from data/articles.json. It never reads admin-only files (credential status). */
(() => {
  "use strict";

  const script = document.querySelector('script[src*="assets/js/content.js"]');
  const scriptSrc = script ? script.getAttribute("src") || "assets/js/content.js" : "assets/js/content.js";
  const root = scriptSrc.replace(/assets\/js\/content\.js.*$/, "");

  const fetchJson = async (path) => {
    try {
      const response = await fetch(`${root}${path}?t=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) return null;
      return await response.json();
    } catch {
      return null;
    }
  };

  const setText = (element, value) => {
    if (element && typeof value === "string" && value.trim()) element.textContent = value.trim();
  };

  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (typeof text === "string") element.textContent = text;
    return element;
  };

  const formatDate = (value) => {
    if (!value) return "";
    try {
      return new Intl.DateTimeFormat("fa-IR-u-ca-persian", { year: "numeric", month: "long", day: "numeric" })
        .format(new Date(value));
    } catch {
      return "";
    }
  };

  const applyContact = (contact) => {
    if (!contact || typeof contact !== "object") return;
    if (contact.phoneE164) {
      document.querySelectorAll('a[href^="tel:+98"]').forEach((link) => {
        link.setAttribute("href", `tel:${contact.phoneE164}`);
      });
    }
    if (contact.phoneDisplay) {
      const digitsOf = (value) => String(value)
        .replace(/[\u200c\s-]/g, "")
        .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
        .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660));
      document.querySelectorAll("bdi, a[dir='ltr']").forEach((node) => {
        if (/^09\d{9}$/.test(digitsOf(node.textContent))) node.textContent = contact.phoneDisplay;
      });
    }
    if (contact.phoneE164) {
      document.querySelectorAll('script[type="application/ld+json"]').forEach((node) => {
        try {
          const data = JSON.parse(node.textContent);
          if (!data || typeof data !== "object") return;
          let changed = false;
          if (typeof data.telephone === "string") {
            data.telephone = contact.phoneE164;
            changed = true;
          }
          if (Array.isArray(data.sameAs)) {
            data.sameAs = data.sameAs.map((url) => {
              if (contact.instagram && /instagram\.com\//.test(String(url))) { changed = true; return contact.instagram; }
              if (contact.telegram && /t\.me\//.test(String(url))) { changed = true; return contact.telegram; }
              return url;
            });
          }
          if (changed) node.textContent = JSON.stringify(data);
        } catch { /* keep original structured data */ }
      });
    }
    if (contact.whatsapp) {
      document.querySelectorAll('a[href*="wa.me/"]').forEach((link) => {
        if (link.getAttribute("href").includes("?text=")) return;
        link.setAttribute("href", contact.whatsapp);
      });
    }
    if (contact.instagram) {
      document.querySelectorAll('a[href*="instagram.com/nahalyahyapoor"]').forEach((link) => {
        link.setAttribute("href", contact.instagram);
      });
    }
    if (contact.instagramDirect) {
      document.querySelectorAll('a[href*="ig.me/m/nahalyahyapoor"]').forEach((link) => {
        link.setAttribute("href", contact.instagramDirect);
      });
    }
    if (contact.telegram) {
      document.querySelectorAll('a[href*="t.me/Nahal_yhp"]').forEach((link) => {
        if (link.id === "booking-link") return;
        link.setAttribute("href", contact.telegram);
      });
    }
    if (contact.bookingHref) {
      let href = String(contact.bookingHref).trim();
      if (href.startsWith("/")) href = `${root}${href.slice(1)}`;
      else if (root && /^index\.html(?:#|$)/.test(href)) href = `${root}${href}`;
      const target = document.getElementById("booking-form") && href.includes("#booking") ? "#booking" : href;
      document.querySelectorAll('a[href="#booking"], a[href="index.html#booking"], a[href="/#booking"], a[href="../index.html#booking"]').forEach((link) => {
        link.setAttribute("href", target);
      });
    }
  };

  const applyAbout = (resume) => {
    const main = document.querySelector("[data-about-page]");
    if (!main || !resume || typeof resume !== "object") return;
    setText(main.querySelector(".profile-hero .section-intro"), resume.intro);

    const experienceHost = main.querySelector('[data-about-list="experience"]');
    if (experienceHost && Array.isArray(resume.experience) && resume.experience.length) {
      experienceHost.innerHTML = "";
      resume.experience.forEach((item) => {
        const row = make("div", "profile-timeline");
        row.setAttribute("role", "note");
        const marker = make("span", "profile-timeline-marker");
        marker.setAttribute("aria-hidden", "true");
        row.append(marker);
        const body = document.createElement("div");
        body.append(make("h3", "", [item.title, item.period].filter(Boolean).join(" · ")));
        body.append(make("p", "", [item.place, item.description].filter(Boolean).join(" — ")));
        row.append(body);
        experienceHost.append(row);
      });
    }

    const renderEmptyList = (host, items, className) => {
      if (!host || !Array.isArray(items) || !items.length) return;
      host.innerHTML = "";
      items.forEach((item) => {
        const box = make("div", className);
        box.setAttribute("role", "note");
        box.append(make("h3", "", [item.title, item.period].filter(Boolean).join(" · ")));
        box.append(make("p", "", [item.place, item.description].filter(Boolean).join(" — ")));
        host.append(box);
      });
    };
    renderEmptyList(main.querySelector('[data-about-list="teaching"]'), resume.teaching, "profile-empty");
    renderEmptyList(main.querySelector('[data-about-list="courses"]'), resume.courses, "profile-empty");

    const skillsHost = main.querySelector('[data-about-list="skills"]');
    if (skillsHost && Array.isArray(resume.skills) && resume.skills.length) {
      skillsHost.innerHTML = "";
      resume.skills.forEach((item) => {
        const card = make("article", "profile-category");
        card.append(make("h3", "", item.title || ""));
        card.append(make("p", "", item.description || ""));
        skillsHost.append(card);
      });
    }

    const certificates = Array.isArray(resume.certificates)
      ? resume.certificates.filter((item) => item && item.public !== false && item.file)
      : [];
    const certSection = main.querySelector("[data-about-certificates-section]");
    const certHost = main.querySelector('[data-about-list="certificates"]');
    if (certSection && certHost && certificates.length) {
      certHost.innerHTML = "";
      certificates.forEach((item) => {
        const card = make("article", "resource-card");
        const img = document.createElement("img");
        img.src = `${root}${String(item.file).replace(/^\/+/, "")}`;
        img.alt = item.alt || item.title || "تصویر مدرک";
        img.loading = "lazy";
        img.style.width = "100%";
        img.style.height = "auto";
        img.style.borderRadius = "14px";
        img.style.marginBottom = ".75rem";
        card.append(img);
        card.append(make("h3", "", item.title || ""));
        const meta = [item.issuer, item.year].filter(Boolean).join(" · ");
        if (meta) card.append(make("p", "", meta));
        certHost.append(card);
      });
      certSection.hidden = false;
      certHost.closest("div[hidden]")?.removeAttribute("hidden");
    }
  };

  const applyServicesIndex = (services) => {
    const main = document.querySelector("[data-services-page]");
    if (!main || !services || typeof services !== "object") return;
    main.querySelectorAll("[data-service-card]").forEach((card) => {
      const item = services[card.getAttribute("data-service-card")];
      if (!item) return;
      setText(card.querySelector(".pathway-kicker"), item.kicker);
      setText(card.querySelector("h3 a"), item.title);
      setText(card.querySelector("h3 + p"), item.summary);
    });
  };

  const applyServicePage = (slug, item) => {
    const main = document.querySelector(`[data-service-page="${slug}"]`);
    if (!main || !item || typeof item !== "object") return;
    setText(main.querySelector("#page-title"), item.title);
    setText(main.querySelector(".page-hero .section-intro"), item.intro);
    const panels = main.querySelectorAll(".content-grid .content-panel");
    if (panels.length >= 4) {
      setText(panels[0].querySelector("p"), item.audience);
      setText(panels[1].querySelector("p"), item.use);
      setText(panels[2].querySelector("p"), item.what);
      setText(panels[3].querySelector("p"), item.not);
    }
    const stepsHost = main.querySelector(".referral-steps");
    if (stepsHost && Array.isArray(item.steps) && item.steps.length) {
      stepsHost.innerHTML = "";
      item.steps.forEach((step) => {
        const li = document.createElement("li");
        const div = document.createElement("div");
        const strong = document.createElement("strong");
        strong.textContent = step.title || "";
        div.append(strong, document.createElement("br"), document.createTextNode(step.text || ""));
        li.append(div);
        stepsHost.append(li);
      });
    }
    const proseHost = main.querySelector(".section-shell--raised[aria-labelledby='limits-title'] .prose");
    if (proseHost && Array.isArray(item.limits) && item.limits.length) {
      proseHost.innerHTML = "";
      item.limits.forEach((paragraph) => proseHost.append(make("p", "", paragraph)));
    }
    setText(main.querySelector(".section-shell--raised[aria-labelledby='limits-title'] .soft-note"), item.note);
  };

  const applyEducationPage = (id, data) => {
    const main = document.querySelector(`[data-education-page="${id}"]`);
    if (!main || !data || typeof data !== "object") return;
    setText(main.querySelector(".page-hero .eyebrow"), data.eyebrow);
    setText(main.querySelector("#page-title"), data.title);
    setText(main.querySelector(".page-hero .section-intro"), data.intro);
    const topicsHost = main.querySelector("[data-page-topics]");
    if (topicsHost && Array.isArray(data.topics) && data.topics.length) {
      topicsHost.innerHTML = "";
      data.topics.forEach((topic) => {
        const article = make("article", "content-panel");
        article.append(make("h3", "", topic.title || ""));
        article.append(make("p", "", topic.body || ""));
        topicsHost.append(article);
      });
    }
    const tipsHost = main.querySelector("[data-page-tips]");
    if (tipsHost && Array.isArray(data.tips) && data.tips.length) {
      tipsHost.innerHTML = "";
      data.tips.forEach((tip) => {
        const article = make("article", "resource-card");
        article.append(make("h3", "", tip.title || ""));
        article.append(make("p", "", tip.body || ""));
        tipsHost.append(article);
      });
    }
    setText(main.querySelector("[data-page-note]"), data.note);
  };

  const applyContent = (content) => {
    if (!content || typeof content !== "object") return;
    window.__siteContent = content;
    applyContact(content.contact);
    applyAbout(content.resume);
    applyServicesIndex(content.services);
    if (content.services && typeof content.services === "object") {
      Object.entries(content.services).forEach(([slug, item]) => applyServicePage(slug, item));
    }
    if (content.pages && typeof content.pages === "object") {
      Object.entries(content.pages).forEach(([id, data]) => applyEducationPage(id, data));
    }
  };

  const renderArticles = async () => {
    const list = document.querySelector("[data-articles-list]");
    if (!list) return;
    const data = await fetchJson("data/articles.json");
    const published = Array.isArray(data?.articles)
      ? data.articles
          .filter((article) => article && article.status === "published" && article.path && article.title)
          .sort((a, b) => new Date(b.publishedAt || b.updatedAt || 0) - new Date(a.publishedAt || a.updatedAt || 0))
          .slice(0, 3)
      : [];
    if (!published.length) return;
    list.innerHTML = "";
    published.forEach((article) => {
      const card = make("article", "resource-card");
      card.append(make("p", "pathway-kicker", formatDate(article.publishedAt) || "مقاله"));
      const heading = make("h3");
      const link = make("a", "", article.title);
      link.href = `${root}${String(article.path).replace(/^\/+/, "")}`;
      heading.append(link);
      card.append(heading);
      card.append(make("p", "", article.excerpt || article.metaDescription || ""));
      list.append(card);
    });
    const section = document.querySelector("[data-articles-section]");
    if (section) section.hidden = false;
  };

  const boot = async () => {
    const content = await fetchJson("data/content.json");
    if (content) applyContent(content);
    await renderArticles();
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();
