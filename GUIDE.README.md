# Evangadi Forum — Frontend & Backend Integration Guide

This guide explains how the **UI (React)** and **API (Express)** work together: routes, services, function call chains, and the features added for polish, AI feedback, translation, and AI answers.

---

## 1. Big picture

```
Browser (Vite React :5173)
    │
    │  HTTP + Bearer JWT
    ▼
Express API (:3777)  →  MySQL  +  Gemini (text / embeddings / RAG)
```

| Layer | Folder | Job |
| ----- | ------ | --- |
| Pages / UI | `frontend/src/pages/` | Screens the user sees |
| Shell | `frontend/src/components/` | Sidebar, Navbar, Layout, ProtectedRoute |
| Auth state | `frontend/src/contexts/AuthContext.jsx` | Login session in React |
| API clients | `frontend/src/services/` | Axios calls to the backend |
| HTTP client | `frontend/src/services/core/api.client.js` | Base URL, JWT header, 401 redirect |
| Routes | `backend/src/api/*/routes/` | URL → middleware → controller |
| Controllers | `backend/src/api/*/controller(s)/` | Read `req`, call service, send JSON |
| Services | `backend/src/api/*/service(s)/` | Business logic, DB, Gemini |
| Auth gate | `backend/src/middleware/authentication.js` | Verify JWT → `req.user` |

**Typical call chain (every feature follows this):**

```
UI event (button / form)
  → page handler (e.g. handleTranslate)
    → frontend *Service* (e.g. questionService.translateQuestionDraft)
      → apiClient (axios)  →  POST /api/...
        → authenticateUser
          → validation middleware
            → controller
              → service (DB and/or Gemini)
                → JSON { success, message, data }
                  → UI updates state and re-renders
```

---

## 2. How to run locally

```bash
# Terminal 1 — API (needs backend/.env with DB + GEMINI_API_KEY)
cd backend
npm install
npm run dev
# → http://localhost:3777

# Terminal 2 — UI
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

Frontend talks to the API via `VITE_API_BASE_URL` (default `http://localhost:3777` in `api.client.js`).

---

## 3. Frontend structure

```
frontend/src/
  App.jsx                 # All React Router paths
  main.jsx                # React root
  index.css               # Design tokens (orange brand, spacing)
  contexts/AuthContext.jsx
  components/
    Layout/               # Sidebar + Navbar + footer + <Outlet />
    Sidebar/              # Home, Your Topics, Knowledge Base, New Question
    Navbar/               # Title, keyword search, AI semantic search, avatar
    ProtectedRoute/       # Redirect to /auth if not logged in
    Breadcrumbs/
    RagAnswerBody/        # Renders RAG / AI markdown answers
  pages/
    Landing/              # Public marketing (/)
    Auth/                 # Login / register
    Dashboard/            # Home feed + filters
    PostQuestion/         # Ask + AI Feedback + Translate
    QuestionDetail/       # Thread + AI answer + community answers
    Myquestion/           # Your topics
    RagDocuments/         # Knowledge Base PDFs
    Info/                 # About, Privacy, Terms, Contact
  services/
    core/api.client.js
    auth/auth.service.js
    question/question.service.js
    answer/answer.service.js
    rag/rag.service.js
  lib/utils.js            # timeAgo, isAuthoredByUser, getAvatarUrl
```

### 3.1 Routing (`App.jsx`)

| Path | Page | Auth? | Shell |
| ---- | ---- | ----- | ----- |
| `/` | Landing | Public | Standalone |
| `/auth` | Auth | Public | Standalone |
| `/about`, `/privacy`, `/terms`, `/contact` | Info pages | Public | `InfoShell` |
| `/dashboard` | Dashboard | Protected | Layout |
| `/questions/ask` | PostQuestion | Protected | Layout |
| `/my-questions` | MyQuestions | Protected | Layout |
| `/question/:questionHash` | QuestionDetail | Protected | Layout |
| `/rag-documents` | RagDocuments | Protected | Layout |

`Layout` wraps protected pages: **Sidebar + Navbar + footer + `<Outlet />`**.  
`ProtectedRoute` checks `AuthContext`; if no session → `/auth`.

### 3.2 Auth flow

```
Auth.jsx  →  AuthContext.login/register
              →  authService  →  POST /api/auth/login|register
              →  stores token + user in localStorage
api.client request interceptor attaches: Authorization: Bearer <token>
```

Logout clears storage and navigates away (`AuthContext.logout`).

### 3.3 Avatar helper

`getAvatarUrl(user)` in `lib/utils.js` is used by **Navbar** and **Sidebar**.  
If `user.avatar` is missing, it loads Evangadi-orange initials from ui-avatars.

---

## 4. Backend structure

```
backend/
  index.js                      # Express app listen
  src/api/routes.js             # Mounts /auth, /questions, /answers, /rag
  src/api/auth/                 # Register / login
  src/api/question/             # Questions + AI text features + vectors
  src/api/answer/               # Community answers
  src/api/rag/                  # PDF Knowledge Base
  src/middleware/               # JWT, validation errors, error handler
  db/schema.sql                 # MySQL tables
```

Mount map (`src/api/routes.js`):

| Prefix | Module |
| ------ | ------ |
| `/api/auth` | Auth |
| `/api/questions` | Questions + Gemini draft/translate/AI answer/fit + semantic search |
| `/api/answers` | Post / list / update / delete answers |
| `/api/rag` | Documents upload, list, search, query, delete |

---

## 5. Feature map: UI → service → API → backend

### 5.1 Auth

| UI | Frontend function | API | Backend |
| -- | ----------------- | --- | ------- |
| Auth page | `authService.register` / `login` | `POST /api/auth/register` / `login` | `auth.controller` → `auth.service` |

---

### 5.2 Home dashboard (`Dashboard.jsx`)

**What users see:** welcome, shortcuts, stats, feed filters (All / Unanswered / Yours), sort (Newest / Most replies), keyword or semantic search results.

| UI action | Frontend | API | Backend |
| --------- | -------- | --- | ------- |
| Load feed | `questionService.getQuestions` | `GET /api/questions` | `getQuestionsController` → `getQuestionsService` |
| Keyword search (`?q=`) | same, with `search` | `GET /api/questions?search=` | same |
| AI similarity (`?semantic=`) | `questionService.searchQuestionsSemantic` | `GET /api/questions/search?query=` | `searchQuestionsSemanticController` → vector service + Gemini embeddings |
| Navbar search | Navbar writes URL → Dashboard reads `location.search` | (above) | (above) |

**Important files:**  
`pages/Dashboard/Dashboard.jsx` + `Dashboard.module.css`  
`components/Navbar/Navbar.jsx` (keyword debounce + **AI Search** button)

---

### 5.3 Ask a question (`PostQuestion.jsx`)

**What users see:** title + details form, **Get AI Feedback**, **Translate** (Amharic / Tigrigna) with a review panel, **Post Question**.

| UI action | Frontend handler | Service | API | Backend service |
| --------- | ---------------- | ------- | --- | --------------- |
| Post | `handleSubmit` | `questionService.createQuestion` | `POST /api/questions` | `createQuestionWithVectorService` (DB + embedding) |
| AI Feedback | `handleGetAiFeedback` | `generateQuestionDraftCoach` | `POST /api/questions/draft-coach` | `generateQuestionDraftCoachService` (Gemini) |
| Apply improved text | `applyImprovedTitle` / `Content` / `All` | (local state only) | — | — |
| Translate | `handleTranslate` | `translateQuestionDraft` | `POST /api/questions/translate-draft` | `translateQuestionDraftService` (Gemini) |
| Apply / restore translation | `applyAllTranslation` / `restoreSourceDraft` | local state | — | — |

**Limits (frontend + validation):** title 5–255 chars; details 10–8000 chars.

**Gemini coach lives in:**  
`backend/src/api/question/services/geminiTextCoach.service.js`

Returns for draft coach roughly:

```json
{ "summary": "...", "improvedTitle": "...", "improvedContent": "...", "tips": ["..."] }
```

Returns for translate roughly:

```json
{
  "language": "amharic",
  "languageLabel": "Amharic",
  "translatedTitle": "...",
  "translatedContent": "...",
  "note": "..."
}
```

---

### 5.4 Question detail (`QuestionDetail.jsx`)

**What users see:**

1. Question body  
2. **AI answer** section (`Get AI answer`) — works for the author too  
3. **Community answers** list  
4. Reply form (hidden for the question owner; they cannot answer their own post)  
5. Related questions sidebar  

| UI action | Frontend | API | Backend |
| --------- | -------- | --- | ------- |
| Load thread | `getSingleQuestion` | `GET /api/questions/:hash` | `getSingleQuestionService` (+ answers) |
| Related | `getSimilarQuestions` | `GET /api/questions/:hash/similar` | vector similarity |
| AI answer | `generateAiAnswer` → `questionService.generateAiAnswer` | `POST /api/questions/:hash/ai-answer` | load question → `generateAiAnswerForQuestionService` |
| Check fit | `checkFit` | `POST /api/questions/:hash/answer-fit` | `assessAnswerAgainstQuestionService` |
| Post answer | `postAnswer` | `POST /api/answers` | `createAnswer` (blocks self-answer) |
| Edit answer | `saveEditedAnswer` | `PATCH /api/answers/:id` | `updateAnswerService` |

**Owner rule:** backend rejects answering your own question. UI shows a notice and points owners to **Get AI answer** instead.

---

### 5.5 Your topics (`MyQuestions`)

| UI | Service | API |
| -- | ------- | --- |
| List mine | `getQuestions({ mine: true })` | `GET /api/questions?mine=true` |

---

### 5.6 Knowledge Base (`RagDocuments.jsx`)

| UI | `ragService` | API | Backend |
| -- | ------------ | --- | ------- |
| List PDFs | `listDocuments` | `GET /api/rag/documents` | list for `req.user.id` |
| Upload | `uploadPdf` | `POST /api/rag/documents` (multipart) | parse → chunk → embed → MySQL |
| Preview | `fetchPdfObjectUrl` | `GET /api/rag/documents/:id/file` | stream PDF |
| Search passages | `searchInDocument` | `GET .../:id/search?query=` | vector search in one doc |
| Ask grounded Q | `queryDocument` | `POST .../:id/query` | retrieve chunks → Gemini answer + citations |
| Delete | `deleteDocument` | `DELETE .../:id` | disk + DB cascade |

More RAG detail (Postman, env vars) is in the root `README.md` (T-22 / T-24).

---

### 5.7 Footer / Info pages

| UI | Files | Notes |
| -- | ----- | ----- |
| Layout footer links | `Layout.jsx` → `Link` to `/about` etc. | Replaced dead `href="#"` |
| Landing footer | `Landing.jsx` | Same public routes |
| Pages | `pages/Info/About.jsx`, `Privacy.jsx`, `Terms.jsx`, `Contact.jsx` | Shared `InfoShell.jsx` + `Info.module.css` |
| Contact form | client-side thank-you | Demo form (no email backend yet) |

---

## 6. API cheat sheet (authenticated unless noted)

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`

### Questions
- `GET /api/questions` — list (`search`, `mine`)
- `GET /api/questions/search?query=` — semantic search
- `GET /api/questions/:questionHash`
- `GET /api/questions/:questionHash/similar`
- `POST /api/questions` — create
- `PUT /api/questions/:questionHash` — owner update
- `POST /api/questions/draft-coach` — grammar / clarity rewrite
- `POST /api/questions/translate-draft` — body: `{ title, content, language: "amharic"|"tigrinya" }`
- `POST /api/questions/:questionHash/ai-answer` — AI study-aid answer
- `POST /api/questions/:questionHash/answer-fit` — body: `{ answerText }`

### Answers
- `POST /api/answers` — `{ questionId, content }`
- `GET /api/answers` — by question (pagination)
- `PATCH /api/answers/:answerId`
- `DELETE /api/answers/:answerId`

### RAG
- `POST /api/rag/documents` — upload PDF
- `GET /api/rag/documents`
- `GET /api/rag/documents/:documentId`
- `GET /api/rag/documents/:documentId/file`
- `GET /api/rag/documents/:documentId/search`
- `POST /api/rag/documents/:documentId/query`
- `DELETE /api/rag/documents/:documentId`

---

## 7. Code added / polished in recent UI work (summary)

Use this as a checklist of what changed for demos and PRs:

| Area | Main files | What was added |
| ---- | ---------- | -------------- |
| Dashboard polish | `Dashboard.jsx`, `Dashboard.module.css` | Filters, sort, badges, empty CTAs, visual polish; fixed semantic search length check |
| Avatar brand | `lib/utils.js`, `Navbar.jsx`, `Sidebar.jsx` | Orange initials via `getAvatarUrl` |
| Footer pages | `pages/Info/*`, `App.jsx`, `Layout.jsx`, `Landing.jsx` | Working About / Privacy / Terms / Contact |
| Ask: AI Feedback | `geminiTextCoach.service.js`, `PostQuestion.jsx` | Improved title **and** details + Apply buttons |
| Ask: Translate | same + `translate-draft` route | Amharic / Tigrigna, side-by-side check, restore original, larger char limits + always-visible translation area |
| Question: AI answer | `ai-answer` route + `QuestionDetail.jsx` | **Get AI answer** section for authors and others |
| Services | `question.service.js` | Longer timeouts for Gemini calls (45–60s) |

---

## 8. Mental model diagrams

### Ask → improve → translate → post

```
PostQuestion form state (title, content)
        │
        ├─ Get AI Feedback ──► draft-coach ──► show rewrite ──► Apply* ──► form state
        │
        ├─ Translate ──► translate-draft ──► compare panel ──► Apply / Restore
        │
        └─ Post Question ──► POST /api/questions ──► Dashboard / thread
```

### Open a question → get help

```
QuestionDetail load ──► GET /questions/:hash (+ answers)
        │
        ├─ Get AI answer ──► POST .../ai-answer ──► show markdown (not a DB answer)
        │
        ├─ Related ──► GET .../similar
        │
        └─ If not owner: write reply ──► fit check (optional) ──► POST /api/answers
```

### Knowledge Base

```
Upload PDF ──► embed chunks
Select doc ──► preview file
        ├─ Search ──► ranked passages
        └─ Ask ──► grounded Gemini answer + citations
```

---

## 9. Where Gemini is used

| Feature | Service function | Used from |
| ------- | ---------------- | --------- |
| Draft coach (grammar/clarity) | `generateQuestionDraftCoachService` | Ask page |
| Translate Amharic / Tigrigna | `translateQuestionDraftService` | Ask page |
| AI answer on a thread | `generateAiAnswerForQuestionService` | Question detail |
| Answer fit check | `assessAnswerAgainstQuestionService` | Question detail (reply form) |
| Question embeddings / semantic search | `vector.service.js` + Gemini embeddings | Dashboard AI search, similar questions |
| RAG chunk embeddings + grounded Q&A | `ragGemini.service.js` / RAG service | Knowledge Base |

All of these need `GEMINI_API_KEY` in `backend/.env`.

---

## 10. Quick “where do I edit?” index

| I want to change… | Edit |
| ----------------- | ---- |
| Menu links / New Question | `components/Sidebar/Sidebar.jsx` |
| Top search / AI Search | `components/Navbar/Navbar.jsx` |
| Footer links | `components/Layout/Layout.jsx` |
| Home feed UX | `pages/Dashboard/*` |
| Ask / translate / coach UI | `pages/PostQuestion/*` |
| AI answer on a thread | `pages/QuestionDetail/*` |
| PDF Knowledge Base UI | `pages/RagDocuments/*` |
| New protected page | `App.jsx` + Sidebar + Layout titles |
| New API for questions | `question.routes` → controller → service |
| Gemini prompts | `geminiTextCoach.service.js` |
| Axios / JWT | `services/core/api.client.js` |

---

## 11. Related docs

- Root `README.md` — RAG upload / list / delete / Postman-style steps (T-22 / T-24)
- `frontend/README.md` — Vite template notes

If something fails in the UI, check: (1) backend running on 3777, (2) valid JWT after login, (3) browser Network tab for the failing `/api/...` call, (4) backend console for Gemini or MySQL errors.
