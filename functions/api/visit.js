// Cloudflare Pages Function: POST /api/visit
//
// Sends a phone push (via ntfy.sh) when:
//   - someone opens a tracked link such as https://varshinibhavanam.com/?ref=acme-swe
//     (events "arrive" and "resume"), or
//   - a real person (not a bot) spends time on the site (event "human"). The
//     browser only sends this after the visitor scrolls, moves, taps or types;
//     see src/utils/humanVisit.js.
//
// Configure in Cloudflare Pages → Settings → Variables and Secrets:
//   NTFY_TOPIC   (secret) the private ntfy topic to publish to
// Without it the endpoint does nothing.

import { BOT_UA, clean, describeVisitor, notify } from "../../server/notify.js";

const REF_PATTERN = /^[a-z0-9][a-z0-9_-]{0,47}$/;
const EVENTS = {
  arrive: { title: (ref) => `${ref} opened your portfolio`, tags: "eyes", priority: "high", needsRef: true },
  resume: { title: (ref) => `${ref} downloaded your resume`, tags: "page_facing_up", priority: "high", needsRef: true },
  human: { title: () => "Someone is looking at your portfolio", tags: "wave", priority: "default", needsRef: false },
};

export async function onRequestPost({ request, env }) {
  if (!env.NTFY_TOPIC) return new Response(null, { status: 204 });

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(null, { status: 400 });
  }

  const event = EVENTS[body.event];
  const ref = clean(body.ref, 48).toLowerCase();
  if (!event || (event.needsRef && !REF_PATTERN.test(ref))) {
    return new Response(null, { status: 400 });
  }
  // Crawlers and headless browsers that run JavaScript still announce
  // themselves in the user agent; drop them silently.
  if (BOT_UA.test(request.headers.get("user-agent") || "")) {
    return new Response(null, { status: 204 });
  }

  const { lines, path } = describeVisitor(request, body);
  if (body.event === "human") {
    if (Number.isInteger(body.seconds)) lines.push(`⏱️ active after ${body.seconds}s`);
  }

  await notify(env, {
    title: event.title(ref),
    tags: event.tags,
    priority: event.priority,
    click: `https://varshinibhavanam.com${path}`,
    body: lines.join("\n"),
  });

  return new Response(null, { status: 204 });
}
