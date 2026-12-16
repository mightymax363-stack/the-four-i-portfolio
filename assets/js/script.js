/* ==========================================================================
   THE FOUR I \u2014 Digital Solutions Studio
   Interactive Scripts: Cache/SW, Nav, FAQ, Call Slots, Analytics & Backend Form
   ========================================================================== */

const DRAFT_STORAGE_KEY = "thefouri_contact_draft_v1";

document.addEventListener("DOMContentLoaded", () => {
  registerStaticCache();
  updateCopyrightYear();
  initStickyHeader();
  initMobileMenu();
  initScrollReveal();
  initFaqAccordion();
  initServicePrefill();
  initCallSlotPicker();
  initContactForm();
  initAnalytics();
});

/* Cache rarely changing static assets via Service Worker when served over HTTP(S) */
function registerStaticCache() {
  if ("serviceWorker" in navigator && (window.location.protocol === "https:" || window.location.protocol === "http:")) {
    navigator.serviceWorker.register("./sw.js").then((reg) => reg.update()).catch(() => {
      // Gracefully ignore when restricted
    });
  }
}

/* Keep copyright year current */
function updateCopyrightYear() {
  const year = String(new Date().getFullYear());
  document.querySelectorAll(".js-year").forEach((el) => {
    el.textContent = year;
  });
}

/* Sticky header border + elevation on scroll */
function initStickyHeader() {
  const header = document.querySelector(".site-header");
  if (!header) return;

  let ticking = false;
  const syncHeader = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 18);
    ticking = false;
  };

  syncHeader();
  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        window.requestAnimationFrame(syncHeader);
        ticking = true;
      }
    },
    { passive: true }
  );
}

/* Mobile hamburger drawer */
function initMobileMenu() {
  const btn = document.getElementById("hamburgerBtn");
  const menu = document.getElementById("mobileMenu");
  if (!btn || !menu) return;

  const toggle = (forceState) => {
    const isOpen = typeof forceState === "boolean" ? forceState : !menu.classList.contains("is-open");
    btn.classList.toggle("is-open", isOpen);
    menu.classList.toggle("is-open", isOpen);
    btn.setAttribute("aria-expanded", String(isOpen));
    document.body.style.overflow = isOpen ? "hidden" : "";
  };

  btn.addEventListener("click", () => toggle());
  menu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => toggle(false));
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.classList.contains("is-open")) {
      toggle(false);
    }
  });
}

/* Scroll reveal using IntersectionObserver */
function initScrollReveal() {
  const nodes = document.querySelectorAll(".reveal");
  if (!nodes.length) return;

  if (!("IntersectionObserver" in window)) {
    nodes.forEach((n) => n.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1, rootMargin: "0px 0px -24px 0px" }
  );

  nodes.forEach((n) => observer.observe(n));
}

/* FAQ Accordion with instant optimistic state */
function initFaqAccordion() {
  const items = Array.from(document.querySelectorAll(".faq-item"));
  if (!items.length) return;

  const cachedPanels = items.map((item) => ({
    item,
    trigger: item.querySelector(".faq-trigger"),
    panel: item.querySelector(".faq-panel")
  }));

  cachedPanels.forEach(({ item, trigger, panel }) => {
    if (!trigger || !panel) return;

    trigger.addEventListener("click", () => {
      const willOpen = !item.classList.contains("is-open");

      cachedPanels.forEach((entry) => {
        entry.item.classList.remove("is-open");
        if (entry.panel) entry.panel.style.maxHeight = null;
        if (entry.trigger) entry.trigger.setAttribute("aria-expanded", "false");
      });

      if (willOpen) {
        item.classList.add("is-open");
        panel.style.maxHeight = panel.scrollHeight + "px";
        trigger.setAttribute("aria-expanded", "true");
      }
    });
  });
}

/* Pre-fill contact service & package from query parameters */
function initServicePrefill() {
  const params = new URLSearchParams(window.location.search);
  const service = params.get("service");
  const pkg = params.get("package");

  const select = document.getElementById("serviceSelect");
  if (select && service) {
    const match = Array.from(select.options).find(
      (opt) => opt.value.toLowerCase() === service.toLowerCase()
    );
    if (match) select.value = match.value;
  }

  const pkgInput = document.getElementById("packageInput");
  if (pkgInput && pkg) {
    pkgInput.value = pkg;
  }
}

/* Interactive Discovery Call Slot Picker */
function initCallSlotPicker() {
  const chips = Array.from(document.querySelectorAll(".slot-chip"));
  const hiddenInput = document.getElementById("callSlotInput");
  if (!chips.length || !hiddenInput) return;

  chips.forEach((chip) => {
    chip.addEventListener("click", () => {
      chips.forEach((c) => {
        c.classList.remove("is-selected");
        c.setAttribute("aria-pressed", "false");
      });
      chip.classList.add("is-selected");
      chip.setAttribute("aria-pressed", "true");
      hiddenInput.value = chip.dataset.slot || chip.textContent.trim();
    });
  });
}

/* Privacy-friendly cookie-free analytics */
function initAnalytics() {
  if (window.location.protocol !== "http:" && window.location.protocol !== "https:") return;

  const sendEvent = (event, label) => {
    const payload = JSON.stringify({ event, label });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/analytics", new Blob([payload], { type: "application/json" }));
    } else {
      fetch("/api/analytics", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true
      }).catch(() => {});
    }
  };

  sendEvent("page_view", window.location.pathname || "/");

  document.querySelectorAll("[data-track]").forEach((el) => {
    el.addEventListener("click", () => {
      sendEvent("cta_click", el.dataset.track || "cta");
    });
  });
}

/* Escape HTML safely for optimistic UI rendering */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

/* Optimistic Contact Form connected to /api/contact with Email & WhatsApp fallback */
function initContactForm() {
  const form = document.getElementById("contactForm");
  const status = document.getElementById("formStatus");
  if (!form || !status) return;

  const nameInput = document.getElementById("contactName");
  const emailInput = document.getElementById("contactEmail");
  const serviceSelect = document.getElementById("serviceSelect");
  const packageInput = document.getElementById("packageInput");
  const callSlotInput = document.getElementById("callSlotInput");
  const messageInput = document.getElementById("contactMessage");
  const hpInput = document.getElementById("websiteHp");
  const submitBtn = form.querySelector('button[type="submit"]');

  try {
    const saved = JSON.parse(localStorage.getItem(DRAFT_STORAGE_KEY) || "null");
    if (saved) {
      if (nameInput && !nameInput.value && saved.name) nameInput.value = saved.name;
      if (emailInput && !emailInput.value && saved.email) emailInput.value = saved.email;
      if (messageInput && !messageInput.value && saved.message) messageInput.value = saved.message;
      const hasQueryService = new URLSearchParams(window.location.search).has("service");
      if (serviceSelect && !hasQueryService && saved.service) serviceSelect.value = saved.service;
    }
  } catch {
    // Ignore storage access errors
  }

  const persistDraft = () => {
    try {
      localStorage.setItem(
        DRAFT_STORAGE_KEY,
        JSON.stringify({
          name: nameInput?.value || "",
          email: emailInput?.value || "",
          service: serviceSelect?.value || "",
          message: messageInput?.value || ""
        })
      );
    } catch {
      // Ignore storage access errors
    }
  };

  [nameInput, emailInput, serviceSelect, messageInput].forEach((field) => {
    if (!field) return;
    field.addEventListener("input", () => {
      field.classList.remove("is-invalid");
      persistDraft();
    });
    field.addEventListener("change", persistDraft);
  });

  const showError = (msg, invalidFields = []) => {
    [nameInput, emailInput, messageInput].forEach((f) => f && f.classList.remove("is-invalid"));
    invalidFields.forEach((f) => f && f.classList.add("is-invalid"));
    status.className = "form-status is-visible form-status--error";
    status.innerHTML = `<strong>Please check your details:</strong> ${escapeHtml(msg)}`;
    if (invalidFields[0]) invalidFields[0].focus();
  };

  const buildChannelActions = (data) => {
    const subject = encodeURIComponent(`[The Four I Inquiry] ${data.service} \u2014 ${data.name}`);
    const body = encodeURIComponent(
      [
        `Name: ${data.name}`,
        `Email: ${data.email}`,
        `Service: ${data.service}`,
        data.packageName ? `Package: ${data.packageName}` : null,
        data.callSlot ? `Preferred Call Slot: ${data.callSlot}` : null,
        "",
        "Project Brief:",
        data.message
      ]
        .filter(Boolean)
        .join("\n")
    );
    const whatsappText = encodeURIComponent(
      `Hi The Four I! I'm ${data.name} (${data.email}). Service: ${data.service}${
        data.callSlot ? ` | Call slot: ${data.callSlot}` : ""
      }. Brief: ${data.message}`
    );

    return `
      <div class="form-status-actions">
        <a href="https://wa.me/919080996671?text=${whatsappText}" target="_blank" rel="noopener noreferrer" class="btn btn--beige btn--sm">WhatsApp Studio</a>
        <a href="mailto:thefouri404@gmail.com?subject=${subject}&body=${body}" class="btn btn--outline-light btn--sm">Open Email</a>
        <a href="tel:+919080996671" class="btn btn--outline-light btn--sm">Call +91 9080996671</a>
      </div>
    `;
  };

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    const payload = {
      name: (nameInput?.value || "").trim(),
      email: (emailInput?.value || "").trim(),
      service: (serviceSelect?.value || "Website Development").trim(),
      packageName: (packageInput?.value || "").trim(),
      callSlot: (callSlotInput?.value || "").trim(),
      message: (messageInput?.value || "").trim(),
      website: (hpInput?.value || "").trim()
    };

    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email);
    const invalid = [];
    if (!payload.name) invalid.push(nameInput);
    if (!payload.email || !emailValid) invalid.push(emailInput);
    if (!payload.message || payload.message.length < 8) invalid.push(messageInput);

    if (invalid.length) {
      const reason = !payload.name
        ? "Enter your name."
        : !payload.email || !emailValid
        ? "Enter a valid email address."
        : "Include at least 8 characters describing your project.";
      showError(reason, invalid);
      return;
    }

    // Optimistic UI: update screen immediately before the server responds
    const originalBtnText = submitBtn ? submitBtn.textContent : "";
    if (submitBtn) {
      submitBtn.textContent = "Brief Queued \u2713";
      submitBtn.disabled = true;
    }

    status.className = "form-status is-visible form-status--success";
    status.innerHTML = `
      <div><strong>Sending brief for ${escapeHtml(payload.name)}\u2026</strong> You can also connect directly right away:</div>
      ${buildChannelActions(payload)}
    `;

    try {
      if (window.location.protocol !== "http:" && window.location.protocol !== "https:") {
        throw new Error("static-file");
      }

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      const result = await res.json().catch(() => ({}));

      if (res.status === 400 || res.status === 413) {
        if (submitBtn) {
          submitBtn.textContent = originalBtnText;
          submitBtn.disabled = false;
        }
        showError(result.error || "Please verify your brief details.");
        return;
      }

      if (res.status >= 500 && result.error) {
        if (submitBtn) {
          submitBtn.textContent = originalBtnText;
          submitBtn.disabled = false;
        }
        status.className = "form-status is-visible form-status--error";
        status.innerHTML = `
          <div><strong>Email delivery issue:</strong> ${escapeHtml(result.error)}</div>
          ${buildChannelActions(payload)}
        `;
        return;
      }

      if (!res.ok) {
        throw new Error("endpoint-unavailable");
      }

      if (submitBtn) {
        submitBtn.textContent = "Brief Sent \u2713";
        submitBtn.disabled = false;
      }

      status.className = "form-status is-visible form-status--success";
      status.innerHTML = `
        <div><strong>${escapeHtml(result.message || "Brief delivered!")}</strong> Want an even faster reply?</div>
        ${buildChannelActions(payload)}
      `;

      try {
        localStorage.removeItem(DRAFT_STORAGE_KEY);
      } catch {
        // Ignore
      }
    } catch {
      if (submitBtn) {
        submitBtn.textContent = "Brief Ready \u2713";
        submitBtn.disabled = false;
      }
      status.className = "form-status is-visible form-status--success";
      status.innerHTML = `
        <div><strong>Brief prepared for ${escapeHtml(payload.name)}!</strong> Deliver it in one click below:</div>
        ${buildChannelActions(payload)}
      `;
    }
  });
}
