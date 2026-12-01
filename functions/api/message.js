// Cloudflare Pages Function: POST /api/message
//
// Delivers contact-form messages and one-tap "👋 hi"s to your phone via ntfy.
// Uses the same NTFY_TOPIC secret as functions/api/visit.js; set NTFY_EMAIL
// (plain variable) as well to also get a copy of each message by email.
//
// Spam that looks automated (filled honeypot, form sent within a couple of
// seconds of opening, bot user agent, link-stuffed text) is answered with a
// normal success response so bots learn nothing, but is never delivered.

import { BOT_UA, clean, describeVisitor, notify } from "../../server/notify.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ok = () => Response.json({ ok: true });

export async function onRequestPost({ request, env }) {
  if (!env.NTFY_TOPIC) return Response.json({ ok: false }, { status: 503 });

  let body;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }

  const kind = body.kind === "wave" ? "wave" : "message";
  const name = clean(body.name, 80);
  const email = clean(body.email, 120);
  // Keep line breaks in the message itself.
  const message =
    typeof body.message === "string" ? body.message.replace(/\r/g, "").trim().slice(0, 2000) : "";

  if (kind === "message" && !message) return Response.json({ ok: false }, { status: 400 });
  if (email && !EMAIL_PATTERN.test(email)) return Response.json({ ok: false }, { status: 400 });

  const ua = request.headers.get("user-agent") || "";
  const elapsed = Number(body.elapsedMs);
  const looksAutomated =
    clean(body._gotcha, 200) !== "" ||
    BOT_UA.test(ua) ||
    !Number.isFinite(elapsed) ||
    elapsed < (kind === "wave" ? 800 : 2500) ||
    (message.match(/https?:\/\//gi) || []).length > 2;
  if (looksAutomated) return ok();

  const { lines } = describeVisitor(request, body);
  const who = name || "Someone";
  const title = kind === "wave" ? `👋 ${who} said hi` : `💬 New message from ${who}`;
  const details = [email && `✉️ ${email}`, ...lines].filter(Boolean);
  const text = [message || "(no message, just a wave)", "", ...details].join("\n");

  const delivered = await notify(env, {
    title,
    body: text,
    tags: kind === "wave" ? "wave" : "speech_balloon",
    priority: "high",
    // Tapping the notification starts a reply when the visitor left an email.
    click: email ? `mailto:${email}?subject=${encodeURIComponent("Re: your note on my portfolio")}` : undefined,
    email: kind === "message",
  });

  return delivered ? ok() : Response.json({ ok: false }, { status: 502 });
}
