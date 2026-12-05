# SkillUp — Independent critique & audit (2026-12-05)

Scope: the code at commit `29280e5` (`main`), run locally with `npm run dev`.
Method: read the app shell, i18n layer, services, state hooks and the main pages. Ran lint, tests and build.
Walked the main user flows in a browser: FR / EN / AR, dark and light theme, desktop 1024 px and mobile 375 px,
with no Gemini key configured.

Severity: 🔴 high (fix before any demo or deploy) · 🟠 medium (visible quality or design debt) · 🟡 low (polish).

---

## 0. Verdict in one paragraph

Engineering hygiene is good, better than most student projects. Lint is clean, the 99 tests pass, routes are
lazy-loaded, localStorage data is validated, network calls are cancellable with retries, there is an offline
fallback and real accessibility work. The main weaknesses are elsewhere:

1. **Scope.** About 43k lines in `src/` and 10 AI "Studio" formats, for a React module whose core is 6 routes. The core
   gets lost under the extras.
2. **The translation system is a clever hack that leaks.** French UI text shows up in English and Arabic.
3. **A few visible brand and UX bugs.** The logo disappears in light theme, and errors aimed at developers are
   shown to students.
4. **A handful of oversized files** that would be hard to explain line by line at a defense.

---

## 1. What is solid (keep it)

| Area | Evidence |
|---|---|
| Tooling | `oxlint` gives 0 warnings. `vitest`: 13 files, 99 tests pass. `vite build` takes about 0.5 s. |
| Code splitting | Every secondary route uses `lazy()`. Dictionaries load on demand. There is a manual `vendor` chunk. |
| Persistence | `useLocalStorage` validates stored data on read (`sanitizeFavoris` / `sanitizeTaches`), syncs across tabs and reports a full storage quota with a banner. |
| Resilience | Open Library calls are cancellable, retried once, show a "slow" notice at 4 s and fall back to the offline catalog at 8 s. Gemini calls retry once on 5xx. |
| Errors | Each route has its own error boundary (reset when the route changes). There is a real 404 page. |
| Accessibility | `aria-live` announcements, focus restored after delete or filter changes, undo toasts, labels tied to inputs, `prefers-reduced-motion` respected in 10 places, no horizontal overflow at 375 px. |
| Security (partial) | AI-generated SVG is rendered through `<img src="data:…">`, so scripts inside it cannot run. |
| RTL | The Arabic layout mirrors correctly (`dir="rtl"` set before first paint in `index.html`). |

---

## 2. Findings

### 🔴 S1. The Gemini API key ships to every visitor
`src/services/aiService.js:243,308` reads `import.meta.env.VITE_AI_API_KEY`. Vite **copies every `VITE_*`
variable into the client JavaScript**, so anyone can open DevTools on a deployed build and take the key. They can
then spend its quota or get it banned.
- That is acceptable for a local demo. It is **not acceptable on Vercel, Netlify or GitHub Pages**.
- Fix: put a tiny server-side proxy (one serverless function) between the app and Gemini. The key stays on the
  server and the browser calls `/api/ask`. At minimum, add a warning to the README that the build must not be
  published with a key in it.

### 🔴 S2. The translation system leaks French into English and Arabic
`withLocalization` (`src/i18n/withLocalization.jsx`) **calls the component as a plain function**
(`Component(props)`) and then walks its JSX tree, replacing any string that matches a French dictionary key.
55 components are wrapped this way.

Problems I saw in the browser:

| Where | EN shows | Why |
|---|---|---|
| Revisions progress bar | `0 / 1 tâches terminées (0 %)` | JSX `{a} / {b} tâches terminées ({p} %)` splits into pieces no dictionary key matches |
| Favorites header | `1 favori` | `{n} favori{n>1?'s':''}` is split the same way |
| Assistant Studio | `Basé sur cette discussion`, `Image / Visuel` | missing from the dictionaries |
| Home (AR) | `SAMEDI 5 DÉCEMBRE 2026`, `Échéance dépassée` | date formatted in French; banner text not translated |
| All `aria-live` messages | `Tâche « … » ajoutée.` | template literals can never match a dictionary key, so screen readers always hear French |
| App banners and 404 | storage warning, "Page introuvable" | defined outside the wrapped JSX, or built at runtime |

Structural issues:
- Calling `Component(props)` makes the wrapped component's hooks run inside `LocalizedComponent`. It works only
  because the wrapped component never changes. It breaks with `memo`, `forwardRef` or a class, and the code admits
  this.
- The French text is the translation key. Fixing a typo in French silently breaks the English and Arabic
  translations of that string.
- `translations.js` (1,215 lines) is full of regex heuristics, including a special case that deletes the lone
  string `"s"` in Arabic (`source === 's'`), which exists only to absorb plural suffixes.
- Arabic plurals are wrong. It never uses the dual form (نتيجتان), and the 3–10 / 11+ rule only lives in
  `Resources.jsx`.
- Some components also branch on `language === 'en'` by hand (`Resources.jsx` `formatResultsSummarySuffix`), so
  there are two i18n systems.

Fix: move to key-based messages, `t('tasks.progress', { done, total })`, with `Intl.PluralRules`,
`Intl.DateTimeFormat(locale)` and `Intl.NumberFormat`. Either `react-i18next` or a 60-line `t()` of your own will
do. This is the change with the biggest payoff in the project.

### 🔴 B1. The logo disappears in light theme
`SkillUpLogo` draws its bars with a hard-coded `fill="#FFFFFF"` over a "glass" gradient that turns light in light
mode, so the brand mark becomes white on white (checked with computed styles on `/`). Fix: fill the bars with
`currentColor` or a CSS variable (`var(--logo-bar)`) and set it per theme.

### 🔴 U1. Without an API key, the Assistant fails late and talks to developers
With no key, the student can type a question and press Enter. They then get *"Clé API non configurée. Ajoutez-la
dans le fichier .env.local, puis relancez npm run dev."*, and the failed exchange is **saved in History**.
- Check for the key when the page loads. Show a calm notice for students ("L'assistant n'est pas disponible
  pour le moment") and disable the input. Keep the `.env.local` hint for development only
  (`import.meta.env.DEV`).
- Don't save a conversation whose only reply is an error.

---

### 🟠 A1. Scope creep hides the course requirements
About 43k lines under `src/`. Beyond the 6 required routes there are: a Studio with 10 output formats (summary, report,
quiz, flashcards, slides, mind map, infographic, audio podcast, `.webm` video, SVG image), a focus timer with
charts, a flash quiz, a radar chart, 4,213 lines of hand-written course content, 3 languages and 2 themes.
`ECARTS_ASSUMES.md` documents these choices honestly. The cost is that every extra feature is something you must
demo, defend and keep working, and most of them depend on a Gemini key that may not exist on defense day.
**Recommendation:** for the defense, present the core loop first (search → detail → favorite → plan a revision →
complete it) and treat the Studio as a bonus.

### 🟠 A2. Oversized components and a catch-all utility module
| File | Lines | Smell |
|---|---|---|
| `src/data/subjectCourses.js` | 4,213 | content stored as JS (see P1) |
| `src/utils/helpers.js` | 1,356 | 30 exports covering tasks, favorites, resources and dates |
| `src/utils/subjectBuilder.js` | 1,313 | |
| `src/i18n/translations.js` | 1,215 | regex heuristics (S2) |
| `src/pages/Home.jsx` | 1,055 | dashboard, quick search, focus launcher, progress ring and tiles in one file |
| `src/services/openLibraryService.js` | 990 | |
| `src/pages/Assistant.jsx` | 981 | **20 `useState`**, which should be a `useReducer` or 2–3 custom hooks |
| `src/pages/Resources.jsx` | 720 | 16 `useState` |

Split `helpers.js` by domain (`tasks.js`, `favorites.js`, `resources.js`, `dates.js`). Pull the Assistant's
conversation, project and Studio logic out into hooks (`useConversations`, `useStudio`).

### 🟠 A3. State is drilled down from `App` and duplicated in places
- `App` passes 6 to 8 callbacks down to every page (`onToggleFavorite`, `onRestoreTask`, …). A
  `FavoritesContext` and a `TasksContext` (context plus reducer) would remove that plumbing.
- `skillup_subject_progress` is opened by **two separate `useLocalStorage` hooks** (`Home.jsx:219` and
  `SubjectDetailView.jsx:95`). The `storage` event only fires in *other* tabs, so two mounted copies of the same key
  drift apart. It works today only because they sit on different routes. Have one owner per key.
- Studio output (SVGs, slide decks, scripts) is stored inside `skillup_conversations` in localStorage, which has a
  limit of about 5 MB. The quota banner fires, but nothing is ever cleaned up. Use IndexedDB, or limit how many
  generated items are kept.

### 🟠 L1. Logic errors and rough edges in Revisions
- **A past due date is accepted when creating a task** (`TaskForm.jsx:150` uses `min="1000-01-01"`). A new task
  can start out "En retard de 4 jours" (I reproduced this). Either block past dates or ask "This date has
  passed, create anyway?".
- Wrong plural: `0 / 1 tâches terminées` (`ProgressBar.jsx:25,33`).
- The prefilled title nests quotes: `Réviser « The C Programming Language »`, which the announcement then
  wraps as `Tâche « Réviser « … » » ajoutée.`
- `handleDeleteTask` picks where focus goes next by checking `taches.length > 1` (all tasks) instead of the
  filtered list, so focus can land on the wrong control when a filter is active (`Revisions.jsx:256`).

### 🟠 D1. Open Library data quality hurts trust in the catalog
- The default query `programming` brings up noise, for example an Indonesian SPSS manual in position 2.
- *The C Programming Language* is categorised as **"Général"**, even though C appears in its subjects.
- "Sujets associés" shows raw tags: the internal `open_syllabus_project` and the same subject in 4 languages
  (`C (programmeertaal)`, `C (Lenguaje de programación)`, …).
- Only the first author is shown (Ritchie is missing).

Fix: drop snake_case and internal tags, keep one subject per language, match categories on subjects as well as
the title, and use a curated default query or list.

### 🟠 UX1. Weak hierarchy and first-run experience on Home
- The hero has **three CTAs of similar weight** (orange "Explorer les ressources", "Session Focus", white
  "Nouvelle tâche"). The white button contrasts more than the primary one. On mobile they stack as three
  full-width buttons.
- A new user sees an empty "Reprendre mon apprentissage" card and four stat tiles all at **0**. That is a lot of
  space spent saying "nothing here". Replace it with a 3-step onboarding card (find a book → save it → plan a
  revision) until there is real data.

### 🟠 T1. Tests: one accidental pass, and nothing on the riskiest code
- `TaskItem.test.jsx:18` uses `TASK_STATUS.TODO`, which **doesn't exist** (`TASK_STATUS` only has `EN_COURS` and
  `TERMINEE`), so the fixture's status is `undefined` and the test passes by accident.
- There are no tests for `Home`, `Assistant`, `Favorites`, `Revisions` or `withLocalization`. A test that renders
  each page in EN and AR and fails on common French words (`tâche`, `favori`, `Échéance`) would have caught every
  leak in S2.
- Vitest notes that the test run spends most of its time setting up jsdom 13 times. `pool: 'vmThreads'` can fix
  that.

### 🟠 P1. Bundle weight
- The `subjectBuilder` chunk is **258 kB (85 kB gzip)**, mostly course text stored as JS. Store the content as
  JSON per subject and load it with `fetch` or dynamic import when a subject opens.
- There is one CSS file of **445 kB (66 kB gzip)**: all of Bootstrap plus 8 custom sheets (about 8k lines). Only
  the grid and utilities are really used. Import the Bootstrap SCSS parts you need, or drop Bootstrap for the
  custom design system you already have.
- Every page runs an animated background (light beams, particles, grain and an SVG pattern). Reduced motion is
  respected, but on low-end laptops this is ongoing GPU work during the defense demo.

### 🟡 C1. Copy and brand voice
- The app mixes **"tu" and "vous"**: Favorites says *"Retrouve les ouvrages…"* and then *"Vous n'avez encore aucun
  favori."* The API error says *"Ajoutez-la"*. Pick "tu" (the brand voice) everywhere.
- Students see technical terms: *"Les tâches sont enregistrées dans le **localStorage**"*, `.env.local`,
  `npm run dev`.
- Navigation names don't match: desktop **"Ressources"** vs mobile **"Explorer"**, and EN *"Schedule a
  review"* vs *"My revision tasks"*.
- There is a fake hard-coded profile: *"Espace étudiant · SkillUp · IIT GLSI3"*.
- The *"AIDE-MÉMOIRE /"* label has a trailing slash that reads like a typo, even though it hints at the `/`
  shortcut.

### 🟡 C2. Clean-code notes
- French and English identifiers are mixed (`taches`, `favoris`, `motCleSoumis` next to `resources`,
  `filteredIdsKey`). Pick one language for code. English is the norm.
- Focus targets are passed as magic strings (`'__FALLBACK_FILTER__'`, `'__FALLBACK_FORM__'`, `'__EMPTY__'`).
  Use constants or a small enum.
- `HORIZON_KEYS` is declared but `parseValidHorizon` repeats the same three literals (`Revisions.jsx:19,43`).
- There are 28 inline `style={{…}}` objects despite the existing design system.
- Repo hygiene: `nv/` and `TP_Chapitre4/` (PDF, DOCX, PNG, a duplicate `CAHIER_DES_CHARGES.md`) and 8 large
  markdown files at the root add noise around the app. Move them to `docs/`.

---

## 3. Reachability (what a user can get to, and how)

| Route | Reached from | Notes |
|---|---|---|
| `/` | logo, nav, 404 page | ✅ |
| `/ressources` | nav, Home CTA, Home quick search, Favorites empty state | ✅ named "Explorer" in the mobile tab bar |
| `/ressources/:id` | card title, card arrow | ✅ "Retour" goes back |
| `/ressources?subject=…` | subject chips | ✅ opens `SubjectDetailView` |
| `/favoris` | nav | ✅ undo after removing a favorite works |
| `/revisions` | nav, "Planifier une révision", Home deadline banner | ✅ prefill and horizon filters work |
| `/assistant` | nav, "Étudier avec l'Assistant IA" | ⚠️ doesn't work without a key (U1) |
| `*` | any unknown URL | ✅ 404 page with a way back |

No orphan routes or dead links were found on the paths I tested.

---

## 4. Suggested order of work

1. **Before the defense (hours):** B1 logo · U1 no-key state · C1 tu/vous and jargon · L1 plural and past dates ·
   T1 fix the `TODO` fixture.
2. **i18n (1–2 days):** replace `withLocalization` with key-based `t()` plus `Intl.*` (S2), and add the
   "no French in EN/AR" test.
3. **Before any public deploy:** a server-side Gemini proxy (S1).
4. **Refactor when there's time:** split `helpers.js`, `Assistant.jsx` and `Home.jsx` (A2), contexts for
   favorites and tasks (A3), course content as lazily loaded JSON (P1), Open Library tag cleanup (D1).
