# FitnessWhizz - Fitness Coach Booking Platform

A modern, multi-tenant web application enabling independent fitness coaches and personal trainers to manage availability, accept online bookings, process session payments, and handle client cancellations/reschedules — all without manual back-and-forth.

![FitnessWhizz Preview](https://api.unorouter.com/v1/media/AAAAAGsn9HlodHRwczovL2ltZy5zaGllbGRzLmlvL2JhZGdlL05leHQuanMtMTUtYmxhY2s_bG9nbz1uZXh0Lmpz.2JDPO6aBgzustXeIr8pxW7iW53GtxzHxApZa0vp-Hfc)
![TypeScript](https://api.unorouter.com/v1/media/AAAAAGsn9HlodHRwczovL2ltZy5zaGllbGRzLmlvL2JhZGdlL1R5cGVTY3JpcHQtNS1ibHVlP2xvZ289dHlwZXNjcmlwdA.4wZseh8M8AWiHneivr3JIYrgx8SAI6tMH3Of5LqgIoc)
![Tailwind CSS](https://api.unorouter.com/v1/media/AAAAAGsn9HlodHRwczovL2ltZy5zaGllbGRzLmlvL2JhZGdlL1RhaWx3aW5kLTMtMzhCMkFDP2xvZ289dGFpbHdpbmQtY3Nz.cnEK5w94a56qlioCRA2osn0KZ1ZtAi7Q3zaMkjb457g)
![Drizzle ORM](https://api.unorouter.com/v1/media/AAAAAGsn9HlodHRwczovL2ltZy5zaGllbGRzLmlvL2JhZGdlL0RyaXp6bGUtT1JNLUM1Rjc0Rj9sb2dvPWRyaXp6bGU.riOWJLajfmfiMD3BOh0bvYIGAs3XhD7q01YP_TSWWUk)
![PostgreSQL](https://api.unorouter.com/v1/media/AAAAAGsn9HlodHRwczovL2ltZy5zaGllbGRzLmlvL2JhZGdlL1Bvc3RncmVTUUwtTmVvbi00MTY5RTE_bG9nbz1wb3N0Z3Jlc3Fs.k9m3TZLFpSn9O1CT_rdPkE_cfBDzabkuEd55bur6mCE)
![Clerk](https://api.unorouter.com/v1/media/AAAAAGsn9HlodHRwczovL2ltZy5zaGllbGRzLmlvL2JhZGdlL0F1dGgtQ2xlcmstNkM0N0ZGP2xvZ289Y2xlcms.fvBD9nAsGSM1j4d1lVB0PeF3V_mvE-SDzTYNljSmRPI)
![Stripe](https://api.unorouter.com/v1/media/AAAAAGsn9HlodHRwczovL2ltZy5zaGllbGRzLmlvL2JhZGdlL1BheW1lbnRzLVN0cmlwZS02MzVCRkY_bG9nbz1zdHJpcGU.711YEhy7l11g34JmcQARSVoDAkBwfw8tlQzk28r5sZQ)
![Resend](https://api.unorouter.com/v1/media/AAAAAGsn9HlodHRwczovL2ltZy5zaGllbGRzLmlvL2JhZGdlL0VtYWlsLVJlc2VuZC0wMDAwMDA_bG9nbz1yZXNlbmQ.Lu-cEPsVJ9NnQGW-u6hi3m_63FBiZAMIubq4bkK0bTk)

## 🎯 Overview

FitnessWhizz connects clients with certified fitness coaches for personalized 1-on-1 training sessions. Coaches get a professional storefront and dashboard; clients get a seamless booking experience with calendar integration.

### Target Users

| Role | Description |
|------|-------------|
| **Coaches (Admins)** | Independent personal trainers, strength coaches, yoga/pilates instructors, online fitness consultants |
| **Clients (End Users)** | Individuals booking 1-on-1 in-person or virtual training sessions, consultations, or multi-session packages |

---

## ✨ Features

### For Coaches
- **Public Profile Page** — Unique slug (`/coach/alex-rivera`) with bio, certifications, specialties, ratings
- **Service Management** — Create/edit/delete sessions with duration, pricing, location type (in-person/online/hybrid), buffer time
- **Availability Engine** — Weekly recurring schedule + date overrides (holidays, custom hours)
- **Dashboard** — Today's sessions, weekly revenue, utilization rate, upcoming bookings timeline
- **Client Management** — View intake notes, manually book clients, cancel/refund sessions
- **Stripe Connect** — Direct payouts with platform fee (10%)
- **Public Booking Link** — Shareable URL for social media bios

### For Clients
- **Browse Coaches** — Search/filter by specialty, rating, availability
- **Seamless Booking** — Select service → pick date/time (timezone-aware) → enter details → pay
- **Guest Checkout** — No account required for booking
- **Magic Links** — Reschedule/cancel via secure email token (no password needed)
- **Calendar Integration** — Automatic `.ics` file attached to confirmation emails
- **Reminders** — 24-hour email/SMS reminders (configurable)

### Technical Highlights
- **Race-condition safe** — Database-level locking prevents double-bookings
- **Timezone-aware** — All timestamps stored in UTC, rendered in user's local time
- **DST-safe** — Uses `date-fns-tz` for recurring schedule conversions
- **Mobile-first** — Optimized for Instagram/TikTok bio traffic (70%+ mobile)
- **Accessible** — Built with Radix UI primitives, proper ARIA attributes

---

## 🛠 Tech Stack

| Category | Technology |
|----------|------------|
| **Framework** | Next.js 15 (App Router), React 19, TypeScript |
| **Styling** | Tailwind CSS, shadcn/ui (Radix UI), CSS Variables |
| **Database** | PostgreSQL (Neon), Drizzle ORM |
| **Auth** | Clerk (email/password, OAuth, RBAC) |
| **Payments** | Stripe Checkout + Stripe Connect |
| **Email** | Resend (transactional + `.ics` attachments) |
| **Calendar** | `date-fns`, `date-fns-tz`, ICS generation |
| **Validation** | Zod schemas |
| **Forms** | React Hook Form + `@hookform/resolvers` |
| **Notifications** | Custom toast system (Radix UI Toast) |

---

## 📁 Project Structure

```
fitness-whizz/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── api/               # API routes
│   │   │   ├── availability/  # Slot calculation
│   │   │   ├── bookings/      # CRUD + webhooks + ICS
│   │   │   ├── coach/         # Public coach lookup
│   │   │   ├── dashboard/     # Coach dashboard data
│   │   │   │   ├── availability/  # Buffer, rules, overrides
│   │   │   │   ├── profile/       # Profile updates
│   │   │   │   └── services/      # Service CRUD
│   │   │   ├── services/      # Public service lookup
│   │   │   └── webhooks/stripe/  # Stripe events
│   │   ├── book/[slug]/[serviceId]/  # Booking flow
│   │   ├── coach/[slug]/      # Public coach profile
│   │   ├── coaches/           # Coach directory
│   │   ├── dashboard/         # Coach dashboard (protected)
│   │   ├── manage/[token]/    # Client booking management
│   │   ├── booking/success/   # Post-payment redirect
│   │   ├── sign-in/           # Clerk sign-in
│   │   └── sign-up/           # Clerk sign-up
│   ├── components/
│   │   ├── ui/               # shadcn/ui components (Button, Card, Dialog, etc.)
│   │   └── providers.tsx     # Clerk + Toast providers
│   ├── db/
│   │   ├── schema.ts         # Drizzle schema (users, coaches, services, bookings, availability)
│   │   └── index.ts          # DB client
│   ├── lib/
│   │   ├── availability.ts   # Slot calculation engine
│   │   ├── email.ts          # Resend + ICS generation
│   │   ├── stripe.ts         # Stripe helpers
│   │   ├── utils.ts          # Helpers (currency, tokens, formatting)
│   │   └── validations.ts    # Zod schemas
│   ├── middleware.ts         # Clerk auth protection
│   └── app/globals.css       # Design system (Kinetic theme)
├── drizzle.config.ts         # Drizzle Kit config
├── .env.example              # Environment template
└── package.json
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js 20+
- PostgreSQL database (local or [Neon](https://neon.tech))
- [Clerk](https://clerk.com) account for authentication
- [Stripe](https://stripe.com) account for payments
- [Resend](https://resend.com) account for emails

### Installation

```bash
# Clone the repository
git clone https://github.com/Codingvibes8/fitness-whizz.git
cd fitness-whizz

# Install dependencies
npm install

# Copy environment template
cp .env.example .env
```

### Environment Variables

Edit `.env` with your credentials:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/fitness_whizz?schema=public"

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
CLERK_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL="/dashboard"
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL="/dashboard"

# Stripe
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# Resend
RESEND_API_KEY="re_..."

# App
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### Database Setup

```bash
# Generate migrations
npm run db:generate

# Run migrations
npm run db:migrate

# (Optional) Open Drizzle Studio
npm run db:studio
```

### Stripe Webhook Setup (Local Development)

```bash
# Install Stripe CLI
# Then forward webhooks to local server
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Copy the webhook signing secret to .env
# STRIPE_WEBHOOK_SECRET=whsec_...
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📖 Key Workflows

### Coach Onboarding
1. Sign up → Select "Coach" role
2. Complete Clerk onboarding
3. Access `/dashboard` → Fill profile (bio, headline, specialties)
4. Create services (duration, price, location type)
5. Set weekly availability (Mon-Fri 7am-12pm, 4pm-8pm, etc.)
6. Share public link: `https://yourapp.com/coach/your-slug`

### Client Booking
1. Browse `/coaches` or visit coach's direct link
2. Select service → Choose date/time (auto timezone conversion)
3. Enter name, email, phone, intake notes
4. Free sessions: instant confirmation
5. Paid sessions: Stripe Checkout (10-min slot hold)
6. Receive email with `.ics` calendar attachment

### Reschedule/Cancel
1. Client clicks "Manage Booking" link in email
2. Chooses new slot (availability re-checked in real-time)
3. Or cancels — policy enforced (e.g., 24-hour window)
4. Automatic refund if outside window; coach notified

---

## 🎨 Design System (Kinetic)

Based on the provided `DESIGN.md` — a modern fitness brand with:

### Colors
| Role | Hex | Usage |
|------|-----|-------|
| Primary (Athletic Emerald) | `#10B981` | CTAs, active states, progress |
| Primary Container | `#006C49` | Button backgrounds |
| Surface (Card) | `#FFFFFF` | Elevated containers |
| Background | `#F7F9FB` | App canvas |
| On Surface (Deep Slate) | `#191C1E` | Primary text |
| On Surface Variant | `#3C4A42` | Secondary text |
| Border | `#E2E8F0` | Dividers, input borders |

### Typography
- **Headlines**: Lexend (400-700) — wide, athletic, high legibility
- **Body/UI**: Plus Jakarta Sans (400-700) — clean, geometric-humanist
- **Tabular numerals** on all times, prices, counts

### Spacing & Layout
- Mobile-first fluid grid (4/8/12 columns)
- 16px base unit, 8px increments
- 16px card radius, 8px input radius, pill buttons (9999px)

### Components
All UI components in `src/components/ui/` follow the design system:
- `Button` — Primary, Outline, Ghost, Destructive variants
- `Card` — Surface container with subtle border
- `Input/Textarea` — 48px height, focus ring
- `Select/Switch/Tabs/Dialog` — Radix UI primitives
- `Badge` — Status indicators (success, pending, cancelled)
- `Avatar` — Coach/client photos with fallback initials

---

## 🔧 Available Scripts

```bash
# Development
npm run dev              # Start dev server (Turbopack)
npm run build            # Production build
npm run start            # Start production server
npm run lint             # ESLint

# Database
npm run db:generate      # Generate migrations from schema
npm run db:migrate       # Run migrations
npm run db:studio        # Open Drizzle Studio
npm run db:push          # Push schema directly (dev)

# Type checking
npm run type-check       # tsc --noEmit
```

---

## 🌐 Deployment

### Vercel (Recommended)
1. Connect GitHub repo to Vercel
2. Add environment variables in Vercel dashboard
3. Deploy — automatic on push to main

### Database (Neon)
- Create Neon project
- Copy connection string to `DATABASE_URL`
- Run migrations via `npm run db:migrate` (or use Neon's SQL editor)

### Stripe Webhooks (Production)
Add endpoint in Stripe Dashboard:
- URL: `https://yourdomain.com/api/webhooks/stripe`
- Events: `checkout.session.completed`, `checkout.session.expired`, `payment_intent.payment_failed`
- Copy signing secret to `STRIPE_WEBHOOK_SECRET`

### Clerk (Production)
- Add production domain in Clerk Dashboard
- Update `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`
- Configure OAuth providers (Google, GitHub, etc.)

---

## 📚 API Reference

### Public Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/coach/[slug]` | Coach profile + services |
| GET | `/api/services/[id]` | Service details |
| GET | `/api/availability` | Available slots for date |
| POST | `/api/bookings` | Create booking (returns Stripe URL) |

**Query params for `/api/availability`:**
- `coachId` (UUID)
- `serviceId` (UUID)
- `date` (YYYY-MM-DD)

### Protected Endpoints (Coach only)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/dashboard` | Full dashboard data |
| PATCH | `/api/dashboard/profile` | Update profile |
| GET/POST | `/api/dashboard/services` | List/create services |
| PATCH/DELETE | `/api/dashboard/services/[id]` | Update/delete service |
| PATCH | `/api/dashboard/availability/buffer` | Update buffer |
| POST | `/api/dashboard/availability/rules` | Replace weekly rules |
| POST | `/api/dashboard/availability/overrides` | Upsert override |
| DELETE | `/api/dashboard/availability/overrides/[date]` | Delete override |

### Client Management (Magic Link)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/bookings/[token]` | Booking details + permissions |
| PATCH | `/api/bookings/[token]` | Reschedule or cancel |
| GET | `/api/bookings/[token]/ics` | Download `.ics` file |

---

## 🗄 Database Schema

### Core Tables

```sql
users                    -- Coaches & clients (role: COACH | CLIENT)
coach_profiles           -- Public coach metadata (slug, bio, specialties)
services                 -- Bookable offerings (price, duration, location)
availability_rules       -- Weekly recurring hours (day_of_week, start/end)
availability_overrides   -- Date-specific changes (holidays, custom hours)
bookings                 -- Appointments (status, stripe_session_id, manage_token)
```

### Key Relationships
- `users` 1→1 `coach_profiles` (coach only)
- `users` 1→N `services` (coach)
- `services` 1→N `bookings`
- `users` 1→N `availability_rules/overrides` (coach)
- `bookings` N→1 `users` (coach), N→1 `services`

---

## 🧪 Testing Checklist

- [ ] Coach signup → profile → service creation → availability → public page loads
- [ ] Client books free session → instant confirmation + email with .ics
- [ ] Client books paid session → Stripe Checkout → webhook confirms → email
- [ ] Double-booking prevention (concurrent requests)
- [ ] Timezone conversion (coach in EST, client in PST)
- [ ] DST transition (March/November)
- [ ] Reschedule outside/inside cancellation window
- [ ] Cancel with/without refund
- [ ] Magic link expires after use
- [ ] Mobile layout (375px, 414px)
- [ ] Keyboard navigation + screen reader

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'feat: add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open Pull Request

### Code Style
- TypeScript strict mode
- ESLint + Prettier (configured)
- Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`)

---

## 📄 License

MIT License — feel free to use for personal or commercial projects.

---

## 🙏 Acknowledgments

- **Design System** — Kinetic theme from provided `DESIGN.md`
- **UI Components** — shadcn/ui (Radix UI + Tailwind)
- **Icons** — Material Symbols Outlined
- **Fonts** — Lexend & Plus Jakarta Sans (Google Fonts)
- **Inspiration** — Modern fitness platforms (Mindbody, Trainerize, Calendly)

---

## 📞 Support

- **Issues**: [GitHub Issues](https://github.com/Codingvibes8/fitness-whizz/issues)
- **Email**: support@fitnesswhizz.com

---

<div align="center">
  <strong>Built with ❤️ for fitness coaches everywhere</strong>
  <br>
  <a href="https://github.com/Codingvibes8/fitness-whizz">⭐ Star this repo</a> if you find it useful!
</div>