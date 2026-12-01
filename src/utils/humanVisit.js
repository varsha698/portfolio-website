// Real-visitor alerts: once per browser session, tell the Pages Function at
// functions/api/visit.js that a person (not a bot) is on the site. A visit
// only counts after the visitor has scrolled, moved the pointer, tapped or
// typed AND the page has been visible for a few seconds, which crawlers,
// link-preview fetchers and uptime checkers don't do. The server also drops
// known bot user agents.
//
// Your own visits: open the site once with ?me=1 in each browser you use and
// it stops reporting that browser (?me=0 undoes it).

const SENT_KEY = "human-visit-sent";
const OWNER_KEY = "portfolio-owner";
const REF_KEY = "visit-ref"; // set by visitTracking.js for ?ref= links
const MIN_VISIBLE_MS = 6000;
const INTERACTIONS = ["scroll", "wheel", "touchstart", "keydown", "pointerdown"];
const OPTS = { passive: true, capture: true };

const store = (storage) => ({
  get(key) {
    try {
      return storage().getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      if (value === null) storage().removeItem(key);
      else storage().setItem(key, value);
    } catch {
      // storage blocked — worst case an alert repeats
    }
  },
});
const session = store(() => window.sessionStorage);
const local = store(() => window.localStorage);

// Handles ?me=1 / ?me=0 and strips it from the address bar.
const applyOwnerFlag = () => {
  const url = new URL(window.location.href);
  const me = url.searchParams.get("me");
  if (me === null) return;
  local.set(OWNER_KEY, me === "0" ? null : "1");
  url.searchParams.delete("me");
  window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
};

export const isOwner = () => local.get(OWNER_KEY) === "1";

export const watchForHumanVisit = () => {
  applyOwnerFlag();
  if (isOwner() || session.get(SENT_KEY) || navigator.webdriver) return;
  // Tracked ?ref= links already send their own, more specific alert.
  if (session.get(REF_KEY)) return;

  const startedAt = Date.now();
  const landingPath = window.location.pathname;
  let visibleMs = 0;
  let visibleSince = document.visibilityState === "visible" ? Date.now() : null;
  let interacted = false;
  let pointerStart = null;
  let timer = null;

  const visibleTotal = () => visibleMs + (visibleSince ? Date.now() - visibleSince : 0);

  const cleanup = () => {
    clearTimeout(timer);
    INTERACTIONS.forEach((type) => window.removeEventListener(type, onInteract, OPTS));
    window.removeEventListener("pointermove", onPointerMove, OPTS);
    document.removeEventListener("visibilitychange", onVisibility);
  };

  const send = () => {
    cleanup();
    session.set(SENT_KEY, "1");
    fetch("/api/visit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "human",
        path: landingPath,
        referrer: document.referrer,
        seconds: Math.round((Date.now() - startedAt) / 1000),
      }),
      keepalive: true,
    }).catch(() => {});
  };

  const check = () => {
    clearTimeout(timer);
    if (!interacted || !visibleSince) return;
    const remaining = MIN_VISIBLE_MS - visibleTotal();
    if (remaining <= 0) send();
    else timer = setTimeout(check, remaining);
  };

  const onInteract = (e) => {
    // Ignore events scripts fire themselves.
    if (!e.isTrusted) return;
    interacted = true;
    check();
  };

  // A real pointer wanders; require some actual movement.
  const onPointerMove = (e) => {
    if (!e.isTrusted) return;
    if (!pointerStart) pointerStart = { x: e.clientX, y: e.clientY };
    else if (Math.hypot(e.clientX - pointerStart.x, e.clientY - pointerStart.y) > 40) onInteract(e);
  };

  const onVisibility = () => {
    if (document.visibilityState === "visible") {
      visibleSince = Date.now();
      check();
    } else {
      if (visibleSince) visibleMs += Date.now() - visibleSince;
      visibleSince = null;
      clearTimeout(timer);
    }
  };

  INTERACTIONS.forEach((type) => window.addEventListener(type, onInteract, OPTS));
  window.addEventListener("pointermove", onPointerMove, OPTS);
  document.addEventListener("visibilitychange", onVisibility);
};
