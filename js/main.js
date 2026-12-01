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
});