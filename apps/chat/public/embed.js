/**
 * PARS FORTUNA — Embeddable Web Chat Widget Loader
 * Version: 1.1.0
 * Zero-dependency, lightweight script for embedding live conversational RAG assistants.
 *
 * Usage:
 * <script
 *   src="http://localhost:5175/embed.js"
 *   data-chatbot-id="YOUR_CHATBOT_ID"
 *   data-tenant-id="YOUR_TENANT_ID"
 *   data-api-key="YOUR_API_KEY"
 *   data-position="bottom-right"
 *   data-theme="dark"
 *   data-primary-color="#ccff00"
 *   data-greeting="Hi! How can I help you today?"
 *   defer>
 * </script>
 */

(function () {
  "use strict";

  // Prevent multiple initializations
  if (window.__FORTUNA_EMBED_INITIALIZED__) return;
  window.__FORTUNA_EMBED_INITIALIZED__ = true;

  // 1. Identify script tag and parse data-* attributes
  var script =
    document.currentScript ||
    document.querySelector("script[data-chatbot-id]") ||
    (function () {
      var scripts = document.getElementsByTagName("script");
      for (var i = 0; i < scripts.length; i++) {
        if (scripts[i].src && scripts[i].src.indexOf("embed.js") !== -1) {
          return scripts[i];
        }
      }
      return null;
    })();

  if (!script) {
    console.error("[Fortuna] embed.js could not locate its own script element.");
    return;
  }

  var chatbotId = script.getAttribute("data-chatbot-id") || "";
  var tenantId = script.getAttribute("data-tenant-id") || "";
  var apiKey = script.getAttribute("data-api-key") || "";
  var apiUrl = script.getAttribute("data-api-url") || "";
  var position = script.getAttribute("data-position") || "bottom-right"; // 'bottom-right' or 'bottom-left'
  var theme = script.getAttribute("data-theme") || "dark";
  var primaryColor = script.getAttribute("data-primary-color") || "#ccff00";
  var title = script.getAttribute("data-title") || "Chat with AI Assistant";
  var greeting = script.getAttribute("data-greeting") || "";
  var autoOpen = script.getAttribute("data-auto-open") === "true";
  var autoOpenDelay = parseInt(script.getAttribute("data-auto-open-delay") || "3", 10);

  // Determine chat web application origin
  var scriptSrc = script.src || "";
  var defaultChatUrl = "http://localhost:5175";
  if (scriptSrc.indexOf("://") !== -1) {
    var urlObj = new URL(scriptSrc);
    defaultChatUrl = urlObj.origin;
  }
  var chatUrl = script.getAttribute("data-chat-url") || defaultChatUrl;

  // Build iframe destination URL
  var queryParams = [
    "embed=true",
    "bot=" + encodeURIComponent(chatbotId),
    "theme=" + encodeURIComponent(theme),
    "color=" + encodeURIComponent(primaryColor),
  ];
  if (tenantId) queryParams.push("tenant=" + encodeURIComponent(tenantId));
  if (apiKey) queryParams.push("key=" + encodeURIComponent(apiKey));
  if (apiUrl) queryParams.push("api=" + encodeURIComponent(apiUrl));

  var iframeUrl = chatUrl + "/?" + queryParams.join("&");

  // Helper for hex opacity
  var accentGlow = primaryColor.startsWith("#") ? primaryColor + "40" : "rgba(204, 255, 0, 0.25)";

  // 2. Inject Widget Styles
  var styleId = "fortuna-embed-styles";
  if (!document.getElementById(styleId)) {
    var style = document.createElement("style");
    style.id = styleId;
    style.textContent = `
      .fortuna-widget-launcher {
        position: fixed;
        bottom: 24px;
        ${position === "bottom-left" ? "left: 24px;" : "right: 24px;"}
        z-index: 999990;
        width: 58px;
        height: 58px;
        border-radius: 50%;
        background-color: #090a0f;
        border: 1px solid rgba(255, 255, 255, 0.15);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5), 0 0 16px ${accentGlow};
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.25s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.25s ease;
        user-select: none;
        outline: none;
        padding: 0;
      }
      .fortuna-widget-launcher:hover {
        transform: scale(1.06);
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.6), 0 0 24px ${accentGlow};
        border-color: ${primaryColor};
      }
      .fortuna-widget-launcher:active {
        transform: scale(0.96);
      }
      .fortuna-widget-badge {
        position: absolute;
        top: 2px;
        right: 2px;
        width: 12px;
        height: 12px;
        border-radius: 50%;
        background: ${primaryColor};
        border: 2px solid #090a0f;
        box-shadow: 0 0 8px ${accentGlow};
      }
      .fortuna-widget-icon {
        width: 26px;
        height: 26px;
        fill: none;
        stroke: ${primaryColor};
        stroke-width: 2;
        stroke-linecap: round;
        stroke-linejoin: round;
        transition: opacity 0.2s ease, transform 0.2s ease;
      }
      .fortuna-widget-icon-close {
        display: none;
        stroke: #ffffff;
      }
      .fortuna-widget-open .fortuna-widget-icon-chat {
        display: none;
      }
      .fortuna-widget-open .fortuna-widget-icon-close {
        display: block;
      }
      .fortuna-widget-greeting {
        position: fixed;
        bottom: 92px;
        ${position === "bottom-left" ? "left: 24px;" : "right: 24px;"}
        z-index: 999989;
        max-width: 280px;
        padding: 10px 14px 10px 14px;
        background: #090a0f;
        border: 1px solid rgba(255, 255, 255, 0.15);
        border-radius: 14px;
        box-shadow: 0 10px 30px rgba(0, 0, 0, 0.5), 0 0 14px ${accentGlow};
        color: #f4f4f5;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px;
        line-height: 1.4;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        animation: fortunaFadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1);
        transition: transform 0.2s ease, opacity 0.2s ease;
      }
      .fortuna-widget-greeting:hover {
        transform: translateY(-2px);
      }
      .fortuna-greeting-close {
        background: transparent;
        border: none;
        color: #71717a;
        font-size: 16px;
        cursor: pointer;
        padding: 0;
        line-height: 1;
      }
      .fortuna-greeting-close:hover {
        color: #ffffff;
      }
      .fortuna-widget-container {
        position: fixed;
        bottom: 96px;
        ${position === "bottom-left" ? "left: 24px;" : "right: 24px;"}
        z-index: 999991;
        width: 420px;
        height: 640px;
        max-width: calc(100vw - 32px);
        max-height: calc(100vh - 120px);
        border-radius: 18px;
        overflow: hidden;
        border: 1px solid rgba(255, 255, 255, 0.12);
        box-shadow: 0 20px 48px rgba(0, 0, 0, 0.7), 0 0 20px rgba(0, 0, 0, 0.4);
        background: #090a0f;
        opacity: 0;
        transform: translateY(14px) scale(0.97);
        pointer-events: none;
        transition: opacity 0.25s cubic-bezier(0.16, 1, 0.3, 1), transform 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      }
      .fortuna-widget-container.fortuna-open {
        opacity: 1;
        transform: translateY(0) scale(1);
        pointer-events: auto;
      }
      .fortuna-widget-iframe {
        width: 100%;
        height: 100%;
        border: none;
        display: block;
        background: transparent;
      }
      @keyframes fortunaFadeIn {
        from { opacity: 0; transform: translateY(8px); }
        to { opacity: 1; transform: translateY(0); }
      }
      @media (max-width: 480px) {
        .fortuna-widget-container {
          top: 0 !important;
          left: 0 !important;
          right: 0 !important;
          bottom: 0 !important;
          width: 100vw !important;
          height: 100vh !important;
          max-width: 100vw !important;
          max-height: 100vh !important;
          border-radius: 0 !important;
          border: none !important;
        }
      }
    `;
    document.head.appendChild(style);
  }

  // 3. Create DOM Elements (Launcher, Iframe Container, Optional Greeting)
  var launcher = document.createElement("button");
  launcher.className = "fortuna-widget-launcher";
  launcher.setAttribute("aria-label", title);
  launcher.setAttribute("title", title);

  launcher.innerHTML = `
    <span class="fortuna-widget-badge"></span>
    <svg class="fortuna-widget-icon fortuna-widget-icon-chat" viewBox="0 0 24 24">
      <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
    </svg>
    <svg class="fortuna-widget-icon fortuna-widget-icon-close" viewBox="0 0 24 24">
      <line x1="18" y1="6" x2="6" y2="18"></line>
      <line x1="6" y1="6" x2="18" y2="18"></line>
    </svg>
  `;

  var container = document.createElement("div");
  container.className = "fortuna-widget-container";

  var iframe = document.createElement("iframe");
  iframe.className = "fortuna-widget-iframe";
  iframe.setAttribute("allow", "clipboard-read; clipboard-write");
  iframe.src = iframeUrl;

  container.appendChild(iframe);
  document.body.appendChild(container);
  document.body.appendChild(launcher);

  // Optional Greeting Teaser Bubble
  var greetingEl = null;
  if (greeting) {
    greetingEl = document.createElement("div");
    greetingEl.className = "fortuna-widget-greeting";
    greetingEl.innerHTML = `
      <span>${greeting}</span>
      <button class="fortuna-greeting-close" aria-label="Dismiss">&times;</button>
    `;
    greetingEl.addEventListener("click", function (e) {
      if (e.target && e.target.classList.contains("fortuna-greeting-close")) {
        e.stopPropagation();
        greetingEl.style.display = "none";
      } else {
        setOpen(true);
      }
    });
    document.body.appendChild(greetingEl);
  }

  // 4. Toggle Interaction State
  var isOpen = false;

  function setOpen(open) {
    isOpen = open;
    if (isOpen) {
      container.classList.add("fortuna-open");
      launcher.classList.add("fortuna-widget-open");
      if (greetingEl) greetingEl.style.display = "none";
    } else {
      container.classList.remove("fortuna-open");
      launcher.classList.remove("fortuna-widget-open");
    }
  }

  launcher.addEventListener("click", function () {
    setOpen(!isOpen);
  });

  // Listen for postMessage events from the embedded chat window
  window.addEventListener("message", function (event) {
    if (!event.data || typeof event.data !== "object") return;
    if (event.data.type === "fortuna:close") {
      setOpen(false);
    } else if (event.data.type === "fortuna:open") {
      setOpen(true);
    } else if (event.data.type === "fortuna:toggle") {
      setOpen(!isOpen);
    }
  });

  // Auto-open option
  if (autoOpen) {
    setTimeout(function () {
      if (!isOpen) setOpen(true);
    }, Math.max(1, autoOpenDelay) * 1000);
  }

  // 5. Expose public JS API on window
  window.FortunaChat = {
    open: function () {
      setOpen(true);
    },
    close: function () {
      setOpen(false);
    },
    toggle: function () {
      setOpen(!isOpen);
    },
    isOpen: function () {
      return isOpen;
    },
  };

  console.info("[Fortuna] Chatbot widget v1.1.0 initialized successfully.");
})();
