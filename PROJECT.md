# FixHome — Home Maintenance Management System

FixHome is a university mobile programming project for a single home maintenance service company. It consists of a public company website and a protected application for reporting and managing home maintenance and repair requests. Keep both areas simple, functional, and mobile-first.

All user-facing content must be in Albanian, including navigation, status and role labels, validation, and error messages. Set the document language to `sq`. Keep source code, database identifiers, route paths, and other internal technical identifiers in English. Albanian is the only supported interface language.

## Technology stack

- Next.js App Router with the existing root-level `app/` directory, API Route Handlers, Server Components, and Client Components
- React, React Hooks, TypeScript, and Tailwind CSS
- Neon PostgreSQL and direct, parameterized SQL queries through `@neondatabase/serverless`
- NextAuth with Google OAuth as the primary sign-in option for customers and GitHub OAuth for existing accounts, including administrators.
- Polling for automatic synchronization
- An installable Progressive Web App (PWA) with a Service Worker for basic offline functionality
- Vercel for deployment and Git and GitHub for version control

Keep the existing stack. Additional frameworks, ORMs, external backend services, and unnecessary dependencies are outside the project scope.

## Roles and request workflow

A customer signs in and submits a maintenance request with a service category, title, problem description, address, phone number, and optionally one photo. Customers can view their own requests and details, track status, cancel pending requests, and receive and read their personal notifications.

An administrator signs in, reviews all requests, accepts or rejects pending requests, records rejection reasons, assigns teams, schedules repairs, advances requests through their lifecycle, and records completion notes. Administrators also manage teams and receive notifications about new requests. Maintenance teams have no separate user accounts. Administrators manage their work.

Associate signed-in users with their database profiles using the verified OAuth provider and its stable account ID. Google sign-in requires a verified email. Matching email addresses never link accounts across providers. Give newly authenticated users the Customer role by default and retain existing roles on repeat sign-in. Assign the Admin role manually in the database. The server controls role assignment and must prevent users from granting themselves Admin access.

After sign-in, customers with incomplete profiles must provide a first name, last name, and phone number at `/complete-profile` before using the customer management area. Show the verified Google email as read-only for Google accounts. Validate the editable fields on the server and update only the signed-in customer's profile. Redirect customers to `/dashboard` once they complete the form. Administrators can access their dashboard without customer onboarding. This requirement does not change the fields or business rules for submitting service requests.

## Service categories

Seed the existing English category names directly in the database and display the matching Albanian labels on the public website.

| Database category | Public label |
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
| `Accepted` | `Scheduled` | An administrator assigns a valid team and schedules a valid repair date and time. |
| `Scheduled` | `InProgress` | An administrator starts the repair. |
| `InProgress` | `Completed` | An administrator completes the repair and provides a completion note. |

`Completed`, `Rejected`, and `Cancelled` are final states. Enforce authentication, authorization, and validation on the server. Protected functionality requires sign-in. Customers may access only their own requests, and administrators may access all requests.

Save status changes and their corresponding notifications atomically. Repeated status transitions must not create duplicate notifications. Use a unique submission identifier to prevent accidental duplicate requests while still allowing intentional separate requests with identical descriptions.

## Scheduling and team management

Use `Europe/Belgrade` as the application timezone. Store appointment timestamps in UTC using PostgreSQL `TIMESTAMPTZ`. A new appointment cannot be scheduled in the past.

Administrators may reschedule appointments and reassign teams while a request is `Scheduled`. Notify the customer when an appointment or its assigned team changes. Prevent deletion of any team referenced by an existing service request. Keep team management and scheduling simple, without advanced availability or scheduling algorithms.

## Database and request images

Use five main tables: `profiles`, `categories`, `service_requests`, `teams`, and `notifications`. Use PostgreSQL primary keys, foreign keys, constraints, and transactions where appropriate.

Apply `migrations/001_profile_authentication.sql` once to an existing database, or after `schema.sql` when setting up a fresh database. It preserves existing profile IDs, roles, and relationships, backfills GitHub identities, and adds the provider account ID, first name, last name, verified Google email, and phone number.

Store at most one optional image per request in PostgreSQL as `BYTEA` alongside its content type. Accept JPEG, PNG, and WebP files up to 2 MB and validate them on the server. Restrict image retrieval to authorized users and omit image bytes from request list responses. External image storage is outside the project scope.

The new request form accepts a local photo up to 25 MiB. The browser decodes JPEG, PNG and WebP, and attempts HEIC/HEIF only through native decoding. If decoding fails, the customer can replace or remove the photo. The unnamed file picker keeps original bytes out of the submitted form.

Canvas produces a JPEG with a maximum edge of 1920 pixels, preserving the decoded orientation and proportions without upscaling. Transparent areas use a white background. Encoding starts at quality 0.85 and retries with lower quality and smaller dimensions until the result is below 2 MiB. The preview uses that same JPEG. Submission is blocked during processing and while a photo error remains. The API still limits the full multipart request to 2 MiB plus 64 KiB, below the default Vercel Functions limit of 4.5 MB.

## Application pages

The public homepage at `/` is available without authentication. Include a branded header, hero, services, three-step process, contact section, and footer. The header uses **Ballina**, **Shërbimet**, **Si funksionon?**, **Kontakti**, and **Kyçu**. Use the existing Tailwind setup and a responsive teal-and-white design. Clearly mark unpublished company contact details as placeholders.

The hero title is **Çdo problem në shtëpi, një zgjidhje.** The description is **Raportoni problemin tuaj dhe ekipi ynë kujdeset për riparimin.** The primary action is **Kërko shërbim**. Both **Kyçu** and **Kërko shërbim** lead through the existing sign-in route. Incomplete customers are sent to `/complete-profile`, and completed customers and administrators are sent to their role-specific view of `/dashboard`.

The management application requires sign-in. Enforce role-based access on the server and keep the public homepage and login page outside the authenticated layout.

| Customer | Admin |
| --- | --- |
| Dashboard | Dashboard |
| Create Request | All Requests |
| My Requests | Request Details |
| Request Details | Teams |
| Notifications | Notifications |
| Profile | Profile |

Use a shared responsive layout where appropriate and build the interface mobile-first.

Completed customers can create requests at `/requests/new`, filter their own requests at `/requests`, view details, and cancel an owned `Pending` request. The request form prefills the profile phone number and saves the phone entered for that request. The dashboard counts `Accepted`, `Scheduled`, and `InProgress` as active and lists the five most recent requests. Customers can update their first name, last name, and phone number from `/profile`. Authentication identity, verified email, and role remain server-controlled.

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

The admin request and team pages use the existing server session, Server Components, and parameterized Neon queries. Phase 5 requires no additional migration beyond the profile migration above.

- **5.1** — The administrator dashboard counts all seven statuses across customers and links to the five newest requests. `/admin/requests` supports status and category filters. `/admin/requests/[id]` displays the customer, request, and appointment details and uses the protected image route.
- **5.2** — Administrators can accept or reject pending requests. Rejections require a reason.
- **5.3** — Administrators can create, rename, and delete teams at `/admin/teams`. Names must be unique, contain a letter or number, and fit within 120 characters. The existing foreign key protects teams referenced by any request.
- **5.4** — Administrators can schedule, reassign, reschedule, start and complete work. Enter local Belgrade time to the minute. Missing and repeated daylight-saving times are rejected. Rejection reasons and completion notes are limited to 2,000 characters.

The admin API accepts form data for writes. Use `GET /api/admin/requests` with optional `status` and `category` (category ID), or `GET /api/admin/requests/[id]` for details. Send `PATCH` to the detail route with one action from the table.

| Action | Additional fields |
| --- | --- |
| `accept`, `start` | None |
| `reject` | `reason` |
| `schedule` | `teamId`, `scheduledAt` in `YYYY-MM-DDTHH:mm` format |
| `reschedule` | Both scheduling fields and the current `version` from request details |
| `complete` | `note` |

Use `GET` and `POST` on `/api/admin/teams`, and `PATCH` and `DELETE` on `/api/admin/teams/[id]`. Creation and renaming require `name`.

Each successful request change inserts a persistent customer notification in the same SQL statement. Stale or unchanged schedule edits return 409.

Isolated PostgreSQL checks with simulated sessions covered the request queries, role checks, transitions, team constraints, and notification rollback. The project owner also reported successful manual customer and administrator lifecycle testing.

## Phase 6 implementation status

The shared workspace bell displays the unread count and five recent notifications. The `/notifications` page filters the full history by all or unread. Both use the authenticated recipient's feed and link to the appropriate customer or administrator details page.

- `GET /api/notifications` returns private, newest-first history and the unread count. A poll with a matching `X-Notification-Version` skips unchanged history. The optional `X-Sync-Requests: 1` header requests a change indicator for accessible service requests.
- `PATCH /api/notifications/[id]` records the first read time. The notification link includes its ID in the `notification` query parameter. Only after the authorized details view mounts does it send the receipt with the associated `requestId`. Opening the bell or history leaves notifications unread.
- The workspace checks immediately and about every five seconds, with one poll at a time. The first successful fetch establishes a silent baseline. Later unread IDs generate temporary toasts once per mounted workspace, including missed events after reconnecting.
- Dashboard, list, and details pages refresh their Server Components when request data changes. Editing a request defers automatic refresh. The active URL and filters stay in place. Session changes clear the feed.

The existing notifications table, indexes, and atomic event writes are reused. No new migration is required. Isolated PostgreSQL tests covered recipient isolation, counts, receipts, workflow events, and retries. React DOM checks used simulated networking, timers, and navigation. Live OAuth, cross-browser synchronization, and mobile layout verification remain manual checks.

## Phase 7 implementation status

The root layout links the Albanian manifest and Apple touch icon. The install option uses the browser's install prompt when available and gives Safari instructions on iOS. Service Worker registration at `/sw.js` runs only in a secure production context. A manifest without a new worker or Cache Storage entries is expected under `next dev`.

The worker installs only the public offline document and four PNG icons under `/pwa/v1/`. It fetches them without credentials and checks their content types and cache policies. Supported document navigations use the network first and fall back to the Albanian retry page on network failure. The worker never stores visited pages, API responses, request photos, OAuth traffic, or submissions. An offline banner and form error messages explain when changes cannot be confirmed.

## Phase 8 deployment and mobile testing

The customer and administrator pages are implemented. Customers can edit their contact profile. Administrators see a read-only profile with their display name, role and verified email when available. The owner reported successful manual testing of both modules, the request lifecycle, teams, notifications and synchronization before deployment.

Use the existing Vercel project for `https://fixhome-jade.vercel.app`. Keep all seven settings server-side. Set `NEXTAUTH_URL` to the production origin and configure `NEXTAUTH_SECRET`, `DATABASE_URL`, `GITHUB_ID`, `GITHUB_SECRET`, `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Production.

- GitHub callback — `https://fixhome-jade.vercel.app/api/auth/callback/github`
- Google redirect URI — `https://fixhome-jade.vercel.app/api/auth/callback/google`

The read-only check of the locally configured Neon database found the five tables, seven categories, migration 001 columns and constraints, and no missing GitHub backfills. No migration is pending there. Confirm Vercel targets the intended database before release. Do not rerun the schema or migration on an initialized database.

### Local release checks

TypeScript, ESLint and the production build passed. With the production origin supplied to the local server, NextAuth generated both callback URLs above. Anonymous request, image, admin team, admin request and notification API reads returned 401 with private, no-store headers. In a fresh local Chrome context, the production worker activated, cached only the five shell files and served the offline page for a disconnected dashboard navigation.

### Pending production checks

- Sign in with both providers, complete onboarding, verify role redirects and account isolation, and sign out.
- Test private requests and photos with separate accounts. Repeat cancellation, rejection, scheduling, reassignment, completion and team deletion checks.
- Verify notification persistence, read receipts, polling and reconnect behavior across sessions.
- On mobile and desktop, check layout, installation, worker activation, the five public cache entries, offline navigation, unsuccessful offline submissions and recovery.

The owner deployed FixHome to Vercel and began testing the installed iPhone app. The first tests exposed oversized camera uploads and a status bar overlap. The mobile fixes are local and await publication.

The document uses `viewport-fit=cover`. Body padding handles the four safe-area insets once for normal page content. Full-height pages subtract the vertical insets. Fixed notifications and sticky controls use viewport-relative offsets.

Local Chrome tests used generated files and a mocked upload endpoint. Large JPEG and PNG inputs produced JPEGs below 2 MiB. Small WebP, EXIF rotation, corrupt JPEG, unsupported GIF, unreadable HEIC, oversized input, removal and submission without a photo were checked. Simulated oversized encoder output exercised quality and dimension retries. The largest measured multipart body was 1,576,427 bytes.

After publishing, retest a real iPhone camera photo and a HEIC library photo, preview orientation, request creation and the administrator notification. Check the installed app in portrait and landscape, especially the header, notification panel, offline banner and home indicator. Confirm that zero-inset Android and desktop layouts remain unchanged.
