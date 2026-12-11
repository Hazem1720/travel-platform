# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

General travellers of any age who want to plan and book a trip in one place: search flights, pick hotel rooms, build a day-by-day itinerary with a budget, and share it. Course evaluators (GIU Software Project I, Winter 2026) also review the product. Staff roles exist inside the app: admins, airline moderators and hotel moderators.

## Product Purpose

Wayfare lets a traveller search and book flights and hotels, plan day-by-day itineraries with a budget in their own currency, and share trips and travel stories. Success is a traveller going from idea to a booked, planned trip without leaving the product.

## Positioning

Booking and planning live together: the flights and rooms you book sit inside the itinerary and its budget, instead of in separate tools.

## Operating Context

- Flight search covers one-way and round trips, every cabin, with times shown in each airport's local time.
- Hotels are booked by exact room for chosen dates, with cancellation tiers.
- Itineraries are planned day by day, track a budget in the traveller's own currency, and can be shared publicly.
- A community blog holds travel stories with authors and comments.
- Payments run through Stripe (test mode during the course).

## Capabilities and Constraints

- Stack: NestJS + MongoDB backend (`backend/`), Next.js 16 + Tailwind 4 + shadcn/Radix + `motion` frontend (`frontend/` on `develop`).
- Design tokens live in `frontend/src/app/globals.css`; components use token names, never raw hex (GEN-17). Light and dark themes via next-themes.
- Reference data is fixed by the course dataset: 8 cities (Cairo, Dubai, London, New York, Paris, Tokyo, Riyadh, Frankfurt), their countries, airports and one attraction each. Designs should use these places.

## Brand Commitments

- Name: Wayfare.
- Tagline in use: "Plan the trip. Book it. Share it."

## Evidence on Hand

- Seed data in `backend/seed-data/*.csv`.
- No real testimonials, customer counts, ratings, partners or press. Do not invent them.
- One landmark photograph per course city (Unsplash License) for the homepage destination postcards, in `frontend/src/assets/destinations/`; no other photography or illustration assets.

## Product Principles

1. One trip, one place: booking and planning stay connected.
2. Honest numbers: prices, times and budgets are shown plainly, in local time and the traveller's currency.
3. Broad welcome: youthful energy without excluding older or less confident travellers.
4. Every role gets a clear, usable screen; expression never costs scanability in the app.

## Accessibility & Inclusion

Audience is general public of any age: readable type sizes, sufficient contrast in both themes, and reduced-motion support for all animation.
