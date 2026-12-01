import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FaTimes } from "react-icons/fa";
import { Link } from "react-router-dom";
import { sendMessage } from "../utils/sendMessage";

// Floating "👋 Say hi" button: one tap sends me a wave (with an optional
// name and note) that arrives as a phone notification. Hidden on /contact,
// which has the full form.
const SayHi = () => {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [trap, setTrap] = useState("");
  const [status, setStatus] = useState("idle"); // idle | sending | ok | error
  const openedAt = useRef(0);

  useEffect(() => {
    if (!open) return;
    openedAt.current = Date.now();
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const send = async (e) => {
    e.preventDefault();
    setStatus("sending");
    const delivered = await sendMessage({
      kind: "wave",
      name: name.trim(),
      message: note.trim(),
      _gotcha: trap,
      openedAt: openedAt.current,
    });
    setStatus(delivered ? "ok" : "error");
    if (delivered) {
      setName("");
      setNote("");
    }
  };

  return (
    <div className="fixed bottom-5 right-4 md:right-6 z-40 flex flex-col items-end gap-3">
      <AnimatePresence>
        {open && (
          <motion.form
            onSubmit={send}
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="bp-corner relative w-[min(20rem,calc(100vw-2rem))] rounded-lg border border-amber-900/60 bg-black/95 backdrop-blur-md p-4 shadow-2xl"
            aria-label="Say hi to Varshini"
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-amber-300 font-semibold">
                {status === "ok" ? "Thanks for saying hi! 👋" : "Say hi 👋"}
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-gray-500 hover:text-amber-300 transition p-1 -m-1"
                aria-label="Close"
              >
                <FaTimes />
              </button>
            </div>

            {status === "ok" ? (
              <p className="mt-2 text-sm text-gray-300 leading-relaxed">
                It just popped up on my phone. If you&apos;d like a reply, the{" "}
                <Link to="/contact" className="text-amber-400 underline underline-offset-2">
                  contact page
                </Link>{" "}
                takes your email.
              </p>
            ) : (
              <>
                <p className="mt-1 text-sm text-gray-400">
                  It goes straight to my phone. Both fields are optional.
                </p>
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={80}
                  autoComplete="name"
                  placeholder="Your name"
                  aria-label="Your name (optional)"
                  className="mt-3 w-full bg-black/60 border border-amber-900/50 rounded-md px-3 py-2 text-sm text-gray-100 focus:outline-none focus:border-amber-400 transition"
                />
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Leave a note, a thought on the site…"
                  aria-label="Note (optional)"
                  className="mt-2 w-full bg-black/60 border border-amber-900/50 rounded-md px-3 py-2 text-sm text-gray-100 focus:outline-none focus:border-amber-400 transition resize-none"
                />
                {/* Honeypot: invisible to people, tempting to bots */}
                <input
                  value={trap}
                  onChange={(e) => setTrap(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  style={{ position: "absolute", left: "-5000px", height: 0, width: 0 }}
                />
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-bold text-black bg-amber-400 hover:bg-amber-300 disabled:opacity-60 transition"
                >
                  {status === "sending" ? "Sending…" : "Send 👋"}
                </button>
                {status === "error" && (
                  <p className="mt-2 text-xs text-red-400" role="alert">
                    Couldn&apos;t send that right now. The contact page has my email.
                  </p>
                )}
              </>
            )}
          </motion.form>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          if (status !== "sending") setStatus("idle");
        }}
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-full border border-amber-500/60 bg-black/90 px-4 py-2 font-mono text-xs uppercase tracking-[0.15em] text-amber-300 hover:bg-amber-400 hover:text-black transition shadow-lg"
        style={{ boxShadow: "0 0 12px rgba(255, 153, 102, 0.35)" }}
      >
        <span aria-hidden="true">👋</span> Say hi
      </button>
    </div>
  );
};

export default SayHi;
