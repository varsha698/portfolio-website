import { asset } from "../utils/asset";
import { useRef, useState } from "react";
import { FaGithub, FaLinkedin, FaEnvelope, FaPaperPlane } from "react-icons/fa";
import { motion } from "framer-motion";
import { SheetHeader } from "../components/Blueprint";
import { EMAIL, GITHUB_URL, LINKEDIN_URL } from "../data/profile";
import { sendMessage } from "../utils/sendMessage";

// Messages go to functions/api/message.js, which pushes them to my phone via
// ntfy. If that fails (e.g. NTFY_TOPIC isn't set), the form points the
// visitor to email instead.

const ContactMe = () => {
  const [form, setForm] = useState({ name: "", email: "", message: "", _gotcha: "" });
  const [status, setStatus] = useState("idle"); // idle | sending | ok | error
  const [errorMsg, setErrorMsg] = useState("");
  const openedAt = useRef(Date.now());

  const onChange = (e) =>
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.message.trim()) {
      setStatus("error");
      setErrorMsg("Please add your name and a message.");
      return;
    }

    setStatus("sending");
    setErrorMsg("");
    const delivered = await sendMessage({ ...form, openedAt: openedAt.current });
    if (delivered) {
      setStatus("ok");
      setForm({ name: "", email: "", message: "", _gotcha: "" });
    } else {
      setStatus("error");
      setErrorMsg(`Couldn't send that. Please email me at ${EMAIL}.`);
    }
  };

  return (
    <section
      id="contact"
      className="min-h-screen flex flex-col items-center overflow-hidden relative"
      style={{
        paddingTop: "6rem",
        paddingBottom: "4rem",
      }}
    >
      <div className="w-full px-4">
        <SheetHeader
          sheet="06"
          kicker="contact"
          title="Contact Me"
          sub="Questions about my work, research or projects are welcome. The fastest way to reach me is email."
        />
      </div>

      <div className="relative z-10 grid md:grid-cols-[auto,1fr] gap-10 md:gap-12 items-start w-full max-w-5xl px-4">
        {/* Left: Photo + contact info */}
        <motion.div
          className="flex flex-col items-center md:items-start"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.15, duration: 0.5 }}
        >
          <picture>
            <source
              srcSet={asset("/varshini.webp")}
              type="image/webp"
            />
            <motion.img
              src={asset("/varshini.jpg")}
              alt="Varshini Bhavanam"
              width="208"
              height="208"
              className="w-40 h-40 md:w-52 md:h-52 rounded-full object-cover border-4 border-amber-400/50"
              style={{
                boxShadow:
                  "0 0 20px rgba(255, 153, 102, 0.5), 0 0 40px rgba(255, 153, 102, 0.3)",
              }}
              whileHover={{ scale: 1.03 }}
              transition={{ duration: 0.3 }}
              loading="eager"
            />
          </picture>

          <div className="mt-6 space-y-2 text-gray-300 text-center md:text-left">
            <p className="flex items-center gap-3">
              <FaEnvelope className="text-amber-400" />
              <a
                href={`mailto:${EMAIL}`}
                className="text-amber-400 hover:text-amber-300 transition"
              >
                {EMAIL}
              </a>
            </p>
          </div>

          <div className="mt-6 flex gap-5">
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="GitHub"
              className="text-2xl text-gray-300 hover:text-amber-400 transition"
            >
              <FaGithub />
            </a>
            <a
              href={LINKEDIN_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="LinkedIn"
              className="text-2xl text-gray-300 hover:text-amber-400 transition"
            >
              <FaLinkedin />
            </a>
          </div>
        </motion.div>

        {/* Right: message form */}
        <motion.form
          onSubmit={onSubmit}
          className="bp-corner relative w-full backdrop-blur-md rounded-lg border border-amber-900/50 bg-black/60 p-6 md:p-8"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          noValidate
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-sm text-amber-300/90">Name</span>
              <input
                name="name"
                type="text"
                value={form.name}
                onChange={onChange}
                autoComplete="name"
                className="mt-1 w-full bg-black/60 border border-amber-900/50 rounded-md px-3 py-2 text-gray-100 focus:outline-none focus:border-amber-400 transition"
                placeholder="Your name"
              />
            </label>
            <label className="block">
              <span className="text-sm text-amber-300/90">
                Email <span className="text-gray-500">(optional, so I can reply)</span>
              </span>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={onChange}
                autoComplete="email"
                className="mt-1 w-full bg-black/60 border border-amber-900/50 rounded-md px-3 py-2 text-gray-100 focus:outline-none focus:border-amber-400 transition"
                placeholder="you@example.com"
              />
            </label>
          </div>
          <label className="block mt-4">
            <span className="text-sm text-amber-300/90">Message</span>
            <textarea
              name="message"
              rows={5}
              value={form.message}
              onChange={onChange}
              className="mt-1 w-full bg-black/60 border border-amber-900/50 rounded-md px-3 py-2 text-gray-100 focus:outline-none focus:border-amber-400 transition resize-y"
              placeholder="Say hi, share a project idea, or ask about my work…"
            />
          </label>

          {/* Honeypot to trap bots */}
          <input
            type="text"
            name="_gotcha"
            value={form._gotcha}
            onChange={onChange}
            tabIndex={-1}
            autoComplete="off"
            style={{ position: "absolute", left: "-5000px", height: 0, width: 0 }}
            aria-hidden="true"
          />

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={status === "sending"}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg font-bold text-black bg-amber-400 hover:bg-amber-300 disabled:opacity-60 disabled:cursor-not-allowed transition"
              style={{ boxShadow: "0 0 15px rgba(255, 153, 102, 0.4)" }}
            >
              <FaPaperPlane className="text-sm" />
              {status === "sending" ? "Sending…" : "Send message"}
            </button>
            {status === "ok" && (
              <p className="text-green-400 text-sm" role="status">
                Thanks! Your message is on its way to my phone.
              </p>
            )}
            {status === "error" && (
              <p className="text-red-400 text-sm" role="alert">{errorMsg}</p>
            )}
          </div>
        </motion.form>
      </div>
    </section>
  );
};

export default ContactMe;
