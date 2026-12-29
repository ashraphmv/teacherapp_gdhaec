/* Teacher Connect launcher. Settings live in config.js. */
(function () {
  "use strict";
  var APP_VERSION = "2.0.0";
  var cfg = window.TC_CONFIG || {};
  var domain = String(cfg.schoolDomain || "").toLowerCase();
  var KEY = "tc.session", KEY_INSTALL = "tc.installDismissed";
  var $ = function (id) { return document.getElementById(id); };

  var ICONS = {
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.3a6.5 6.5 0 0 1 3.5 5.7"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 4h14v16H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h12"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m4 6.5 1.5 1.5L8 5M4 16.5 5.5 18 8 15M12 7h8M12 17h8"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M8 2v4M16 2v4M3 10h18"/><path d="m9 15 2 2 4-4"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/></svg>',
    sparkle: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3l1.6 4.4L16 9l-4.4 1.6L10 15l-1.6-4.4L4 9l4.4-1.6z"/><path d="M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>'
  };
  /* ---------- storage (never throws) ---------- */
  function load(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function drop(k) { try { localStorage.removeItem(k); } catch (e) {} }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function mod(id) { return (cfg.modules || []).filter(function (m) { return m.id === id; })[0]; }
  function isStandalone() { return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone === true; }

  var toastTimer;
  function toast(msg) { var t = $("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2600); }

  /* ---------- session ---------- */
  function getSession() {
    var s = load(KEY);
    if (!s || !s.until || Date.now() > s.until) return null;
    if (!s.setup && cfg.googleClientId && String(s.domain || "").toLowerCase() !== domain) return null;
    if (s.setup && cfg.googleClientId) return null; // setup-mode sessions end once sign-in is configured
    return s;
  }
  function startSession(user) {
    user.until = Date.now() + (cfg.sessionDays || 30) * 864e5;
    save(KEY, user);
    route();
  }

  function decodeJwt(token) {
    var part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    while (part.length % 4) part += "=";
    var bin = atob(part), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return JSON.parse(new TextDecoder().decode(bytes));
  }

  function onCredential(resp) {
    var err = $("signin-err"); err.hidden = true;
    var p;
    try { p = decodeJwt(resp.credential); } catch (e) { err.textContent = "Sign-in failed. Please try again."; err.hidden = false; return; }
    var email = String(p.email || "").toLowerCase();
    var ok = p.email_verified && String(p.hd || "").toLowerCase() === domain && email.slice(-(domain.length + 1)) === "@" + domain;
    if (!ok) {
      err.textContent = (p.email ? p.email + " is not a school account. " : "") + "Choose your @" + domain + " account.";
      err.hidden = false;
      if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
      return;
    }
    startSession({ name: p.name || email, given: p.given_name || "", email: email, picture: p.picture || "", domain: p.hd });
  }

  var gsiLoaded = false;
  function setupSignin() {
    if (!cfg.googleClientId) {
      $("setup-btn").hidden = false; $("setup-note").hidden = false;
      return;
    }
    if (gsiLoaded) { renderGsi(); return; }
    var s = document.createElement("script");
    s.src = "https://accounts.google.com/gsi/client"; s.async = true; s.defer = true;
    s.onload = function () { gsiLoaded = true; renderGsi(); };
    s.onerror = function () { var e = $("signin-err"); e.textContent = "Can't reach Google sign-in. Check your internet connection and try again."; e.hidden = false; };
    document.head.appendChild(s);
  }
  function renderGsi() {
    google.accounts.id.initialize({
      client_id: cfg.googleClientId,
      callback: onCredential,
      hd: domain,
      auto_select: true,
      itp_support: true,
      ux_mode: "popup"
    });
    var slot = $("gsi-btn"); slot.innerHTML = "";
    google.accounts.id.renderButton(slot, { theme: "outline", size: "large", shape: "pill", text: "continue_with", logo_alignment: "left", width: Math.min(340, Math.max(240, slot.clientWidth || 300)) });
    google.accounts.id.prompt();
  }

  /* ---------- views ---------- */
  var current = null;
  function show(name) {
    closeSheet();
    ["signin", "home", "profile"].forEach(function (v) { $("v-" + v).hidden = v !== name; });
    $("nav").hidden = name === "signin";
    document.querySelectorAll(".nav [data-go]").forEach(function (b) {
      if (b.dataset.go === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    current = name;
    window.scrollTo(0, 0);
  }

  function route() {
    var s = getSession();
    if (!s) { show("signin"); setupSignin(); return; }
    renderUser(s);
    renderHome();
    show("home");
    var params = new URLSearchParams(location.search), target = params.get("open");
    if (target) {
      history.replaceState(null, "", location.pathname);
      var bits = target.split("/");
      openLink(bits[0], bits[1]);
    }
  }

  function initials(name) { return String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase(); }
  function setAvatar(el, s) {
    if (s.picture) { el.style.backgroundImage = "url('" + s.picture.replace(/'/g, "") + "')"; el.textContent = ""; }
    else { el.style.backgroundImage = ""; el.textContent = initials(s.name); }
  }
  function renderUser(s) {
    setAvatar($("head-avatar"), s); setAvatar($("p-avatar"), s);
    $("p-name").textContent = s.name || "";
    $("p-email").textContent = s.setup ? "Setup mode (sign-in not configured)" : s.email;
    $("p-version").textContent = APP_VERSION;
    $("p-support").textContent = cfg.supportText || "";
    var a = $("p-portal"); a.href = cfg.portalUrl || "#"; a.textContent = String(cfg.portalUrl || "").replace(/^https?:\/\//, "");
  }

  function tick() {
    var s = getSession(), d = new Date(), h = d.getHours();
    var first = s && !s.setup ? (s.given || String(s.name || "").split(" ")[0]) : "";
    $("day").textContent = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    $("greet").textContent = (h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening") + (first ? ", " + first : "");
  }

  function renderHome() {
    tick();
    var all = cfg.modules || [];
    $("apps").innerHTML = all.filter(function (m) { return !m.soon; }).map(function (m) {
      return '<div class="app-card"><button type="button" class="app-open" data-open="' + esc(m.id) + '">' +
        '<span class="ic c-' + esc(m.colour) + '">' + (ICONS[m.icon] || "") + '</span>' +
        '<span class="tx"><b>' + esc(m.short || m.name) + '</b><span>' + esc(m.line || m.audience) + '</span></span></button>' +
        '<button type="button" class="app-more" data-sheet="' + esc(m.id) + '" aria-label="More about ' + esc(m.short || m.name) + '">' +
        '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg></button></div>';
    }).join("");
    var soon = all.filter(function (m) { return m.soon; });
    $("soon-sec").hidden = !soon.length;
    $("soon").innerHTML = soon.map(function (m) {
      return '<button type="button" data-sheet="' + esc(m.id) + '">' + esc(m.short || m.name) + "</button>";
    }).join("");
  }

  /* ---------- sheet ---------- */
  var lastFocus = null;
  function reveal(btn, focusEl) {
    lastFocus = btn;
    $("scrim").hidden = false; $("sheet").hidden = false;
    $("page").inert = true; document.body.classList.add("locked");
    $("sheet").scrollTop = 0;
    focusEl.focus({ preventScroll: true });
  }

  function openSheet(id, btn) {
    var m = mod(id); if (!m) return;
    var links = m.soon ? [] : (m.links || []);
    $("sh-name").textContent = m.name;
    $("sh-aud").textContent = m.soon ? "Being built" : (m.audience || "");
    $("sh-desc").textContent = m.description || ""; $("sh-desc").hidden = false;
    $("sh-soon").hidden = !m.soon;
    $("sh-h3").hidden = !links.length;
    $("sh-note").textContent = m.note ? "· " + m.note : "";
    $("sh-links").hidden = !links.length;
    $("sh-links").innerHTML = links.map(function (l) { return '<button type="button" data-open="' + esc(m.id + "/" + l.id) + '">' + esc(l.label) + "</button>"; }).join("");
    $("sh-acts").hidden = true;
    var open = $("sh-open");
    open.hidden = !!m.soon;
    open.textContent = "Open " + (m.short || m.name);
    open.onclick = function () { openLink(m.id); };
    reveal(btn, m.soon ? $("sh-x") : open);
  }

  function openPlus(btn) {
    $("sh-name").textContent = "Quick actions";
    $("sh-aud").textContent = "Go straight to the right app";
    ["sh-desc", "sh-soon", "sh-h3", "sh-links", "sh-open"].forEach(function (k) { $(k).hidden = true; });
    $("sh-acts").hidden = false;
    $("sh-acts").innerHTML = (cfg.quickActions || []).map(function (q) {
      var m = mod(String(q.open).split("/")[0]);
      if (!m || m.soon) return "";
      return '<button type="button" data-open="' + esc(q.open) + '"><span class="ic c-' + esc(m.colour) + '">' + (ICONS[q.icon || m.icon] || "") + "</span><span>" + esc(q.label) + "</span></button>";
    }).join("");
    reveal(btn, $("sh-x"));
  }

  function closeSheet() {
    if ($("sheet").hidden) return;
    $("sheet").hidden = true; $("scrim").hidden = true;
    $("page").inert = false; document.body.classList.remove("locked");
    if (lastFocus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* ---------- opening modules ---------- */
  function goTo(url) {
    if (isStandalone()) window.location.href = url;          // installed app: opens in the in-app browser panel
    else {
      // No "noopener" here: with it, window.open always returns null and the app itself would leave too.
      var w = window.open(url, "_blank");
      if (w) { try { w.opener = null; } catch (e) {} } else window.location.href = url;
    }
  }
  function openLink(modId, linkId) {
    var m = mod(modId);
    if (!m) return;
    if (m.soon) { toast(m.name + " is coming soon."); return; }
    var l = linkId ? (m.links || []).filter(function (x) { return x.id === linkId; })[0] : null;
    var url = m.url;
    if (l && l.url) url = l.url;
    else if (l && m.deepLink && url && !/^PASTE_/.test(url)) url += (url.indexOf("?") < 0 ? "?" : "&") + m.deepLink + "=" + encodeURIComponent(l.id);
    if (!url || /^PASTE_/.test(url)) { toast("The link for " + m.name + " hasn't been set up yet."); return; }
    closeSheet();
    goTo(url);
  }

  /* ---------- install prompt ---------- */
  var deferred = null;
  function maybeShowInstall() {
    if (isStandalone() || load(KEY_INSTALL)) return;
    var ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    if (deferred) {
      $("install-text").textContent = "Install Teacher Connect on this phone for one-tap access.";
      $("install-btn").hidden = false; $("install").hidden = false;
    } else if (ios) {
      $("install-text").innerHTML = "To install: tap <b>Share</b>, then <b>Add to Home Screen</b>.";
      $("install-btn").hidden = true; $("install").hidden = false;
    }
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); deferred = e; maybeShowInstall(); });
  window.addEventListener("appinstalled", function () { $("install").hidden = true; deferred = null; });

  /* ---------- events ---------- */
  document.addEventListener("click", function (e) {
    var t;
    if ((t = e.target.closest("[data-sheet]"))) { openSheet(t.dataset.sheet, t); return; }
    if ((t = e.target.closest("[data-open]"))) { var b = t.dataset.open.split("/"); openLink(b[0], b[1]); return; }
    if ((t = e.target.closest("[data-portal]"))) { goTo(cfg.portalUrl); return; }
    if ((t = e.target.closest("[data-go]"))) { show(t.dataset.go); return; }
  });
  $("scrim").addEventListener("click", closeSheet);
  $("sh-x").addEventListener("click", closeSheet);
  $("nav-plus").addEventListener("click", function () { openPlus($("nav-plus")); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
  $("nav-web").addEventListener("click", function () { goTo(cfg.portalUrl); });
  $("setup-btn").addEventListener("click", function () { startSession({ name: "Setup mode", setup: true }); });
  $("signout").addEventListener("click", function () {
    drop(KEY);
    if (window.google && google.accounts) google.accounts.id.disableAutoSelect();
    show("signin"); setupSignin();
  });
  $("install-btn").addEventListener("click", function () {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.finally(function () { deferred = null; $("install").hidden = true; });
  });
  $("install-x").addEventListener("click", function () { save(KEY_INSTALL, true); $("install").hidden = true; });

  setInterval(function () { if (current === "home") tick(); }, 30000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && current) { if (!getSession()) route(); else if (current === "home") tick(); } });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }

  route();
  maybeShowInstall();
})();
