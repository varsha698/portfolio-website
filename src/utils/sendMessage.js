// Sends a contact message or a one-tap "hi" to functions/api/message.js,
// which pushes it to my phone. Resolves true when it was delivered.
export const sendMessage = async ({ kind = "message", name = "", email = "", message = "", _gotcha = "", openedAt }) => {
  try {
    const res = await fetch("/api/message", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        name,
        email,
        message,
        _gotcha,
        elapsedMs: Date.now() - openedAt,
        path: window.location.pathname,
        referrer: document.referrer,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
};
