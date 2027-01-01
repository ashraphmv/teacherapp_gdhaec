/* Teacher Connect: sign-in, the Apps screen and moving between screens. Settings live in config.js.
   The Home, Lessons, To do and Students screens are in school.js. They open when apiUrl is set in config.js,
   or with the sample in sample.js: add ?demo=teacher, ?demo=lead or ?demo=principal to the address. */
(function () {
  "use strict";
  var APP_VERSION = "2.2.0";
  var cfg = window.TC_CONFIG || {};
  var domain = String(cfg.schoolDomain || "").toLowerCase();
  var KEY = "tc.session", KEY_INSTALL = "tc.installDismissed";
  var DEMO = (/[?&]demo=(teacher|lead|principal)\b/.exec(location.search) || [])[1] || "";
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

  /* ---------- the school screens: real data through apiUrl, or the sample ---------- */
  // Google may write the school's name in the address. The plain form is the one a phone can use.
  var api = (/^https:\/\/script\.google\.com\/(?:a\/)?(?:macros\/)?(?:[\w.-]+\/)?(?:macros\/)?s\/([\w-]+)\/exec/.exec(cfg.apiUrl || "") || [])[1];
  api = api ? "https://script.google.com/macros/s/" + api + "/exec" : location.hostname === "localhost" ? cfg.apiUrl || "" : "";
  var LIVE = !DEMO && !!api;
  var demoUser = null, school = null, TABS = ["home", "lessons", "todo", "students"];

  /* One request to the school's data. Plain text, because Google's address does not answer the check a browser makes for other kinds. */
  function post(body, ok, fail) {
    var done = false, end = function (fn, x) { if (!done) { done = true; clearTimeout(t); fn(x); } }, t = setTimeout(function () { end(fail); }, 90000);
    fetch(api, { method: "POST", body: JSON.stringify(body), redirect: "follow", credentials: "omit" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (r) { end(ok, r); }, function () { end(fail); });
  }
  var LOST = "The school's data could not be reached. Check your internet connection and try again.", wait = [], reads = /^(get|find)/;
  function send(list, again) {
    var s = getSession();
    if (!s || !s.pass) { list.forEach(function (c) { c.fail("Please sign in again."); }); return; }
    var id = list[0].id || (list[0].id = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12));
    post({ pass: s.pass, id: id, calls: list.map(function (c) { return [c.fn, c.args]; }) }, function (r) {
      if (!r.ok) {
        if (r.signin) { s.pass = ""; save(KEY, s); }
        list.forEach(function (c) { c.fail(r.e); }); return;
      }
      list.forEach(function (c, i) { var a = r.answers[i] || {}; if (a.e) c.fail(a.e); else c.ok(a.v); });
    }, function () {
      // A save whose answer got lost is asked for once more with the same id, so it is never saved twice.
      if (!reads.test(list[0].fn) && !again) { setTimeout(function () { send(list, true); }, 2500); return; }
      list.forEach(function (c) { c.fail(reads.test(c.fn) ? LOST : "No answer came back. Check your internet connection, and look whether it was saved before you try again."); });
    });
  }
  /* Requests made at the same moment travel together, except the school day, which should show first. */
  function call(fn, args, ok, fail) {
    var c = { fn: fn, args: args, ok: ok, fail: fail };
    if (fn === "getSchool" || !reads.test(fn)) { send([c]); return; }
    wait.push(c);
    if (wait.length === 1) setTimeout(function () { var l = wait; wait = []; while (l.length) send(l.splice(0, 4)); }, 30);
  }
  function app(callFn) {
    return {
      call: callFn,
      avatar: function () { var s = getSession(); return s && s.picture ? '<span class="avatar" style="background-image:url(&quot;' + esc(s.picture.replace(/["\\()]/g, "")) + '&quot;)"></span>' : esc(initials(s && s.name)); },
      openModule: function (id) { var b = id.split("/"); school.close(); openLink(b[0], b[1]); },
      tab: function (name) { if (current !== name) show(name, true); },
      plus: function (on, up) { $("plus").hidden = !on; $("plus").classList.toggle("up", !!up); }
    };
  }
  function startLive() {
    if (school) { route(); return; }
    script("school.js", function () {
      school = window.TC_SCHOOL; document.body.classList.add("full");
      school.start(app(call), $("v-school"));
      route();
    }, route);
  }
  function script(src, done, failed) { var s = document.createElement("script"); s.src = src + "?v=" + APP_VERSION; s.onload = done; s.onerror = function () { if (failed) failed(); else toast("This did not load. Check your internet connection."); }; document.head.appendChild(s); }
  function startDemo() {
    script("sample.js", function () {
      script("school.js", function () {
        var who = window.TC_SAMPLE.people[DEMO];
        demoUser = { name: who[1], given: who[1].split(" ")[0], email: who[0] + "@example.edu", picture: "", sample: true };
        document.body.classList.add("full");
        var bar = document.createElement("div"); bar.className = "demo";
        bar.innerHTML = "<span>Sample data</span>" + [["teacher", "Teacher"], ["lead", "Leading Teacher"], ["principal", "Principal"]].map(function (x) { return '<a href="?demo=' + x[0] + '"' + (x[0] === DEMO ? ' aria-current="page"' : "") + ">" + x[1] + "</a>"; }).join("");
        $("page").insertBefore(bar, $("page").firstChild);
        school = window.TC_SCHOOL;
        school.start(app(function (fn, args, ok, fail) { window.TC_SAMPLE.call(DEMO, fn, args, ok, fail); }), $("v-school"));
        route();
      });
    });
  }

  /* ---------- session ---------- */
  function getSession() {
    if (DEMO) return demoUser;
    var s = load(KEY);
    if (!s || !s.until || Date.now() > s.until) return null;
    if (!s.setup && cfg.googleClientId && String(s.domain || "").toLowerCase() !== domain) return null;
    if (s.setup && cfg.googleClientId) return null; // setup-mode sessions end once sign-in is configured
    return s;
  }
  function startSession(user, until) {
    user.until = until || Date.now() + (cfg.sessionDays || 30) * 864e5;
    save(KEY, user);
    if (school) school.fresh();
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
    var user = { name: p.name || email, given: p.given_name || "", email: email, picture: p.picture || "", domain: p.hd };
    if (!LIVE) { startSession(user); return; }
    var note = $("signin-note"), was = note.innerHTML; note.textContent = "Signing you in…"; $("gsi-btn").hidden = true;
    var back = function () { note.innerHTML = was; $("gsi-btn").hidden = false; };
    post({ google: resp.credential }, function (r) {
      back();
      if (!r.ok) { err.textContent = r.e; err.hidden = false; return; }
      user.pass = r.pass; startSession(user, r.until);
    }, function () {
      // The school's data cannot be reached: the apps still open, and Home offers to sign in again.
      back(); startSession(user);
    });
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
    google.accounts.id.renderButton(slot, { theme: "outline", size: "large", shape: "pill", text: "continue_with", logo_alignment: "left", width: 280 });
    google.accounts.id.prompt();
  }

  /* ---------- views ---------- */
  var current = null;
  function show(name, drawn) {
    closeSheet();
    if (!school && TABS.indexOf(name) >= 0) name = "apps";
    var tab = TABS.indexOf(name) >= 0;
    $("v-signin").hidden = name !== "signin"; $("v-apps").hidden = name !== "apps"; $("v-profile").hidden = name !== "profile"; $("v-school").hidden = !tab;
    // One screen needs no bar at the bottom: without the school screens, Apps is the whole app.
    $("nav").hidden = name === "signin" || !school;
    $("plus").hidden = name !== "apps" || !!school;
    document.querySelectorAll(".nav [data-go]").forEach(function (b) {
      if (b.dataset.go === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current");
    });
    current = name;
    if (tab) { if (!drawn) school.show(name); } else $("v-" + name).scrollTop = 0;
    maybeShowInstall();
  }

  function route() {
    var s = getSession();
    if (!s) { show("signin"); setupSignin(); return; }
    renderUser(s);
    renderApps();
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
    $("p-email").textContent = s.setup ? "Setup mode (sign-in not configured)" : s.sample ? "Sample data, invented names" : s.email;
    $("p-version").textContent = APP_VERSION;
    $("p-support").textContent = cfg.supportText || "";
    var a = $("p-portal"); a.href = cfg.portalUrl || "#"; a.textContent = "Open teacherconnect";
  }

  // The small label beside the time: weekend, holiday (from config.js) or school day.
  function dayLabel(d) {
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    var iso = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
    var hol = (cfg.holidays || []).filter(function (x) { return iso >= x.from && iso <= (x.to || x.from); })[0];
    if (hol) return hol.label || "Holiday";
    return d.getDay() === 5 || d.getDay() === 6 ? "Weekend" : "School day";
  }

  function tick() {
    var s = getSession(), d = new Date(), h = d.getHours();
    var first = s && !s.setup ? (s.given || String(s.name || "").split(" ")[0]) : "";
    $("greet").textContent = (h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening") + (first ? ", " + first : "");
    $("m-date").textContent = d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
    $("m-time").textContent = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    $("m-day").textContent = dayLabel(d);
  }

  function renderApps() {
    tick();
    $("apps").innerHTML = (cfg.modules || []).filter(function (m) { return !m.soon; }).map(function (m) {
      return '<button type="button" class="tile" data-sheet="' + esc(m.id) + '">' +
        '<span class="ic c-' + esc(m.colour) + '">' + (ICONS[m.icon] || "") + '</span>' +
        '<span class="lbl">' + esc(m.short || m.name) + '</span></button>';
    }).join("") + (cfg.portalUrl ? '<button type="button" class="tile" data-portal="1"><span class="ic c-navy">' + ICONS.globe + '</span><span class="lbl">Website</span></button>' : "");
  }

  /* ---------- sheet ---------- */
  var lastFocus = null;
  function reveal(btn, focusEl) {
    lastFocus = btn;
    $("scrim").hidden = false; $("sheet").hidden = false;
    $("page").inert = true;
    $("sheet").scrollTop = 0;
    focusEl.focus({ preventScroll: true });
  }

  function actRow(open, label, icon, colour) {
    return '<button type="button" data-open="' + esc(open) + '"><span class="ic c-' + esc(colour) + '">' + (ICONS[icon] || "") + "</span><span>" + esc(label) + "</span></button>";
  }

  function openSheet(id, btn) {
    var m = mod(id); if (!m || m.soon) return;
    $("sh-name").textContent = m.name;
    $("sh-sub").textContent = m.description || "";
    $("sh-acts").innerHTML = (m.links || []).map(function (l) { return actRow(m.id + "/" + l.id, l.label, m.icon, m.colour); }).join("");
    var open = $("sh-open");
    open.hidden = false;
    open.textContent = "Open " + (m.short || m.name);
    open.onclick = function () { openLink(m.id); };
    reveal(btn, open);
  }

  function openPlus(btn) {
    $("sh-name").textContent = "Quick actions";
    $("sh-sub").textContent = "Go straight to the right app";
    $("sh-open").hidden = true;
    $("sh-acts").innerHTML = (cfg.quickActions || []).map(function (q) {
      var m = mod(String(q.open).split("/")[0]);
      return m && !m.soon ? actRow(q.open, q.label, q.icon || m.icon, m.colour) : "";
    }).join("");
    reveal(btn, $("sh-x"));
  }

  function closeSheet() {
    if ($("sheet").hidden) return;
    $("sheet").hidden = true; $("scrim").hidden = true;
    $("page").inert = false;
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
    $("install").hidden = true;
    if (DEMO || current === "signin" || isStandalone() || load(KEY_INSTALL)) return;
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
    if (e.target.closest("[data-signin]")) { drop(KEY); if (school) school.forget(); show("signin"); setupSignin(); return; }
    if ((t = e.target.closest("[data-go]"))) { show(t.dataset.go); return; }
  });
  $("scrim").addEventListener("click", closeSheet);
  $("sh-x").addEventListener("click", closeSheet);
  $("plus").addEventListener("click", function () { if (school) school.plus(); else openPlus($("plus")); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeSheet(); });
  $("setup-btn").addEventListener("click", function () { startSession({ name: "Setup mode", setup: true }); });
  $("signout").addEventListener("click", function () {
    if (DEMO) { location.href = location.pathname; return; }
    if (school) school.forget();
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

  setInterval(function () { if (current === "apps") tick(); }, 30000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && current && !DEMO) { if (!getSession()) route(); else if (current === "apps") tick(); } });

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }

  if (DEMO) startDemo(); else if (LIVE) startLive(); else route();
})();
