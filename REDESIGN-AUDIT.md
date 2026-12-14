# Nile admin — redesign audit (step 1)

Date: 14 December 2026. Repo: `nile-admin` (Vite + React 18 + React Router 7 + TanStack Query + Tailwind 3.4).
Scope of this document: audit only. No code changed.

---

## 0. Working tree before any work

```
 M src/api/client.ts
 M src/pages/StoreFollow.tsx
?? Main.png
```

Two files are already modified and not committed. I will not touch them until you confirm, and I will not
fold them into a redesign PR. `Main.png` (the design-system screenshot) is untracked.

Baseline build: see "Baseline checks" at the end.

---

## 1. Routes and screens

19 authenticated screens, 2 public screens, 1 shell, 3 modals.

| # | Route | Screen | File | Lines | Primary job |
|---|-------|--------|------|-------|-------------|
| 1 | `/` (index) | Overview (home) | `pages/Overview.tsx` | 750 | Read platform metrics |
| 2 | `/merchants` | Merchants list | `pages/Merchants.tsx` | 153 | Find a store |
| 3 | `/merchants/:storeId` | Store follow (8 tabs) | `pages/StoreFollow.tsx` | 1288 | Act on one store |
| 4 | `/orders` | Orders list | `pages/Orders.tsx` | 130 | Find an order |
| 5 | `/payments` | Payments list + detail | `pages/Payments.tsx` | 89 | Trace a payment |
| 6 | `/settlements` | Settlements | `pages/Settlements.tsx` | 90 | Approve payouts, export CSV |
| 7 | `/support` | Support inbox + thread | `pages/Support.tsx` | 229 | Reply to merchants |
| 8 | `/tasks` | Tasks | `pages/Tasks.tsx` | 205 | Internal to-do list |
| 9 | `/office-hours` | Office hours | `pages/OfficeHours.tsx` | 152 | Edit one config form |
| 10 | `/transfers` | Bank transfers | `pages/Transfers.tsx` | 150 | Move money to a bank account |
| 11 | `/logistics` | Logistics (3 tabs) | `pages/Logistics.tsx` | 267 | Shipments, webhooks, wallets |
| 12 | `/cac` | CAC registrations | `pages/Cac.tsx` | 208 | Review filings |
| 13 | `/marketing/blast` | Marketing blast | `pages/MarketingBlast.tsx` | 100 | Send a campaign |
| 14 | `/marketing/ai` | Marketing monitor | `pages/MarketingAi.tsx` | 20 | **Stub — no endpoint exists** |
| 15 | `/marketing/email` | Email marketing | `pages/EmailMarketing.tsx` | 103 | Sending health, retry |
| 16 | `/admins` | Admins | `pages/Admins.tsx` | 412 | Manage admin accounts |
| 17 | `/users` | Users | `pages/UsersPage.tsx` | 131 | Browse all accounts |
| 18 | `/sessions` | My sessions | `pages/MySessions.tsx` | 129 | Revoke own devices |
| 19 | `/login-activity` | Login activity | `pages/LoginActivity.tsx` | 67 | Audit sign-ins, revoke |
| 20 | `/health` | System health | `pages/Health.tsx` | 69 | Check 5 services |
| 21 | `/sign-in` | Sign in | `pages/SignIn.tsx` | 98 | Public |
| 22 | `*` | Not found | `pages/NotFound.tsx` | 16 | Public |
| — | shell | Sidebar + header | `components/Shell.tsx` | 353 | Frame for 1–20 |
| — | modal | Upgrade plan | `pages/merchants/UpgradePlanModal.tsx` | 190 | Written |
| — | modal | Upgrade user to admin | `pages/admins/UpgradeAdminModal.tsx` | 83 | Written |
| — | modal | Change user role | `pages/users/RoleModal.tsx` | 97 | Written |

Total UI: **4 700 lines** of the 7 484 in `src`.

---

## 2. Shared components (today)

`src/components/ui.tsx` (247 lines) exports:

`Button` (4 variants), `Field`, `Input`, `PasswordInput`, `Textarea`, `Select`, `Badge` (5 tones),
`statusTone`, `Card`, `PageHeader`, `StatCard`, `Spinner`, `EmptyState`, `ErrorState`, `Pagination`,
`Skeleton`, `TableSkeleton`, `Modal`.

`components/Shell.tsx` owns the sidebar, header, mobile drawer, skip link, idle-timeout wiring and identity card.

### Gaps against the step-2 list

| Required | State |
|---|---|
| Button, Field, Input, Select, PageHeader, EmptyState, ErrorState, Skeleton | exist, need token + type-scale rework |
| StatusChip | `Badge` — but design system wants a leading dot and a fixed status vocabulary |
| Table | **missing** — every page writes raw `<table class="min-w-full">` |
| Checkbox | **missing** — raw `<input type="checkbox">` in 3 places, styled 3 ways |
| Switch | **missing** — office hours uses a checkbox for an on/off setting |
| Segmented | **missing** — Logistics builds pills, StoreFollow builds underline tabs, activity builds a filter row |
| Toast | `sonner` only, default theme; design system shows a dark ink toast |
| Banner | **missing** — warning/success bars are hand-built in 4 places |
| ConfirmDialog | **missing** — 4 different destructive patterns (see §5) |
| Sidebar | inside `Shell.tsx`, not a component |

---

## 3. Duplicated and hard-coded styles

### 3.1 Duplicated code, same intent

| Pattern | Copies | Where |
|---|---|---|
| `const focusRing = "…ring-brand-500…"` | 3 | `Shell.tsx`, `Overview.tsx`, `StoreFollow.tsx` (+ global `:focus-visible` in `index.css`) |
| Card-with-header (`Panel`) | 2 | `Overview.tsx:138`, `StoreFollow.tsx:993` — different props, same markup |
| Label/value row (`Detail`) | 2 | `StoreFollow.tsx:1017`, `Payments.tsx:88` |
| Pager | 2 | `ui.tsx` `Pagination`, `StoreFollow.tsx:1254` `Pager` (adds "1–25 of 340") |
| Skeleton | 2 | `ui.tsx`, plus a private copy in `Overview.tsx:54` |
| Modal overlay markup | 3 | `ui.tsx` `Modal`, `Cac.tsx:180`, `Admins.tsx:330` (the last two are hand-rolled) |
| Raw table | 11 files | Orders, Payments, Merchants, Settlements, Admins, Users, MySessions, LoginActivity, Cac, Logistics, StoreFollow |
| Loading state | 5 forms | `Spinner`, `TableSkeleton`, `PanelSkeleton`, `PageSkeleton`, private `Skeleton` |
| Status → colour | 4 forms | `statusTone()`, inline ternaries in `StoreFollow` and `LoginActivity`, `admin.active ? "success" : "danger"` |
| Currency default | 5 uses | `formatMoney(x, "NGN")` in Settlements, though stores carry `currency` |

### 3.2 Raw values inside components

| Value | Where | Note |
|---|---|---|
| `#f5f8f5` | `index.css:13`, `SignIn.tsx:51` | two copies of an off-palette page colour |
| `text-[9px]`, `text-[10px]`, `text-[11px]`, `text-[13px]`, `text-[28px]` | Overview chart, nav labels, StoreFollow | below the 12 px floor, or off the 12/14/16/18/28/40 scale |
| `bg-emerald-*`, `bg-amber-*`, `bg-purple-*`, `bg-sky-*` | `lib/activity.ts` (`ACTIVITY_META`), Overview, Admins | four colour families outside the palette; `purple`/`sky` appear nowhere in the design system |
| `rounded-md` / `rounded-lg` / `rounded-xl` / `rounded-full` | mixed everywhere | no rule for 6 (control) vs 8 (card) vs 12 (panel) |
| `shadow-card` | `index.css` | one bespoke shadow token |
| `Inter` | `tailwind.config.js` | font is declared but never loaded (no `<link>`, no local file) |

Only real hex in components is the `#f5f8f5` above. Good starting point for "no raw hex in components".

### 3.3 Tailwind tokens today

`ink` (50→900, grey-blue, 7 stops) and `brand` (green, 7 stops), `shadow-card`, one font family. There is
**no** `ui` namespace, no semantic colour, no radius/spacing scale, no font-size scale.

---

## 4. Real status values (from types and API calls)

`statusTone()` currently decides a colour from a fixed string list. Below are the values the console can
actually receive.

| Domain | Source | Values | Wrong tone today |
|---|---|---|---|
| Order | `Orders.tsx` filter list, `byStatus` | `PENDING`, `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `COMPLETED`, `CANCELLED`, `REFUNDED` | `CONFIRMED`, `SHIPPED`, `DELIVERED`, `COMPLETED`, `REFUNDED` all fall through to **neutral grey**. Delivered reads as "nothing happened". |
| Payment | `Payments.tsx` filter list | `PAID`, `PENDING_PAYMENT`, `FAILED`, `REFUNDED`, `PARTIALLY_REFUNDED`, `AUTHORIZED`, `VOIDED` | `PENDING_PAYMENT`, `PARTIALLY_REFUNDED`, `AUTHORIZED`, `VOIDED`, `REFUNDED` → grey |
| Store | `AdminStore.status` | `ACTIVE`, `SUSPENDED` (filter offers only these) | ok |
| Store approval | `AdminStore.storeApproval` | `APPROVED`, `PENDING`, `REJECTED` (inferred from tone list; not enumerated in code) | **unverified** — not typed as a union |
| Subscription | `statusCounts`, `follow.subscription.status` | `ACTIVE`, `PENDING`, `CANCELLED`/`CANCELED`, `EXPIRED` | `CANCELLED` → danger, `EXPIRED` → danger; spelling variant `CANCELED` → grey |
| Settlement batch | `Settlements.tsx` filter | `PENDING`, `COMPLETED`, `FAILED` | `COMPLETED` → grey |
| Bank transfer | `BankTransfer.status` | not enumerated in the UI | **unverified** |
| Support ticket | `ops.ts` `TICKET_STATUSES` | `OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED` | ok |
| Ticket priority | `TICKET_PRIORITIES` | `LOW`, `NORMAL`, `HIGH`, `URGENT` | not toned; rendered as plain text |
| Task | `ops.ts` `TASK_STATUSES` | `TODO`, `IN_PROGRESS`, `BLOCKED`, `REVIEW`, `DONE`, `CANCELLED` | ok |
| Task priority | `TASK_PRIORITIES` | `LOW`, `MEDIUM`, `HIGH`, `URGENT` | toned via `statusTone(priority)` → `HIGH`/`URGENT`/`MEDIUM` all **grey**. Urgent does not stand out. |
| CAC | `Cac.tsx` filter, `CAC_DECISIONS` | `SUBMITTED`, `UNDER_REVIEW`, `INFO_REQUIRED`, `PROCESSING`, `APPROVED`, `REJECTED` | `SUBMITTED` → grey |
| Auth event | `LoginActivity.tsx` | `LOGIN_SUCCESS`, `LOGIN_FAILED`, `REFRESH`, `LOGOUT`, `SESSION_REVOKED` | handled by inline ternary, twice |
| Session | `SessionSummary.status` | `active`, `expired`, `signed-out` (lowercase) | handled by wrapping in `status === "active" ? "ACTIVE" : …` in 4 places |
| Admin role | `auth/store.ts` | `ADMIN`, `SUPERADMIN` | ok |
| Platform role | `RoleModal.tsx` | `ADMIN`, `SUPERADMIN`, `STORE_OWNER`, `USER` | ok |
| Plan | `merchants.ts` | backend `BASIC PLAN`, `BUSINESS PLAN`, `PRO PLAN`; UI labels Starter, Growth, Pro | mapping is correct but lives only in `UpgradePlanModal` |
| Webhook log | `Logistics.tsx` | derived: `processed` / `failed` from `row.error` | ok |

**For step 2 I propose one `STATUS` map** with the design-system semantics: pending = warning,
processing/in transit = info, delivered/paid/active = success, cancelled/refunded/failed = danger-tint or
neutral-tint, plus a separate `PRIORITY` map (low neutral, medium neutral, high warning, urgent danger).
Refunded stays neutral-by-design in the screenshot; I will follow the screenshot, not the old `danger`.

---

## 5. Usability problems per screen

### Shell (`Shell.tsx`)
- **Two `<h1>` on every page**: the header renders `current.label` as `<h1>` and `PageHeader` renders the
  page title as `<h1>`. The same word appears twice (e.g. "Merchants" in header, then "Merchants" in page).
- Header title is derived from the route, not the page, so `/merchants/:id` says "Merchants" while the page
  is about one store.
- Sidebar: 21 links in 4 groups, all same weight; no badge for pending work; active state is a 4 px green
  bar plus tint — it works, but 11 px uppercase group labels are below the 12 px floor.
- Mobile drawer has no focus trap, no `aria-modal`, no body scroll lock. Escape works, overlay click works.
- Role badge (`ADMIN`) sits in the header next to the avatar and duplicates what the account card already says.
- `bg-ink-50` page background (`#f7f7f8`) is already correct — one of the few tokens that matches.
- Icons are already one outline set (`lucide-react`), 16 px. Design system asks 20 px in navigation.

### Overview / home
- **No "what needs action"**: it opens on lifetime money totals. Pending orders, unapproved settlements,
  open tickets and low stock are all missing even though the data exists elsewhere.
- 5 independent queries; when one fails, only its card shows an error, but "Refresh" spins all five.
- Chart axis labels are 9–10 px. `Peak day` and `Daily average` sit in grey boxes that read as buttons.
- "Active subscription value" is shown twice (metric card and panel header badge) with the same number.
- Footer line "Platform analytics · Updated 3 minutes ago" is very low contrast (`ink-400`, 3.1:1).
- Empty/error states exist for every panel — this is the best-behaved page. Good base for the design system.

### Merchants
- Search fires a request on every keystroke (no debounce, no submit). Filters are `useState`, so they are
  lost on refresh, back and link sharing.
- Status filter offers only Active/Suspended though the table also shows an approval chip.
- Table has no sorting. Pagination is Previous/Next only, no jump, no page size.
- "Open" is styled `btn-secondary` inside a table cell — a full button on every row competes with the page.
- No loading skeleton (plain spinner), which makes the table jump when rows arrive.

### Store follow (1288 lines, 8 tabs)
- Highest-risk page. Bugs first:
  - `console.log(data, "DATA DATA")` at line 228 — left over debug output.
  - Tabs are URL-backed (good) but per-tab page numbers are React state, so back/forward loses the page.
  - `approve`/`revoke` mutations have no optimistic state; the second confirmation is an inline two-step
    button that auto-disarms in 5 s and is easy to miss.
- One title, two badges, four dots-separated facts and three header buttons; on 390 px the header wraps into
  four rows before the tabs.
- "Change plan" is disabled for `ADMIN` with only a `title` tooltip — invisible on touch.
- Sticky tab strip uses `top-0` and a hand-tinted background (`bg-ink-50`) that will break when the page
  background changes.
- `Detail` rows truncate values (`truncate` on the value column), so long emails and IDs are cut with no
  way to read them.
- No unsaved-changes concept here, but the plan modal can close by pressing the overlay (it cannot, actually
  — see modal note) and loses the chosen plan.

### Orders
- Store column shows `storeId.slice(0, 10)` in mono — the merchant name is available elsewhere but not
  joined here. Operators cannot recognise the store.
- Search placeholder says "Order number or customer"; there is no debounce and no clear button.
- No column sorting, no date range, though the API accepts `startDate`/`endDate`.
- Payment and status both render as chips of equal weight, so the row has two competing signals.

### Payments
- Filters are three bare inputs with placeholder-only labels (Store id, Provider) — **no visible labels**,
  so the values are unreadable once typed. Fails the form rule in step 3.
- "Inspect" opens a detail block *below* the table, out of view after the click.
- `Detail` labels are 11 px uppercase; failure reason and store id are `break-all` mono.
- No date filter even though API supports it.

### Settlements
- Two destructive flows in one screen, both wrong for step 3:
  - `window.confirm("Approve 3f2a91c8?")` — native dialog, names a raw id fragment, no consequence text.
  - Bulk approve uses `window.confirm` too, and the button is enabled only via checkbox count.
- "Pending" table and "All batches" table duplicate five of six columns. Two tables, two filtrations.
- `PENDING` batch rows show `Approve` even while another approval is running (only `loading` is bound).
- Hard-coded `"NGN"` in 5 places; a non-NGN store would show the wrong currency.
- CSV download is an icon-only button with a `title` but **no `aria-label`**.

### Support
- Master/detail is a 2/5–3/5 grid, so at 768 px the thread is ~280 px wide.
- The ticket list is a scroll box with `max-h-[32rem]` — a nested scroller inside a page scroller.
- Status and priority are `<select>` controls that **write on change**, with no confirm and no undo. A
  mis-click closes a ticket silently.
- Reply box has no label (placeholder only) and no character feedback.
- No search filter, though the API accepts `search`.

### Tasks
- Priority chip uses the status tone map, so Urgent is grey (see §4).
- Status is a `<select>` per row that writes immediately on change.
- "New task" toggles a form above the list, pushing the list down; the button label changes to "Close".
- No assignee control even though `Task.assignee` exists.
- Required `description` is enforced by the browser only; no inline errors.

### Office hours
- A checkbox for the main on/off setting; design system asks for a Switch.
- Timezone, opening/closing time and active days are free-text (`"Africa/Lagos"`, `"09:00"`, `"Mon,Tue,…"`)
  with hints only. A typo is accepted by the browser.
- No unsaved-changes warning when leaving the page.
- Saving has no success state on the page, only a toast.

### Bank transfers
- Page is gated on pasting a **store id** by hand — no picker, no search. The user must go to Merchants,
  copy an id, come back. This is the biggest UX gap in the console.
- "Initiate transfer" moves real money but asks for a `bankAccountId` as free text; there is no account
  preview (bank, last 4, verified state) and no confirmation dialog.
- Amount has no currency label in the field, only in the page copy.

### Logistics
- Tabs are hand-built pills; the `Sync couriers` action (a real side effect) has no confirmation.
- Shipment and webhook rows are cast to `Record<string, unknown>` and every field is `String(row.x ?? "—")`.
  The table can show `—` for every column and still look "fine".
- `Webhook logs` has no filter by result, though failure is the interesting case.
- Shibubble wallet list has no error/empty distinction for `—` amounts.

### CAC registrations
- Hand-rolled modal: **no Escape, no focus trap, no `aria-modal`, no overlay click**.
- The decision `<select>` defaults to `UNDER_REVIEW`, so "Decide" → "Apply decision" can send an
  under-review decision by accident.
- `INFO_REQUIRED` is a decision but the note field is a single-line `Input`, not a textarea.
- No document preview, though the application is a filing review.

### Marketing blast
- Sends immediately, but no preview, no test send, no recipient count, and the submit button says only
  "Send campaign". The warning card sits beside the form, not in the flow.
- `HTML body` is a code textarea; there is no rendered preview.
- No unsaved-changes warning; the form is long and resets on success.

### Marketing monitor (stub)
- Reachable from the sidebar but permanently "Not available". Per the brief I report it, I do not remove
  it. Options: keep the route, hide the nav item, or show it under "Unavailable". Needs your call.

### Email marketing
- Metric cards are generated from **whatever numeric keys the API returns**, with
  `key.replace(/([A-Z])/g, " $1")` and uppercase — so labels can read "TOTAL SENT" or be meaningless.
- `overview.data?.responseObject` / `.data` probing means the shape is unknown; unverified against the API.
- Retry is a one-click action on a failed campaign with no confirm (it re-sends email).

### Admins
- Three destructive/privileged actions per row, each one click and no confirm: deactivate, promote to
  SUPERADMIN, reset password. Deactivate and role change are immediate.
- "Reset password" opens a hand-rolled modal (same a11y gaps as CAC).
- Page footer contains a legend: "Status colours: active / deactivated" — debug copy that should not ship.
- Create-admin form mixes a checkbox, a conditional conflict banner and a second mutation inside the form.
- "Upgrade existing user" and "Add admin" are two primary buttons on one page.

### Users
- `user.role?.includes("ADMIN")` treats `SUPERADMIN` as admin (fine) but `name.includes` style matching
  would also catch any future `NONADMIN`-like role.
- `RoleModal` can assign `STORE_OWNER` / `USER` through `modifyPlatformUser`; the modal does not say this
  removes admin access. No confirm for a permission downgrade.
- Table has no filter by role.

### My sessions
- "Revoke" is destructive, immediate, and **has no confirm**.
- On the current browser it shows a toast telling the user to use the header button instead — a dead end
  presented as an error.
- `describeDevice` comparison (`session.device === thisBrowser`) is the only way to identify "this browser";
  two identical devices are indistinguishable.

### Login activity
- Two tables on one page, both paginated independently, both with their own `Pagination`.
- Filter applies to auth events only; the sessions table below ignores it, which is confusing.
- `Revoke` is one click, no confirm.
- Event type is `replaceAll("_", " ")` in caps: "LOGIN SUCCESS", not sentence case.

### System health
- No error state at all: `checkHealth` swallows every failure, so the only error is a red dot.
- `Last checked` uses `query.dataUpdatedAt`, which is the *start* of the request.
- Row has a coloured dot with no text alternative except the badge on the right; acceptable but the dot is
  the primary signal.

### Sign in
- Raw hex gradient `to-[#f5f8f5]`; logo is `nile_logo.png` at h-12 with `alt="Nile"`.
- Error is a plain `<p role="alert">` inside `.card`; no association with the fields.
- No "forgot password" path (may be out of scope; flagging only).

### Not found
- Standalone page outside the shell, so a signed-in user loses the sidebar on a typo. Back link says
  "Back to overview".

### Modals (all three)
- `ui.tsx` `Modal` renders `fixed inset-0` with no `role="dialog"`, no `aria-modal`, no labelled title id,
  no Escape handler, no focus trap, no `onClose` on the overlay (the prop is accepted and never used).
- Not rendered in a portal, so a parent with `overflow-hidden` can clip it.

---

## 6. Things that look broken (reported, not fixed)

1. `console.log(data, "DATA DATA")` in `StoreFollow.tsx:228` (in an already-modified file).
2. `DELIVERED`, `COMPLETED`, `CONFIRMED`, `SHIPPED` render as grey chips (status map gap).
3. `statusTone(task.priority)` — Urgent is grey.
4. `window.confirm` in Settlements (two places) — native dialog, raw id text.
5. Two `<h1>` per page.
6. Hard-coded `"NGN"` in Settlements.
7. Admins page ships a "Status colours:" legend to users.
8. `Modal.onClose` never fires from Escape or overlay.
9. Orders shows a truncated store id, not the store name.
10. `MarketingAi` is a nav item with no capability behind it.
11. `src/api/client.ts` and `src/pages/StoreFollow.tsx` have uncommitted changes — I need to know whether
    they are yours in progress.

---

## 7. Two items I cannot resolve alone

1. **Builder `editor-*` tokens.** The brief says the builder's tokens must match, and that storefront
   colours and breakpoints stay unchanged. This repo has **no storefront theme and no builder**: the only
   theme file is `tailwind.config.js` (`ink`, `brand`, `shadow-card`, one font). Those live in another
   repo. I will add `ui.*` here and export the palette as one source of truth (a small
   `src/lib/tokens.ts` or a shared preset) so the builder can import the same values. I need the builder
   repo path, or your confirmation that the admin repo is enough for now.
2. **Poppins.** Not installed and not loaded. `public/` has only two logo files. Options: Google Fonts
   `<link>` (network dependency, slower first paint) or self-hosted `woff2` in `public/fonts` (needs the
   files). I recommend self-hosted 400/500/600, and I need either the files or permission to fetch them.

Also needed before step 3 screenshots: a way to reach populated states. Either an admin test account
(email + password) or a mock API. Without one, my "before" and "after" images can only show sign-in, empty
and error states.

---

## 8. Proposed order (one PR per row)

Order is chosen so each screen only needs primitives that already exist, and so the pattern-heavy lists
settle before the money screens.

| PR | Scope | Why here |
|---|---|---|
| 0 | Foundations: `ui.*` tokens, type/radius/spacing scale, Poppins, `src/lib/tokens.ts`, primitives (`Table`, `Checkbox`, `Switch`, `Segmented`, `StatusChip`, `Banner`, `ConfirmDialog`, `Toast` theme), `STATUS`/`PRIORITY` maps | Everything after depends on it. No screen changes. |
| 1 | Shell + Sidebar: one `<h1>`, task-grouped nav, 20 px icons, badges for pending work, drawer with focus trap; Sign in; Not found inside the shell | Frame first, so every later screenshot shows the real frame. |
| 2 | Overview → Home: "Needs action" first (pending orders, settlement approvals, open tickets, plan expiries), then metrics; fix chart type scale | Defines the card/panel/metric patterns used everywhere. |
| 3 | Merchants list: URL filters, debounce, sortable columns, numbering, skeleton | Sets the list pattern. |
| 4 | Store follow: split the 1288-line file into tab panels, fix the console.log, URL-backed paging, a11y header | Biggest page; uses list + detail patterns from 3. |
| 5 | Orders | Reuses list pattern; needs the status map from PR 0. |
| 6 | Payments: visible labels, inline detail drawer, date filter | Form + detail pattern. |
| 7 | Settlements: `ConfirmDialog` with item + consequence, one table instead of two, currency from data, labelled download | First destructive money screen, after `ConfirmDialog` exists. |
| 8 | Support: master/detail responsive, labelled reply, confirm on close, search | |
| 9 | Tasks: priority map, inline edit with confirm, "New task" as a modal | |
| 10 | Admins + Users: one primary per page, confirm on deactivate/role/reset, drop the debug legend, shared modals | Permission changes, needs `ConfirmDialog`. |
| 11 | My sessions + Login activity: confirm revoke, sentence-case events, one filter bar | |
| 12 | Logistics: segmented tabs, typed rows, webhook result filter | |
| 13 | CAC: `ConfirmDialog` modal, no default decision, note as textarea | |
| 14 | Office hours: Switch, real time/day controls, unsaved-changes warning | |
| 15 | Bank transfers: store picker (reuse merchant search), account preview, confirm before transfer | Depends on PR 3's search. |
| 16 | Marketing: blast preview + confirm, email metrics from a known shape, decide the monitor stub | Last because the data shapes are the least certain. |
| 17 | System health + final pass: cross-screen 390/768/1280 check, contrast and focus audit | |

Notes on the order:
- Home is second, not last, because the brief puts "what needs action" first; it needs link targets that
  do not exist yet, so it will link to the current routes and grow as later PRs land.
- Admins/Users are one PR because they share `RoleModal`/`UpgradeAdminModal` and the same confirm pattern.
- Marketing is last because `EmailMarketing` probes three possible response shapes, so its "before" state
  is the least verifiable.

---

## Baseline checks

Recorded before any change, so later PRs can be compared. `node_modules` is present.

| Check | Result |
|---|---|
| `npm run typecheck` | **passes**, exit 0 |
| `npm run lint` | **1 error, 2 warnings** (see below) |

```
Shell.tsx:157  error  Definition for rule 'react-hooks/exhaustive-deps' was not found
ui.tsx:224     warn   'onClose' is defined but never used
Overview:225   warn   'totalPlanCount' is assigned but never used
```

Two of these confirm findings above: `Modal` never uses `onClose` (§5), and `Overview` computes a total it
never renders. The rule error means the ESLint config references `eslint-plugin-react-hooks` but the plugin
is not installed — a tooling gap, not a UI issue. I am not fixing it as part of the redesign unless you say so.
