const API_URL = "/api/chat";
const MAX_HISTORY = 12;

export function initAiChat() {
  const mascot = document.getElementById("draggableMascot");
  const panel = document.getElementById("geminiAiPanel");
  const closeBtn = document.getElementById("closeAiPanel");
  const clearBtn = document.getElementById("clearAiChat");
  const form = document.getElementById("aiChatForm");
  const input = document.getElementById("aiChatInput");
  const messagesEl = document.getElementById("aiChatMessages");
  const sendBtn = document.getElementById("aiChatSend");
  const suggestions = document.getElementById("aiChatSuggestions");

  if (!mascot || !panel || !form || !input || !messagesEl || !sendBtn) return;

  let history = [];
  let isSending = false;
  let pointerStart = null;
  let dragged = false;
  let offsetX = 0;
  let offsetY = 0;

  const setOpen = (open) => {
    panel.classList.toggle("is-open", open);
    panel.setAttribute("aria-hidden", String(!open));
    mascot.setAttribute("aria-expanded", String(open));
    if (open && window.matchMedia("(min-width: 601px)").matches) {
      window.setTimeout(() => input.focus(), 180);
    }
  };

  mascot.addEventListener("click", () => {
    if (dragged) {
      dragged = false;
      return;
    }
    setOpen(!panel.classList.contains("is-open"));
  });
  closeBtn?.addEventListener("click", () => setOpen(false));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setOpen(false);
  });

  // Mascot dapat digeser dengan mouse maupun sentuhan, tetapi klik biasa tetap membuka chat.
  mascot.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    const rect = mascot.getBoundingClientRect();
    pointerStart = { x: event.clientX, y: event.clientY, left: rect.left, top: rect.top };
    dragged = false;
    mascot.setPointerCapture?.(event.pointerId);
  });

  mascot.addEventListener("pointermove", (event) => {
    if (!pointerStart) return;
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (!dragged && Math.hypot(dx, dy) > 8) dragged = true;
    if (!dragged) return;

    const width = mascot.offsetWidth;
    const height = mascot.offsetHeight;
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, pointerStart.left + dx));
    const top = Math.max(8, Math.min(window.innerHeight - height - 8, pointerStart.top + dy));
    mascot.style.left = `${left}px`;
    mascot.style.top = `${top}px`;
    mascot.style.right = "auto";
    mascot.style.bottom = "auto";
  });

  const endDrag = () => {
    if (pointerStart && dragged) {
      // Abaikan click sintetis yang mengikuti gerakan drag.
      window.setTimeout(() => { dragged = false; }, 0);
    }
    pointerStart = null;
  };
  mascot.addEventListener("pointerup", endDrag);
  mascot.addEventListener("pointercancel", endDrag);

  const scrollToBottom = () => {
    // Wait for layout so the flex scroll area has its final height on mobile Safari.
    requestAnimationFrame(() => {
      messagesEl.scrollTop = messagesEl.scrollHeight;
    });
  };

  const addMessage = (role, text, extraClass = "") => {
    const wrapper = document.createElement("div");
    wrapper.className = `ai-message ${role === "user" ? "ai-message-user" : "ai-message-bot"} ${extraClass}`.trim();
    const bubble = document.createElement("div");
    bubble.className = "ai-message-bubble";
    bubble.textContent = text;
    wrapper.appendChild(bubble);
    const time = document.createElement("span");
    time.className = "ai-message-time";
    time.textContent = role === "user" ? "Anda" : "Deltavista AI";
    wrapper.appendChild(time);
    messagesEl.appendChild(wrapper);
    scrollToBottom();
    return wrapper;
  };

  const setLoading = (loading) => {
    isSending = loading;
    sendBtn.disabled = loading;
    input.disabled = loading;
    form.classList.toggle("is-loading", loading);
  };

  const sendMessage = async (rawText) => {
    const message = rawText.trim();
    if (!message || isSending) return;

    addMessage("user", message);
    history.push({ role: "user", text: message });
    history = history.slice(-MAX_HISTORY);
    input.value = "";
    input.style.height = "auto";
    if (suggestions) suggestions.hidden = true;

    const typing = addMessage("model", "Deltavista AI sedang menyiapkan jawaban...", "ai-message-typing");
    setLoading(true);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, history: history.slice(0, -1) })
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Maaf, pesan belum dapat diproses. Silakan coba lagi.");

      typing.remove();
      const answer = typeof data.reply === "string" && data.reply.trim()
        ? data.reply.trim()
        : "Maaf, saya belum mendapatkan jawaban. Silakan coba lagi.";
      addMessage("model", answer);
      history.push({ role: "model", text: answer });
      history = history.slice(-MAX_HISTORY);
    } catch (error) {
      typing.remove();
      addMessage("model", error.message || "Terjadi kendala koneksi. Silakan coba beberapa saat lagi.", "ai-message-error");
      // Hapus pesan user terakhir dari konteks agar percobaan ulang tidak menggandakan pesan.
      history.pop();
    } finally {
      setLoading(false);
      input.focus();
    }
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    sendMessage(input.value);
  });

  input.addEventListener("input", () => {
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, 112)}px`;
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      form.requestSubmit();
    }
  });

  suggestions?.querySelectorAll("button[data-prompt]").forEach((button) => {
    button.addEventListener("click", () => sendMessage(button.dataset.prompt || ""));
  });

  clearBtn?.addEventListener("click", () => {
    if (isSending) return;
    history = [];
    messagesEl.innerHTML = "";
    addMessage("model", "Percakapan baru dimulai. Halo! 👋 Ada yang ingin kamu ketahui tentang PT Deltavista Nusantara?");
    if (suggestions) suggestions.hidden = false;
    input.focus();
  });
}