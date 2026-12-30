/* ==========================================================================
   Malam Pergantian Tahun 2026 -> 2027
   Interactive Couple Memories (Monthly Grid + Scroll Reveal), Sealed Letter & Music
   ========================================================================== */

(function () {
  "use strict";

  const STORAGE_KEY = "couple_ny_2026_v1";
  const IDB_NAME = "couple_ny_2026_db";
  const IDB_STORE = "app_state";
  const IDB_KEY = "main";

  function openStateDb() {
    return new Promise((resolve, reject) => {
      if (!("indexedDB" in window)) {
        reject(new Error("IndexedDB unavailable"));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error("Gagal membuka penyimpanan"));
    });
  }

  async function idbGetState() {
    try {
      const db = await openStateDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, "readonly");
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch (_) {
      return null;
    }
  }

  async function idbSetState(data) {
    const db = await openStateDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, "readwrite");
      tx.objectStore(IDB_STORE).put(data, IDB_KEY);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error || new Error("Gagal menyimpan ke IndexedDB"));
    });
  }

  async function idbClearState() {
    try {
      const db = await openStateDb();
      await new Promise((resolve) => {
        const tx = db.transaction(IDB_STORE, "readwrite");
        tx.objectStore(IDB_STORE).delete(IDB_KEY);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => resolve(false);
      });
    } catch (_) {}
  }

  const MONTHS_2026 = [
    { num: 1, numLabel: "01", name: "Januari", short: "Jan", code: "JAN" },
    { num: 2, numLabel: "02", name: "Februari", short: "Feb", code: "FEB" },
    { num: 3, numLabel: "03", name: "Maret", short: "Mar", code: "MAR" },
    { num: 4, numLabel: "04", name: "April", short: "Apr", code: "APR" },
    { num: 5, numLabel: "05", name: "Mei", short: "Mei", code: "MEI" },
    { num: 6, numLabel: "06", name: "Juni", short: "Jun", code: "JUN" },
    { num: 7, numLabel: "07", name: "Juli", short: "Jul", code: "JUL" },
    { num: 8, numLabel: "08", name: "Agustus", short: "Agu", code: "AGU" },
    { num: 9, numLabel: "09", name: "September", short: "Sep", code: "SEP" },
    { num: 10, numLabel: "10", name: "Oktober", short: "Okt", code: "OKT" },
    { num: 11, numLabel: "11", name: "November", short: "Nov", code: "NOV" },
    { num: 12, numLabel: "12", name: "Desember", short: "Des", code: "DES" },
  ];

  const DEFAULT_STATE = {
    senderName: "TAJU",
    partnerName: "BYCU",
    heroSubtitle:
      "Before the year ends. I hope you know how much you mean to me. Thank you for being part of my story, for staying through my ups and downs, and for making this year a little more meaningful.",
    targetDate: "2027-01-01T00:00",
    simulateMidnight: false,
    memories: [],
    letterBody:
  "Pada umumnya, pergantian tahun hanyalah perihal menanti jarum jam mencapai angka dua belas, menyaksikan langit dihiasi pijar kembang api, serta menitipkan harapan agar hari-hari mendatang membawa kehidupan yang lebih baik. Namun, semenjak hadirmu dalam hidupku, waktu seakan menemukan arti yang tak pernah kukenal sebelumnya. Setiap hari yang berlalu bukan lagi sekadar pergantian angka pada kalender, melainkan pengingat betapa menakjubkannya takdir yang telah mempertemukan kita. Bayangkan, setelah begitu panjangnya usia semesta, setelah bumi menempuh perjalanan tanpa henti mengitari matahari, dan setelah ribuan musim silih berganti, betapa beruntungnya aku karena terlahir pada rentang waktu yang sama denganmu.\n\n" +
  "Di antara miliaran kemungkinan yang bisa ditawarkan semesta, aku mendapatkan satu kemungkinan yang nyaris mustahil, seolah semesta bersepakat untuk mempertemukan kita dengan caranya sendiri.",
    customAudioName: "",
    customAudioDataUrl: "",
    customAudioDuration: 0,
  };

  function cloneDeep(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function inferMonthFromMemory(m) {
    if (m && typeof m.month === "number" && m.month >= 1 && m.month <= 12) return m.month;
    const d = ((m && m.date) || "").toUpperCase();
    const map = [
      ["JAN", 1], ["FEB", 2], ["MAR", 3], ["APR", 4], ["MEI", 5], ["MAY", 5],
      ["JUN", 6], ["JUL", 7], ["AGU", 8], ["AUG", 8], ["SEP", 9],
      ["OKT", 10], ["OCT", 10], ["NOV", 11], ["DES", 12], ["DEC", 12],
    ];
    for (let i = 0; i < map.length; i++) {
      if (d.includes(map[i][0])) return map[i][1];
    }
    if (m && m.quarter === "early") return 2;
    if (m && m.quarter === "mid") return 6;
    return 12;
  }

  function normalizeState(raw) {
    const base = cloneDeep(DEFAULT_STATE);
    const result = raw ? Object.assign(base, raw) : base;
    if (Array.isArray(result.memories)) {
      result.memories = result.memories.map((m) => {
        const next = { ...m, month: inferMonthFromMemory(m) };
        if (typeof next.image === "string" && !next.image.startsWith("data:")) {
          const def = DEFAULT_STATE.memories.find((d) => d.id === next.id);
          if (def && def.image.startsWith("data:")) {
            next.image = def.image;
          }
        }
        return next;
      });
    }
    return result;
  }

  function loadInitialState() {
    if (window.__PREBAKED_STATE__) {
      return normalizeState(window.__PREBAKED_STATE__);
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return normalizeState(JSON.parse(saved));
      }
    } catch (_) {
      // Ignore storage restrictions
    }
    return normalizeState(null);
  }

  let state = loadInitialState();
  let pendingUploadMonth = 12;
  let currentLightboxId = null;
  let editingPhotoId = null;
  let isMidnightActive = false;
  let scrollRevealObserver = null;

  function persistState() {
    const snapshot = cloneDeep(state);
    idbSetState(snapshot).catch(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
      } catch (_) {
        showToast("Penyimpanan browser penuh. Coba hapus sebagian foto atau ekspor HTML.");
      }
    });
    // Also mirror to localStorage only if it fits cleanly
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch (_) {
      // Ignore localStorage 5MB limit since IndexedDB stores the full backup
    }
  }

  function showToast(msg) {
    const el = document.getElementById("toastNotice");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.classList.remove("is-visible");
    }, 2800);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function getMonogram(a, b) {
    const ca = (a || "A").trim().charAt(0).toUpperCase();
    const cb = (b || "B").trim().charAt(0).toUpperCase();
    return `${ca} & ${cb}`;
  }

  /* ========================================================================
     Scroll-In Animation Observer for Photo Frames & Month Headers
     ======================================================================== */

  function setupScrollReveal() {
    if (scrollRevealObserver) {
      scrollRevealObserver.disconnect();
    }

    const targets = document.querySelectorAll(
      "#memoriesByMonth .memory-card, #memoriesByMonth .month-chapter-head, #memoriesByMonth .month-empty-row"
    );

    if (!("IntersectionObserver" in window)) {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    scrollRevealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      {
        rootMargin: "0px 0px -40px 0px",
        threshold: 0.1,
      }
    );

    targets.forEach((el) => {
      if (el.classList.contains("memory-card")) {
        const parent = el.parentElement;
        const siblings = parent ? Array.from(parent.querySelectorAll(".memory-card")) : [];
        const idx = Math.max(0, siblings.indexOf(el));
        el.style.setProperty("--stagger-delay", `${(idx % 6) * 75}ms`);
      }
      scrollRevealObserver.observe(el);
    });
  }

  /* ========================================================================
     Render All Text & Sections
     ======================================================================== */

  function renderProfileAndTexts() {
    const sender = state.senderName.trim() || "Aku";
    const partner = state.partnerName.trim() || "Kamu";

    const prefix = isMidnightActive ? "SELAMAT TAHUN BARU 2027" : "31 DESEMBER 2026";
    document.getElementById("heroDedication").textContent =
      `${prefix} · UNTUK  ${partner.toUpperCase()}`;
    document.getElementById("heroSubtitle").textContent = state.heroSubtitle;

    const celPartnerEl = document.getElementById("celebrationPartnerName");
    if (celPartnerEl) celPartnerEl.textContent = partner;

    const letterPartner = partner.toUpperCase() === "BYCU" ? "Diva" : partner;
    document.getElementById("envelopeTitle").textContent = `A Little Note Before the Year Ends ${letterPartner}`;
    document.getElementById("letterFromBadge").textContent = `Dari ${sender} untuk ${letterPartner}`;
    document.getElementById("letterSalutation").textContent = `Untuk ${letterPartner},`;
    document.getElementById("letterContent").textContent = (DEFAULT_STATE.letterBody || state.letterBody || "").replace(/\bBYCU\b/gi, "Diva");
    document.getElementById("letterSignature").textContent = `\n${sender}`;
    const footerNamesEl = document.getElementById("footerNames");
    if (footerNamesEl) {
      footerNamesEl.textContent = `Dibuat khusus untuk ${sender} & ${partner} · 2026 → 2027`;
    }
  }

  function getSortedMemories() {
    return [...state.memories].sort((a, b) => inferMonthFromMemory(a) - inferMonthFromMemory(b));
  }

  function buildMemoryCardHtml(item) {
    const date = (item.date || "").trim();
    const location = (item.location || "").trim();
    const title = (item.title || "").trim();
    const story = (item.story || "").trim();
    const hasMeta = Boolean(date || location);
    const hasText = Boolean(hasMeta || title || story);
    const ariaLabel = title ? `Buka kenangan ${title}` : "Buka foto kenangan";

    return `
      <button type="button" class="memory-card ${hasText ? "" : "is-photo-only"}" data-memory-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(ariaLabel)}">
        <div class="memory-frame">
          <img src="${escapeHtml(item.image)}" alt="${escapeHtml(title || "Foto kenangan")}" loading="lazy" />
        </div>
        ${
          hasMeta
            ? `<div class="memory-meta">
                ${date ? `<span>${escapeHtml(date)}</span>` : "<span></span>"}
                ${location ? `<span>${escapeHtml(location)}</span>` : ""}
              </div>`
            : ""
        }
        ${title ? `<h3 class="memory-title">${escapeHtml(title)}</h3>` : ""}
        ${story ? `<p class="memory-caption">${escapeHtml(story)}</p>` : ""}
      </button>`;
  }

  function buildUploadSlotCardHtml(mo) {
    const isDec = mo.num === 12;
    return `
      <button type="button" class="memory-card memory-card--new-year" data-upload-month="${mo.num}">
        <div class="memory-frame">
          <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="#f48ca0" stroke-width="1.35" aria-hidden="true">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
          <span class="slot-action-hint">+ Tambah Foto ${escapeHtml(mo.short)}</span>
        </div>
        <div class="memory-meta">
          <span>${isDec ? "31 DES 2026" : escapeHtml(mo.code + " 2026")}</span>
          <span>${isDec ? "Malam Tahun Baru" : "Kenangan Bulanan"}</span>
        </div>
        <h3 class="memory-title">${isDec ? "Foto Penutup 2026 Kita" : "Tambah Foto " + escapeHtml(mo.name)}</h3>
        <p class="memory-caption">${
          isDec
            ? "Ketuk untuk mengunggah foto malam tahun baru kalian berdua."
            : "Ketuk untuk menambahkan kenangan " + escapeHtml(mo.name.toLowerCase()) + "."
        }</p>
      </button>`;
  }

  function renderMemories() {
    const container = document.getElementById("memoriesByMonth");
    if (!container) return;

    const html = MONTHS_2026.map((mo) => {
      const monthItems = state.memories.filter((m) => inferMonthFromMemory(m) === mo.num);
      const isDecember = mo.num === 12;

      if (monthItems.length === 0) {
        return "";
      }

      const cardsHtml = monthItems.map(buildMemoryCardHtml).join("");

      return `
        <section class="month-chapter" data-month-section="${mo.num}" aria-label="Kenangan ${mo.name} 2026">
          <div class="month-chapter-head">
            <div class="month-chapter-title">
              <span class="month-num">${mo.numLabel}</span>
              <h3 class="month-name">${mo.name} 2026</h3>
            </div>
            <div class="month-chapter-actions">
              <span class="month-count">${monthItems.length} foto</span>
            </div>
          </div>
          <div class="memories-grid">
            ${cardsHtml}
          </div>
        </section>`;
    }).join("");

    container.innerHTML = html;

    container.querySelectorAll("[data-memory-id]").forEach((btn) => {
      btn.addEventListener("click", () => {
        openLightbox(btn.getAttribute("data-memory-id"));
      });
    });

    container.querySelectorAll("[data-upload-month]").forEach((btn) => {
      btn.addEventListener("click", () => {
        pendingUploadMonth = Number(btn.getAttribute("data-upload-month")) || 12;
        document.getElementById("slotUploadInput").click();
      });
    });

    setupScrollReveal();
  }

  /* ========================================================================
     Lightbox Modal
     ======================================================================== */

  function openLightbox(memoryId) {
    const item = state.memories.find((m) => m.id === memoryId);
    if (!item) return;
    currentLightboxId = item.id;
    const date = (item.date || "").trim();
    const location = (item.location || "").trim();
    const title = (item.title || "").trim();
    const story = (item.story || "").trim();
    const hasMeta = Boolean(date || location);
    const hasAnyText = Boolean(hasMeta || title || story);
    const mo = MONTHS_2026.find((m) => m.num === inferMonthFromMemory(item));
    const metaParts = [];
    if (hasMeta) {
      if (mo) metaParts.push(`${mo.name} 2026`);
      if (date) metaParts.push(date);
      if (location) metaParts.push(location);
    }

    const dialog = document.querySelector(".lightbox-dialog");
    if (dialog) dialog.classList.toggle("is-photo-only", !hasAnyText);

    const metaEl = document.getElementById("lightboxMeta");
    const titleEl = document.getElementById("lightboxTitle");
    const storyEl = document.getElementById("lightboxStory");

    document.getElementById("lightboxImg").src = item.image;
    document.getElementById("lightboxImg").alt = title || "Foto kenangan";

    metaEl.textContent = metaParts.join(" · ");
    metaEl.style.display = metaParts.length ? "block" : "none";

    titleEl.textContent = title;
    titleEl.style.display = title ? "block" : "none";

    storyEl.textContent = story;
    storyEl.style.display = story ? "block" : "none";

    document.getElementById("photoLightbox").classList.add("is-open");
  }

  function closeLightbox() {
    document.getElementById("photoLightbox").classList.remove("is-open");
  }

  /* ========================================================================
     Countdown, Midnight Celebration & Romantic Fireworks / Confetti
     ======================================================================== */

  const skyCanvas = document.getElementById("skyCanvas");
  const skyCtx = skyCanvas.getContext("2d");
  const celCanvas = document.getElementById("celebrationCanvas");
  const celCtx = celCanvas.getContext("2d");

  const embers = [];
  const lanterns = [];
  const rockets = [];
  const sparks = [];
  const confetti = [];
  let midnightShowTimer = null;

  function resizeSky() {
    const rect = skyCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    skyCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
    skyCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
    skyCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function resizeCelebration() {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    celCanvas.width = Math.max(1, Math.floor(w * dpr));
    celCanvas.height = Math.max(1, Math.floor(h * dpr));
    celCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initEmbers() {
    embers.length = 0;
    lanterns.length = 0;
    const w = skyCanvas.parentElement.clientWidth || 800;
    const h = skyCanvas.parentElement.clientHeight || 600;
    for (let i = 0; i < 42; i++) {
      embers.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1 + Math.random() * 2,
        vy: -0.18 - Math.random() * 0.35,
        vx: (Math.random() - 0.5) * 0.18,
        alpha: 0.2 + Math.random() * 0.5,
        pink: i % 3 !== 0,
      });
    }
    for (let i = 0; i < 14; i++) {
      lanterns.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 14 + Math.random() * 24,
        vy: -0.24 - Math.random() * 0.32,
        vx: (Math.random() - 0.5) * 0.18,
        phase: Math.random() * Math.PI * 2,
        warm: i % 3 === 0,
      });
    }
  }

  function spawnConfettiPiece(fromTop) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    const colors = ["#F48CA0", "#E0526C", "#FFF0F3", "#F1CDA8", "#C82342"];
    return {
      x: Math.random() * w,
      y: fromTop ? -12 - Math.random() * 80 : Math.random() * (h * 0.35),
      w: 5 + Math.random() * 5,
      h: 7 + Math.random() * 7,
      vx: (Math.random() - 0.5) * 1.1,
      vy: 1.15 + Math.random() * 1.65,
      tilt: Math.random() * Math.PI * 2,
      tiltSpeed: 0.05 + Math.random() * 0.08,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.08,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 0.8 + Math.random() * 0.2,
    };
  }

  function spawnConfettiBurst(count) {
    for (let i = 0; i < count; i++) {
      confetti.push(spawnConfettiPiece(false));
    }
  }

  function createBurst(cx, cy, style) {
    const palette = ["#F48CA0", "#E0526C", "#FFF0F3", "#F1CDA8", "#FF6B8A"];
    const chosen = style || ["chrysanthemum", "willow", "ring", "heart"][Math.floor(Math.random() * 4)];

    if (chosen === "heart") {
      const count = 48;
      const scale = 0.23 + Math.random() * 0.06;
      for (let i = 0; i < count; i++) {
        const t = (Math.PI * 2 * i) / count;
        const hx = 16 * Math.pow(Math.sin(t), 3);
        const hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
        sparks.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: hx * scale,
          vy: hy * scale,
          gravity: 0.018,
          drag: 0.968,
          life: 1,
          decay: 0.011,
          color: i % 2 === 0 ? "#E0526C" : "#F9B4C2",
          size: 2.4,
          twinkle: true,
        });
      }
      return;
    }

    if (chosen === "willow") {
      const count = 56;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const speed = 1.6 + Math.random() * 3.8;
        sparks.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 0.052,
          drag: 0.975,
          life: 1,
          decay: 0.0075 + Math.random() * 0.004,
          color: i % 3 === 0 ? "#FFF0F3" : "#F48CA0",
          size: 1.9 + Math.random() * 1.1,
          twinkle: true,
        });
      }
      return;
    }

    if (chosen === "ring") {
      const outer = 44;
      const ringSpeed = 3.9 + Math.random() * 0.9;
      for (let i = 0; i < outer; i++) {
        const angle = (Math.PI * 2 * i) / outer;
        sparks.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * ringSpeed,
          vy: Math.sin(angle) * ringSpeed,
          gravity: 0.028,
          drag: 0.974,
          life: 1,
          decay: 0.012 + Math.random() * 0.005,
          color: "#F48CA0",
          size: 2.1,
          twinkle: false,
        });
      }
      const inner = 24;
      for (let i = 0; i < inner; i++) {
        const angle = (Math.PI * 2 * i) / inner + 0.1;
        const speed = 1.3 + Math.random() * 1.4;
        sparks.push({
          x: cx,
          y: cy,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          gravity: 0.028,
          drag: 0.974,
          life: 1,
          decay: 0.014,
          color: "#F1CDA8",
          size: 1.8,
          twinkle: true,
        });
      }
      return;
    }

    const count = 62;
    const baseColor = palette[Math.floor(Math.random() * palette.length)];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
      const speed = 1.8 + Math.random() * 4.2;
      sparks.push({
        x: cx,
        y: cy,
        prevX: cx,
        prevY: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        gravity: 0.036,
        drag: 0.978,
        life: 1,
        decay: 0.01 + Math.random() * 0.007,
        color: i % 4 === 0 ? "#FFF0F3" : baseColor,
        size: 1.7 + Math.random() * 1.5,
        twinkle: i % 3 === 0,
      });
    }
  }

  function launchRocket(normX, normTargetY, style) {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    const tx = (normX !== undefined ? normX : 0.14 + Math.random() * 0.72) * w;
    const ty = (normTargetY !== undefined ? normTargetY : 0.14 + Math.random() * 0.34) * h;
    const sx = tx + (Math.random() - 0.5) * 90;
    const sy = h + 16;
    const flightFrames = 26 + Math.random() * 12;
    const vy = (ty - sy) / flightFrames - 0.5 * 0.12 * flightFrames;
    const vx = (tx - sx) / flightFrames;
    const colors = ["#F48CA0", "#FFF0F3", "#E0526C"];
    rockets.push({
      x: sx,
      y: sy,
      prevX: sx,
      prevY: sy,
      vx,
      vy,
      targetY: ty,
      style: style || null,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }

  function celebrateFireworks() {
    launchRocket(0.24, 0.24, "heart");
    setTimeout(() => launchRocket(0.76, 0.22, "willow"), 180);
    setTimeout(() => launchRocket(0.5, 0.18, "heart"), 380);
    setTimeout(() => launchRocket(0.36, 0.28, "ring"), 620);
  }

  function playCelebrationChime() {
    if (!audioCtx || audioCtx.state !== "running") return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      setTimeout(() => playFeltNote(freq, 1.8, true), i * 140);
    });
  }

  function triggerMidnightGrandFinale() {
    launchRocket(0.2, 0.26, "chrysanthemum");
    setTimeout(() => launchRocket(0.8, 0.24, "chrysanthemum"), 160);
    setTimeout(() => launchRocket(0.5, 0.2, "heart"), 340);
    setTimeout(() => launchRocket(0.34, 0.17, "willow"), 560);
    setTimeout(() => launchRocket(0.66, 0.18, "willow"), 760);
    setTimeout(() => launchRocket(0.26, 0.32, "ring"), 1020);
    setTimeout(() => launchRocket(0.74, 0.3, "ring"), 1220);
    spawnConfettiBurst(60);
    playCelebrationChime();
  }

  function startMidnightAutoShow() {
    if (midnightShowTimer) return;
    midnightShowTimer = setInterval(() => {
      if (document.hidden || !isMidnightActive) return;
      const styles = ["chrysanthemum", "willow", "ring", "heart"];
      const picked = styles[Math.floor(Math.random() * styles.length)];
      launchRocket(0.12 + Math.random() * 0.76, 0.14 + Math.random() * 0.34, picked);
      if (Math.random() > 0.55) {
        setTimeout(() => {
          if (isMidnightActive && !document.hidden) {
            launchRocket(0.15 + Math.random() * 0.7, 0.16 + Math.random() * 0.3, "heart");
          }
        }, 280);
      }
      if (confetti.length < 48) {
        for (let i = 0; i < 6; i++) confetti.push(spawnConfettiPiece(true));
      }
    }, 1050);
  }

  function stopMidnightAutoShow() {
    clearInterval(midnightShowTimer);
    midnightShowTimer = null;
  }

  function updateCountdown(isInitialBoot) {
    const box = document.getElementById("countdownBox");
    const hero = document.getElementById("hero");
    const previewBtn = document.getElementById("heroPreviewMidnightBtn");
    const target = new Date(state.targetDate).getTime();
    const now = Date.now();
    const diff = target - now;
    const realMidnightReached = !isNaN(target) && diff <= 0;
    const nextMidnight = Boolean(state.simulateMidnight || realMidnightReached);

    const becameMidnight = nextMidnight && !isMidnightActive;
    isMidnightActive = nextMidnight;

    box.classList.toggle("is-midnight", isMidnightActive);
    hero.classList.toggle("is-new-year", isMidnightActive);

    const fwBtn = document.getElementById("heroFireworksBtn");
    if (fwBtn) {
      fwBtn.style.display = isMidnightActive ? "inline-flex" : "none";
    }

    if (previewBtn) {
      if (realMidnightReached) {
        previewBtn.style.display = "none";
      } else {
        previewBtn.style.display = "inline-block";
        previewBtn.textContent = state.simulateMidnight
          ? "← Kembali ke Hitung Mundur"
          : "Lihat Animasi Saat Tahun Baru →";
      }
    }

    if (isMidnightActive) {
      document.getElementById("countdownLabel").textContent = "Selamat Tahun Baru 2027";
      renderProfileAndTexts();
      startMidnightAutoShow();
      if (becameMidnight || isInitialBoot) {
        triggerMidnightGrandFinale();
      }
      return;
    }

    stopMidnightAutoShow();
    document.getElementById("countdownLabel").textContent = "Menuju Tengah Malam 2027";
    if (becameMidnight === false) renderProfileAndTexts();

    if (isNaN(target)) return;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    document.getElementById("cdDays").textContent = String(days).padStart(2, "0");
    document.getElementById("cdHours").textContent = String(hours).padStart(2, "0");
    document.getElementById("cdMins").textContent = String(mins).padStart(2, "0");
    document.getElementById("cdSecs").textContent = String(secs).padStart(2, "0");
  }

  function animateSky() {
    const w = skyCanvas.parentElement.clientWidth || 800;
    const h = skyCanvas.parentElement.clientHeight || 600;
    skyCtx.clearRect(0, 0, w, h);

    if (isMidnightActive) {
      for (let i = 0; i < lanterns.length; i++) {
        const l = lanterns[i];
        l.phase += 0.015;
        l.x += l.vx + Math.sin(l.phase) * 0.2;
        l.y += l.vy;
        if (l.y < -l.r * 2) {
          l.y = h + l.r * 2;
          l.x = Math.random() * w;
        }
        const grad = skyCtx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
        grad.addColorStop(0, l.warm ? "rgba(241, 205, 168, 0.25)" : "rgba(224, 82, 108, 0.28)");
        grad.addColorStop(1, "rgba(224, 82, 108, 0)");
        skyCtx.fillStyle = grad;
        skyCtx.beginPath();
        skyCtx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
        skyCtx.fill();
      }
    }

    for (let i = 0; i < embers.length; i++) {
      const e = embers[i];
      e.x += e.vx;
      e.y += e.vy * (isMidnightActive ? 1.4 : 1);
      if (e.y < -10) {
        e.y = h + 10;
        e.x = Math.random() * w;
      }
      const alpha = isMidnightActive ? Math.min(0.9, e.alpha * 1.4) : e.alpha;
      skyCtx.fillStyle = e.pink
        ? `rgba(244, 140, 160, ${alpha})`
        : `rgba(241, 205, 168, ${alpha})`;
      skyCtx.beginPath();
      skyCtx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
      skyCtx.fill();
    }

    requestAnimationFrame(animateSky);
  }

  function animateCelebration() {
    const w = window.innerWidth || 1280;
    const h = window.innerHeight || 800;
    celCtx.clearRect(0, 0, w, h);

    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.prevX = r.x;
      r.prevY = r.y;
      r.x += r.vx;
      r.y += r.vy;
      r.vy += 0.12;

      celCtx.strokeStyle = r.color;
      celCtx.lineWidth = 2.2;
      celCtx.beginPath();
      celCtx.moveTo(r.prevX, r.prevY);
      celCtx.lineTo(r.x, r.y);
      celCtx.stroke();

      celCtx.fillStyle = "#FFF0F3";
      celCtx.beginPath();
      celCtx.arc(r.x, r.y, 2.2, 0, Math.PI * 2);
      celCtx.fill();

      if (r.vy >= -0.8 || r.y <= r.targetY) {
        createBurst(r.x, r.y, r.style);
        rockets.splice(i, 1);
      }
    }

    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i];
      s.prevX = s.x;
      s.prevY = s.y;
      s.x += s.vx;
      s.y += s.vy;
      s.vy += s.gravity;
      s.vx *= s.drag;
      s.vy *= s.drag;
      s.life -= s.decay;
      if (s.life <= 0) {
        sparks.splice(i, 1);
        continue;
      }
      const flicker = s.twinkle && s.life < 0.45 ? 0.55 + Math.random() * 0.45 : 1;
      celCtx.globalAlpha = Math.max(0, s.life * flicker);
      celCtx.strokeStyle = s.color;
      celCtx.lineWidth = s.size;
      celCtx.lineCap = "round";
      celCtx.beginPath();
      celCtx.moveTo(s.prevX, s.prevY);
      celCtx.lineTo(s.x, s.y);
      celCtx.stroke();
    }

    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.tilt += c.tiltSpeed;
      c.rot += c.rotSpeed;
      c.x += c.vx + Math.sin(c.tilt) * 0.65;
      c.y += c.vy;

      if (c.y > h + 20) {
        if (isMidnightActive && confetti.length <= 55) {
          confetti[i] = spawnConfettiPiece(true);
        } else {
          confetti.splice(i, 1);
        }
        continue;
      }

      celCtx.save();
      celCtx.translate(c.x, c.y);
      celCtx.rotate(c.rot);
      celCtx.scale(Math.cos(c.tilt), 1);
      celCtx.globalAlpha = c.alpha;
      celCtx.fillStyle = c.color;
      celCtx.fillRect(-c.w / 2, -c.h / 2, c.w, c.h);
      celCtx.restore();
    }

    celCtx.globalAlpha = 1;
    requestAnimationFrame(animateCelebration);
  }

  /* ========================================================================
     Romantic Web Audio Synthesizer + Custom MP3 Player
     ======================================================================== */

  const SYNTH_TRACKS = [];

  let audioCtx = null;
  let masterGain = null;
  let delayNode = null;
  let isPlaying = false;
  let currentTrackIndex = 0;
  let synthStep = 0;
  let synthTimer = null;
  let visTimer = null;
  let volumeLevel = 0.75;
  const customAudio = new Audio();
  customAudio.loop = true;
  customAudio.preload = "metadata";

  function getCustomAudioDuration() {
    if (isFinite(customAudio.duration) && customAudio.duration > 0) {
      return customAudio.duration;
    }
    return state.customAudioDuration && isFinite(state.customAudioDuration) && state.customAudioDuration > 0
      ? state.customAudioDuration
      : 0;
  }

  function syncCustomAudioSource() {
    if (state.customAudioDataUrl && customAudio.src !== state.customAudioDataUrl) {
      customAudio.src = state.customAudioDataUrl;
      customAudio.load();
    }
  }

  function initAudioEngine() {
    if (audioCtx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = new Ctx();
    const compressor = audioCtx.createDynamicsCompressor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = volumeLevel * 0.55;

    delayNode = audioCtx.createDelay(1.0);
    delayNode.delayTime.value = 0.34;
    const feedback = audioCtx.createGain();
    feedback.gain.value = 0.25;
    const wetFilter = audioCtx.createBiquadFilter();
    wetFilter.type = "lowpass";
    wetFilter.frequency.value = 950;

    delayNode.connect(wetFilter);
    wetFilter.connect(feedback);
    feedback.connect(delayNode);
    wetFilter.connect(compressor);

    compressor.connect(masterGain);
    masterGain.connect(audioCtx.destination);
    initAudioEngine.dryOut = compressor;
  }

  function playFeltNote(freq, durationSec, isBell) {
    if (!audioCtx || !freq) return;
    const now = audioCtx.currentTime;
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();
    const env = audioCtx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);

    osc2.type = isBell ? "sine" : "triangle";
    osc2.frequency.setValueAtTime(freq * 2, now);

    const harmGain = audioCtx.createGain();
    harmGain.gain.value = isBell ? 0.12 : 0.16;

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(isBell ? 2200 : 1350, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + durationSec);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(isBell ? 0.14 : 0.18, now + 0.025);
    env.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

    osc1.connect(filter);
    osc2.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(env);

    env.connect(initAudioEngine.dryOut);
    env.connect(delayNode);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + durationSec + 0.04);
    osc2.stop(now + durationSec + 0.04);
  }

  function playWarmChord(freqs, durationSec) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(640, now);

    const env = audioCtx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.042, now + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0008, now + durationSec);

    filter.connect(env);
    env.connect(initAudioEngine.dryOut);
    env.connect(delayNode);

    freqs.forEach((f) => {
      const o = audioCtx.createOscillator();
      o.type = "triangle";
      o.frequency.setValueAtTime(f, now);
      o.detune.setValueAtTime((Math.random() - 0.5) * 7, now);
      o.connect(filter);
      o.start(now);
      o.stop(now + durationSec + 0.05);
    });
  }

  function getTrackCount() {
    return state.customAudioDataUrl ? 1 : 0;
  }

  function formatSec(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${String(r).padStart(2, "0")}`;
  }

  function updateMusicUI() {
    const dock = document.getElementById("musicPlayer");
    if (!dock) return;
    const playIcon = document.getElementById("playIcon");
    const pauseIcon = document.getElementById("pauseIcon");

    dock.classList.toggle("is-playing", isPlaying);
    if (playIcon) playIcon.style.display = isPlaying ? "none" : "block";
    if (pauseIcon) pauseIcon.style.display = isPlaying ? "block" : "none";

    const titleEl = document.getElementById("nowPlayingTitle");
    if (titleEl) titleEl.textContent = "";
    const lyricEl = document.getElementById("nowPlayingLyric");
    const timeEl = document.getElementById("musicTimeLabel");
    const progFill = document.getElementById("musicProgressFill");
    const progTrack = document.getElementById("musicProgressTrack");

    if (state.customAudioDataUrl) {
      if (lyricEl) lyricEl.textContent = "";
      const dur = getCustomAudioDuration();
      const cur = customAudio.currentTime || 0;
      if (timeEl) {
        timeEl.textContent = dur > 0 ? `${formatSec(cur)} / ${formatSec(dur)}` : formatSec(cur);
        timeEl.style.display = "inline";
      }
      const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
      if (progFill) progFill.style.width = `${pct}%`;
      if (progTrack) progTrack.setAttribute("aria-valuenow", String(Math.round(pct)));
    } else {
      if (lyricEl) lyricEl.textContent = "Pilih lagu dari daftar";
      if (timeEl) {
        timeEl.textContent = "";
        timeEl.style.display = "none";
      }
      if (progFill) progFill.style.width = "0%";
      if (progTrack) progTrack.setAttribute("aria-valuenow", "0");
    }
  }

  function renderTrackList() {
    const container = document.getElementById("trackList");
    if (!container) return;

    if (!state.customAudioDataUrl) {
      container.innerHTML = `<p style="font-size: 12.5px; color: var(--ink-muted); padding: 4px 2px;">Belum ada lagu yang dipilih.</p>`;
      return;
    }

    const dur = getCustomAudioDuration();
    container.innerHTML = `
      <button type="button" class="track-btn is-active" data-track-idx="0">
        <div>
          <div class="track-name">Lagu Pilihan</div>
          <div class="track-sub">${dur > 0 ? `Durasi ${formatSec(dur)} · Berulang otomatis` : "Berulang otomatis"}</div>
        </div>
        <span class="track-badge">Aktif</span>
      </button>`;

    container.querySelectorAll("[data-track-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectTrack(0, true);
      });
    });
  }

  function tickSynth() {
    if (!isPlaying || currentTrackIndex >= SYNTH_TRACKS.length) return;
    const t = SYNTH_TRACKS[currentTrackIndex];
    const stepIdx = synthStep % t.totalSteps;
    const stepSec = (60 / t.bpm) * t.stepBeats;

    if (stepIdx % 8 === 0) {
      const chordIdx = Math.floor(stepIdx / 8) % t.chords.length;
      playWarmChord(t.chords[chordIdx], stepSec * 8.2);
    }

    const noteFreq = t.melody[stepIdx];
    if (noteFreq) {
      playFeltNote(noteFreq, stepSec * 2.4, currentTrackIndex === 1);
    }

    synthStep = (synthStep + 1) % t.totalSteps;
    updateMusicUI();
  }

  function startVisualizer() {
    clearInterval(visTimer);
    const bars = document.querySelectorAll("#visualizerBars .vis-bar");
    visTimer = setInterval(() => {
      bars.forEach((b, i) => {
        if (!isPlaying) {
          b.style.height = "4px";
        } else {
          const h = 4 + Math.round(Math.abs(Math.sin(Date.now() * 0.006 + i * 0.7)) * 13);
          b.style.height = `${h}px`;
        }
      });
    }, 110);
  }

  function startPlayback() {
    clearInterval(synthTimer);
    if (!state.customAudioDataUrl) {
      isPlaying = false;
      updateMusicUI();
      showToast("Unggah lagu terlebih dahulu lewat tombol daftar lagu.");
      return;
    }
    isPlaying = true;
    customAudio.pause();
    customAudio.volume = volumeLevel;
    customAudio.loop = true;
    syncCustomAudioSource();
    customAudio.play().catch(() => {
      showToast("Ketuk tombol putar sekali lagi untuk memulai audio.");
    });
    updateMusicUI();
    renderTrackList();
  }

  function pausePlayback() {
    isPlaying = false;
    clearInterval(synthTimer);
    customAudio.pause();
    updateMusicUI();
  }

  function togglePlayback() {
    if (isPlaying) pausePlayback();
    else startPlayback();
  }

  function selectTrack(idx, autoPlay) {
    currentTrackIndex = idx;
    synthStep = 0;
    if (autoPlay) startPlayback();
    else {
      updateMusicUI();
      renderTrackList();
    }
  }

  /* ========================================================================
     Image Resize Helper (Canvas -> ~960px JPEG Data URL)
     ======================================================================== */

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error("Format gambar tidak didukung."));
        img.onload = () => {
          const maxW = 960;
          const maxH = 720;
          let w = img.width;
          let h = img.height;
          const ratio = Math.min(maxW / w, maxH / h, 1);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);

          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, w, h);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ========================================================================
     Personalization Drawer & Self-Contained HTML Exporter
     ======================================================================== */

  function populateDrawerForms() {
    document.getElementById("inputSenderName").value = state.senderName;
    document.getElementById("inputPartnerName").value = state.partnerName;
    document.getElementById("inputSubtitle").value = state.heroSubtitle;
    document.getElementById("inputTargetDate").value = state.targetDate;
    document.getElementById("inputLetterBody").value = state.letterBody;

    const listEl = document.getElementById("photoManageList");
    const sorted = getSortedMemories();
    listEl.innerHTML = sorted
      .map((m) => {
        const mo = MONTHS_2026.find((x) => x.num === inferMonthFromMemory(m));
        return `
      <div class="photo-manage-item ${m.id === editingPhotoId ? "is-editing" : ""}">
        <img src="${escapeHtml(m.image)}" alt="${escapeHtml(m.title)}" />
        <div class="photo-manage-info">
          <strong>${escapeHtml((m.title || "").trim() || `Foto ${mo ? mo.name + " 2026" : "Kenangan"}`)}</strong>
          <span>${escapeHtml([mo ? mo.name + " 2026" : "", (m.date || "").trim(), (m.location || "").trim()].filter(Boolean).join(" · "))}</span>
        </div>
        <div class="photo-manage-actions">
          <button type="button" class="btn-edit-photo" data-edit-photo="${escapeHtml(m.id)}">Edit</button>
          <button type="button" class="btn-delete-photo" data-del-photo="${escapeHtml(m.id)}">Hapus</button>
        </div>
      </div>`;
      })
      .join("");

    listEl.querySelectorAll("[data-edit-photo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        startEditPhoto(btn.getAttribute("data-edit-photo"));
      });
    });

    listEl.querySelectorAll("[data-del-photo]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-del-photo");
        if (state.memories.length <= 1) {
          showToast("Sisakan minimal satu foto kenangan.");
          return;
        }
        state.memories = state.memories.filter((m) => m.id !== id);
        if (editingPhotoId === id) resetPhotoForm();
        persistState();
        renderMemories();
        populateDrawerForms();
        showToast("Foto dihapus dari galeri.");
      });
    });
  }

  function resetPhotoForm() {
    editingPhotoId = null;
    document.getElementById("newPhotoFile").value = "";
    document.getElementById("newPhotoDate").value = "";
    document.getElementById("newPhotoLocation").value = "";
    document.getElementById("newPhotoTitle").value = "";
    document.getElementById("newPhotoStory").value = "";
    document.getElementById("newPhotoMonth").value = "12";
    document.getElementById("photoFileLabel").textContent = "Tambah Foto Kenangan 2026 dari Perangkat";
    document.getElementById("addNewPhotoSubmitBtn").textContent = "Tambahkan ke Galeri 2026";
    document.getElementById("cancelEditPhotoBtn").style.display = "none";
    document.getElementById("editPhotoBanner").style.display = "none";
  }

  function startEditPhoto(memoryId) {
    const item = state.memories.find((m) => m.id === memoryId);
    if (!item) return;
    editingPhotoId = item.id;
    const monthNum = inferMonthFromMemory(item);
    const mo = MONTHS_2026.find((x) => x.num === monthNum);

    document.getElementById("newPhotoFile").value = "";
    document.getElementById("newPhotoMonth").value = String(monthNum);
    document.getElementById("newPhotoDate").value = item.date || "";
    document.getElementById("newPhotoLocation").value = item.location || "";
    document.getElementById("newPhotoTitle").value = item.title || "";
    document.getElementById("newPhotoStory").value = item.story || "";

    document.getElementById("photoFileLabel").textContent = "Ganti Foto (kosongkan jika tidak diganti)";
    document.getElementById("addNewPhotoSubmitBtn").textContent = "Simpan Perubahan Foto";
    document.getElementById("cancelEditPhotoBtn").style.display = "inline-flex";
    const banner = document.getElementById("editPhotoBanner");
    banner.style.display = "flex";
    document.getElementById("editPhotoBannerText").textContent =
      `Mengedit: ${(item.title || "").trim() || `Foto ${mo ? mo.name + " 2026" : "Kenangan"}`}`;

    populateDrawerForms();
    const content = document.querySelector("#customizeDrawer .drawer-content");
    if (content) content.scrollTop = 0;
  }

  function openDrawer(paneId) {
    populateDrawerForms();
    document.getElementById("customizeDrawer").classList.add("is-open");
    if (paneId) activateDrawerTab(paneId);
  }

  function closeDrawer() {
    document.getElementById("customizeDrawer").classList.remove("is-open");
    resetPhotoForm();
  }

  function activateDrawerTab(paneId) {
    document.querySelectorAll(".drawer-tab").forEach((t) => {
      t.classList.toggle("is-active", t.getAttribute("data-pane") === paneId);
    });
    document.querySelectorAll(".drawer-pane").forEach((p) => {
      p.classList.toggle("is-active", p.id === paneId);
    });
  }

  async function toDataUrlIfRelative(src) {
    if (!src || src.startsWith("data:")) return src;
    try {
      const resp = await fetch(src);
      const blob = await resp.blob();
      return await new Promise((resolve) => {
        const r = new FileReader();
        r.onloadend = () => resolve(r.result);
        r.readAsDataURL(blob);
      });
    } catch (_) {
      return src;
    }
  }

  function collectInlineCssText() {
    const parts = [];
    for (let i = 0; i < document.styleSheets.length; i++) {
      try {
        const rules = document.styleSheets[i].cssRules;
        for (let j = 0; j < rules.length; j++) {
          parts.push(rules[j].cssText);
        }
      } catch (_) {
        // Ignore inaccessible sheets
      }
    }
    return parts.join("\n");
  }

  async function exportStandaloneHtml() {
    showToast("Menyiapkan file HTML siap kirim...");
    const exportState = cloneDeep(state);
    exportState.simulateMidnight = false;

    for (let i = 0; i < exportState.memories.length; i++) {
      exportState.memories[i].image = await toDataUrlIfRelative(exportState.memories[i].image);
    }

    let scriptText = "";
    const appScriptEl = document.querySelector('script[src="app.js"]');
    if (appScriptEl) {
      try {
        scriptText = await (await fetch("app.js")).text();
      } catch (_) {
        scriptText = "";
      }
    } else {
      const inlineScripts = Array.from(document.querySelectorAll("script"));
      const mainScript = inlineScripts[inlineScripts.length - 1];
      scriptText = mainScript ? mainScript.textContent : "";
    }

    const cssText = collectInlineCssText();
    const docClone = document.documentElement.cloneNode(true);

    const drawer = docClone.querySelector("#customizeDrawer");
    if (drawer) drawer.classList.remove("is-open");
    const lightbox = docClone.querySelector("#photoLightbox");
    if (lightbox) lightbox.classList.remove("is-open");
    const dock = docClone.querySelector("#musicPlayer");
    if (dock) {
      dock.classList.remove("is-expanded");
      dock.classList.remove("is-playing");
    }
    const heroEl = docClone.querySelector("#hero");
    if (heroEl) heroEl.classList.remove("is-new-year");
    const cdBox = docClone.querySelector("#countdownBox");
    if (cdBox) cdBox.classList.remove("is-midnight");
    const fwClone = docClone.querySelector("#heroFireworksBtn");
    if (fwClone) fwClone.style.display = "none";
    docClone.classList.add("is-scroll-locked");
    const bodyClone = docClone.querySelector("body");
    if (bodyClone) bodyClone.classList.add("is-scroll-locked");

    docClone.querySelectorAll('link[rel="stylesheet"]').forEach((l) => l.remove());
    const styleEl = document.createElement("style");
    styleEl.textContent = cssText;
    docClone.querySelector("head").appendChild(styleEl);

    docClone.querySelectorAll("script").forEach((s) => s.remove());
    const stateScript = document.createElement("script");
    stateScript.textContent = `window.__PREBAKED_STATE__ = ${JSON.stringify(exportState).replace(/</g, "\\u003c")};`;
    docClone.querySelector("body").appendChild(stateScript);

    if (scriptText) {
      const appInline = document.createElement("script");
      appInline.textContent = scriptText;
      docClone.querySelector("body").appendChild(appInline);
    }

    const htmlString = "<!DOCTYPE html>\n" + docClone.outerHTML;
    const blob = new Blob([htmlString], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safePartner = (state.partnerName || "pasangan").toLowerCase().replace(/[^a-z0-9]+/g, "-");
    a.href = url;
    a.download = `tahun-baru-2026-untuk-${safePartner}.html`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    showToast("File HTML siap kirim berhasil diunduh.");
  }

  /* ========================================================================
     Event Wiring & Boot
     ======================================================================== */

  function bindEvents() {
    document.getElementById("heroPlayStartBtn").addEventListener("click", () => {
      if (!isPlaying) startPlayback();
      document.documentElement.classList.remove("is-scroll-locked");
      document.body.classList.remove("is-scroll-locked");
      setTimeout(() => {
        document.getElementById("kenangan").scrollIntoView({ behavior: "smooth" });
      }, 40);
      if (isMidnightActive) celebrateFireworks();
    });

    document.getElementById("heroFireworksBtn").addEventListener("click", () => {
      celebrateFireworks();
    });

    document.getElementById("hero").addEventListener("click", (e) => {
      if (e.target.closest("button") || e.target.closest("a") || e.target.closest(".countdown-wrap")) return;
      createBurst(e.clientX, e.clientY, Math.random() > 0.5 ? "heart" : null);
    });

    const quickAddBtn = document.getElementById("quickAddPhotoBtn");
    if (quickAddBtn) {
      quickAddBtn.addEventListener("click", () => {
        resetPhotoForm();
        openDrawer("panePhotos");
      });
    }

    const lbEditBtn = document.getElementById("lightboxEditBtn");
    if (lbEditBtn) {
      lbEditBtn.addEventListener("click", () => {
        if (!currentLightboxId) return;
        const targetId = currentLightboxId;
        closeLightbox();
        openDrawer("panePhotos");
        startEditPhoto(targetId);
      });
    }

    document.getElementById("cancelEditPhotoBtn").addEventListener("click", () => {
      resetPhotoForm();
      populateDrawerForms();
    });

    document.getElementById("clearPhotoNoteBtn").addEventListener("click", () => {
      document.getElementById("newPhotoDate").value = "";
      document.getElementById("newPhotoLocation").value = "";
      document.getElementById("newPhotoTitle").value = "";
      document.getElementById("newPhotoStory").value = "";
      showToast("Catatan dikosongkan. Klik Simpan Perubahan Foto.");
    });

    document.getElementById("slotUploadInput").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const dataUrl = await compressImageFile(file);
        const mo = MONTHS_2026.find((x) => x.num === pendingUploadMonth) || MONTHS_2026[11];
        state.memories.push({
          id: "mem-" + Date.now(),
          month: mo.num,
          date: "",
          location: "",
          title: "",
          story: "",
          image: dataUrl,
        });
        persistState();
        renderMemories();
        showToast(`Foto bulan ${mo.name} ditambahkan ke galeri.`);
      } catch (err) {
        showToast(err.message || "Gagal memuat foto.");
      }
      e.target.value = "";
    });

    document.getElementById("openSealBtn").addEventListener("click", () => {
      document.getElementById("stationeryWrap").classList.add("is-open");
    });
    document.getElementById("closeSealBtn").addEventListener("click", () => {
      document.getElementById("stationeryWrap").classList.remove("is-open");
    });
    const editLetterBtn = document.getElementById("editLetterShortcutBtn");
    if (editLetterBtn) {
      editLetterBtn.addEventListener("click", () => {
        openDrawer("paneLetter");
      });
    }

    const playPauseBtnEl = document.getElementById("playPauseBtn");
    if (playPauseBtnEl) playPauseBtnEl.addEventListener("click", togglePlayback);
    const nextTrackBtnEl = document.getElementById("nextTrackBtn");
    if (nextTrackBtnEl) nextTrackBtnEl.addEventListener("click", () => {
      const count = getTrackCount();
      if (count === 0) return;
      customAudio.currentTime = 0;
      startPlayback();
    });
    const togglePlaylistBtnEl = document.getElementById("togglePlaylistBtn");
    if (togglePlaylistBtnEl) togglePlaylistBtnEl.addEventListener("click", () => {
      const mp = document.getElementById("musicPlayer");
      if (mp) mp.classList.toggle("is-expanded");
    });

    const volSliderEl = document.getElementById("volumeSlider");
    if (volSliderEl) volSliderEl.addEventListener("input", (e) => {
      volumeLevel = Number(e.target.value) / 100;
      if (masterGain && audioCtx) {
        masterGain.gain.setTargetAtTime(volumeLevel * 0.55, audioCtx.currentTime, 0.05);
      }
      customAudio.volume = volumeLevel;
    });

    const musicProgEl = document.getElementById("musicProgressTrack");
    if (musicProgEl) musicProgEl.addEventListener("click", (e) => {
      if (!state.customAudioDataUrl) return;
      const customDur = getCustomAudioDuration();
      if (customDur <= 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      customAudio.currentTime = ratio * customDur;
      updateMusicUI();
    });

    function handleCustomAudioMeta() {
      if (isFinite(customAudio.duration) && customAudio.duration > 0) {
        if (Math.abs((state.customAudioDuration || 0) - customAudio.duration) > 0.25) {
          state.customAudioDuration = customAudio.duration;
          persistState();
          renderTrackList();
        }
      }
      updateMusicUI();
    }
    customAudio.addEventListener("loadedmetadata", handleCustomAudioMeta);
    customAudio.addEventListener("durationchange", handleCustomAudioMeta);
    customAudio.addEventListener("timeupdate", updateMusicUI);
    customAudio.addEventListener("ended", () => {
      if (isPlaying && state.customAudioDataUrl) {
        customAudio.currentTime = 0;
        customAudio.play().catch(() => {});
      }
    });

    const customAudioInputEl = document.getElementById("customAudioInput");
    if (customAudioInputEl) customAudioInputEl.addEventListener("change", (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.customAudioName = file.name.replace(/\.[^.]+$/, "");
        state.customAudioDuration = 0;
        state.customAudioDataUrl = reader.result;
        persistState();
        syncCustomAudioSource();
        selectTrack(SYNTH_TRACKS.length, true);
        showToast("Lagu pilihan berhasil dimuat.");
      };
      reader.readAsDataURL(file);
      e.target.value = "";
    });

    document.getElementById("lightboxCloseBtn").addEventListener("click", closeLightbox);
    document.getElementById("photoLightbox").addEventListener("click", (e) => {
      if (e.target.id === "photoLightbox") closeLightbox();
    });
    const lbPrevBtn = document.getElementById("lightboxPrevBtn");
    if (lbPrevBtn) {
      lbPrevBtn.addEventListener("click", () => {
        const sorted = getSortedMemories();
        if (!sorted.length) return;
        const curIdx = sorted.findIndex((m) => m.id === currentLightboxId);
        const prevIdx = (curIdx - 1 + sorted.length) % sorted.length;
        openLightbox(sorted[prevIdx].id);
      });
    }
    const lbNextBtn = document.getElementById("lightboxNextBtn");
    if (lbNextBtn) {
      lbNextBtn.addEventListener("click", () => {
        const sorted = getSortedMemories();
        if (!sorted.length) return;
        const curIdx = sorted.findIndex((m) => m.id === currentLightboxId);
        const nextIdx = (curIdx + 1) % sorted.length;
        openLightbox(sorted[nextIdx].id);
      });
    }

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        closeLightbox();
        closeDrawer();
      }
    });

    const openCustBtn = document.getElementById("openCustomizeBtn");
    if (openCustBtn) openCustBtn.addEventListener("click", () => openDrawer("paneProfile"));
    const footerCustBtn = document.getElementById("footerCustomizeBtn");
    if (footerCustBtn) footerCustBtn.addEventListener("click", () => openDrawer("paneProfile"));
    document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
    document.getElementById("customizeDrawer").addEventListener("click", (e) => {
      if (e.target.id === "customizeDrawer") closeDrawer();
    });

    document.querySelectorAll(".drawer-tab").forEach((tab) => {
      tab.addEventListener("click", () => activateDrawerTab(tab.getAttribute("data-pane")));
    });

    document.getElementById("saveProfileBtn").addEventListener("click", () => {
      state.senderName = document.getElementById("inputSenderName").value.trim() || "TAJU";
      state.partnerName = document.getElementById("inputPartnerName").value.trim() || "BYCU";
      state.heroSubtitle = document.getElementById("inputSubtitle").value.trim() || DEFAULT_STATE.heroSubtitle;
      state.targetDate = document.getElementById("inputTargetDate").value || "2027-01-01T00:00";
      persistState();
      renderProfileAndTexts();
      updateCountdown();
      showToast("Profil dan waktu hitung mundur diperbarui.");
    });

    function toggleMidnightPreview() {
      state.simulateMidnight = !state.simulateMidnight;
      persistState();
      updateCountdown(false);
      if (!state.simulateMidnight) {
        showToast("Kembali ke hitung mundur waktu nyata.");
      }
    }

    document.getElementById("previewMidnightBtn").addEventListener("click", toggleMidnightPreview);
    const heroPreviewBtn = document.getElementById("heroPreviewMidnightBtn");
    if (heroPreviewBtn) {
      heroPreviewBtn.addEventListener("click", toggleMidnightPreview);
    }

    document.getElementById("addNewPhotoSubmitBtn").addEventListener("click", async () => {
      const fileEl = document.getElementById("newPhotoFile");
      const file = fileEl.files && fileEl.files[0];
      const monthNum = Number(document.getElementById("newPhotoMonth").value) || 12;
      const mo = MONTHS_2026.find((x) => x.num === monthNum) || MONTHS_2026[11];
      const dateVal = document.getElementById("newPhotoDate").value.trim();
      const locationVal = document.getElementById("newPhotoLocation").value.trim();
      const titleVal = document.getElementById("newPhotoTitle").value.trim();
      const storyVal = document.getElementById("newPhotoStory").value.trim();

      if (editingPhotoId) {
        try {
          let nextImage = null;
          if (file) nextImage = await compressImageFile(file);
          state.memories = state.memories.map((m) => {
            if (m.id !== editingPhotoId) return m;
            return {
              ...m,
              month: monthNum,
              date: dateVal,
              location: locationVal,
              title: titleVal,
              story: storyVal,
              image: nextImage || m.image,
            };
          });
          resetPhotoForm();
          persistState();
          renderMemories();
          populateDrawerForms();
          showToast("Perubahan foto dan catatan disimpan.");
        } catch (err) {
          showToast(err.message || "Gagal memperbarui foto.");
        }
        return;
      }

      if (!file) {
        showToast("Pilih file foto terlebih dahulu.");
        return;
      }
      try {
        const dataUrl = await compressImageFile(file);
        state.memories.push({
          id: "mem-" + Date.now(),
          month: monthNum,
          date: dateVal,
          location: locationVal,
          title: titleVal,
          story: storyVal,
          image: dataUrl,
        });
        resetPhotoForm();
        persistState();
        renderMemories();
        populateDrawerForms();
        showToast(`Foto bulan ${mo.name} 2026 berhasil ditambahkan.`);
      } catch (err) {
        showToast(err.message || "Gagal menambahkan foto.");
      }
    });

    document.getElementById("saveLetterBtn").addEventListener("click", () => {
      state.letterBody = document.getElementById("inputLetterBody").value.trim() || DEFAULT_STATE.letterBody;
      persistState();
      renderProfileAndTexts();
      showToast("Surat berhasil disimpan.");
    });

    document.getElementById("drawerExportHtmlBtn").addEventListener("click", exportStandaloneHtml);
    const footerExpBtn = document.getElementById("footerExportBtn");
    if (footerExpBtn) footerExpBtn.addEventListener("click", exportStandaloneHtml);

    document.getElementById("resetAllDataBtn").addEventListener("click", () => {
      state = cloneDeep(DEFAULT_STATE);
      idbClearState();
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (_) {}
      renderProfileAndTexts();
      renderMemories();
      updateCountdown();
      populateDrawerForms();
      showToast("Data dikembalikan ke contoh awal.");
    });
  }

  async function hydrateFromStorage() {
    if (window.__PREBAKED_STATE__) return;
    const idbState = await idbGetState();
    if (idbState) {
      state = normalizeState(idbState);
      if (state.customAudioDataUrl) {
        currentTrackIndex = SYNTH_TRACKS.length;
        syncCustomAudioSource();
      }
      renderProfileAndTexts();
      renderMemories();
      renderTrackList();
      updateMusicUI();
      updateCountdown(false);
    } else if (localStorage.getItem(STORAGE_KEY)) {
      // Automatically migrate existing localStorage photos/audio into IndexedDB
      idbSetState(cloneDeep(state)).catch(() => {});
    }
  }

  function boot() {
    window.scrollTo(0, 0);
    if (state.customAudioDataUrl) {
      currentTrackIndex = SYNTH_TRACKS.length;
      syncCustomAudioSource();
    }
    renderProfileAndTexts();
    renderMemories();
    renderTrackList();
    updateMusicUI();
    hydrateFromStorage();

    resizeSky();
    resizeCelebration();
    initEmbers();
    animateSky();
    animateCelebration();

    updateCountdown(true);
    setInterval(() => updateCountdown(false), 1000);

    window.addEventListener("resize", () => {
      resizeSky();
      resizeCelebration();
      initEmbers();
    });

    startVisualizer();
    bindEvents();
  }

  boot();
})();