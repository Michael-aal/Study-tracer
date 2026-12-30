`# Study Tracer UI/UX redesign — Phase 1 baseline check sheet

## Scope and evidence

- Reference: the attached *Study Tracer: UI/UX specification* (9 pages; 29 HTML routes).
- Baseline screenshots: `qa/phase1-before/`, 116 PNGs plus `capture-index.json` (29 routes × 360px/1280px × light/dark request).
- Eight routes stayed open in all four captures: `admin-login.html`, `admin-preview.html`, `admin-setup.html`, `index.html`, `login.html`, `register.html`, `reset-password.html`, and `study-plan.html`. The other 21 routes redirected to `login.html` or `admin-login.html`.
- Redirect classification here uses each capture's final URL pathname. The index's `redirected` boolean incorrectly treats `challenge.html` as staying open because the final login URL contains `returnTo=challenge.html`.
- Baseline captures are visual records, not interaction tests. No control below is marked PASS based on a screenshot. The recorded browser run reported zero console errors for captured loads; external requests were blocked.
- Signed-in route controls could not be visually or behaviorally exercised without a test session. API/service-dependent controls were not exercised.
- A backend test startup attempt used only an isolated dummy database URL and throwaway JWT secret; it failed because PostgreSQL was unavailable. It did not use the repository `.env`, contact real data, or run migrations. `npm.cmd test --prefix backend`: 75 tests, 69 passed, 6 skipped, 0 failed.
- Destructive/account flows, including account deletion, data replacement, suspension, recovery actions, and publishing, were not tested.

**Status meanings:** `NOT TESTED` means the specified behavior was not verified. The actual column records only the route/capture evidence; it does not imply the control works.

## Shared design, navigation, and baseline observations

| Page | Control | Expected | Actual baseline observation | Status |
|---|---|---|---|---|
| All 29 pages | Shared palette and text/error contrast | Apply the PDF's page, card, text, muted, border, yellow, and error tokens in light/dark themes. | `tokens.css` now matches the PDF values. Browser-computed text/muted/action/error contrast ratios against the page are 16.54/5.72/11.58/6.16 in light and 16.54/8.28/11.58/9.39 in dark. | PASS |
| All 29 pages | Typography, spacing, radii, touch targets, visible states | Use Manrope/Inter, 4/8/12/16/24/32px spacing, 8px inputs, 12px cards, pill buttons, 44px touch targets, visible hover/focus/disabled/loading states. | Shared values are defined in `tokens.css`; keyboard focus was visible on the login page. Per-control touch size, hover, disabled/loading, and visual type/spacing conformance remain for full-route verification. | NOT TESTED |
| All 29 pages | Motion and reduced motion | Use brief motion and disable it when reduced motion is requested. | With reduced motion emulated, button transition and animation durations computed to `0.01ms` on `login.html`. | PASS |
| All 29 pages | Theme: Light / Dark / System | Toggle instantly, persist choice, apply before CSS and work on every page. | All 29 HTML files include `theme-init.js` and `global-theme.js`. Toggle, persistence/reload, theme-color metadata, and palette were browser-tested on `index.html`, `login.html`, and `admin-preview.html`; full interaction verification across all 29 remains outstanding. | NOT TESTED |
| All 29 pages | Logo/app name; nav/sidebar links; Menu/More/collapse; sign out | Navigate to the appropriate page/dashboard, indicate current page, open/close menus, close on Escape/outside click and return focus; sign out must prevent Back from revealing private data. | Route screenshots only; no links, menus, focus behavior, or sign-out flow were exercised. Authenticated pages redirected as described above. | NOT TESTED |
| All 29 pages | Loading, empty, error/retry and offline states | Provide informative states and retry where applicable. | No controlled service failure/offline interaction was run. | NOT TESTED |
| All 29 pages | Icons and icon-only controls | One SVG set via `icon-system.js`, sized 16/20/24px; icon-only controls have accessible names. | `icon-system.js` now normalizes existing SVGs and converts known text-symbol/mis-encoded icon glyphs, including dynamically inserted content. Browser checks on `login.html` and `admin-preview.html` found converted icons and no unnamed icon-only buttons; all-route audit remains outstanding. | NOT TESTED |
| All 29 pages | Responsive layout and scrolling | One column at 360px, two on tablet, desktop sidebar, no clipping or horizontal overflow. | After Phase 2, `admin-preview.html` was checked in both themes at CSS widths 360px, 767px, and 1280px (no horizontal overflow); `login.html` was checked at 360px. Remaining routes and exact 768px are for full retest. | NOT TESTED |
| All applicable pages | Extra: “Install as App” menu entry | Preserve the existing PWA install entry and its install flow. | `global-navigation.js` adds the entry; install flow was not clicked or tested. | NOT TESTED |
| All applicable pages | Extra: floating Quick Notes launcher/panel | Preserve quick-note open/close, list/edit/save/new/all-notes controls, and launcher repositioning. | `universal-notes.js` creates these controls; protected pages redirected, and none were interacted with. | NOT TESTED |
| All applicable pages | Extra: floating focus timer | Preserve floating timer hide, Pause/Resume and End controls, and timer state behavior. | `app.js`/`global-navigation.js` create these controls; protected pages redirected, and none were interacted with. | NOT TESTED |

## Page control checks

### Public and account pages

| Page | Control | Expected | Actual baseline observation | Status |
|---|---|---|---|---|
| `index.html` | Features, Preview, How it works, FAQ anchors | Scroll to the named section without hiding its heading beneath the header. | Route stayed open and was captured at both widths/themes; no anchor was clicked. | NOT TESTED |
| `index.html` | Log in; Get started/Start tracking/Register; phone menu | Open `login.html` or `register.html`; phone menu opens and closes. | Route stayed open; links/menu not interacted with. | NOT TESTED |
| `index.html` | Secondary school / University / Study routine preview choices | Change preview content and visibly identify the selected choice. | Route stayed open; choices not interacted with. | NOT TESTED |
| `login.html` | Email and password; Enter/password-manager support; Show | Validate input, permit password-manager use and Enter submission; reveal/hide password with changing label. | Route stayed open; no form interaction or account/service test. | NOT TESTED |
| `login.html` | Log in to my tracker | Submit once, show loading, route to the correct dashboard, and clearly report failure. | Route stayed open; no test credentials or backend session were used. | NOT TESTED |
| `login.html` | Forgot password; Create an account; Administrator sign in | Navigate to reset, registration, and admin login pages. | Route stayed open; links not clicked. | NOT TESTED |
| `register.html` | Education track choice; institution/programme/level/name/email | Show only fields for selected track and validate with messages under fields. | Route stayed open; fields not changed or submitted. | NOT TESTED |
| `register.html` | Password, Show, confirmation | Require at least 10 characters, match confirmation, and allow show/hide. | Route stayed open; fields not changed or submitted. | NOT TESTED |
| `register.html` | Admin setup toggle, Send one-time PIN, PIN field | Reveal only when chosen; send code and show sending/sent states. | Route stayed open; no PIN service or admin setup flow exercised. | NOT TESTED |
| `register.html` | Create my account; Log in | Create once and continue to the correct destination; Log in opens `login.html`. | Route stayed open; no account created and no link clicked. | NOT TESTED |
| `reset-password.html` | Recovery request: email, note, submit | Send request and confirm without disclosing whether the email is registered. | Route stayed open; request was not submitted; backend unavailable. | NOT TESTED |
| `reset-password.html` | New password, confirmation, Update my password | Require a valid link/token, update password, then link to login. | Route stayed open; no valid token or password update attempted. | NOT TESTED |
| `reset-password.html` | Back to log in | Open `login.html`. | Route stayed open; link not clicked. | NOT TESTED |

### Dashboards and profile

| Page | Control | Expected | Actual baseline observation | Status |
|---|---|---|---|---|
| `dashboard.html` | Quick add (+), Add a subject; subject name/target/Add/Cancel/close | Open dialog; validate and save once; Cancel, close, or Escape exits without saving. | Redirected to `login.html`; dashboard controls were not visible. | NOT TESTED |
| `dashboard.html` | Enter scores; View report | Switch to the selected view and mark it active in navigation. | Redirected to `login.html`; dashboard controls were not visible. | NOT TESTED |
| `dashboard.html` | Add test/assignment/exam; Remove assessment | Add/remove assessment rows; final exam cannot be removed; totals update. | Redirected to `login.html`; dashboard controls were not visible. | NOT TESTED |
| `dashboard.html` | Apply setup to all subjects | Confirm before applying the selected setup to all subjects. | Redirected to `login.html`; destructive/data-changing action not tested. | NOT TESTED |
| `dashboard.html` | Rename/Remove subject | Save rename; confirm before removal. | Redirected to `login.html`; data-changing actions not tested. | NOT TESTED |
| `dashboard.html` | Save period; Save targets | Persist, confirm, and retain after reload. | Redirected to `login.html`; backend unavailable. | NOT TESTED |
| `dashboard.html` | Download JSON backup; Restore | Download a file; validate restore data and warn before replacing current data. | Redirected to `login.html`; no file/data operation performed. | NOT TESTED |
| `dashboard.html` | Focus timer: Start, Pause, Resume, End, Reset, Apply, Start another, hide | Keep timer state correct across page changes and match controls to state. | Redirected to `login.html`; timer controls not visible. | NOT TESTED |
| `dashboard.html` | Script-made dashboard controls: streak/activity “View achievements and activity”; subject/assessment actions and dynamically rendered focus controls | Navigate to Level Up; retain subject/assessment actions and timer controls with expected state/confirmation behavior. | `app.js` code inventory records the generated controls; dashboard redirected before runtime UI could be inspected or operated. | NOT TESTED |
| `university-dashboard.html` | Sidebar links, scrim, collapse | Navigate and open/close sidebar. | Redirected to `login.html`; controls not visible. | NOT TESTED |
| `university-dashboard.html` | Academic year, semester, View period | Load selected period and show an empty state when no records exist. | Redirected to `login.html`; period load not tested. | NOT TESTED |
| `university-dashboard.html` | Manage my courses | Scroll to courses. | Redirected to `login.html`; control not visible. | NOT TESTED |
| `university-dashboard.html` | Add course/code/title/units/target/Save/Cancel | Validate and save once, then update GPA figures. | Redirected to `login.html`; no course data submitted. | NOT TESTED |
| `profile.html` | Sidebar links and back arrow | Open the named dashboard view. | Redirected to `login.html`; controls not visible. | NOT TESTED |
| `profile.html` | Profile picture, name, email | Preview image; reject unsupported type or oversized file with a message. | Redirected to `login.html`; upload/validation not tested. | NOT TESTED |
| `profile.html` | Save changes / Cancel | Persist with confirmation or leave without saving. | Redirected to `login.html`; profile changes not tested. | NOT TESTED |
| `profile.html` | Download account data | Download only the signed-in user's data. | Redirected to `login.html`; no account data accessed or downloaded. | NOT TESTED |
| `profile.html` | Delete account, password, confirmation, Cancel, Permanently delete | Show dialog; block deletion until both fields are valid; test only with a test account. | Redirected to `login.html`; destructive flow intentionally not tested. | NOT TESTED |

### AI and learning tools

| Page | Control | Expected | Actual baseline observation | Status |
|---|---|---|---|---|
| `ai-learning.html` | AI Tutor, Quiz, English, Level Up, Notes Summary, Study Planner cards | Entire card opens its corresponding page. | Redirected to `login.html`; cards not visible. | NOT TESTED |
| `ai-learning.html` | Memory Mastery Open; Videos Browse; More/menu/Sign out | Open corresponding pages and use shared navigation behavior. | Redirected to `login.html`; controls not visible. | NOT TESTED |
| `ai-tutor.html` | Four starter prompts; message input | Prompts fill/send; input starts one line at 48px, grows to five lines; Enter sends, Shift+Enter inserts newline. | Redirected to `login.html`; composer not visible. PDF placeholder is `Ask anything...`; current HTML uses `Ask anything…` (single ellipsis character). | NOT TESTED |
| `ai-tutor.html` | Attach/file chooser | Accept text/notes files, show/remove attached name, explain rejection. | Redirected to `login.html`; file interaction not tested. | NOT TESTED |
| `ai-tutor.html` | Dictate; Send | Start/stop voice input and explain unsupported/denied access; disable Send when empty, show typing state, preserve failed message and offer Retry. | Redirected to `login.html`; browser permission, AI service, and send flow not tested. | NOT TESTED |
| `ai-tutor.html` | Copy conversation | Copy transcript and confirm. | Redirected to `login.html`; control not visible. | NOT TESTED |
| `ai-quiz-setup.html` | Subject/topic/notes; question count/difficulty/timer | Require adequate input with errors; pass selected options to quiz exactly. | Redirected to `login.html`; form not visible. | NOT TESTED |
| `ai-quiz-setup.html` | Help me understand; Copy answer; All learning tools | Submit once with loading, show answer or open quiz, handle limits/failure; copy and confirm; open `ai-learning.html`. | Redirected to `login.html`; form/services not tested. | NOT TESTED |
| `quiz.html` | Answer options; Show hint | Select one answer, retain it when navigating back; reveal hint without selecting an answer. | Redirected to `login.html`; quiz not visible. | NOT TESTED |
| `quiz.html` | Previous/Next; Submit quiz | Navigate and disable at ends; warn about unanswered items, submit once, show score/explanations. | Redirected to `login.html`; quiz submission not tested. | NOT TESTED |
| `quiz.html` | Back; Sign out | Warn if quiz progress would be lost. | Redirected to `login.html`; controls not visible. | NOT TESTED |
| `exam-simulator.html` | Continue | Open `ai-quiz-setup.html?mode=exam` with exam mode applied. | Redirected to `login.html`; entry control not visible. | NOT TESTED |
| `english-studio.html` | Level link; Hear pronunciation; Generate AI word | Open `level-up.html`; play audio and load a new word. | Redirected to `login.html`; controls/audio/service not tested. | NOT TESTED |
| `english-studio.html` | Word input/Search; collection name/filter | Show definition or not-found state and support Enter; save and filter words. | Redirected to `login.html`; controls not visible. | NOT TESTED |
| `english-studio.html` | Question box/Ask English tutor; story topic/genre/Generate | Show answer with loading/error; create story and block duplicate submissions. | Redirected to `login.html`; AI service and generation not tested. | NOT TESTED |
| `level-up.html` | AI Learning, English Studio, Memory Mastery, Study Planner links | Open the named pages. | Redirected to `login.html`; links not visible. | NOT TESTED |
| `level-up.html` | XP and level display | Use saved values and show a zero state for new users. | Redirected to `login.html`; saved account values not available. | NOT TESTED |
| `memory-mastery.html` | Subject/topic/notes/count/Generate cards | Generate cards for review before adding them. | Redirected to `login.html`; generation/service not tested. | NOT TESTED |
| `memory-mastery.html` | Add a memory card/fields/Save; Reveal answer | Validate/save once; reveal answer before showing ratings. | Redirected to `login.html`; controls not visible. | NOT TESTED |
| `memory-mastery.html` | Again/Hard/Good/Easy; Search | Record rating, schedule next review, show next card; filter library and show no-results state. | Redirected to `login.html`; library not visible. | NOT TESTED |
| `memory-mastery.html` | Export/Import backup | Download; validate before import and never silently overwrite. | Redirected to `login.html`; no file/data operation performed. | NOT TESTED |
| `notes.html` | New note/Create first note; search/subject filter/sort | Open a blank note; update list immediately as filters/search/sort change. | Redirected to `login.html`; notes workspace not visible. | NOT TESTED |
| `notes.html` | Duplicate/Delete | Duplicate a note; confirm before deletion. | Redirected to `login.html`; note actions not tested. | NOT TESTED |
| `notes.html` | Title/subject/topic/content/Save | Persist; distinguish saved/unsaved state and warn before losing edits. | Redirected to `login.html`; account-backed notes not tested. | NOT TESTED |
| `notes-summary.html` | Subject/topic/notes/file import; Clear notes | Load text and explain unsupported files; confirm before clearing nonempty text. | Redirected to `login.html`; file parsing/clear not tested. | NOT TESTED |
| `notes-summary.html` | Generate summary; Copy summary | Show loading/result/retry while preserving input; copy and confirm. | Redirected to `login.html`; AI service/clipboard not tested. | NOT TESTED |
| `study-plan.html` | PDF file; Add sessions manually; Add reviewed sessions/Cancel import | Parse PDF for review or move to manual form; add only reviewed sessions or discard import. | Route stayed open and was captured at both widths/themes; import actions not interacted with. | NOT TESTED |
| `study-plan.html` | Title/subject/date/start/end/repeat/reminder/Save | Require end after start and save once. | Route stayed open; form was not submitted; persistence not tested. | NOT TESTED |
| `study-plan.html` | Enable reminders; Upcoming/All/Completed | Ask permission and explain denial; filter sessions and mark selected sessions completed. | Route stayed open; permissions and session actions not tested. | NOT TESTED |
| `educational-videos.html` | Search/Search/subject/level filters | Show matching lessons with loading, empty, and error states. | Redirected to `login.html`; controls and service not visible/tested. | NOT TESTED |
| `educational-videos.html` | Video cards; Previous/Next arrows | Open selected lesson in `educational-video-watch.html`; scroll results and disable arrows at ends. | Redirected to `login.html`; controls not visible. | NOT TESTED |
| `educational-videos.html` | Khan Academy/CK-12/OpenLearn/BBC Bitesize | Open external resource safely in a new tab. | Redirected to `login.html`; external links were not clicked (external requests blocked during capture). | NOT TESTED |
| `educational-video-watch.html` | Back to lessons; Save to library; Player | Return to list; save once and show Saved; fit player to width and explain load failure. | Redirected to `login.html`; player/save controls not visible. | NOT TESTED |

### Challenges, support, notifications, and administration

| Page | Control | Expected | Actual baseline observation | Status |
|---|---|---|---|---|
| `challenge.html` | Quick Match; Friends; AI Challenge | Search for opponent with searching/cancel where supported; start an invite; start team/AI match. | Redirected to `login.html`; all challenge modes require an authenticated session and service. | NOT TESTED |
| `challenge.html` | Script-made setup controls | Subject/topic/difficulty/question count/time and AI team size configure the requested room; submit once and show progress/errors. | `challenge.js` source inventory found these controls; protected route redirected before runtime use. | NOT TESTED |
| `challenge.html` | Script-made invite/lobby controls | Copy/open invite link, create another challenge, start challenge, cancel matchmaking, leave challenge view. | `challenge.js` source inventory found these controls; no room/invite/service was exercised. | NOT TESTED |
| `challenge.html` | Script-made game/result controls | Select answer or skip; timer advances/submits; show waiting/results/review and return to challenge. | `challenge.js` source inventory found answer/skip/timer/result controls; no authenticated match was available. | NOT TESTED |
| `notifications.html` | Back; Mark all as read; Refresh | Return, update unread count, and reload list. | Redirected to `login.html`; controls not visible. | NOT TESTED |
| `notifications.html` | Admin title/body/category/audience/Publish | Admin-only form validates, confirms, and publishes once. | Redirected to `login.html`; no admin session or publish action tested. | NOT TESTED |
| `support.html` | Back to dashboard; message box/Send | Return; block empty messages, show sent state, preserve text on failure. | Redirected to `login.html`; support controls/service not visible. | NOT TESTED |
| `admin-support.html` | Dashboard/AI service links; Refresh/search/status filter | Navigate and update support list. | Redirected to `login.html`; admin controls not visible. | NOT TESTED |
| `admin-support.html` | Select user/reply box/Send reply | Disable reply until a user is selected and send once. | Redirected to `login.html`; no admin session or support data. | NOT TESTED |
| `admin-ai.html` | Refresh status/Refresh usage | Reload and display last-updated time/errors. | Redirected to `login.html`; admin service controls not visible. | NOT TESTED |
| `admin-ai.html` | AI Learning/Support inbox/Student AI tools/Sign out | Navigate to named destinations and end session on sign out. | Redirected to `login.html`; admin controls not visible. | NOT TESTED |
| `admin-login.html` | Email/password/Show/Sign in | Validate and submit once; allow password managers/Enter; admin-only sign-in and clear failure. | Route stayed open and was captured; no admin credentials or backend were used. | NOT TESTED |
| `admin-login.html` | Student sign in/Return to regular login/logo | Navigate to the regular login or landing page as appropriate. | Route stayed open; navigation not clicked. | NOT TESTED |
| `admin-setup.html` | Email/password/setup secret; Verify and enable admin access | Never expose/log secret; submit once and show clear success/failure. | Route stayed open; no secret supplied and no admin setup request made. | NOT TESTED |
| `admin-setup.html` | Back to login/logo | Navigate to admin login or landing page. | Route stayed open; links not clicked. | NOT TESTED |
| `admin-dashboard.html` | Overview/Users/Password Recovery/Academic/Reports/Notifications/Audit Logs/Settings | Show only selected section and mark it active. | Redirected to `admin-login.html`; dashboard section controls not visible. | NOT TESTED |
| `admin-dashboard.html` | Support inbox/AI status/Student view; Menu/Refresh/modal close/Sign out | Navigate; operate by mouse and keyboard. | Redirected to `admin-login.html`; admin controls not visible. | NOT TESTED |
| `admin-dashboard.html` | Script-made user table row actions: Details, Activate, Suspend, modal confirm/cancel | Show details; confirm activation/suspension; prevent self-suspension and keep destructive action explicit. | `admin-dashboard.js` source inventory found these actions; authenticated account data unavailable. No account status was changed. | NOT TESTED |
| `admin-dashboard.html` | Script-made recovery row actions: Approve, Reject; verification, issue/copy single-use reset link | Require identity-verification confirmation and method for approval; rejection is explicit; issue/copy a single-use link; allow cancel/close. | `admin-dashboard.js` source inventory found these actions; no recovery request or backend was available. No recovery action was performed. | NOT TESTED |
| `admin-dashboard.html` | Script-made announcement row actions: Edit, Publish, Unpublish | Edit announcement or explicitly change its publish state. | `admin-dashboard.js` source inventory found these actions; no admin session or announcement service was available. | NOT TESTED |
| `admin-preview.html` | Section buttons and menu | Switch sample sections only; never modify real data. | Route stayed open and was captured; no section/menu controls clicked. | NOT TESTED |
| `admin-preview.html` | Go to admin login; Back to login | Open `admin-login.html`. | Route stayed open; links not clicked. | NOT TESTED |

## Conflicts and resolution

The user approved following the PDF consistently. The palette was applied in Phase 2; the Tutor placeholder is scheduled with the AI Tutor work in Phase 5.

| Item | PDF | Previous code | Resolution |
|---|---|---|---|
| Page background (light/dark) | `#F1EFE8` / `#101010` | `#F8F8F5` / `#080808` | Applied in `tokens.css`. |
| Card background (dark) | `#1A1A1A` | `#191919` | Applied in `tokens.css`. |
| Text (light/dark) | `#101010` / `#F1EFE8` | `#111111` / `#FFFFFF` | Applied in `tokens.css`. |
| Muted text (light/dark) | `#5F5D57` / `#ADABA4` | `#63635E` / `#A3A3A3` | Applied in `tokens.css`. |
| Border (light/dark) | `#DCD9D0` / `#32312E` | `#E3E3DF` / `#2C2C2C` | Applied in `tokens.css`. |
| Yellow action/progress color | `#E9C75A` | `#FFC928` | Applied in `tokens.css`. |
| AI Tutor placeholder | `Ask anything...` (three periods) | `Ask anything…` (single ellipsis character) | User approved PDF value; apply and verify in Phase 5. |

## Phase 1 exit record

- Baseline screenshots and this check sheet are recorded. Protected/service-dependent behavior remains unverified without a test account/backend.
- Phase 1 changed no product UI or behavior.

## Phase 2 execution record

- Applied the PDF palette, error colors, reduced-motion support, shared theme metadata, and text-symbol-to-SVG normalization; existing business logic was not changed.
- Browser-tested theme toggle and persistence on `index.html`, `login.html`, and `admin-preview.html`; tested light/dark computed palette on public and admin-preview routes.
- Responsive sample check on `admin-preview.html`: CSS widths 360px, 767px, and 1280px in both themes; no horizontal overflow. `login.html` also checked at 360px.
- Keyboard focus was visible on the login page. Reduced-motion emulation reduced button animation/transition duration to `0.01ms`.
- Shared scripts passed `node --check`; browser runs reported zero console/page errors on the tested routes.
- Phase 2 is complete. Full coverage of all routes remains in Phase 7.

## Phase 3 execution record

- Restyled the public landing and account surfaces with shared PDF palette, 44px controls, 8px/12px form radii, centered account cards, and compact public-page cards. Existing landing and auth JavaScript, routes, form validation, track-dependent fields, and password show/hide behavior were preserved.
- Tested `index.html`, `login.html`, `register.html`, and `reset-password.html` in a browser at CSS widths 360px, 768px, and 1280px in both themes. The browser's request-to-CSS scaling was verified separately; at 360px CSS, document width and scroll width matched and no horizontal overflow was observed on the tested public/account pages.
- Light theme: landing hero/card backgrounds computed to `#FFFFFF`, page background to `#F1EFE8`, account card backgrounds to `#FFFFFF`, labels to 14px, inputs to 16px, and primary controls at 44px/48px. Dark theme: page/background and card token application was verified; account cards are required to use `#1A1A1A` and are no longer allowed to inherit the page gradient.
- Interactive landing checks passed: mobile menu opened/closed with Escape and outside click, pathway tabs changed content and `aria-pressed`, and FAQ details opened. The mobile menu fix preserves the SVG until the outside-click handler completes.
- Interactive account checks passed: password/show controls and track-dependent higher-institution fields remained functional; invalid login submission produced an existing validation/API error state without credentials or account data.
- Static and browser service calls against the unauthenticated local frontend produced expected 404 responses for `/api/auth/admin/bootstrap-status` and login/submission API requests; no backend/session state was used. These calls are NOT TESTED for account creation, login, or admin setup success.

## Phase 4 execution record

- Restyled the secondary-school dashboard, university dashboard, and profile shells with flat PDF-compatible page/card surfaces, 12px cards, 8px inputs, 44px controls, and 999px pill actions. Existing data, navigation, dialogs, sidebar behavior, and account flows were preserved.
- Browser-tested responsive shells with a throwaway local token at CSS widths 360px, 768px, and 1280px in light and dark themes. Routes remained open; page/card token values computed to `#F1EFE8`/`#FFFFFF` in light and `#101010`/`#1A1A1A` in dark.
- Verified 12px card radius and 44px representative action height on the dashboard. Mobile and tablet checks showed no horizontal overflow at the tested browser scaling widths.
- Verified the profile delete-account dialog opens and its Cancel control closes the dialog without submission. Download/export, save changes, profile picture upload, sign-out, subject/course/assessment mutations, and deletion were not executed.
- Verified the university and profile responsive navigation/shell state. A 404/CORS or unavailable external account service prevented live account-backed content from loading with the throwaway token; these are NOT TESTED results for live data, GPA/GPA calculations, persistence, and account operations.

## Visual refinement execution record

- Increased landing, shared app header, dashboard/mobile navigation, generated/native sidebars, and dropdowns to a 20px/150% saturate glass blur with theme-aware light/dark surface opacity.
- Audited and normalized legacy shared palette variables and inline/admin surfaces to `#101010`, `#F1EFE8`, `#E9C75A`, `#1A1A1A`, `#FFFFFF`, `#5F5D57`, `#ADABA4`, `#DCD9D0`, and `#32312E`.
- Reduced the two landing preview media heights to a responsive 220–360px range while preserving width and aspect-balanced cropping.
- Centered landing pillar and feature icon containers with 42px grid alignment.
- Set light-mode tool videos to a clear `filter: none`; retained dark-mode brightness/saturation and the theme-aware scrim.
- Reduced AI Tutor composer panel and text area to a 63–65px panel with a 44px typing field and 44px controls, preserving attach/dictate/send behavior.
- Added closed-state visibility/pointer handling to the off-screen Quick Notes drawer to prevent it contributing to horizontal page overflow.

## Final light-mode colour hierarchy record

- Enforced light page backgrounds as `#F1EFE8` and Pure White `#FFFFFF` surfaces across landing, auth, dashboard, profile, tools, navigation, cards, dropdowns, modals, inputs, and shared AI surfaces.
- Enforced black `#101010` primary text and black primary buttons with white `#FFFFFF` labels/icons; secondary controls remain white with dark text and subtle borders.
- Limited yellow `#E9C75A` to selective accents, selected states, progress indicators, and highlights; removed obsolete competing yellow/grey light-mode values.
- Preserved and guarded dark mode as `#101010` page, `#1A1A1A` cards, `#222222` secondary surfaces, `#F1EFE8` text, `#ADABA4` secondary text, `#32312E` borders, and `#E9C75A` accent.
- Verified representative landing, login, dashboard, profile, and AI Tutor routes at mobile/tablet/desktop widths in both themes. Light page/card/header/sidebar values matched `#F1EFE8`/`#FFFFFF`; primary button backgrounds matched `#101010` with white text.
- Verified AI Tutor composer at 44px typing height and 44px controls, with 63–69px panel height across tested widths. Dark AI Tutor composer surfaces now use `#1A1A1A`.

## Premium motion system record

- Added shared motion tokens and utilities in `motion-system.css` and `motion-system.js`, loaded by `global-theme.js` on all 29 HTML routes.
- Implemented restrained 3D card tilt, cursor spotlight, magnetic primary controls, active-navigation indicators, reveal staggering, numerical counter hooks, progress-ring drawing, quiz-answer press feedback, Tutor message entrance, dropdown/modal/menu entrances, and shimmer utilities.
- Uses transform/opacity-first transitions, caps pointer effects to fine desktop pointers, disables tilt on touch and reduced-motion modes, and applies 0.01ms transition/animation durations under `prefers-reduced-motion`.
- Browser-tested landing reveal/tilt/spotlight behavior, mobile overflow, AI Tutor submission state, theme switching, and reduced-motion mode. The landing page showed 19 reveal targets, 4 initially visible, and a 2-degree-scale pointer tilt with cursor spotlight.
- Backend suite remains green: 75 tests, 69 passed, 6 skipped, 0 failed.
- Live AI, tutor, quiz, account, and backend-dependent interactions remain limited by unavailable external/CORS account services; motion feedback was implemented without changing those business flows.

## Strict dark-mode three-colour record

- Replaced dark shared card/surface tokens with `#333333`, while preserving `#101010` as the page canvas and `#E9C75A` as the accent/action colour.
- Added a final dark-mode shared override for pages, cards, panels, navigation, sidebars, dropdowns, modals, inputs, and dynamically generated content.
- Primary and destructive-confirmation actions use yellow backgrounds with black text/icons; secondary actions use grey backgrounds with soft-white text.
- Mapped legacy red/pink state values to yellow in quiz timers, errors, profile danger states, and admin status feedback.
- Verified landing, login, dashboard, profile, university, AI Tutor, and quiz route shells in dark mode at mobile/tablet widths. Main backgrounds computed to `#101010`, major nav/card surfaces to `#333333`, and primary yellow buttons to `#E9C75A` with black text.
- Verified AI Tutor send action is `44px`, yellow, with black icon/text; its composer and panel use `#333333`.
- Verified light mode remains unchanged: page `#F1EFE8`, cards/navbar/sidebar `#FFFFFF`, primary buttons `#101010`, and white text.

## Study Tracer navigation redesign record

- Created branch `redesign/dark-dashboard-navigation` without resetting existing work.
- Added a dark dashboard-only visual system using `#0A0A0A`, `#111111`, `#161616`, `#2E2E2E`, `#FFFFFF`, `#AAAAAA`, and `#FFC928`, with no gradients or glows.
- Replaced the generated desktop sidebar with the requested links: Dashboard, AI Tutor, Notes, Quiz, Study Plan, Videos, Profile, and Settings.
- Added the desktop top-bar route search. This searches existing route names only; it does not search account or academic records.
- Replaced the phone bottom bar with Home, Learn, Plan, Profile, and More. More opens the remaining links in the existing navigation menu.
- Added the AI Tutor placeholder `Ask anything…` on the Tutor composer.
- Added dynamic dashboard greeting, next scheduled study task, and assessment-coverage-based weekly progress. Missing/empty next tasks and weekly totals are shown honestly rather than invented.
- Desktop verified at 1280px CSS: exact sidebar, top-bar search, and card palette checks passed; no horizontal overflow.
- Phone verified at 360px CSS: bottom bar labels, hidden sidebar, route More menu, and no horizontal overflow passed.
- Redirect and service-dependent controls may remain unavailable without a valid test session/backend. Live account APIs were not used for destructive or data-changing tests.
