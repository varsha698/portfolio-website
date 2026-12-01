# portfolio-website

Source for my portfolio: **https://varshinibhavanam.com**

React 19 + Vite 6 + Tailwind CSS + Framer Motion, deployed on Cloudflare Pages.

## Develop

```bash
npm install
npm run dev      # local dev server
npm run lint
npm run build    # production build into dist/
npm run preview  # serve the production build locally
```

## Where things live

| What | File |
|---|---|
| Email, GitHub, LinkedIn, resume path | `src/data/profile.js` |
| Projects (professional + personal) | `src/data/projects.js` |
| Work / education timeline | `src/pages/About.jsx` |
| Publications | `src/pages/Publications.jsx` |
| Certifications | `src/pages/Certificate.jsx` |
| Tech logos (react-icons / Simple Icons) | `src/components/techIcons.jsx` |
| Resume PDF | `public/Varshini_Bhavanam_Resume.pdf` |

The project count on the home page is computed from `src/data/projects.js`, so it updates
when projects are added or removed.

## Deploy

Cloudflare Pages builds the `main` branch with `npm run build` and serves `dist/`.
The site uses clean URLs (`/projects`, not `/#/projects`). Cloudflare Pages falls back to
`index.html` for unknown paths as long as there is no top-level `404.html`, so don't add one.
Old `/#/…` links are redirected in `src/App.jsx`.

### Phone alerts: messages, "say hi" and real visitors

Everything below arrives as a push notification from [ntfy](https://ntfy.sh), sent by the
Cloudflare Pages Functions in `functions/api/` (shared code in `server/notify.js`).

- **Messages**: the Contact page form (`functions/api/message.js`). Name and message are
  required, email is optional. Tapping the notification starts an email reply.
- **"👋 Say hi"**: the floating button on every page except Contact
  (`src/components/SayHi.jsx`). A one-tap wave with an optional name and note.
- **Real visitors**: once per browser session, when a person is actually on the site
  (`src/utils/humanVisit.js` → `functions/api/visit.js`), with city, referring site,
  landing page and device. Bots are filtered out: the alert only fires after the visitor
  scrolls, moves the pointer, taps or types *and* the page has been visible for 6 seconds;
  automated browsers (`navigator.webdriver`) never report; and the server drops crawler,
  link-preview and headless user agents.
- **Tracked links**: send a personal link per application, e.g.
  `https://varshinibhavanam.com/?ref=acme-swe`, and get a high-priority alert naming the
  ref when it's opened, plus a second one if they download the resume. Refs are 1–48
  characters of lowercase letters, digits, `-` and `_`. Visits through a ref link send
  this alert instead of the generic visitor one.

Spam protection on messages: a hidden honeypot field, a minimum time between opening the
form and sending, a bot user-agent check and a cap on links. Spam gets a normal "sent"
response so bots learn nothing, but it's never delivered.

**Not counting your own visits:** open `https://varshinibhavanam.com/?me=1` once in each
browser you use; that browser stops sending visitor alerts. `?me=0` turns them back on.

Setup:
1. Install the ntfy app and subscribe to a hard-to-guess topic name (anyone who knows the
   topic can read or post to it).
2. In Cloudflare Pages → Settings → Variables and Secrets, add `NTFY_TOPIC` as a
   **secret** for Production, then redeploy.
3. Optional: add `NTFY_EMAIL` (your address) to also get each contact-form message by
   email. ntfy.sh's free tier allows a few emails a day.

Without `NTFY_TOPIC` nothing is sent, and the Contact form tells visitors to email you
instead.

Only put **public** values in `VITE_*` variables — Vite bundles them into the JavaScript
that every visitor downloads.

### Docker (optional self-hosting)

```bash
docker build -t portfolio-app .
docker run -d -p 8080:80 portfolio-app   # http://localhost:8080
```
