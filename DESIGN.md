---
name: Kinetic
colors:
  surface: '#f7f9fb'
  surface-dim: '#d8dadc'
  surface-bright: '#f7f9fb'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#f2f4f6'
  surface-container: '#eceef0'
  surface-container-high: '#e6e8ea'
  surface-container-highest: '#e0e3e5'
  on-surface: '#191c1e'
  on-surface-variant: '#3c4a42'
  inverse-surface: '#2d3133'
  inverse-on-surface: '#eff1f3'
  outline: '#6c7a71'
  outline-variant: '#bbcabf'
  surface-tint: '#006c49'
  primary: '#006c49'
  on-primary: '#ffffff'
  primary-container: '#10b981'
  on-primary-container: '#00422b'
  inverse-primary: '#4edea3'
  secondary: '#565e74'
  on-secondary: '#ffffff'
  secondary-container: '#dae2fd'
  on-secondary-container: '#5c647a'
  tertiary: '#a43a3a'
  on-tertiary: '#ffffff'
  tertiary-container: '#fc7c78'
  on-tertiary-container: '#711419'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#6ffbbe'
  primary-fixed-dim: '#4edea3'
  on-primary-fixed: '#002113'
  on-primary-fixed-variant: '#005236'
  secondary-fixed: '#dae2fd'
  secondary-fixed-dim: '#bec6e0'
  on-secondary-fixed: '#131b2e'
  on-secondary-fixed-variant: '#3f465c'
  tertiary-fixed: '#ffdad7'
  tertiary-fixed-dim: '#ffb3af'
  on-tertiary-fixed: '#410005'
  on-tertiary-fixed-variant: '#842225'
  background: '#f7f9fb'
  on-background: '#191c1e'
  surface-variant: '#e0e3e5'
typography:
  display-lg:
    fontFamily: Lexend
    fontSize: 40px
    fontWeight: '700'
    lineHeight: 48px
    letterSpacing: -0.02em
  display-lg-mobile:
    fontFamily: Lexend
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 38px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Lexend
    fontSize: 28px
    fontWeight: '600'
    lineHeight: 36px
    letterSpacing: -0.015em
  headline-md:
    fontFamily: Lexend
    fontSize: 22px
    fontWeight: '600'
    lineHeight: 28px
    letterSpacing: -0.01em
  headline-sm:
    fontFamily: Lexend
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
    letterSpacing: 0em
  body-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
    letterSpacing: 0em
  body-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
    letterSpacing: 0em
  body-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '400'
    lineHeight: 16px
    letterSpacing: 0.01em
  label-lg:
    fontFamily: Plus Jakarta Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.01em
  label-md:
    fontFamily: Plus Jakarta Sans
    fontSize: 12px
    fontWeight: '600'
    lineHeight: 16px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Plus Jakarta Sans
    fontSize: 11px
    fontWeight: '600'
    lineHeight: 14px
    letterSpacing: 0.04em
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  gutter: 1rem
  margin: 1rem
  space-xs: 0.25rem
  space-sm: 0.5rem
  space-md: 1rem
  space-lg: 1.5rem
  space-xl: 2rem
---

## Brand & Style

This design system is built for a modern fitness coaching and personal training booking platform. It targets active individuals—from beginners booking their first assessment to dedicated athletes scheduling specialized strength or conditioning sessions—who value clarity, momentum, and effortless scheduling.

The interface should evoke a sense of **crisp energy, focus, and approachability**. It avoids intimidating, dark, or overly aggressive gym aesthetics in favor of a bright, sunlit studio feel.

The visual language blends **Modern Minimalism** with **Tactile Clarity**:
- **Crisp Light Surfaces:** Generous whitespace and clean, layered surfaces keep the focus on coach photography, session details, and progress metrics.
- **High-Contrast Hierarchy:** Deep slate typography ensures immediate legibility even when glancing at a phone mid-workout.
- **Athletic Accents:** Vibrant emerald is reserved strictly for primary actions, active states, and progress indicators, creating an unmistakable visual cue for momentum and completion.

## Colors

The palette is anchored in high-contrast neutrals and a single, energetic athletic accent:

- **Primary (`#10B981` — Athletic Emerald):** Used for primary call-to-action buttons (e.g., "Book Session"), active tab indicators, selected time slots, and workout progress bars. For text or icons placed on top of `#10B981`, use crisp white (`#FFFFFF`).
- **Secondary (`#0F172A` — Deep Slate):** Serves as the primary ink color for headlines, coach names, and key metrics, providing sharp contrast against light backgrounds.
- **Neutral (`#F8FAFC` — Cool Alabaster):** Used as the primary app canvas background, allowing pure white (`#FFFFFF`) cards and containers to stand out cleanly.
- **Supporting Neutrals:** Use `#FFFFFF` for elevated card surfaces, `#E2E8F0` for subtle 1px structural borders and dividers, and `#64748B` for secondary metadata (e.g., session duration, location, or coach specialties).

## Typography

The typographic pairing balances athletic clarity with warm approachability:

- **Headlines (`Lexend`):** Chosen for its wide, open letterforms and high legibility at a glance. It brings a confident, sporty character to workout titles, coach names, and dashboard metrics.
- **Body & Labels (`Plus Jakarta Sans`):** A clean, geometric-humanist sans-serif that keeps session descriptions, schedules, and form inputs friendly and easy to scan.
- **Tabular Numerals:** Enable tabular numerals (`font-variant-numeric: tabular-nums`) for all time slots, countdowns, pricing, and progress percentages so numbers align cleanly in lists and schedules.

## Layout & Spacing

The design system uses a **mobile-first fluid grid** that adapts seamlessly to larger viewports:

- **Mobile (< 640px):** 4-column fluid grid with `1rem` (16px) outer margins and `1rem` (16px) gutters. Most booking cards and coach profiles span all 4 columns, while quick-stat tiles (e.g., "Sessions Left", "Streak") span 2 columns.
- **Tablet (640px – 1024px):** 8-column fluid grid with `1.5rem` (24px) outer margins and `1rem` (16px) gutters. Coach lists and session schedules reflow into a 2-column card grid.
- **Desktop (> 1024px):** 12-column fluid grid capped at a `1200px` max-width container, with `2rem` (32px) margins and `1.5rem` (24px) gutters.

### Spacing Rhythm
- Use `space-xs` (4px) for tight inline pairings, such as an icon next to a label.
- Use `space-sm` (8px) for gaps between related metadata lines or compact chip groups.
- Use `space-md` (16px) as the standard internal padding for cards and vertical spacing between form fields.
- Use `space-lg` (24px) and `space-xl` (32px) to separate distinct content sections, such as "Upcoming Sessions" and "Recommended Coaches."

## Elevation & Depth

Visual hierarchy relies on **tonal surface contrast and low-contrast outlines** rather than heavy drop shadows:

- **Base Canvas vs. Cards:** The app background uses `#F8FAFC`, while primary content cards sit on `#FFFFFF` with a subtle `1px solid #E2E8F0` border. This creates crisp separation without visual clutter.
- **Interactive & Floating Elements:** Sticky bottom booking bars, floating action buttons, and modal bottom sheets use a light, diffused ambient shadow (`0 8px 24px -4px rgba(15, 23, 42, 0.08)`) paired with a `1px solid #E2E8F0` border to clearly lift them above scrolling content.
- **Active States:** Selected time slots or active filter chips replace the subtle border with a `1.5px solid #10B981` border and a soft emerald tint (`rgba(16, 185, 129, 0.08)`).

## Shapes

The shape language is **Rounded (`roundedness: 2`)**, balancing athletic energy with friendly approachability:

- **Cards & Containers (`1rem` / 16px):** All session cards, coach profile cards, and modal sheets use a 16px border radius (`rounded-lg`).
- **Buttons & Inputs (`0.5rem` / 8px to `9999px`):** Standard form inputs and secondary buttons use an 8px radius, while primary CTAs and filter chips use full pill rounding (`9999px`) to feel tactile and tappable on mobile screens.
- **Avatars & Media:** Coach avatars are circular (`9999px`), while workout preview thumbnails use `0.75rem` (12px) when nested inside 16px cards to maintain concentric visual harmony.

## Components

### Buttons
- **Primary CTA:** Pill-shaped (`9999px`), `#10B981` background, `#FFFFFF` `label-lg` text, minimum height `48px` for comfortable mobile touch targets.
- **Secondary / Ghost:** Pill-shaped, `#FFFFFF` background with a `1px solid #E2E8F0` border and `#0F172A` text.
- **Disabled State:** `#E2E8F0` background with `#64748B` text, no shadow.

### Chips (Filters & Time Slots)
- **Default:** `1px solid #E2E8F0` border, `#FFFFFF` background, `#0F172A` `label-md` text, `8px` vertical / `14px` horizontal padding.
- **Selected:** `1.5px solid #10B981` border, `rgba(16, 185, 129, 0.1)` background, `#059669` text.

### Cards (Session & Coach Cards)
- `#FFFFFF` background, `1px solid #E2E8F0` border, `16px` (`1rem`) border radius, `16px` internal padding.
- **Session Booking Card:** Displays coach avatar (48px circle), session title (`headline-sm`), date/time in tabular numerals, and a right-aligned status badge or quick-book action.

### Lists
- Full-width rows separated by `1px solid #E2E8F0` dividers inset by `16px` on either side, with `12px` vertical padding and a minimum `48px` row height.

### Input Fields
- `48px` height, `8px` (`0.5rem`) border radius, `#FFFFFF` background, `1px solid #E2E8F0` border.
- **Focus State:** `1.5px solid #10B981` border with a subtle `0 0 0 3px rgba(16, 185, 129, 0.15)` focus ring.

### Checkboxes & Radio Buttons
- `20px` size with `6px` radius for checkboxes and full circle for radios. Unchecked state uses `1.5px solid #CBD5E1`; checked state fills with `#10B981` and a crisp `#FFFFFF` checkmark or inner dot.

### Progress Indicators
- **Linear Progress Bars:** `8px` height, pill-shaped track (`#E2E8F0`) with `#10B981` fill to visualize weekly workout goals or package completion.