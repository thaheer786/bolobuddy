# BoloBuddy — Voice-First Business Assistant for Indian Shopkeepers

> Record **Sales**, **Expenses**, **Customer Credit**, and **Payments** using natural speech in **English**, **Hindi (हिन्दी)**, and **Telugu (తెలుగు)** — with explicit confirmation before every save.

---

## 1. Project Overview

**BoloBuddy** is a mobile-first, voice-first business ledger web application built for small retail and kirana shopkeepers in India. It combines browser-native speech recognition (`Web Speech API`) and spoken feedback (`SpeechSynthesis API`) with a structured transaction engine, customer credit khata tracking, and financial reporting.

---

## 2. Problem Statement

Small shopkeepers across India manage dozens of daily cash sales, vendor expenses, and informal customer credit (*udhaar / khata*) entries while attending to customers at the counter. Traditional bookkeeping apps require tedious typing in English-only forms, leading to skipped entries, lost credit records, and inaccurate profit tracking.

---

## 3. Solution

BoloBuddy lets shopkeepers speak naturally at the counter—for example, *"I sold groceries for 500 rupees"* or *"Ramesh owes me 300 rupees"*—parses the intent, amount, description, and customer name, displays a visual preview card, reads it aloud for confirmation, and updates the dashboard, customer credit ledger, and reports automatically once confirmed.

---

## 4. Key Features

- **Real-Time Voice Interaction**: Browser-native `SpeechRecognition` with live interim/final transcript display and `SpeechSynthesis` voice replies.
- **Safety-First Confirmation Flow**: Strict state machine (`IDLE → LISTENING → PROCESSING → PREVIEW → AWAITING_CONFIRMATION → SAVING → SUCCESS`) ensures transactions are **never saved without explicit voice or button confirmation**, with duplicate submission protection.
- **4 Core Transaction Types**: `SALE`, `EXPENSE`, `CREDIT`, and `PAYMENT` with strict accounting separation (credit/payments never distort sales/profit).
- **Customer Credit Khata**: Tracks total credit given, payments received, remaining balance (preventing negative balances/overpayments), and per-customer payment history.
- **Voice Business Queries**: Ask *"How much did I sell today?"*, *"How much did I spend this week?"*, or *"How much credit is pending?"* to hear live answers calculated from stored transactions.
- **Multilingual Support**: UI and voice parsing for **English (`en-IN`)**, **Hindi (`hi-IN`)**, and **Telugu (`te-IN`)**.
- **6 Complete Screens**: Dashboard, Voice Assistant, Transaction History (with search, type, date-range, and sort filters), Customers, Reports (daily/weekly/monthly/custom summaries, 7-day SVG trend & bar charts, expense breakdown), and Settings (Shop Profile, Language, Voice Rate, CSV Export, Data Management).
- **Dual Storage Architecture**: Defaults to transparent **Browser LocalStorage** for zero-setup offline-ready usage, with a switchable **Express REST API** backed by persistent JSON file storage.

---

## 5. Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, Vite 6, Tailwind CSS v4, Lucide Icons |
| Backend | Node.js 22, Express 4, CORS, dotenv |
| Voice Input | Browser Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`) |
| Voice Output | Browser Speech Synthesis API (`window.speechSynthesis`) |
| Storage | Browser `localStorage` (default) & Express JSON store (`bolobuddy_data` volume) |
| Testing | Vitest (frontend), Node Test Runner (`node --test`, backend) |
| Containers | Docker, Docker Compose, Nginx reverse proxy |

---

## 6. Architecture

```mermaid
flowchart LR
    U["Shopkeeper (Voice / Touch)"] --> UI["React + Vite Frontend"]
    UI --> SR["useSpeechRecognition / useSpeechSynthesis"]
    UI --> TP["transactionParser.js (Intent, Amount, Customer)"]
    TP --> TE["transactionEngine.js (Validation & Financial Summary)"]
    TE --> LS["LocalStorageRepository (Browser-Local)"]
    TE --> API["ApiStorageRepository (/api)"]
    API --> NG["Nginx / Vite Proxy"]
    NG --> EX["Express Backend (Routes & Controllers)"]
    EX --> TS["TransactionStore (/app/data/transactions.json)"]
```

- **Centralized Accounting Engine**: Both frontend (`transactionEngine.js`) and backend (`transactionStore.js`) enforce identical rules:
  - `Total Sales = Sum of confirmed SALE`
  - `Total Expenses = Sum of confirmed EXPENSE`
  - `Estimated Profit = Total Sales - Total Expenses`
  - `Pending Credit = max(0, Sum of CREDIT - Sum of PAYMENT)`

---

## 7. Project Structure

```text
bolobuddy/
├── .env.example
├── .gitignore
├── docker-compose.yml
├── README.md
├── backend/
│   ├── .dockerignore
│   ├── Dockerfile
│   ├── package.json
│   ├── data/
│   │   └── .gitkeep
│   ├── src/
│   │   ├── app.js
│   │   ├── server.js
│   │   ├── config/env.js
│   │   ├── controllers/
│   │   │   ├── parseController.js
│   │   │   └── transactionController.js
│   │   ├── routes/
│   │   │   ├── parseRoutes.js
│   │   │   └── transactionRoutes.js
│   │   └── services/
│   │       ├── nlpParser.js
│   │       └── transactionStore.js
│   └── tests/
│       ├── api.test.js
│       └── nlpParser.test.js
└── frontend/
    ├── .dockerignore
    ├── Dockerfile
    ├── nginx.conf
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── App.test.jsx
        ├── index.css
        ├── main.jsx
        ├── components/
        │   ├── AddCustomerModal.jsx
        │   ├── AppShell.jsx
        │   ├── ManualEntryModal.jsx
        │   ├── MetricCard.jsx
        │   └── TransactionRow.jsx
        ├── hooks/
        │   ├── useCustomers.js
        │   ├── useSettings.js
        │   ├── useSpeechRecognition.js
        │   ├── useSpeechSynthesis.js
        │   └── useTransactions.js
        ├── i18n/
        │   └── translations.js
        ├── screens/
        │   ├── CustomersScreen.jsx
        │   ├── DashboardScreen.jsx
        │   ├── ReportsScreen.jsx
        │   ├── SettingsScreen.jsx
        │   ├── TransactionsScreen.jsx
        │   └── VoiceAssistantScreen.jsx
        ├── services/
        │   ├── customersStorage.js
        │   ├── settingsStorage.js
        │   ├── speechParser.js
        │   └── transactionStorage.js
        └── utils/
            ├── formatters.js
            ├── transactionEngine.js
            └── transactionParser.js
```

---

## 8. Installation Instructions (Local Development)

**Prerequisites:** Node.js `>= 20` and npm `>= 10`.

1. **Clone the repository**
   ```bash
   git clone https://github.com/<your-username>/bolobuddy.git
   cd bolobuddy
   ```
2. **Start the Backend**
   ```bash
   cd backend
   npm install
   npm run dev
   ```
3. **Start the Frontend** (in a new terminal)
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
4. Open **http://localhost:5173** in Google Chrome or Microsoft Edge.

### Running Automated Tests
```bash
# Backend unit + API tests
cd backend && npm test

# Frontend unit + integration + smoke render tests
cd frontend && npm test
```

---

## 9. Docker Compose Instructions

No `.env` file or API keys are required to run BoloBuddy via Docker Compose.

```bash
docker compose up --build
```

- **Frontend (Nginx + React SPA):** http://localhost:5173
- **Backend Health Check:** http://localhost:5000/api/health
- **Persistent Backend Volume:** `bolobuddy_data` mounted at `/app/data` in the backend container ensures server-stored transactions survive container restarts.

To stop containers while preserving data:
```bash
docker compose down
```

---

## 10. Environment Variables

See [.env.example](./.env.example). All variables have safe defaults and contain no secrets:

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `5000` | Express server port |
| `NODE_ENV` | `development` | Node runtime mode |
| `CORS_ORIGIN` | `http://localhost:5173` | Allowed frontend origin |
| `DATA_FILE_PATH` | `./data/transactions.json` | JSON persistence file path |
| `VITE_API_URL` | `http://localhost:5000/api` | API base URL (overridden to `/api` in Docker Nginx) |
| `VITE_STORAGE_MODE` | `localstorage` | Default storage adapter (`localstorage` or `api`) |

---

## 11. API Endpoints

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Service health status |
| `POST` | `/api/parse` | Parse speech transcript (`transaction` or `confirmation` mode) |
| `GET` | `/api/transactions` | List transactions (supports `?type=`, `?customerName=`, `?date=`, `?startDate=`, `?endDate=`) |
| `GET` | `/api/transactions/:id` | Fetch single transaction |
| `POST` | `/api/transactions` | Validate & save confirmed transaction (idempotent via `clientRequestId`) |
| `DELETE` | `/api/transactions/:id` | Delete a transaction |
| `POST` | `/api/transactions/reset-samples` | Reset backend store to sample records |
| `GET` | `/api/dashboard` | Live totals (`today`, `yesterday`, `weekly`, `monthly`, `pendingCredit`, `recentTransactions`) |
| `GET` | `/api/customers` | Customer list with `totalCredit`, `totalPaid`, `outstandingCredit`, and `paymentHistory` |
| `GET` | `/api/customers/:id` | Single customer credit ledger and payment history |

---

## 12. Voice Recognition Instructions

1. Open the **Voice Assistant** screen (or click **Talk to BoloBuddy** on the Dashboard).
2. Choose **English**, **हिन्दी**, or **తెలుగు**.
3. Tap the circular microphone button and speak a command:
   - **Sale:** *"I sold groceries for 500 rupees."*
   - **Expense:** *"I spent 200 rupees on transportation."*
   - **Credit:** *"Ramesh owes me 300 rupees."*
   - **Payment:** *"Ramesh paid me 200 rupees."*
   - **Query:** *"How much did I sell today?"*, *"How much did I spend this week?"*, *"How much credit is pending?"*
   - **Cancel:** *"Cancel this transaction."*
4. Review the **Transaction Preview** card and say **"Yes"** / **"Confirm"** / **"हाँ"** / **"అవును"** (or tap **Confirm & Save**) to save, or say **"No"** / **"Cancel"** to discard.

---

## 13. Supported Languages & Browser Limitations

- **Supported Locales:** `en-IN` (English India), `hi-IN` (Hindi), `te-IN` (Telugu).
- **Secure Context Requirement (HTTPS / Localhost):** Browsers restrict microphone access (`SpeechRecognition`) to secure contexts (`https://` or `http://localhost` / `http://127.0.0.1`). Accessing the app over an ordinary `http://<LAN-IP>:5173` address on another phone/device will block microphone access unless served behind HTTPS.
- **Browser Engine Dependency:** `window.SpeechRecognition` / `webkitSpeechRecognition` is supported primarily in **Google Chrome** and **Microsoft Edge** (desktop & Android). Firefox and some embedded WebViews do not expose Web Speech recognition and will display the built-in manual text/form fallback.
- **Network Requirement for Chrome Speech:** Chrome's Web Speech recognition sends audio to Google's browser speech service and requires internet connectivity; offline usage falls back cleanly to manual text parsing and manual entry.
- **TTS Voice Availability:** Speech output for Hindi (`hi-IN`) and Telugu (`te-IN`) depends on OS/browser-installed speech synthesis voices; if absent, BoloBuddy falls back gracefully and always displays responses in text.

---

## 14. Application Screens Overview

- **Dashboard:** Personalized greeting, Today's Sales / Expenses / Estimated Profit / Pending Credit KPIs, today's transaction count, quick actions, and recent entries.
- **Voice Assistant:** Center animated mic stage, conversation history bubbles, live transcript box, transaction preview card, and manual text fallback.
- **Transactions:** Searchable ledger with type, date-range (including custom range), and newest/oldest sorting.
- **Customers:** Credit khata directory with total credit given, payments received, remaining balance, and per-customer payment history.
- **Reports:** Daily, weekly, monthly, and custom date summaries, 7-day sales trend SVG chart, sales-vs-expenses bar chart, and expense breakdown.
- **Settings:** Shop profile, language preferences, voice rate & confirmation toggles, `LocalStorage` vs `Server API` switch, CSV export, and sample reset.

---

## 15. Future Improvements

- Deploy behind an HTTPS reverse proxy (e.g., Caddy / Cloud Run / Nginx TLS) so mobile shopkeepers can access microphone features over any network.
- Add PostgreSQL or SQLite persistence adapter behind `TransactionStore` for multi-device shop synchronization.
- Support WhatsApp payment reminder links for customers with pending credit balances.
- Add offline-first PWA service worker caching and on-device Whisper/Vosk speech fallback.
