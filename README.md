# Career Saathi

**Try the work before you choose the career.**

Career Saathi is a free web app for students in Classes 9 to 12. It lists 279 careers, and each one comes with a short hands-on activity you can do at home. If you enjoy the activity, add the career to your list. If not, skip it.

It runs in any browser, installs on a phone like an app, and the career list works offline. Guest use does not require a login or an app store download. The new **AI Mentor** chat needs internet and a small backend (see below).

**Open the app:** https://careersathee.vercel.app/ (static mirror: https://satyamtiwari00.github.io/CareerSathee/)

## What you can do in the app

- Browse 279 careers in 8 fields, from engineering and government services to technical trades.
- Open a career to get one practical activity with 3 steps, the time it takes and the cost (free or under ₹100).
- Use it in English or Hindi. Switch with the language buttons at the top. The choice is remembered on the device.
- Mark each career "I enjoyed this" or "Not for me", then copy your own list.
- Search by name, or filter by field, interest and time.
- Pick a random career when you do not know where to start.
- Use it on a phone or a computer, in light or dark mode.
- **Ask the AI Mentor** (new): chat about careers, subjects after Class 10, skill roadmaps and home activities, in English, Hindi or Hinglish. See the next section.

## दो काम आज़माओ

खोज वाले हिस्से से पहले **दो काम आज़माओ** खोलें। एक ही स्कूल के पुस्तक मेले के लिए पोस्टर बनाकर देखें, और छात्रों के मतों से समय सुझाएँ। तुम्हारे फ़ैसलों से पोस्टर का नमूना और समिति के लिए लिखित सिफ़ारिश बनती है। फ़ैसलों पर तैयार किए हुए सुझाव मिलते हैं, योग्यता का कोई अंक नहीं। दोनों अनुभव साथ देखें और तय करें कि आगे किस तरह का एक और काम आज़माना है।

खाता नहीं चाहिए। चुनाव और वैकल्पिक टिप्पणी सिर्फ़ इसी ब्राउज़र में सहेजे जाते हैं; ये सर्वर या एआई मेंटर को नहीं भेजे जाते। रिकॉर्ड हटाने से बाकी करियर सूची, गतिविधियाँ और बातचीत नहीं बदलतीं। ऐप कैश होने के बाद ये दोनों अभ्यास ऑफ़लाइन भी चलते हैं।

ब्राउज़र जाँच: एक टर्मिनल में `python3 -m http.server 8802` चलाएँ। दूसरे में पायथन प्लेराइट और क्रोमियम उपलब्ध होने पर `python3 career-trials-browser-test.py` चलाएँ। पहले से उपलब्ध क्रोमियम की राह `CHROMIUM_PATH` से दे सकते हैं।

## Career Decision Workshop

Open **Compare two careers** on the home page, or follow the next-step link after a design or data mission. Compare illustrated Indian routes, reflect without a career-fit score, and save a seven-day next step and a shareable discussion note. The English/Hindi workshop works offline after the app is cached. Choices are stored in this browser, never sent to the AI Mentor, and can be cleared independently.

See the [India-first product and pricing plan](docs/india-guidance-and-pricing.md) for sources and the proposed ₹49 non-renewing pass. There is no live checkout in this release.

## AI Mentor

A chat window (button at the bottom right, in the top section, and inside every career) where a student can ask in English, Hindi or Hinglish. It can:

- explain careers in simple words and **compare** two or more careers
- help with **subject selection** (it asks class, board and interests first)
- build a **skill roadmap** in stages (Now, Class 11 and 12, After Class 12, first small steps)
- suggest a small **activity** to try a career at home
- remember **past chats** on this device, and take follow-up questions. Opened from a career, it knows that career's name, field, NCERT page and activity.

How it behaves (set in `server/mentor-prompt.js`, change it there):

- It gives two to four possible paths and never pushes one career.
- It asks one follow-up question at the end of an answer.
- It must **not** state admission requirements, eligibility, cut-offs, fees, salaries, placement figures or exam dates. It tells the student to check the official website instead.
- It labels parts of an answer: **General guidance** (broad, not verified by this project), **Please verify** (changes by year, college or board) and **From the app** (facts the app itself supplied).
- If a student sounds very stressed or unsafe, it responds with care and points to Tele-MANAS (14416) and Childline (1098), and suggests confirming numbers on official sites.

**Important:** the labels and rules are instructions to an AI model. A model can still make mistakes or ignore an instruction. The app shows a notice saying so. Review real conversations before telling students to rely on it.

Optional Google sign-in is a separate adult/parent pilot, disabled until configured. See [Account setup](ACCOUNT_SETUP.md). Guest career exploration and workshop notes do not require login and are not synced.

### Set the AI Mentor up

The Mentor needs a **backend** because an API key must never be placed in a web page. GitHub Pages cannot run server code or keep secrets, so the backend runs on a host that can. This project includes it as two Vercel functions (`api/chat.js`, `api/health.js`). The chat and health functions use Node. The separate Google sign-in pilot uses the Google auth library.

1. **Get an NVIDIA key.** Sign in at https://build.nvidia.com, open a model and choose "Get API Key". Keep it private. Check on that page whether your key can use the model you pick, and what limits apply. NVIDIA's rules can change.
2. **Try it on your computer.**
   ```
   cp .env.example .env        # then open .env and paste your key after NVIDIA_API_KEY=
   node dev-server.js   # or: npm start
   ```
   Open http://localhost:3000 and tap **AI Mentor**. Without a key the Mentor says it is "not set up" and does not answer.
3. **Put it online (Vercel, free Hobby plan; check Vercel's current limits).** Import the GitHub repository in Vercel. In *Settings, Environment Variables* add `NVIDIA_API_KEY` (and any other setting below), then redeploy. The whole app, including the Mentor, now works from your Vercel address.
4. **Keep the page on GitHub Pages?** You can. Deploy the backend on Vercel as above, then:
   - in `index.html`, set `<meta name="mentor-api" content="https://your-project.vercel.app">`
   - in Vercel, set `MENTOR_ALLOWED_ORIGINS=https://satyamtiwari00.github.io`
   
   Until the backend exists, the Mentor window shows "Cannot reach the Mentor" and the rest of the app works normally.

### Settings (environment variables on the server)

| Name | What it does | Default |
| --- | --- | --- |
| `NVIDIA_API_KEY` | Your key. **Required.** Server only. | none |
| `NVIDIA_MODEL` | Which model to call. Change it here, no code change needed. | `meta/llama-3.3-70b-instruct` |
| `NVIDIA_BASE_URL` | API address (change only for another endpoint). | `https://integrate.api.nvidia.com/v1` |
| `MENTOR_ALLOWED_ORIGINS` | Websites allowed to call the backend from a browser. | none (same site only) |
| `MENTOR_MAX_TOKENS` / `MENTOR_TEMPERATURE` | Answer length limit and creativity. | `900` / `0.4` |
| `MENTOR_TIMEOUT_MS` | Give up waiting for the AI after this long. | `45000` |
| `MENTOR_RATE_LIMIT` | Messages per window for one visitor. | `12` per minute |
| `MENTOR_GLOBAL_LIMIT` | Messages per window for the whole app (protects your NVIDIA quota). | `30` per minute |
| `MENTOR_RATE_WINDOW_MS` | Length of that window. | `60000` |
| `MENTOR_TRUST_PROXY` | Set `false` if the backend is not behind a proxy such as Vercel. | `true` |

### What protects it

- The key is read only from server environment variables. It is never in `index.html`, `mentor.js`, `localStorage` or any response (tests check this).
- Every request is checked before it goes to NVIDIA: JSON only, size limits, valid roles, the last message must be from the student, and only the last 12 messages are sent.
- Two rate limits (per visitor and for the whole app) return a friendly "try again in N seconds".
- Errors from NVIDIA are turned into short safe messages. Raw error text, the key and student messages are never logged.
- Other websites cannot call it from a browser unless listed in `MENTOR_ALLOWED_ORIGINS`.

**Known limit of the rate limiter.** It keeps its counts in server memory. On Vercel each running copy of the function has its own counts, so the real limit can be higher than the number you set. It stops casual abuse, not a determined one. For a hard limit, move the counters to a shared store such as Upstash Redis. If the Mentor will be public, also set a spending or usage cap on your NVIDIA account.

### Test it

```
npm test        # 21 backend tests against a fake NVIDIA server. No key needed.
```
Browser tests are in `tests/browser/` (see the README there).

**What has and has not been tested.** The backend tests and browser tests use a **fake NVIDIA server**. They prove that the app, the checks, the limits, the streaming, the error screens and the key safety work. They do **not** prove that NVIDIA accepts your key, that your chosen model exists for your key, or how good the real answers are in Hindi and Hinglish. No real NVIDIA call was made during development. After you add your key, do this once: open the Mentor, ask a question in each language, and confirm you get a real answer. If you see "The AI model is not available", pick another model for `NVIDIA_MODEL` from build.nvidia.com.

## Install it on a phone

Career Saathi is a Progressive Web App (PWA), so the website itself is the app.

1. Open the app link in Chrome on Android.
2. Tap the menu, then "Install app" (or "Add to Home screen").
3. Open it from the home screen. It runs full screen like any other app.

After the first visit it also works without internet.

To get an Android APK from the same site, go to pwabuilder.com, enter the app link, and choose Android.

## How it is built

The app is plain HTML, CSS and JavaScript. There is no framework and no build step. The only server code is the small AI Mentor backend. There is no database.

| File or folder | What it is |
| --- | --- |
| `index.html` | The whole app: page, styles, script and the data for all 279 careers. |
| `manifest.webmanifest` | Name, colours and icons used when the app is installed. |
| `sw.js` | Service worker. Saves the app on the device so it opens fast and works offline. It never saves Mentor (`/api/`) calls. |
| `mentor.js`, `mentor.css` | The AI Mentor chat window. It talks only to the backend, never to NVIDIA. |
| `api/chat.js`, `api/health.js` | Vercel functions: the chat endpoint and a "is the Mentor set up?" check. |
| `server/` | Backend logic (`mentor-core.js`), the Mentor's instructions (`mentor-prompt.js`) and a local server (`dev-server.js`). |
| `tests/` | Automated tests. |
| `.env.example`, `vercel.json`, `package.json` | Settings template, Vercel settings, and the `npm start` / `npm test` shortcuts. |
| `fonts/` | The fonts and their licence files. |
| `icons/` | App icons for the browser tab and the home screen. |

Keep these together in the same folder. The paths inside `index.html` and `sw.js` depend on it.

## Run it on your computer

No install is needed. Serve the folder with any static web server, for example:

```
python3 -m http.server 3000
```

Then open http://localhost:3000. Opening `index.html` directly by double-click also shows the app, but install and offline use only work through a web server. To use the AI Mentor locally, run `node dev-server.js` instead (see AI Mentor above).

## Publish a change

The live app is served by GitHub Pages from the `main` branch. A change goes live when it is merged into `main`.

Phones that already have the app show the saved copy first and download the new one in the background, so a change appears the second time the app is opened. To make every phone drop its saved copy at once, change the `CACHE` name at the top of `sw.js` (for example to `career-saathi-v2`). If you add a new font, icon or script file, add its path to the `FILES` list in `sw.js` as well. (The Mentor update already changed it to `career-saathi-v2`.)

## Add a language

Add the language to the `LANGS` list in the script inside `index.html`. Then add its text to the `UI` table and the name tables next to it, and add that language key to each career's text fields.

## Privacy

The pages, fonts and scripts load from this site only (fonts are in `fonts/`, OFL-licensed: Bricolage Grotesque, DM Sans, IBM Plex Mono, Noto Sans Devanagari; licence files are in the same folder), so visitors' IP addresses are not sent to Google or any other third party by the career pages.

**The AI Mentor is different.** When a student sends a message, the text of the recent conversation (up to 12 messages) goes to the Mentor backend and from there to NVIDIA's API to write the answer. If the student has opened a career, that career's name, field and activity are sent too. The "enjoyed" list is sent only if the student ticks "Share my list". The backend does not log messages and the app has no login or database. Chats are saved only in the student's own browser (Delete a chat, or "Delete all chats", in the Past chats panel). The app tells students not to type their name, phone number, address or school. NVIDIA's own handling of data is governed by NVIDIA's terms: read them before you let minors use the Mentor, and get any school or parent permission your situation needs.

The language choice, the "enjoyed / not for me" marks and saved chats stay in the student's own browser.

## Source and limits

- Career names, fields and page numbers come from the NCERT and UNICEF **Career Cards Part 2** (2025).
- The short descriptions and the activities were written for this project. They are **not part of NCERT** and have not yet been reviewed by teachers or career counsellors.
- Salary, fees, entrance exams, study paths and colleges are **not** included. Read the original career card (page number shown on each career) and official websites for those.
- Activities are for exploring. They do not predict what a student should become.

## Status

Prototype. The AI Mentor is built and tested against a fake NVIDIA server, but **not yet against a live NVIDIA key**. Next steps: connect a real key and check answers in English, Hindi and Hinglish; have teachers or counsellors review real Mentor conversations and the Mentor's instructions; add card-level details (study path, exams, fees, colleges) field by field; test with real students; and review every activity for accuracy and safety.

## Credits

Design pass guided by the unslop method by Damir Sokolovsky (CC BY 4.0). Career data: NCERT and UNICEF India, Career Cards Part 2.
