// Shared helpers for the Cloudflare Pages Functions in functions/api/.
// Not served to visitors; Pages bundles it into the functions that import it.

// User agents of crawlers, link-preview fetchers, uptime checkers and
// automated browsers. Real browsers never match this.
export const BOT_UA =
  /bot|crawl|spider|slurp|preview|fetch|scan|monitor|lighthouse|pagespeed|headless|phantom|puppeteer|playwright|selenium|curl|wget|python|httpclient|okhttp|go-http|java\/|axios|node-fetch|facebookexternalhit|embedly|^whatsapp\/|slack-imgproxy|skypeuripreview|vkshare|pinterest|bingpreview|ahrefs|semrush|mj12|yandex|baidu|duckduck|petal|bytespider|gptbot|claudebot|ccbot|perplexity/i;

export const clean = (value, max) =>
  typeof value === "string" ? value.replace(/[\r\n]+/g, " ").trim().slice(0, max) : "";

const referrerHost = (referrer) => {
  try {
    return referrer ? new URL(referrer).hostname.replace(/^www\./, "") : "";
  } catch {
    return "";
  }
};

// Where the visitor is, how they arrived, and what they're on.
export const describeVisitor = (request, body) => {
  const cf = request.cf || {};
  const place = [cf.city, cf.regionCode || cf.region, cf.country].filter(Boolean).join(", ");
  const from = referrerHost(clean(body.referrer, 300));
  const rawPath = clean(body.path, 120);
  const path = /^\/[\x21-\x7e]*$/.test(rawPath) ? rawPath : "/";
  const ua = request.headers.get("user-agent") || "";
  const device = /iPad|Tablet/i.test(ua) ? "tablet" : /Mobi|Android|iPhone/i.test(ua) ? "phone" : "desktop";

  const lines = [
    place && `📍 ${place}`,
    `🔗 ${from && from !== "varshinibhavanam.com" ? `via ${from}` : "direct / email / PDF"}`,
    `📄 ${path} · ${device}`,
  ].filter(Boolean);
  return { lines, path };
};

// Publish to ntfy as JSON, so titles and messages can hold any characters.
// A failed alert never surfaces to the visitor.
export const notify = async (env, { title, body, tags, priority = "default", click, email }) => {
  const payload = {
    topic: env.NTFY_TOPIC,
    title,
    message: body,
    tags: tags ? [tags] : undefined,
    priority: { min: 1, low: 2, default: 3, high: 4, urgent: 5 }[priority] || 3,
    click,
    // Optional copy by email (ntfy.sh supports a few per day on the free tier).
    email: email && env.NTFY_EMAIL ? env.NTFY_EMAIL : undefined,
  };
  try {
    const res = await fetch("https://ntfy.sh/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    return res.ok;
  } catch {
    return false;
  }
};
