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

The public website and Albanian interface build on the existing management navigation and dashboard placeholders. Google OAuth and profile completion precede service request functionality.
