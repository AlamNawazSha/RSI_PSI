# Personality & Career Anchors — PSI / RSI Assessment

A self-contained, single-page web app that lets users take two validated psychometric assessments:

- **PSI (Personality Style Inventory)** — 32 forced-choice questions that map to a 4-letter personality type (like the E/I, N/S, T/F, P/J dimensions used in MBTI-style models).
- **RSI (Career Drivers Inventory)** — 36 questions that score 9 career-anchor dimensions and rank a user's top career drivers.

The app runs entirely in the browser (vanilla HTML/CSS/JS, no build step), with optional Firebase-backed login, result storage, and PDF/email export of results.

## Features

- 🧠 Two independent quizzes (PSI and RSI) with point-allocation style questions
- 📊 Dynamic results screens — personality type banner with dimension bars, and an interactive bar chart of the 9 RSI career drivers with top-3 "Career Anchors"
- 🔐 Firebase Authentication (email/password + Google sign-in), signup, login, logout, and password reset
- ☁️ Firestore integration to save a user's results to their profile
- 📄 PDF export of the results view (via jsPDF + html2canvas), with an option to email the report
- 🎨 Glassmorphism / dark-slate UI with neon cyan (PSI) and purple (RSI) accents, smooth transitions, and print-friendly styles
- 💾 Local storage support so in-progress quizzes survive a page reload
- 📱 Fully responsive layout for mobile, tablet, and desktop
- 🔌 Works offline / from the `file://` protocol since all questionnaire data is bundled as a JS module (no CORS issues)

## Project Structure

```
RSI_PSI/
├── index.html                    # App shell: home, quiz, and results views
├── style.css                     # Theme, layout, animations, print styles
├── app.js                        # Quiz engine, scoring engine, results renderer
├── auth.js                       # Firebase Auth + Firestore user/profile logic
├── pdf-email.js                  # PDF generation (jsPDF/html2canvas) & email export
├── data.js                       # Generated JS module with question/profile data
├── app_data.json                 # Source JSON the data.js module is generated from
├── PSI Questionnaire_PP.xlsx     # Original PSI questionnaire spreadsheet
├── RSI Questionarrie_PP.xlsx     # Original RSI questionnaire spreadsheet
├── extract_data.py               # Extracts questions/profiles from the .xlsx files → app_data.json
├── convert_data.py               # Converts app_data.json → data.js
├── inspect_xlsx.py               # Helper script to inspect the raw spreadsheet structure
├── verify_scoring.py             # Python scoring-verification script
├── verify_scoring.js             # Node.js scoring-verification script
├── firebase.json                 # Firebase Hosting configuration
├── .firebaserc                   # Firebase project alias configuration
└── implementation_plan.md        # Design/implementation notes for the app
```

## Getting Started

### Run locally (no build tools required)

Because all data is bundled into `data.js`, you can open the app directly in a browser:

1. Clone the repo:
```bash
   git clone https://github.com/AlamNawazSha/RSI_PSI.git
   cd RSI_PSI
```
2. Open `index.html` directly in your browser, **or** serve it with any static file server, e.g.:
```bash
   npx serve .
   # or
   python -m http.server 8000
```
3. Navigate to the served URL (or just double-click `index.html`).

### Firebase setup (optional — needed for login, saved results, and email/PDF export)

The app ships with a Firebase config in `auth.js`. To point the app at your own Firebase project:

1. Create a project at the [Firebase console](https://console.firebase.google.com).
2. Enable **Authentication** (Email/Password and Google providers) and **Firestore**.
3. Replace the `firebaseConfig` object in `auth.js` with your project's config values (API key, auth domain, project ID, etc.).
4. Update `.firebaserc` with your Firebase project ID.
5. Deploy hosting (optional):
```bash
   firebase deploy
```

> Note: Without Firebase configured, the assessments still work fully — login and result-saving features simply won't be available.

## Regenerating the Questionnaire Data

The questionnaire content originates from the two `.xlsx` files. If you edit those spreadsheets, regenerate the JS data module with:

```bash
python extract_data.py    # Reads the .xlsx files → app_data.json
python convert_data.py    # Converts app_data.json → data.js
```

`inspect_xlsx.py` is a small helper for exploring the raw spreadsheet layout if the extraction logic needs to change.

## Verifying Scoring Logic

Two verification scripts simulate mock quiz responses and check the scoring engine's output against the expected results from the source spreadsheets:

```bash
node verify_scoring.js
# or
python verify_scoring.py
```

## Tech Stack

- **Frontend:** HTML5, CSS3 (custom properties, glassmorphism, animations), vanilla JavaScript
- **Backend/Services:** Firebase Authentication, Firebase Firestore, Firebase Hosting
- **PDF Export:** jsPDF, html2canvas
- **Data tooling:** Python (`openpyxl`) for spreadsheet extraction

## License

No license file is currently included in this repository. Add a `LICENSE` file if you intend to open-source this project under a specific license.
