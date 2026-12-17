# FixHome — Home Maintenance Management System

FixHome is a university mobile programming project for a single home maintenance service company. It consists of a public company website and a protected application for reporting and managing home maintenance and repair requests. Keep both areas simple, functional, and mobile-first.

All user-facing content must be in Albanian, including navigation, status and role labels, validation, and error messages. Set the document language to `sq`. Keep source code, database identifiers, route paths, and other internal technical identifiers in English. Albanian is the only supported interface language.

## Technology stack

- Next.js App Router with the existing root-level `app/` directory, API Route Handlers, Server Components, and Client Components
- React, React Hooks, TypeScript, and Tailwind CSS
- Neon PostgreSQL and direct, parameterized SQL queries through `@neondatabase/serverless`
- NextAuth with customer phone/password credentials, Google OAuth and GitHub OAuth, including existing GitHub administrators.
- Polling for automatic synchronization
- An installable Progressive Web App (PWA) with a Service Worker for basic offline functionality
- Vercel for deployment and Git and GitHub for version control

Keep the existing stack. Additional frameworks, ORMs, external backend services, and unnecessary dependencies are outside the project scope.

## Roles and request workflow

A customer signs in and submits a maintenance request with a service category, problem description, address and phone number. A title and up to three photos are optional. A missing or whitespace-only title defaults to the selected category’s Albanian name. Customers can view their own requests and details, track status, cancel pending requests, and receive and read their personal notifications.

An administrator signs in, reviews all requests, accepts or rejects pending requests, records rejection reasons, assigns teams, schedules repairs, advances requests through their lifecycle, and records completion notes. Administrators also manage teams and receive notifications about new requests. Maintenance teams have no separate user accounts. Administrators manage their work.

Associate OAuth users with their database profiles using the verified OAuth provider and its stable account ID. Google sign-in requires a verified email. Matching email addresses never link accounts across providers. Give newly authenticated users the Customer role by default and retain existing roles on repeat sign-in. Only OAuth profiles can be assigned the Admin role manually in the database. The server controls role assignment and must prevent users from granting themselves Admin access.

After sign-in, customers with incomplete profiles must provide a first name, last name, and phone number at `/complete-profile` before using the customer management area. Show the verified Google email as read-only for Google accounts. Validate the editable fields on the server and update only the signed-in customer's profile. Return customers to their selected request form or to the homepage after onboarding. Administrators can access their dashboard without customer onboarding. This requirement does not change the fields or business rules for submitting service requests.

### Customer phone sign-in

At `/register`, enter first name, last name, phone number and the password twice. Registration and login both use NextAuth CredentialsProvider, CSRF validation and the existing two-hour JWT session. Registration creates a complete Customer profile with a random stable provider ID and signs the customer in. The database enforces the role and unique login number. Existing OAuth accounts cannot be claimed through a matching phone number. They remain separate even when they share a contact number.

The server removes phone formatting and treats international + and 00 prefixes equivalently. It does not infer a country code. The sign-in number stays fixed when a customer changes their contact phone. Passwords require at least eight characters and at most 72 UTF-8 bytes. Only salted bcrypt hashes (bcryptjs, cost 12) are persisted. Never log authentication bodies.

Login and registration have independent 15-minute PostgreSQL counters, allowing eight attempts per normalized number and 30 per Vercel client IP, including successes. Local instances without the Vercel header share an address bucket. Keys use HMAC with NEXTAUTH_SECRET. Expired entries are reclaimed during subsequent attempts. No separate rate-limit service or new environment variable is required.

Phone ownership is unverified. There is no SMS verification, OTP, password recovery or credential email verification. Google still requires a verified email. A phone number alone cannot establish ownership of another profile.

## Service categories

Keep all seven seeded categories in the database. The homepage, request form and creation API offer only the first six services below. Existing requests in Other remain accessible and administrators can still filter by that category.

| Database category | Albanian label |
| --- | --- |
| Electrical | Elektrikë |
| Plumbing | Hidraulikë |
| Sanitary | Sanitari |
| Heating and Air Conditioning | Ngrohje dhe klimatizim |
| Household Appliances | Pajisje shtëpiake |
| General Maintenance | Mirëmbajtje e përgjithshme |
| Other | Të tjera |

## Request lifecycle and business rules

The backend enforces these transitions. Every new request starts in `Pending`.

| From | To | Authorized action |
| --- | --- | --- |
| `Pending` | `Accepted` | An administrator accepts the request. |
| `Pending` | `Rejected` | An administrator rejects the request and provides a reason. |
| `Pending` | `Cancelled` | The customer who owns the request cancels it. |
| `Accepted` | `Scheduled` | An administrator schedules a valid repair date and time, with or without a team. |
| `Scheduled` | `InProgress` | An administrator starts the repair. |
| `InProgress` | `Completed` | An administrator completes the repair and provides a completion note. |

`Completed`, `Rejected`, and `Cancelled` are final states. Enforce authentication, authorization, and validation on the server. Protected functionality requires sign-in. Customers may access only their own requests, and administrators may access all requests.

Save status changes and their corresponding notifications atomically. Repeated status transitions must not create duplicate notifications. Use a unique submission identifier to prevent accidental duplicate requests while still allowing intentional separate requests with identical descriptions.

## Scheduling and team management

Use `Europe/Belgrade` as the application timezone. Store appointment timestamps in UTC using PostgreSQL `TIMESTAMPTZ`. A new appointment cannot be scheduled in the past.

Administrators may reschedule a `Scheduled` visit. They can assign, change or clear a team independently in `Accepted`, `Scheduled` or `InProgress` using **Ruaj ekipin**. An unassigned request shows “Pa ekip të caktuar” and can progress through completion. Notify the customer when an appointment or its assigned team changes. Prevent deletion of any team referenced by an existing service request. Keep team management and scheduling simple, without advanced availability or scheduling algorithms.

## Database and request images

Use seven tables including `profiles`, `categories`, `service_requests`, `service_request_photos`, `teams`, `notifications` and `auth_attempts`. Use PostgreSQL primary keys, foreign keys, constraints, and transactions where appropriate.

Apply `migrations/001_profile_authentication.sql` once to an existing database, or after `schema.sql` when setting up a fresh database. It preserves existing profile IDs, roles, and relationships, backfills GitHub identities, and adds the provider account ID, first name, last name, verified Google email, and phone number.

Apply `migrations/002_request_photos_optional_teams.sql` once after 001 and before running this version. It creates ordered photo slots 1–3 with a cascading foreign key, copies old photos to slot 1 and retains the original columns for compatibility. Allow storage for a second copy of existing photos. The revised scheduling constraint still requires an appointment for scheduled, in-progress and completed requests.

Run `migrations/003_customer_credentials.sql` once after 002 before starting this version. It adds nullable login and password hash columns, extends the provider check and creates the shared attempt counters. It does not backfill credentials or modify existing OAuth, request, notification or photo data.

Customers can select a gallery batch or take individual photos, preview the count and remove each photo. The unnamed inputs never submit originals. The browser processes one file at a time up to 25 MiB per original. JPEG, PNG and WebP are supported, with HEIC/HEIF only where native decoding succeeds. Canvas respects orientation and proportions, avoids upscaling, flattens transparency on white and starts at 1920 pixels maximum and JPEG quality 0.85. Quality and dimensions decrease until each file fits 1 MiB. Processing and unresolved errors block submission.

The API checks the file count, signatures, content types, 2 MiB per file and 3 MiB total. Multipart bodies are limited to 3 MiB plus 64 KiB, below the 4.5 MB Vercel Functions limit. One SQL statement creates the request, photos and administrator notifications with duplicate submission protection. Lists omit image bytes. Both roles use the same enlarged photo viewer. Only the owner or an administrator can fetch private, no-store images at `/api/requests/[id]/image?photo=1` through slot 3. Old links without a position return the first photo.

## Website and administration layouts

The single App Router root layout keeps the manifest, installation prompt, safe areas and connection banner in place. The URL-neutral `app/(workspace)` group includes the homepage and account routes. Its server layout reads the current session and renders either the public/customer website or the administrator workspace. Page and API guards independently enforce authorization. The login, registration and onboarding routes remain separate.

- **Website** — Visitors and customers share the FixHome header, homepage, footer and responsive menu. Ballina, Shërbimet, Rreth nesh and Kontakti lead to the homepage sections. The website retains the company contacts, three-step process and installation option. Signed-in customers have an account menu, notification bell and sign-out control.
- **Administration** — Administrators use the existing dashboard, management navigation, statistics, request tools and team management. Customer visits to the old dashboard return to the website. Shared profile and notification URLs stay inside the correct role's layout.
- **Session and navigation** — Phone login and both OAuth providers are available at `/login`. Ordinary sign-in returns customers to the homepage and administrators to `/dashboard`. Incomplete customers must complete their profile first. Only fixed internal destinations and a numeric request category are accepted for redirects.

| URL | Behavior |
| --- | --- |
| `/` | Public company website and six service cards using live category IDs, translated names and local illustrations |
| `/requests/new` | General request form, or a preselected service with `?category=<id>` |
| `/requests` | Customer-owned cards with dates, status, appointment and filters |
| `/requests/[id]` | Owned request, progress, protected photos, notes and pending cancellation |
| `/profile` | Editable customer name and phone, or read-only administrator profile |
| `/notifications` | Recipient-only history and links to the appropriate request view |
| `/dashboard` | Administrator statistics and shortcuts |
| `/admin/requests`, `/admin/requests/[id]`, `/admin/teams` | Administrator-only management |

The hero contains the headline, introduction and photograph. Customers start requests from the service cards, arranged in one column on phones, two on tablets and three on desktop. Service links use database IDs and the server checks availability before selection. Anonymous request visits open `/login` with the validated request URL. Phone login, registration and either OAuth provider preserve the selected service. Incomplete customers carry this destination through `/complete-profile`. The server action rebuilds the allowed destination and the request page checks the category again. Invalid selections fall back to the general form. The API checks service availability during the insert.

The form prefills the profile phone number and saves the number entered for that request. A confirmed creation shows links to the request, the list and the homepage. The progress indicator shows the current workflow position, with separate Rejected and Cancelled outcomes. Only stored submission and appointment timestamps are displayed.

On `/requests`, **Të gjitha** includes all seven statuses owned by the signed-in customer. **Në pritje** selects only Pending. **Të përfunduara**, **Të refuzuara** and **Të anuluara** select Completed, Rejected and Cancelled respectively. Accepted, Scheduled and InProgress remain visible under **Të gjitha**.

On desktop, customer request cards and both roles' notification histories scroll within the available safe viewport height. Navigation, page titles, actions and filters stay outside the scrolling area. Changing a filter resets the list. Notification polling keeps the same scroll container. Narrow or short screens use normal page scrolling.

## Notifications and synchronization

- Store notifications in the database and retain their history after refresh.
- Notify administrators when a customer creates a request. Notify customers when a request status, appointment, or assigned team changes.
- Display an unread count and mark notifications as read when users open their associated request.
- Poll the server every five seconds and retrieve missed notifications after reconnecting.
- Use simple client-side notification ID tracking to prevent duplicate toasts. Skip historical toasts on initial load and show a toast for each newly received unread notification during polling or after reconnecting. Cross-tab and cross-device toast deduplication is outside the scope.
- Use polling and database-backed notifications without WebSockets or external notification services.

## PWA and offline behavior

Make the application installable. Use a Service Worker to cache the application shell and public static assets. Keep private API responses, personal addresses, phone numbers, and customer images out of shared caches. An offline operation must never appear successfully submitted or confirmed by the server.

## Development guidelines

- Keep the architecture simple and separate UI components, API routes, database access, and authentication logic.
- Use TypeScript types, clear and consistent names, and English for code, database names, and identifiers.
- Validate inputs on the frontend and backend. Use parameterized SQL for database access.
- Keep secrets in environment variables and out of Git and GitHub.
- Payments, chat, GPS tracking, AI, microservices, multi-company support, and advanced team scheduling are outside the project scope.

## Development phases

1. Project setup
2. Database setup
3. Authentication and authorization
4. Customer functionality
5. Admin functionality
6. Notifications and synchronization
7. PWA and offline functionality
8. Testing and deployment

Work on one phase at a time. Before implementation, explain the proposed changes, files, and dependencies. After implementation, explain what changed, how it works, and how to test it. Keep changes within the approved phase and leave unrelated files alone.

## Phase 5 implementation status

The admin request and team pages use the existing server session, Server Components, and parameterized Neon queries.

- **5.1** — The administrator dashboard counts all seven statuses across customers and links to the five newest requests. `/admin/requests` supports status and category filters. `/admin/requests/[id]` displays the customer, request, and appointment details and uses the protected image route.
- **5.2** — Administrators can accept or reject pending requests. Rejections require a reason.
- **5.3** — Administrators can create, rename, and delete teams at `/admin/teams`. Names must be unique, contain a letter or number, and fit within 120 characters. The existing foreign key protects teams referenced by any request.
- **5.4** — Administrators can schedule, reassign, reschedule, start and complete work. Enter local Belgrade time to the minute. Missing and repeated daylight-saving times are rejected. Rejection reasons and completion notes are limited to 2,000 characters.

The admin API accepts form data for writes. Use `GET /api/admin/requests` with optional `status` and `category` (category ID), or `GET /api/admin/requests/[id]` for details. Send `PATCH` to the detail route with one action from the table.

| Action | Additional fields |
| --- | --- |
| `accept`, `start` | None |
| `reject` | `reason` |
| `schedule` | `scheduledAt` in `YYYY-MM-DDTHH:mm` format |
| `reschedule` | Scheduled date and time plus the current `version` from request details |
| `assign` | `teamId` and current `version` without a status change |
| `complete` | `note` |

Scheduling and rescheduling accept an optional `teamId`. Omission keeps the team and an empty string clears it. Team-only edits reject stale or unchanged selections.

Use `GET` and `POST` on `/api/admin/teams`, and `PATCH` and `DELETE` on `/api/admin/teams/[id]`. Creation and renaming require `name`.

Each successful request change inserts a persistent customer notification in the same SQL statement. Stale or unchanged schedule edits return 409.

Dashboard cards with zero requests are disabled. Each enabled card fetches `GET /api/admin/requests?status=<status>&preview=1` with a fresh administrator check and private, no-store response. A single SQL query counts matching rows and returns at most ten newest summaries, ordered by submission date and ID descending. No image bytes are selected. An empty result displays a message, one match opens its details, and multiple matches open a native dialog with a scrollable list. The footer opens the full filtered administrator listing. No schema change is needed.

Isolated PostgreSQL checks with simulated sessions covered the request queries, role checks, transitions, team constraints, and notification rollback. The project owner also reported successful manual customer and administrator lifecycle testing.

## Phase 6 implementation status

One shared notification provider per signed-in, onboarded account supplies the website or administrator layout. The bell displays the unread count and five recent notifications. The `/notifications` page filters the full history by all or unread. Both use the authenticated recipient's feed and link to the appropriate customer or administrator details page.

- `GET /api/notifications` returns private, newest-first history and the unread count. A poll with a matching `X-Notification-Version` skips unchanged history. The optional `X-Sync-Requests: 1` header requests a change indicator for accessible service requests.
- `PATCH /api/notifications/[id]` records the first read time. The notification link includes its ID in the `notification` query parameter. Only after the authorized details view mounts does it send the receipt with the associated `requestId`. Opening the bell or history leaves notifications unread.
- The shared workspace provider checks immediately and five seconds after each completed poll while visible and online. Hiding the app or losing connectivity cancels the current poll and clears its timer. Returning to a visible, online state refreshes the same feed immediately. Read receipts can also request a refresh. The first successful fetch establishes a silent baseline. Later unread IDs generate temporary toasts once per mounted workspace, including missed events after reconnecting.
- Dashboard, list, and details pages refresh their Server Components when request data changes. Editing a request defers automatic refresh. The active URL and filters stay in place. Session changes clear the feed.

The existing notifications table, indexes, and atomic event writes are reused. No new migration is required. Isolated PostgreSQL tests covered recipient isolation, counts, receipts, workflow events, and retries. React DOM checks used simulated networking, timers, and navigation. Live OAuth, cross-browser synchronization, and mobile layout verification remain manual checks.

## Phase 7 implementation status

The root layout links the Albanian manifest and Apple touch icon. The website header shows **Instalo aplikacionin** beside the logo when a browser install prompt is available or iOS instructions can be shown. The action hides on installation or in standalone mode. Service Worker registration at `/sw.js` runs only in a secure production context. A manifest without a new worker or Cache Storage entries is expected under `next dev`.

The worker installs only the public offline document and four PNG icons under `/pwa/v1/`. It fetches them without credentials and checks their content types and cache policies. Supported document navigations use the network first and fall back to the Albanian retry page on network failure. The worker never stores visited pages, API responses, request photos, OAuth traffic, or submissions. An offline banner and form error messages explain when changes cannot be confirmed.

## Phase 8 deployment and mobile testing

The existing deployment predates the local website restructuring. Customers can edit their contact profile. Administrators see a read-only profile with their display name, role and verified email when available. The owner reported successful manual testing of both modules, the request lifecycle, teams, notifications and synchronization before deployment.

Use the existing Vercel project for `https://fixhome-jade.vercel.app`. Keep all seven settings server-side. Set `NEXTAUTH_URL` to the production origin and configure `NEXTAUTH_SECRET`, `DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Production.

- GitHub callback — `https://fixhome-jade.vercel.app/api/auth/callback/github`
- Google redirect URI — `https://fixhome-jade.vercel.app/api/auth/callback/google`

The latest read-only check of the locally configured database found the profile identity column and photo table. Migration 003 was pending. Check the intended Neon branch and database before release. Apply only missing migrations in order. Never rerun the schema on an existing database.

### Local release checks

Phone authentication was tested against a production build and an isolated database with migrations 001–003. Tests covered field validation, normalized duplicates, registration and automatic login, wrong passwords, sign-out, Customer-only authorization, isolation from matching OAuth contact numbers, and per-number limits for both actions. Chrome at phone and desktop widths checked the selected-service return and profile phone prefill. Google and GitHub sign-in initiation and synthetic provider callbacks were tested, including rejection of unverified Google email and retention of the GitHub administrator role. Real OAuth consent, deployed Vercel IP limits and installed iPhone PWA sign-in still need verification.

TypeScript, ESLint and the production build passed. With the production origin supplied to the local server, NextAuth generated both callback URLs above. Anonymous request, image, admin team, admin request and notification API reads returned 401 with private, no-store headers. In a fresh local Chrome context, the production worker activated, cached only the five shell files and served the offline page for a disconnected dashboard navigation.

The administrator list uses aligned columns for request information, status and details. On phones the information spans the row above the badge and details link.

Local checks of the six-service layout covered phone, tablet and desktop widths, administrator row alignment, simulated install prompts and standalone mode. Isolated API tests confirmed that new Other submissions are rejected and historical Other requests remain available.

### Pending production checks

For the website restructuring, local Chrome testing used a production build, synthetic sessions and an in-memory PostgreSQL database with reordered service categories. Checks covered mobile navigation, category preselection, Google sign-in initiation, profile completion with a selected service, customer filters and progress, role redirects, ownership and administrator page access. No external provider login was completed.

Separate local HTTP checks covered profile edits, request creation with and without a JPEG, duplicate retries, photo access, cancellation, administrator acceptance, notification events, read receipts and invalid return destinations. Use `localhost` consistently for local testing. Numeric loopback origins can fail the existing same-origin check when Next.js normalizes the request host.

On the target devices, repeat the complete Google and GitHub flows, verify the three links after confirmed submission and check that navigating between the homepage and account pages keeps one notification feed. Confirm offline recovery and installation with the restructured homepage.

- Sign in with both providers, complete onboarding, verify role redirects and account isolation, and sign out.
- Test private requests and photos with separate accounts. Repeat cancellation, rejection, scheduling, reassignment, completion and team deletion checks.
- Verify notification persistence, read receipts, polling and reconnect behavior across sessions.
- On mobile and desktop, check layout, installation, worker activation, the five public cache entries, offline navigation, unsuccessful offline submissions and recovery.

The owner deployed FixHome to Vercel and began testing the installed iPhone app. The first tests exposed oversized camera uploads and a status bar overlap. The mobile fixes are retained in the restructured website.

The document uses `viewport-fit=cover`. Body padding handles the four safe-area insets once for normal page content. Full-height pages subtract the vertical insets. Fixed notifications and sticky controls use viewport-relative offsets.

Earlier single-photo Chrome tests used generated files and a mocked upload endpoint. Large JPEG and PNG inputs produced JPEGs below 2 MiB. Small WebP, EXIF rotation, corrupt JPEG, unsupported GIF, unreadable HEIC, oversized input, removal and submission without a photo were checked. Simulated oversized encoder output exercised quality and dimension retries. The largest measured multipart body was 1,576,427 bytes.

After publishing, retest a real iPhone camera photo and a HEIC library photo, preview orientation, request creation and the administrator notification. Check the installed app in portrait and landscape, especially the header, notification panel, offline banner and home indicator. Confirm that zero-inset Android and desktop layouts remain unchanged.

### Request form and team assignment validation

An isolated production build reproduced the missing-table failure with an empty title and an 86,043-byte three-photo form. After applying 002 to the isolated database, empty titles with zero, one, two and three photos all produced the selected category label and the expected number of photos.

Local production-mode tests used synthetic sessions and isolated PGlite data. Tests covered migration 002 and byte-for-byte legacy photo retrieval, missing and blank titles, 0–3 photos, rejection of four photos, size and format errors, owner/admin access, duplicate retries and rollback of request and notification creation on a forced photo insert failure. Both assigned and unassigned requests reached completion. Missing appointment times, stale assignments and changes outside permitted states were rejected.

Chrome at phone width used a generated 7.6 MB rotated JPEG repeatedly through the gallery and capture inputs. Previews, removal and replacement, upload, enlargement in both roles and administrator assignment and scheduling passed. Real camera capture, native HEIC decoding and production Neon/Vercel behavior still need device and deployment testing.
