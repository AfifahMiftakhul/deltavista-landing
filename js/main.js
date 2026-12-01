
import {
  initHeroSlideshow,
  initPartnerMarquee,
  initServiceCarousel,
  initBurgerMenu,
  initScrollAndMotion,
  initInteractiveMap,
  initFindUs
} from "./motion.js";
import { initAiChat } from "./chat-ai.js";

document.addEventListener("DOMContentLoaded", () => {
  initHeroSlideshow();
  initPartnerMarquee();
  initServiceCarousel();
  initBurgerMenu();
  initScrollAndMotion();
  initInteractiveMap();
  initFindUs();
  initAiChat();

  // Animasi tagline: muncul kata demi kata
  const tagline = document.querySelector(".hero-tagline");

  if (tagline) {
    const words = tagline.textContent.trim().split(/\s+/);
    tagline.textContent = "";

    words.forEach((word, index) => {
      const span = document.createElement("span");
      span.className = "word";
      span.textContent = word;
      span.style.animationDelay = `${index * 0.18}s`;

      tagline.appendChild(span);

      if (index < words.length - 1) {
        tagline.appendChild(document.createTextNode(" "));
      }
    });
  }
});
