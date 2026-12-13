<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
# Product Requirements Document (PRD): Fitness Coach Booking Platform

## 1. Product Overview
A multi-tenant web application enabling independent fitness coaches and personal trainers to manage availability, accept online bookings, process session payments, and handle client cancellations/reschedules without manual back-and-forth.

**Target Users:**
* **Coaches (Admins):** Independent personal trainers, strength coaches, yoga/pilates instructors, and online fitness consultants.
* **Clients (End Users):** Individuals booking 1-on-1 in-person or virtual training sessions, consultations, or multi-session packages.

---

## 2. Recommended Tech Stack
Aligned with modern Next.js best practices for rapid MVP delivery and high reliability:
* **Framework:** Next.js (App Router), TypeScript, React
* **Styling & UI:** Tailwind CSS, shadcn/ui (accessible components, date pickers, modals)
* **Database & ORM:** PostgreSQL (Neon or Supabase) with Drizzle ORM or Prisma
* **Authentication:** Clerk or Auth.js (supporting Role-Based Access Control: `COACH` vs. `CLIENT`)
* **Payments:** Stripe Checkout & Stripe Connect (for direct coach payouts and webhook-driven booking confirmation)
* **Notifications & Calendar:** Resend (transactional emails with `.ics` calendar attachments), Google Calendar API (two-way availability sync)

---

## 3. Core User Flows & Functional Requirements

### 3.1 Coach Onboarding & Profile Setup
* **Public Booking Page:** Coaches receive a unique slug (`domain.com/[coach-slug]`) displaying their bio, certifications, training specialties, location/virtual options, and active services.
* **Service Management (CRUD):** Coaches can create session types with:
  * Title & description (e.g., *60-Min 1-on-1 Strength Session*, *15-Min Discovery Call*)
  * Duration (15, 30, 45, 60, 90 mins)
  * Price & currency (supports free discovery calls or paid sessions)
  * Delivery mode (In-Person with address, Online with auto-generated video link, or Hybrid)
  * Buffer time before/after sessions (e.g., 15 mins transition time)

### 3.2 Availability & Calendar Engine
* **Weekly Recurring Schedule:** Define working hours per day of the week (e.g., Mon–Fri 07:00–12:00 and 16:00–20:00).
* **Date Overrides:** Block out specific dates (holidays, sick days) or open custom hours on specific dates.
* **Timezone Handling:** Store all timestamps in UTC in the database; automatically detect and render available slots in the client's local timezone while respecting the coach's base timezone.
* **Double-Booking Prevention:** Real-time slot locking or database transaction checks (`SELECT FOR UPDATE` / exclusion constraints) during checkout so two clients cannot book the exact same slot simultaneously.

### 3.3 Client Booking & Checkout Flow
1. **Select Service:** Client visits `domain.com/[coach-slug]` and chooses a session type.
2. **Pick Date & Time:** Interactive calendar displays available dates; clicking a date fetches calculated open time slots (excluding existing bookings, buffer times, and minimum notice windows).
3. **Client Details & Intake:** Collect Name, Email, Phone, and customizable intake questions (e.g., *"Any injuries or fitness goals I should know about?"*). Guest booking must be supported without forcing account creation first.
4. **Payment & Confirmation:**
   * *Free sessions:* Confirm immediately upon form submission.
   * *Paid sessions:* Redirect to Stripe Checkout (hold slot for 10 minutes). Confirm booking strictly via Stripe `checkout.session.completed` webhook.

### 3.4 Booking Management (Reschedule & Cancel)
* **Self-Service Magic Links:** Confirmation emails include secure, tokenized links allowing clients to reschedule or cancel without needing a password.
* **Cancellation Policy Enforcement:** Configurable cutoff window (e.g., 24 hours before start time). Cancellations outside the window trigger automatic refunds (or session credit restoration); cancellations inside the window forfeit the fee.
* **Coach Dashboard:** View upcoming/past bookings, manually book a client, cancel/refund sessions, and view client intake notes.

---

## 4. Database Schema Specification

| Table | Key Columns | Purpose |
| :--- | :--- | :--- |
| `users` | `id`, `email`, `name`, `role` (`COACH` \| `CLIENT`), `timezone`, `stripe_account_id` | Stores coach and client profiles |
| `coach_profiles` | `user_id`, `slug` (unique), `bio`, `headline`, `avatar_url`, `cancellation_window_hours` | Public storefront metadata & policies |
| `services` | `id`, `coach_id`, `title`, `description`, `duration_mins`, `price_cents`, `currency`, `buffer_mins`, `location_type`, `is_active` | Bookable session offerings |
| `availability_rules` | `id`, `coach_id`, `day_of_week` (0-6), `start_time`, `end_time` | Recurring weekly working hours |
| `availability_overrides` | `id`, `coach_id`, `date`, `is_unavailable`, `start_time`, `end_time` | Holidays or custom single-day hours |
| `bookings` | `id`, `service_id`, `coach_id`, `client_name`, `client_email`, `client_phone`, `intake_notes`, `start_time_utc`, `end_time_utc`, `status` (`PENDING`, `CONFIRMED`, `CANCELLED`, `COMPLETED`), `stripe_session_id`, `manage_token` | Core appointment records |

---

## 5. Key API Endpoints & Server Actions

* `GET /api/availability?coachId=[id]&serviceId=[id]&date=[YYYY-MM-DD]`
  * Computes open slots by merging `availability_rules`, `availability_overrides`, existing `bookings`, `buffer_mins`, and external Google Calendar busy blocks.
* `POST /api/bookings`
  * Validates slot availability, creates a `PENDING` booking with a 10-minute expiration, and returns either a confirmation redirect (if free) or a Stripe Checkout URL.
* `POST /api/webhooks/stripe`
  * Listens for `checkout.session.completed` (marks booking `CONFIRMED`, sends `.ics` email via Resend) and `checkout.session.expired` (releases `PENDING` slot).
* `PATCH /api/bookings/[manage_token]`
  * Handles client-initiated rescheduling or cancellation while enforcing `cancellation_window_hours`.

---

## 6. Non-Functional Requirements & Edge Cases
* **Mobile-First UX:** Over 70% of fitness clients book via mobile social links (Instagram/TikTok bios). The public booking flow must load in under 1.5s and feature thumb-friendly time slot pills.
* **Race Conditions:** Prevent overlapping bookings using database-level locking or optimistic concurrency checks at booking creation.
* **Daylight Saving Time (DST):** Use `date-fns-tz` or `luxon` for all recurring schedule-to-UTC conversions to avoid 1-hour shifts during DST transitions.
* **Security:** Validate all mutations with Zod; ensure coaches can only read/modify their own services, availability, and bookings.

---

## 7. Phased Delivery Milestones

1. **Phase 1 — Core Foundation (Week 1):** Auth setup, database schema migration, Coach Dashboard (Profile & Service CRUD), and Weekly Availability editor.
2. **Phase 2 — Slot Engine & Public Page (Week 2):** Public `/[coach-slug]` page, timezone-aware slot calculation algorithm, guest booking flow, and Resend email + `.ics` calendar invites.
3. **Phase 3 — Payments & Policies (Week 3):** Stripe Checkout integration, webhook fulfillment, self-service cancel/reschedule magic links, and cancellation policy enforcement.
4. **Phase 4 — Polish & Integrations (Week 4):** Two-way Google Calendar sync, automated 24-hour SMS/email reminders (via cron job), and multi-session package credits.------build in verifable stages and commit and push to new github repo---https://github.com/Codingvibes8/fitness-whizz ----create  next js app in /desktop/fitness-whizz