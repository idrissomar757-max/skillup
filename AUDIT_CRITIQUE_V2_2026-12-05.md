# SkillUp — Second-pass critique, all dimensions (2026-12-05)

This pass goes deeper than [AUDIT_CRITIQUE_2026-12-05.md](AUDIT_CRITIQUE_2026-12-05.md). It covers the code the
first pass skimmed (Home, Resources routing, ResourceDetail, the Open Library service, helpers, sanitizers), the
brand spec in `nv/`, and runtime checks in the browser: contrast, keyboard focus, which code each page loads, and
DOM size.

The quick fixes from the first pass are **in the working tree, not committed**: the logo in light theme, the
no-key Assistant, "tu" wording, the plural and past-date rule, and the test fixture. They're marked ✅ below.

---

## Scorecard

| Dimension | Score /10 | One-line reason |
|---|---|---|
| Product & scope | 5 | Strong core loop, buried under too many side features |
| Information architecture & routing | 5 | A whole "subject course" page hides inside `/ressources?fiche=` |
| UX & user flows | 6 | Good undo, focus and empty states; weak first run and Home hierarchy |
| UI & visual design | 7 | Polished glass look, but busier than the brand's "calme et lisible" |
| Branding | 6 | Logo fixed ✅. Tagline unused, voice drifts |
| i18n | 3 | Text-matching translation leaks French everywhere dynamic text appears |
| Accessibility | 7 | Contrast, focus rings, live regions are good; no skip link, static page title |
| Architecture & state | 5 | Prop drilling, duplicated storage owners, many storage keys spread across files |
| Code quality | 6 | Defensive and commented, but very large files and mixed FR/EN names |
| Data & content | 5 | Catalog categories and subjects are noisy; 4k lines of course text kept in JS |
| Performance | 6 | Lazy routes, but every book page downloads all course content |
| Security & privacy | 6 | SVG and file input well handled; API key in the client; no notice that data goes to Google |
| Testing | 6 | 100 green tests on utilities and forms; none on Home, Assistant or translation coverage |
| Docs & repo hygiene | 5 | Lots of documentation, scattered at the root, with duplicate copies in `nv/` |

---

## 1. Product & scope — 5/10

**Strong:** the core loop (search → detail → favorite → plan a revision → mark it done) works end to end and is
well connected. "Planifier une révision" from a book, deadline links from Home into Revisions, and undo after
deleting are thoughtful details.

**Weak:**
- About 43k lines under `src/`. The Studio has 10 output formats (summary, report, quiz, flashcards, slides,
  mind map, infographic, audio podcast, `.webm` video, SVG image). There's also a focus timer with charts, a flash
  quiz, a competency radar, curated subject courses, 3 languages and 2 themes. Each one is a surface that can
  break during a demo, and most of the AI ones are **dead without a Gemini key** (now handled gracefully ✅, but
  still dead).
- The Home page tries to be a dashboard, a launcher, a timer, a quiz and a media carousel at once
  (`Home.jsx` 1,055 lines, plus `HomeFocusAnalytics` 783 and `HomeMediaCarousel` 300).
- **Suggestion:** decide on one hero feature for the defense, either "plan your revisions from real books" or
  "AI study studio", and make the other secondary in the navigation and the demo script.

## 2. Information architecture & routing — 5/10

- **A hidden 7th page.** `/ressources?fiche=<slug>` swaps the whole catalog for `SubjectDetailView`
  (`Resources.jsx:645,683`). The comment explains why: *"conservant les 6 routes existantes"*, to stay within the
  6 routes in the spec. The result is that one route renders two unrelated pages, the browser history mixes them,
  and the subject page can't be linked to or analysed separately. Fix: give it `/sujets/:slug` and record that
  as an accepted deviation, like the others in `ECARTS_ASSUMES.md`.
- **Navigation context lives in `location.state`.** `fromResource`, `relatedSubjects`, `subjectTrail` and
  `returnSection` are lost on refresh or when sharing a link, so "Retour" goes somewhere else after F5. Put
  anything a user would expect to survive a refresh into the URL.
- **The page title never changes.** `document.title` is "SkillUp" on every page (checked). Browser history,
  bookmarks and screen readers can't tell pages apart. Add a small `usePageTitle('Mes favoris')` hook.
- **Names differ:** "Ressources" (desktop) vs "Explorer" (mobile tab bar); "Planifier une révision" vs
  "Schedule a review" vs "My revision tasks".

## 3. UX & user flows — 6/10

**Good:** undo toasts for tasks and favorites; focus moves to a sensible place after a delete; deadline filters
can be opened from Home; the "Retour" button falls back to the catalog when a page is opened directly; the
Open Library outage flow has a slow notice, a fallback catalog and an automatic recheck.

**Problems:**
- **First run:** a new user sees four stat tiles at "0", an empty "Reprendre mon apprentissage" card and three
  competing hero CTAs. On mobile that's three full-width buttons stacked. Show a 3-step "start here" card until
  the user has data.
- **"Session Focus ▶" starts a timer immediately** and scrolls down (`Home.jsx:371`). Starting a 25-minute
  countdown from a hero button, without confirming the duration, is surprising.
- **Home quick search** only passes `q`, so domain chips and sorting are lost; the catalog always re-ranks by
  relevance.
- ✅ Past due dates are now blocked when *creating* a task. Editing an existing task still allows them, which is
  probably right, but should be a deliberate choice.
- **Assistant without a key** ✅ now shows a notice and blocks sending. It would be even better to hide the
  Studio button and the AI CTAs elsewhere ("Étudier avec l'Assistant IA" on the book page) when the assistant is
  unavailable, so users aren't sent to a dead page.

## 4. UI & visual design — 7/10

- Visual quality is high: consistent glass cards, a crisp orange accent, good spacing and alignment, and a mobile
  tab bar that works at 375 px with no horizontal overflow (checked).
- **It's busier than the brand promise.** The brand sheet sells *"une interface de verre, calme et lisible"*.
  The app stacks animated light beams, a particle constellation, grain noise, a diagonal beam, a perspective grid
  and an SVG pattern behind every page, plus 18 `@keyframes` across the stylesheets. Reduced motion is
  respected, but by default it's the opposite of calm. Keep one ambient layer.
- 28 inline `style={{…}}` objects and 1,700-line stylesheets (`home.css`) show the design system leaking. Tokens
  exist (91 CSS variables in `global.css`), so use them consistently.
- All of Bootstrap's CSS is shipped while only the grid and utilities are used. That's most of the 445 kB
  stylesheet.

## 5. Branding — 6/10

Against `nv/SkillUp Brand Identity — Orange · Dark & Light-selection.pdf`:
- ✅ The logo now keeps its dark tile in light theme, as in the brand sheet.
- The brand tagline **"Apprends, étape par étape."** and the eyebrow **"APPRENDRE · ORGANISER · PROGRESSER"**
  appear **nowhere in the app** (grep). The Home h1 is the generic "Ton tableau de bord". The first screen is
  the best place for the brand line.
- The brand mock shows a favorites **count badge** in the nav; the app removed it on purpose
  (`Navbar.jsx:66`). Fine, but note it as a deviation.
- Voice: ✅ "vous" was removed from error and empty states. Still left: the chat speaker label "Vous", vous-form
  sentences in generated course text (`subjectBuilder.js:508,611`), a fake "IIT GLSI3" student profile, and
  "Image / Visuel" / "Video Overview" English labels mixed into the French UI.

## 6. Internationalisation — 3/10 (weakest area)

Covered in depth in the first report (S2). New evidence from this pass:
- **Dates are hard-coded French.** `formatTodayFrench` (`helpers.js:265`) and `formatDate` (`JJ/MM/AAAA`)
  ignore the selected language, so the Arabic Home shows "SAMEDI 5 DÉCEMBRE 2026".
- **Template strings can't be translated.** `Home.jsx:376-386` builds `${n} en cours`,
  `${n} tâche${s} en cours · triée${s}…`, and Revisions builds every announcement the same way. None of these
  can ever match a dictionary key.
- ✅ The progress line was moved into a separate `<span>` so it translates. That's a workaround: each new
  dynamic sentence needs the same trick, which shows the approach doesn't scale.
- **Verdict:** keep the dictionaries (the translations themselves are good) but key them by ID and render through
  `t(id, params)` with `Intl.PluralRules`, `Intl.DateTimeFormat` and `Intl.NumberFormat`.

## 7. Accessibility — 7/10

Measured in the browser:
- **Contrast passes**, dark theme on `#07080A`: muted text 8.4:1, subtle text and eyebrows 7.0:1, primary button
  6.75:1 (dark text on orange). All clear WCAG AA.
- **Focus is visible:** a 2 px canvas ring plus a 4 px orange ring (box-shadow) on links and buttons.
- **Live regions:** task and favorite actions are announced politely.
- **Missing:**
  - No skip link ("Aller au contenu"). Keyboard users go through the 8-item nav on every page.
  - The page title doesn't change on navigation (§2).
  - Announcements are always in French (§6).
  - The date-picker button has `tabIndex={-1}`, which is fine because the input itself is focusable, but its
    `aria-label` is never heard.

## 8. Architecture & state — 5/10

- **Prop drilling:** `App` owns favorites, tasks, theme and the focus timer, and passes 6 to 8 callbacks to each
  page. Use two small contexts (`FavoritesProvider`, `TasksProvider`) with a reducer each.
- **Storage keys spread across files.** `STORAGE_KEYS` lists 11 keys, but `openLibraryService.js` adds
  `skillup_ol_cache_v1:*` in sessionStorage, `skillup_ol_saved_v1` in localStorage and an outage flag, all
  outside that list. `getAssistantActivitySummary()` reads conversations from localStorage directly
  (`Home.jsx:225`), bypassing `useLocalStorage` and its validation.
- **Two owners for one key:** `skillup_subject_progress` (Home and SubjectDetailView) and the focus keys. Same-tab
  writes don't propagate between hook instances. Make each key belong to one provider.
- **`withLocalization` calls components as functions**, so hooks run inside the wrapper (see report 1). It also
  blocks `memo`.
- **Assistant.jsx has 20 `useState`s**, plus conversations, projects, tools, Studio, voice, attachments and tags
  in one component. Split it into `useConversations`, `useStudio`, `useVoiceInput` and `useTagMenu`.

## 9. Code quality — 6/10

**Good:** functions are small and defensive; validation is thorough (`parseIsoDateParts` rejects `2026-02-31`,
`normalizeWorkId` rejects path characters); there are comments everywhere; lint is clean.

**Problems:**
- Oversized modules: `helpers.js` (1,356 lines, 30 exports from dates to radar charts), `subjectBuilder.js`
  (1,313), `translations.js` (1,215 lines of regex), `openLibraryService.js` (990), `Home.jsx` (1,055) and
  `Assistant.jsx` (981).
- Mixed-language identifiers: `taches`, `favoris`, `motCleSoumis`, `aujourdhui`, `sujetMinuscule` next to
  `filteredIdsKey`, `rawSubject`.
- Defensive code is repeated: the same "is it an object with a string id" check appears in `App`, `Favorites`,
  the sanitizers and helpers. Validate once at the boundary (on read and on write), then trust the types.
- Magic strings for focus targets (`'__FALLBACK_FILTER__'`) and duplicated literal lists (`HORIZON_KEYS` and
  `parseValidHorizon`).

## 10. Data & content — 5/10

- **Category rule is too literal** (`getCategoryLabel`, `helpers.js:39`). A book gets a domain only if a subject
  is *exactly* `programming`, `javascript`, and so on. "Computer programming" or "C (Computer program language)"
  → "Général". This follows rule 8.1.4 of the spec to the letter, but it produces wrong labels on famous books.
  Match on whole words, or on a small synonym map.
- **Subject cleanup misses obvious noise.** `NOISY_RESOURCE_SUBJECT_PATTERNS` has no rule for snake_case tags
  (`open_syllabus_project`) or for the same subject in several languages.
- **Only the first author is shown** (`firstAuthor`), so co-authors such as Ritchie are dropped.
- **Course content is kept as JS** (`subjectCourses.js`, 4,213 lines, plus `subjectCatalog.js`, 1,959). That's
  hard to review or translate, and it's bundled as code (see §11).

## 11. Performance — 6/10

- ✅ Routes are lazy-loaded, dictionaries load on demand, and 696 DOM nodes on Home is reasonable.
- **Every book detail page downloads all course content.** `ResourceDetail.jsx:26` imports
  `buildGuaranteedResourceSubjects` from `subjectBuilder.js`. That pulls in `subjectCatalog.js`, which pulls in
  `subjectCourses.js`, for the **258 kB / 85 kB gzip** chunk, the biggest one in the app. Move that small helper
  into its own module with no catalog import, or load the catalog only when a subject page opens.
- CSS is one 445 kB file (66 kB gzip) loaded on first paint (§4).
- 5 `backdrop-filter` layers and a full-screen animated canvas behind every page cost GPU time continuously on
  low-end laptops.

## 12. Security & privacy — 6/10

**Good:**
- AI-generated SVG goes through a DOMParser-based sanitizer (`mediaExport.js:21`). It is then shown only as
  `<img src="data:…">`, where scripts can't run.
- There's no `dangerouslySetInnerHTML` anywhere in the UI.
- File attachments are limited to 50 KB and read as text only.
- Book IDs are normalised before they're used in URLs.

**Problems:**
- 🔴 The Gemini key is copied into the client build (report 1, S1).
- **No privacy notice.** Questions, attached files and optionally the user's tasks and favorites
  (`buildActiveToolsContext`, opt-in per tool) are sent to Google. A one-line notice in the Assistant ("Tes
  questions sont envoyées à Google Gemini") is the honest minimum.
- Conversations and generated Studio content stay in localStorage with no "clear my data" control.

## 13. Testing — 6/10

- 13 files and 100 tests, all green after the fixes. The pure logic is well covered (helpers, the storage hook,
  focus timer core, Open Library service, TaskForm, TaskItem, Resources, ResourceDetail).
- **Untested:** Home, Assistant, Favorites, Revisions, Navbar and `withLocalization` coverage. The riskiest code
  has no tests.
- **Missing test:** render each route in `en` and `ar`, and fail if visible text contains common French words
  (`tâche`, `favori`, `échéance`, `révision`). That one test would catch every leak listed in §6.
- ✅ The test that only passed because of an undefined status is fixed, and the TaskForm tests no longer depend
  on today's date.

## 14. Docs & repo hygiene — 5/10

- The root has 8 large markdown files: spec, plan, audit, deviations, demo, defense cards and two prompt logs.
  `nv/` holds **duplicate** copies of the spec, plan and prompts, plus a 3.8 MB HTML file and PDFs.
  `TP_Chapitre4/` is coursework for another module. Move all of it to `docs/` and remove the duplicates.
- The README is a `.txt` file and has no screenshots, feature list or architecture diagram. A `README.md` with
  one screenshot per page would help reviewers.
- `.env.example` is good. The README should also warn not to deploy a build that has a key in it.

---

## Priority list (updated)

| # | Action | Effort | Impact |
|---|---|---|---|
| 1 | Commit the quick fixes already made ✅ | minutes | locks in progress |
| 2 | Split `buildGuaranteedResourceSubjects` out so the book page stops loading course content (§11) | 30 min | −85 kB gzip on every book page |
| 3 | Per-route `document.title` plus a skip link (§2, §7) | 30 min | a11y and history |
| 4 | Show the brand tagline on Home; one ambient background layer (§4, §5) | 1 h | brand fidelity, calmer UI |
| 5 | Give subject pages their own route `/sujets/:slug`; put return context in the URL (§2) | 2–3 h | refresh-safe navigation |
| 6 | First-run card in place of the zero tiles; Focus button opens instead of starting (§3) | 2 h | first impression |
| 7 | Key-based i18n plus `Intl` dates, and the "no French in EN/AR" test (§6, §13) | 1–2 days | fixes the weakest area |
| 8 | Contexts for favorites and tasks; one owner per storage key (§8) | 1 day | maintainability |
| 9 | Server-side Gemini proxy and a privacy line (§12) | half a day | required before any public deploy |
| 10 | Tidy docs into `docs/`; write `README.md` (§14) | 1 h | reviewer experience |
