# MatchDay — Project Context & Architectural Audit

**Document Version:** 1.1.0  
**Audit Date:** November 7, 2026  
**Auditor:** Lead Developer  
**Status:** Full-Stack Transition (Phase 4A Complete)  

---

## 1. Project Overview

**MatchDay** is a web-based football platform created for casual and amateur footballers. Its mission is to provide an accessible digital hub where players can:
- **Discover casual friendly matches** nearby matching their schedule, format preference, and skill level.
- **Organize and host matches**, managing venue details, squad sizes, and match configurations.
- **Connect with local players and squads**, building community football networks.

### Current Implementation Status
The application is a full-stack platform featuring:
- A responsive React 19 frontend SPA built with Vite, Tailwind CSS, CoreUI icons, and dark-theme CSS.
- Complete frontend workflows for Dashboard, Match Discovery (`/find-matches`), Match Creation (`/create-match`), Personal Match Management (`/my-matches`), Calendar (`/calendar`), and Profile Settings (`/settings`).
- A dedicated Node.js + Express backend server located in `server/`, configured with Mongoose for MongoDB Atlas connectivity, CORS, centralized error handling, and a health endpoint (`GET /api/health`).

---

## 2. Technology Stack

### Frontend Core
- **Framework:** React 19.2.8 (`react`, `react-dom`)
- **Build Tool & Dev Server:** Vite 8.2.0 (`@vitejs/plugin-react` 6.0.4)
- **Client-Side Routing:** React Router DOM 7.18.2 (`react-router-dom`)
- **Module Format:** ECMAScript Modules (`"type": "module"`)

### Backend Core
- **Runtime:** Node.js (v22.x)
- **Framework:** Express.js 4.21.2
- **Database Driver / ODM:** Mongoose 8.9.5 (MongoDB Atlas)
- **Cross-Origin Resource Sharing:** CORS 2.8.5 (configured for Vite origin `http://localhost:5173`)
- **Environment Management:** dotenv 16.4.7
- **Development Monitor:** nodemon 3.1.9

### UI Framework & Icons
- **CoreUI React:** `@coreui/react` 5.13.0
- **CoreUI Icons:** `@coreui/icons` 3.1.0 & `@coreui/icons-react` 2.3.0

### Styling & CSS Processing
- **Tailwind CSS:** `tailwindcss` 3.4.17
- **PostCSS:** `postcss` 8.5.26 with `autoprefixer` 10.5.4
- **Custom CSS:** Dark mode palette (`#060b14`, `#0b0d0f`, `#111418`, green accents `#1ad76f` / `#0fcb72`)

---

## 3. Folder Structure

```
MatchDay/
├── PROJECT_CONTEXT.md               # Project documentation and architectural status
├── .gitignore                       # Repository-wide ignore rules
├── server/                          # Backend Express & MongoDB service
│   ├── config/
│   │   └── db.js                    # Reusable MongoDB Atlas connection & status helper
│   ├── controllers/
│   │   └── healthController.js      # Health check controller
│   ├── models/                      # Mongoose models directory (Phase 4B)
│   ├── routes/
│   │   └── healthRoutes.js          # API health routing (/api/health)
│   ├── middleware/
│   │   ├── errorHandler.js          # Centralized error handling
│   │   └── notFound.js              # 404 handler for unknown endpoints
│   ├── server.js                    # Express app entry point
│   ├── package.json                 # Backend dependencies & scripts
│   ├── .env.example                 # Environment variables template
│   └── .gitignore                   # Backend ignore rules
└── matchday/                        # Frontend Vite React SPA root
    ├── public/
    │   ├── avatar.svg               # Default player avatar
    │   ├── favicon.svg              # Browser favicon
    │   └── icons.svg                # CoreUI sprite sheet
    ├── src/
    │   ├── components/
    │   │   ├── common/              # Shared UI components (Toast, etc.)
    │   │   ├── layout/              # Navbar and Sidebar
    │   │   └── matches/             # MatchCard, MatchDetailsModal, CSS
    │   ├── context/                 # MatchContext, useMatches hook
    │   ├── data/                    # Reusable mock matches dataset
    │   ├── pages/                   # Dashboard, FindMatches, CreateMatch, etc.
    │   ├── App.css
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```
    ├── src/
    │   ├── assets/
    │   │   ├── hero.png             # Unreferenced image asset
    │   │   ├── react.svg            # Default Vite template asset (unreferenced)
    │   │   └── vite.svg             # Default Vite template asset (unreferenced)
    │   ├── components/
    │   │   └── layout/
    │   │       ├── navbar.jsx       # Header bar (file lowercase 'n')
    │   │       └── Sidebar.jsx      # Navigation sidebar (uppercase 'S')
    │   ├── pages/
    │   │   ├── Calender.jsx         # Calendar view stub (filename typo: 'Calender')
    │   │   ├── CreateMatch.jsx      # Create match view stub
    │   │   ├── DashBoard.jsx        # Dashboard view (filename capital 'B')
    │   │   ├── FindMatches.jsx      # Find matches view stub
    │   │   ├── MyMatches.jsx        # User matches view stub
    │   │   └── Settings.jsx         # Settings view stub
    │   ├── App.css                  # Component and layout styling (includes dead code)
    │   ├── App.jsx                  # Main router configuration & layout structure
    │   ├── index.css                # Global theme variables, reset, and base styles
    │   └── main.jsx                 # React root render with StrictMode
    ├── .gitignore                   # Git ignore patterns (node_modules, dist, logs)
    ├── eslint.config.js             # ESLint configuration
    ├── index.html                   # HTML entry point (title: "matchday")
    ├── package.json                 # Project manifest & dependencies
    ├── package-lock.json            # Deterministic dependency lock
    ├── postcss.config.js            # PostCSS configuration for Tailwind & Autoprefixer
    ├── README.md                    # Default Vite boilerplate README
    ├── tailwind.config.js           # Tailwind content configuration
    └── vite.config.js               # Vite React plugin configuration
```

---

## 4. Existing Pages and Components

### 1. `src/App.jsx`
- Wraps the application in `BrowserRouter`.
- Renders the global layout: `<Sidebar />` on the left and `<main className="matchday-main">` containing `<Navbar />` and `<Routes>`.

### 2. `src/components/layout/Sidebar.jsx`
- **UI:** CoreUI sidebar (`CSidebar`) styled in dark theme (`#050C14`), fixed to the left with width 240px (collapsible to 68px/64px).
- **Header:** Football emoji (`⚽`), "MatchDay" brand heading, and a menu toggle button (`cilMenu`) controlling local `unfoldable` state.
- **Nav Links:**
  - `MAIN` section: Dashboard (`/`), Find Matches (`/find-matches`), Create Match (`/create-match`), My Matches (`/my-matches`), Calendar (`/calendar`).
  - `OTHER` section: Settings (`/settings`).
- **Features:** Uses React Router's `NavLink` with active class highlighting (`active` style with `#0fcb72` / `#082a20`).
- **Omissions:** The sidebar footer (logout button) is commented out/removed from JSX, though unused CSS exists for it.

### 3. `src/components/layout/navbar.jsx`
- **UI:** Top navigation bar (`CNavbar`) with height 50px-64px, dark background (`#080e17`), and bottom border (`#18202b`).
- **Left:** Hardcoded static text: `"Dashboard"`.
- **Right:**
  - Search expander: Input box that toggles between 38px and 260px. On pressing Enter or clicking search with non-empty input, it triggers `alert('Match not found.')`.
  - Notification button: Icon button (`cilBell`) with a notification badge dot. Non-functional (no click handler).
  - Avatar: CoreUI `CAvatar` pointing to `/assets/img/avatars/7.jpg` (broken image link, file does not exist).

### 4. `src/pages/DashBoard.jsx`
- **Welcome Row:**
  - Headings: `"Welcome back!"`, `"Ready for your next match??"`, and description.
  - Action buttons: `"Find Matches"` (`href="/find-matches"`) and `"+ Create Match"` (`href="/create-match"`). Note: Uses raw `<a>` tags instead of React Router `<Link>`.
- **Match Finder Section:**
  - Interactive custom dropdown filters:
    - **Location:** "Thane" (options: Thane, Mumbai, Navi Mumbai)
    - **Date:** "Today" (options: Today, Tomorrow, This Weekend)
    - **Format:** "5v5" (options: 5v5, 7v7, 11v11)
    - **Skill Level:** "Intermediate" (options: Beginner, Intermediate, Advanced)
  - Search Button: Triggers `handleSearch()` which logs the current filter state to `console.log`.
  - Dropdowns manage open state with `openDropdown` ('location' | 'date' | 'format' | 'skill' | null).

### 5. `src/pages/FindMatches.jsx`
- Placeholder view with heading `"Find Matches"` and text `"🚧 Under Construction"`.

### 6. `src/pages/CreateMatch.jsx`
- Placeholder view with heading `"Create Matches"` and text `"🚧 Under Construction"`.

### 7. `src/pages/MyMatches.jsx`
- Placeholder view with heading `"My Matches"` and text `"🚧 Under Construction"`.

### 8. `src/pages/Calender.jsx`
- Placeholder view with heading `"Calendar"` and text `"🚧 Under Construction"`. (Filename has spelling `Calender.jsx`).

### 9. `src/pages/Settings.jsx`
- Placeholder view with heading `"Settings"` and text `"🚧 Under Construction"`.

---

## 5. Current Functionality

| Feature Area | Status | Implementation Details |
|---|---|---|
| **Client Routing** | Functional | React Router v7 routes configured for 6 pages. |
| **Sidebar Navigation** | Functional | NavLinks navigate without page refresh; active link highlighted. |
| **Sidebar Collapse/Expand** | Functional | State `unfoldable` collapses sidebar to icon width. |
| **Dashboard Match Finder Bar** | Partially Functional | Filter selectors toggle dropdown menus and update local state; Search button only logs to console. |
| **Navbar Search Bar** | Partially Functional | Expands/collapses with CSS transition; submitting fires a browser `alert()`. |
| **Navbar Title** | Hardcoded | Displays "Dashboard" regardless of active route. |
| **Navbar Notifications** | Non-Functional | Static button and indicator dot; no handler or modal. |
| **Navbar User Avatar** | Broken | References non-existent path `/assets/img/avatars/7.jpg`. |
| **Dashboard Action Buttons** | Flawed | Uses `<a href>` causing full page browser reloads. |
| **Match Discovery & List** | Missing | `FindMatches` is a placeholder; no match cards or listings. |
| **Match Creation** | Missing | `CreateMatch` is a placeholder; no form or data capture. |
| **User Matches** | Missing | `MyMatches` is a placeholder. |
| **Calendar View** | Missing | `Calender.jsx` is a placeholder. |
| **Settings / Profile** | Missing | `Settings.jsx` is a placeholder. |
| **Authentication & Users** | Missing | No login/signup flow, session, or user role concept. |
| **Data Persistence & API** | Missing | No backend, database, or API calls; state resets on refresh. |

---

## 6. Routing Structure

Routing is declared in `src/App.jsx` using `react-router-dom`:

| Route Path | Component | Current State | Target Purpose |
|---|---|---|---|
| `/` | `<Dashboard />` | Visual prototype | Overview, quick actions, match finder bar, upcoming games summary. |
| `/find-matches` | `<FindMatches />` | Construction stub | Search, filter, and browse all available casual matches; match card details; join action. |
| `/create-match` | `<CreateMatch />` | Construction stub | Match creation form (location/turf, date, time, format, skill, cost per player, rules). |
| `/my-matches` | `<MyMatches />` | Construction stub | Tabbed view of matches the user has organized, joined, or completed. |
| `/calendar` | `<Calendar />` | Construction stub | Schedule/calendar grid of upcoming booked matches and game sessions. |
| `/settings` | `<Settings />` | Construction stub | User preferences, notification settings, player profile, preferred position/skill. |

### Routing Gaps
- No **404 / Catch-all wildcard** route (`path="*"`) defined.
- No dynamic match detail route (e.g. `/matches/:id`).
- No match edit route (e.g. `/matches/:id/edit`).
- No authentication routes (`/login`, `/register`, `/forgot-password`).
- No public vs. protected route boundaries.

---

## 7. Backend and Database Status

- **Backend:** Absent. The repository contains solely frontend assets and build configurations. No server-side runtime (Node/Express, Fastify, Django, FastAPI, Go) is present.
- **Database:** Absent. No database instance, migration scripts, or schemas (PostgreSQL, MongoDB, SQLite, Supabase, Firebase) exist.
- **Data Layer:** Absent. No state management library (Redux, Zustand, React Query) or API client (Axios, Fetch wrapper).
- **Authentication:** Absent. No JWT, session, or third-party auth (OAuth, Firebase Auth, Supabase Auth).

---

## 8. Known Bugs, Duplicate Code, and Architectural Problems

### High Severity: Cross-Platform File Import Case Mismatches
1. `src/App.jsx` line 6:
   ```javascript
   import Navbar from './components/layout/Navbar'
   ```
   **Actual filename:** `src/components/layout/navbar.jsx` (lowercase `n`).
2. `src/App.jsx` line 8:
   ```javascript
   import Dashboard from './pages/Dashboard'
   ```
   **Actual filename:** `src/pages/DashBoard.jsx` (capital `B`).
   > *Impact:* Works on Windows NTFS due to case-insensitivity, but will break immediately on Linux CI/CD environments, Docker builds, Vercel, or Netlify with `Module not found` errors.

### High Severity: Broken Tailwind CSS Integration
- `tailwindcss` 3.4.17 and `postcss` are installed, with configuration files `tailwind.config.js` and `postcss.config.js`.
- Multiple components utilize Tailwind classes (e.g., `p-8`, `text-3xl`, `font-bold`, `mt-2`, `text-gray-500` in page stubs; `!m-[25px]`, `!mb-2` in `Sidebar.jsx`).
- **Issue:** The mandatory `@tailwind base; @tailwind components; @tailwind utilities;` directives were never added to `src/index.css` or `src/App.css`. As a result, Tailwind is not compiling any utility classes, and all elements relying solely on Tailwind render unstyled.

### Medium Severity: Duplicate and Dead CSS in `App.css`
1. **Leftover Vite Template Code:** Lines 1–184 of `src/App.css` contain unused boilerplate from the Vite template (`.counter`, `.hero`, `.base`, `.framework`, `.vite`, `#center`, `#next-steps`, `#docs`, `#spacer`, `.ticks`).
2. **Duplicate Sidebar Rules:** `.matchday-sidebar` is defined with `!important` overriding properties at lines 185, 197, 202, and 391 in `App.css` as well as lines 57–87 in `index.css`.
3. **Duplicate Dashboard Rules:** `.dashboard`, `.dashboard-actions`, and `.dashboard-btn` are defined twice in `App.css` (lines 326–370 and lines 403–460).
4. **Triplicate Navbar Search Rules:** The CSS for `.navbar-search`, `.navbar-search input`, and `.search-btn` was copied and pasted three consecutive times in `App.css` (lines 510–566, lines 570–659, and lines 660–750).
5. **Conflicting Search Selectors:** `src/index.css` defines `.search-wrapper` and `.search-input` (lines 354–372), which are not present in `navbar.jsx` DOM structure.

### Medium Severity: Full Page Reloads on Internal Navigation
- In `src/pages/DashBoard.jsx` (lines 46–52):
  ```jsx
  <a href="/find-matches" className="dashboard-btn find-btn">Find Matches</a>
  <a href="/create-match" className="dashboard-btn create-btn">+ Create Match</a>
  ```
- These use native `<a>` anchors instead of React Router's `<Link>` or `<NavLink>`, triggering browser reloads that dump React memory and state.

### Medium Severity: Missing Assets & Broken Links
- In `src/components/layout/navbar.jsx`:
  ```jsx
  <CAvatar className="navbar-avatar" src="/assets/img/avatars/7.jpg" />
  ```
  The file `/assets/img/avatars/7.jpg` does not exist in `public/` or `src/assets/`, resulting in a broken image in the browser.
- In `src/assets/`, `hero.png`, `react.svg`, and `vite.svg` are unreferenced leftover files.

### Low Severity: ESLint Linting Errors
Running `npm run lint` generates 5 unused variable errors:
1. `Sidebar.jsx`: `'React' is defined but never used`
2. `Sidebar.jsx`: `'CSidebarFooter' is defined but never used`
3. `Sidebar.jsx`: `'cilAccountLogout' is defined but never used`
4. `navbar.jsx`: `'React' is defined but never used`
5. `DashBoard.jsx`: `'React' is defined but never used`

### Architectural & UX Issues
- **Filename Typo:** `src/pages/Calender.jsx` is misspelled (should be `Calendar.jsx`).
- **Dropdown Click-Outside Handling:** The custom filter dropdowns in `DashBoard.jsx` do not dismiss when clicking outside their element.
- **Nested Folder Structure:** The root Git directory contains `matchday/`, meaning running scripts from root requires directory navigation (`cd matchday`).

---

## 9. Recommended Development Roadmap

```mermaid
flowchart TD
    A["Phase 1: Codebase Hygiene & Configuration"] --> B["Phase 2: Core Data Models & Mock Store"]
    B --> C["Phase 3: Complete Frontend Views"]
    C --> D["Phase 4: State & Interactive Features"]
    D --> E["Phase 5: Backend & Database Architecture"]
    E --> F["Phase 6: Auth, Social & Deployment"]
```

### Phase 1: Codebase Hygiene & Configuration Fixes (Immediate)
1. **Fix File Naming & Case Mismatches:**
   - Standardize `navbar.jsx` -> `Navbar.jsx` (or update import in `App.jsx`).
   - Standardize `DashBoard.jsx` -> `Dashboard.jsx`.
   - Rename `Calender.jsx` -> `Calendar.jsx` and update import in `App.jsx`.
2. **Enable Tailwind CSS Properly:**
   - Add `@tailwind base; @tailwind components; @tailwind utilities;` to the global stylesheet so utility classes function as expected.
3. **Clean Up CSS Redundancy:**
   - Remove unused Vite template styles in `App.css`.
   - Deduplicate repetitive `.matchday-sidebar`, `.dashboard`, and `.navbar-search` definitions.
4. **Fix Broken Links & Full Page Reloads:**
   - Replace `<a>` tags on Dashboard with `<Link to="...">`.
   - Fix avatar fallback image or provide an inline avatar placeholder.
5. **Resolve ESLint Errors:**
   - Remove unused imports (`React`, `CSidebarFooter`, `cilAccountLogout`).

### Phase 2: Mock Data Layer & Core Data Models
1. **Define Core Entities:**
   - `Match`: ID, title, organizer, venue, address, coordinates, date, startTime, endTime, format (`5v5`, `7v7`, `11v11`), skillLevel (`Beginner`, `Intermediate`, `Advanced`), costPerPlayer, maxPlayers, playersJoined (array of player objects), status (`open`, `full`, `completed`, `cancelled`).
   - `User/Player`: ID, name, avatar, preferredPosition, skillLevel, matchesPlayed, matchesOrganized, rating.
   - `Venue`: ID, name, location, turfType, amenities, pricePerHour.
2. **Implement Local Mock Dataset:**
   - Create realistic dummy matches in Mumbai/Thane/Navi Mumbai to power the UI before backend integration.

### Phase 3: Core Frontend Views Implementation
1. **Find Matches (`/find-matches`):**
   - Search bar, location/date/format filters, and sort options.
   - Responsive match cards showing format, time, venue, spots left, and price.
   - Match detail modal or drawer with full squad list and venue map placeholder.
2. **Create Match (`/create-match`):**
   - Form with input validation: Match title, venue name, location, date, time slots, format, skill level, player spots, price per head, and notes.
   - Preview card updating in real time.
3. **My Matches (`/my-matches`):**
   - Tabs: "Joined Matches", "Organized Matches", "Past Matches".
   - Quick action to cancel or leave a match.
4. **Calendar View (`/calendar`):**
   - Month/Week schedule view displaying booked and joined matches.
5. **Settings & Profile (`/settings`):**
   - Player profile editing (name, phone, favorite position, bio).
   - Application preferences.

### Phase 4: State Management & Client Interactions
1. **Global State / Client Store:**
   - Implement Zustand or React Context for managing active filters, joined matches, and created matches in memory.
2. **Interactive Flows:**
   - Clicking "Search" on Dashboard navigates to `/find-matches` with pre-filled filters.
   - "Join Match" / "Leave Match" updates spots count and moves match to "My Matches".
   - Dropdown outside-click dismissal hook (`useClickOutside`).
   - Toast notification system replacing `alert()`.
   - Dynamic Navbar title reflecting the current route name.

### Phase 5: Backend & Database Integration
1. **Architecture Selection:**
   - Option A: Custom REST API (Node.js/Express + Prisma + PostgreSQL).
   - Option B: Backend-as-a-Service (Supabase with PostgreSQL + Row Level Security + Auth).
2. **Schema & Migrations:**
   - Tables: `users`, `matches`, `match_participants`, `venues`, `notifications`.
3. **API Implementation:**
   - Endpoints for matches CRUD, joining/leaving, user profiles, and notifications.

### Phase 6: Authentication & Social Features
1. **User Authentication:**
   - Registration, login, password recovery, session handling, protected routes.
2. **Social & Community:**
   - Player ratings/reputation after matches.
   - In-app match chat/comment wall for coordination between joined players.
   - Mobile PWA or native packaging.

