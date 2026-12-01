import Lenis from "https://esm.sh/lenis@1.1.18";
import gsap from "https://esm.sh/gsap@3.12.5";
import { ScrollTrigger } from "https://esm.sh/gsap@3.12.5/ScrollTrigger";
import { CONFIG } from "./config.js";

gsap.registerPlugin(ScrollTrigger);

export function initHeroSlideshow() {
  const container = document.getElementById("heroSlideshow");
  if (!container) return;
  const slides = CONFIG.assets?.heroSlides || [];
  if (!slides.length) return;
  container.innerHTML = slides.map((src, i) => `<div class="hero-slide ${i === 0 ? "is-active" : ""}" style="background-image:url('${src}')"></div>`).join("");
  const slideEls = [...container.querySelectorAll(".hero-slide")];
  if (slideEls.length < 2) return;
  let current = 0;
  window.setInterval(() => {
    if (document.hidden) return;
    slideEls[current].classList.remove("is-active");
    current = (current + 1) % slideEls.length;
    slideEls[current].classList.add("is-active");
  }, CONFIG.heroSlideshowIntervalMs || 5000);
}

export function initPartnerMarquee() {
  const track = document.getElementById("partnerMarqueeTrack");
  if (!track) return;
  const partners = CONFIG.assets?.partners || [];
  if (!partners.length) return;
  const render = item => `<div class="partner-pill-item" title="${item.name}"><img src="${item.image}" alt="${item.name}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='grid'"><div class="partner-pill-fallback" style="display:none">${item.name}</div></div>`;
  const html = partners.map(render).join("");
  track.innerHTML = html + html;
  const restartTicker = () => {
    track.style.animation = "none";
    void track.offsetHeight;
    track.style.animation = "";
  };
  window.addEventListener("pageshow", restartTicker);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) restartTicker();
  });
}

export function initBurgerMenu() {
  const burger = document.getElementById("navBurger");
  const navLinks = document.getElementById("navLinks");
  if (!burger || !navLinks) return;
  const close = () => {
    burger.classList.remove("is-open");
    navLinks.classList.remove("is-open");
    burger.setAttribute("aria-expanded", "false");
  };
  burger.addEventListener("click", e => {
    e.stopPropagation();
    const open = navLinks.classList.toggle("is-open");
    burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
  });
  navLinks.querySelectorAll("a").forEach(a => a.addEventListener("click", close));
  document.addEventListener("click", e => { if (!e.target.closest(".glass-nav")) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });
}

export function initScrollAndMotion() {
  // A fresh page load or refresh always starts at the Home section.
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
  window.scrollTo(0, 0);

  const navAnchors = [...document.querySelectorAll('.nav-links a[href^="#"]')];
  const sections = navAnchors.map(link => {
    const id = link.getAttribute("href");
    return { id, el: document.querySelector(id) };
  }).filter(item => item.el);
  const setActive = id => navAnchors.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === id));

  const lenis = new Lenis({ duration: 1.1, smoothWheel: true, smoothTouch: false,
    easing: t => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
  window.__deltavistaLenis = lenis;
  window.addEventListener("pageshow", () => {
    if (window.location.hash) history.replaceState(null, "", window.location.pathname + window.location.search);
    lenis.scrollTo(0, { immediate: true });
    setActive("#beranda");
  }, { once: true });
  lenis.on("scroll", () => { ScrollTrigger.update(); updateActive(); });
  gsap.ticker.add(time => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  let manualTarget = null;
  let manualUntil = 0;
  const updateActive = () => {
    if (manualTarget && Date.now() < manualUntil) { setActive(manualTarget); return; }
    manualTarget = null;
    const line = Math.min(window.innerHeight * .38, 260);
    let current = sections[0]?.id || "#beranda";
    for (const section of sections) {
      if (section.el.getBoundingClientRect().top <= line) current = section.id;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 8) current = sections.at(-1)?.id || current;
    setActive(current);
  };
  navAnchors.forEach(link => link.addEventListener("click", e => {
    const id = link.getAttribute("href");
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    manualTarget = id;
    manualUntil = Date.now() + 1600;
    setActive(id);
    lenis.scrollTo(target, { offset: -88, duration: 1.05, onComplete: () => { manualUntil = Date.now() + 250; updateActive(); } });
    history.replaceState(null, "", id);
  }));
  window.addEventListener("scroll", updateActive, { passive: true });
  window.addEventListener("resize", updateActive);
  updateActive();

  document.querySelectorAll(".reveal-title").forEach(el => {
    if (el.dataset.wordSplitDone) return;
    el.dataset.wordSplitDone = "1";
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words.map(word => `<span class="word-clip"><span class="word-item">${word}</span></span>`).join(" ");
    gsap.from(el.querySelectorAll(".word-item"), { yPercent: 105, opacity: 0, duration: .6, stagger: .05, ease: "power3.out", clearProps: "transform", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  });
  document.querySelectorAll(".stagger-group").forEach(group => {
    // Kartu 5 pilar memiliki animasi carousel sendiri.
    // Jangan ikut animasi GSAP stagger agar tidak tertinggal dalam opacity: 0
    // pada sebagian perangkat mobile / saat ScrollTrigger belum refresh.
    if (group.id === "servicesDeck") return;

    const cards = group.querySelectorAll(".stagger-card");
    if (cards.length) {
      gsap.from(cards, {
        y: 22,
        opacity: 0,
        duration: .55,
        stagger: .08,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: group,
          start: "top 88%",
          once: true
        }
      });
    }
  });
  document.querySelectorAll(".count-up").forEach(el => {
    const target = parseFloat(el.dataset.target || "0"), prefix = el.dataset.prefix || "", suffix = el.dataset.suffix || "", decimals = parseInt(el.dataset.decimals || "0", 10), counter = { val: 0 };
    gsap.to(counter, { val: target, duration: 2.4, ease: "power1.out", scrollTrigger: { trigger: el, start: "top 90%", once: true }, onUpdate: () => { const value = decimals ? counter.val.toFixed(decimals) : Math.round(counter.val).toLocaleString("id-ID"); el.textContent = `${prefix}${value}${suffix}`; } });
  });
}


export function initServiceCarousel() {
  const deck = document.getElementById("servicesDeck");
  if (!deck) return;

  const cards = [...deck.querySelectorAll(".service-gloss-card")];
  if (!cards.length) return;

  const setActiveCard = () => {
    if (window.innerWidth > 760) {
      cards.forEach(card => {
        card.classList.remove("is-active");
        card.style.zIndex = "";
      });
      return;
    }

    const deckRect = deck.getBoundingClientRect();
    const center = deckRect.left + deckRect.width / 2;
    let active = null;
    let minDistance = Infinity;

    cards.forEach(card => {
      const rect = card.getBoundingClientRect();
      const distance = Math.abs((rect.left + rect.width / 2) - center);
      if (distance < minDistance) {
        minDistance = distance;
        active = card;
      }
    });

    cards.forEach((card, index) => {
      const isActive = card === active;
      card.classList.toggle("is-active", isActive);
      card.style.zIndex = isActive ? "20" : String(10 - Math.abs(cards.indexOf(card) - cards.indexOf(active || card)));
    });
  };

  let ticking = false;
  const scheduleUpdate = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      setActiveCard();
      ticking = false;
    });
  };

  deck.addEventListener("scroll", scheduleUpdate, { passive: true });
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  window.addEventListener("pageshow", scheduleUpdate);
  requestAnimationFrame(() => requestAnimationFrame(setActiveCard));
}
export function initInteractiveMap() {
  const iframe = document.getElementById("googleMapIframe"), list = document.getElementById("locationCardsList");
  if (!iframe || !list) return;
  const locations = CONFIG.locations || [];
  if (!locations.length) return;
  const select = index => {
    const loc = locations[index]; if (!loc) return;
    if (loc.embedUrl) iframe.src = loc.embedUrl;
    list.querySelectorAll(".loc-card").forEach((card, i) => { card.classList.toggle("is-selected", i === index); card.setAttribute("aria-pressed", String(i === index)); });
  };
  list.innerHTML = locations.map((loc, i) => `<div class="loc-card ${i === 0 ? "is-selected" : ""}" data-loc-idx="${i}" role="button" tabindex="0" aria-pressed="${i === 0}"><h4>${loc.name}</h4><p>${loc.address}</p>${loc.mapsUrl ? `<a class="loc-link" href="${loc.mapsUrl}" target="_blank" rel="noopener noreferrer">Open in Google Maps ↗</a>` : `<span class="loc-link loc-link-disabled">Location details coming soon</span>`}</div>`).join("");
  list.querySelectorAll(".loc-card").forEach(card => {
    const activate = e => { if (e.target.closest("a")) return; select(Number(card.dataset.locIdx)); };
    card.addEventListener("click", activate);
    card.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); activate(e); } });
  });
  select(0);
}

export function initFindUs() {
  const row = document.getElementById("findUsRow");
  if (!row) return;

  const icons = {
    Instagram: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle class="icon-fill" cx="17.5" cy="6.7" r="1.1"/></svg>`,
    LinkedIn: `<svg viewBox="0 0 24 24" aria-hidden="true"><path class="icon-fill" d="M5.2 8.8H2.4V21h2.8V8.8ZM3.8 7.1a1.7 1.7 0 1 0 0-3.4 1.7 1.7 0 0 0 0 3.4ZM21.6 13.9c0-3.7-2-5.4-4.7-5.4-2.2 0-3.2 1.2-3.7 2V8.8h-2.8V21h2.8v-6c0-1.6.3-3.2 2.3-3.2s2 1.9 2 3.3V21h2.8l1.3-7.1Z"/></svg>`,
    WhatsApp: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 11.7a8.2 8.2 0 0 1-12.1 7.2L3 20l1.2-4.9a8.2 8.2 0 1 1 16-3.4Z"/><path d="M8.2 7.8c.2-.5.5-.5.8-.5h.5c.2 0 .4.1.5.4l.8 1.8c.1.3.1.5-.1.7l-.6.7c-.2.2-.2.4 0 .7.5.9 1.3 1.7 2.3 2.2.3.2.5.2.7-.1l.8-.9c.2-.2.4-.3.7-.2l1.7.8c.3.1.4.3.4.5 0 .3-.2 1.3-.8 1.8-.5.5-1.3.7-2 .5-1-.2-2.3-.8-3.7-2.1-1.5-1.4-2.4-3.1-2.6-4.1-.2-.9.1-1.7.6-2.2Z"/></svg>`,
    Email: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/></svg>`
  };

  row.innerHTML = (CONFIG.findUs || []).map(item => {
    const key = item.label.toLowerCase().includes("instagram") ? "Instagram"
      : item.label.toLowerCase().includes("linkedin") ? "LinkedIn"
      : item.label.toLowerCase().includes("whatsapp") ? "WhatsApp" : "Email";
    const icon = icons[key];
    const external = item.url.startsWith("mailto:") ? "" : 'target="_blank" rel="noopener noreferrer"';
    return `<a class="findus-chip-card" href="${item.url}" ${external} aria-label="${item.label}: ${item.handle}">
      <span class="findus-icon">${icon}</span>
      <span class="findus-chip-info"><strong>${item.label}</strong><span>${item.handle}</span></span>
      <span class="findus-arrow" aria-hidden="true">↗</span>
    </a>`;
  }).join("");
}