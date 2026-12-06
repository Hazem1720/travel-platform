# Frontend (Milestone 2)

Next.js 16 (App Router, TypeScript), Tailwind CSS 4 with shadcn/ui components, Motion for animations, and a typed API client generated from the backend's Swagger.

## Run it

You need the backend running first (see the [root README](../README.md#run-the-backend-locally)). In `backend/.env`, `FRONTEND_URL` must be `http://localhost:3001`.

```bash
cd frontend
npm ci
cp .env.example .env.local   # BACKEND_URL=http://localhost:3000
npm run dev                  # http://localhost:3001
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server on port 3001 with hot reload |
| `npm run lint` | ESLint (CI runs it) |
| `npm run typecheck` | TypeScript (CI runs it) |
| `npm run build` | Production build (CI runs it) |
| `npm run format` | Prettier, including Tailwind class sorting |
| `npm run api:types` | Regenerates the API types after a backend change (see below) |

### Payments (Stripe test mode)

Paying for a booking needs three things from the **same** Stripe sandbox. A key from another sandbox fails with "No such payment_intent" or "does not match any associated PaymentIntent".

1. `backend/.env`: `STRIPE_SECRET_KEY=sk_test_...`
2. `frontend/.env.local`: `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...`, the **publishable** key. Never put the `sk_` key in the frontend; the page refuses it.
3. The webhook, so the backend hears that a payment succeeded. Use the same `sk_test_` key in one terminal, and leave it running (PowerShell shown):

   ```powershell
   $env:STRIPE_API_KEY = "sk_test_..."
   stripe listen --events payment_intent.succeeded,payment_intent.payment_failed,payment_intent.canceled,charge.updated,charge.refund.updated,refund.created,refund.updated,refund.failed --forward-to localhost:3000/api/payments/webhook
   ```

   Copy the `whsec_...` it prints into `backend/.env` as `STRIPE_WEBHOOK_SECRET=` (no quotes), then restart the backend. In the `stripe listen` window every payment must show `[200]`: `[503]` means the secret is missing, `[400]` that it does not match.

Restart the backend and the frontend after any change to these files. Test card: `4242 4242 4242 4242`, any future date, any CVC. The traveller must have verified their email to book.

## How it talks to the backend

The browser never calls `localhost:3000`. Every request goes to `/api/...` on the frontend, and `next.config.ts` forwards it to `BACKEND_URL`. Because of that:

- The backend's httpOnly cookies (`access_token`, `refresh_token`) are set on the frontend's own origin. JavaScript never sees or stores a token (ACC-19).
- Server Components can call the API as the logged-in user, because the browser sends the cookie with every page request.
- No CORS problems, locally or when deployed on two different domains.

### Calling the API

Paths, parameters, bodies and responses are all typed from Swagger, so autocomplete shows you every route.

```ts
// Client Component
import { api, unwrap, ApiError } from "@/lib/api/client";

const { data, error } = await api.GET("/api/flights/{id}", { params: { path: { id } } });
const booking = await unwrap(api.POST("/api/bookings/flights", { body })); // throws ApiError
```

```ts
// Server Component
import { serverApi, publicApi } from "@/lib/api/server";

const api = await serverApi();                          // as the logged-in user (dynamic page)
const { data } = await api.GET("/api/notifications");
const { data: posts } = await publicApi.GET("/api/posts"); // no cookies (can be static/ISR)
```

Errors follow the backend format. `err.fieldErrors` gives the messages per field to show under each input (GEN-02); `errorMessage(err)` gives a safe message for everything else. [`login-form.tsx`](src/components/auth/login-form.tsx) is the reference for a form.

### Keeping the types up to date

`src/lib/api/schema.d.ts` is generated, never edit it. After anyone changes a backend DTO or route:

```bash
cd frontend
npm run api:types   # exports Swagger from backend/ (no database needed) and regenerates the types
```

Commit both `docs/api/openapi.json` and `src/lib/api/schema.d.ts`. CI fails if they are out of date.

## Sessions and protected pages

| Where | Use |
|---|---|
| Server Component / layout | `await requireUser()` or `await requireUser(["admin"])` from `@/lib/auth/session`. Redirects to login (and back afterwards) or to the user's own home page. |
| Client Component | `const { user, status, logout } = useSession()` |

- The access token lives 15 minutes. The client renews it automatically on a 401 and retries the request. If renewal fails (logged out or 30 minutes idle, ACC-06), the user goes to `/login?next=<current page>` and comes back after logging in (ACC-10).
- Folders already protected by a layout: `(signed-in)` (any role), `(traveller)` (role `user`), `admin`, `moderator/airline`, `moderator/hotel`. Put a new page in the right folder and it is protected.
- Each role lands on its own home after login (ACC-04): see `homeFor()` in `src/lib/auth/roles.ts`.
- Frontend checks are for navigation only. The backend enforces every rule (GEN-13).

## Rendering strategy (brief, section 9)

Pick the strategy per page and write it in a comment at the top of the page. We will be asked to justify it.

| Page | Strategy | How |
|---|---|---|
| Blog post, author page, public itinerary | ISR | `export const revalidate = 300` and `generateStaticParams() { return [] }`; fetch with `publicApi` |
| Searches and lists (flights, hotels, blog, itineraries) | Dynamic SSR | Read `searchParams`; fetch with `publicApi` |
| Bookings, private itineraries, editors, dashboards | Dynamic SSR (+ Client Components for editing) | `requireUser()` and `serverApi()` |
| Likes, comments, forms, filters | Client Components | `"use client"` and `api` |

`generateStaticParams` returns `[]` on purpose: pages are generated on first visit, so `next build` (and CI) never needs a running backend.

## UI kit and design rules (GEN-14 to GEN-17)

- Components are in `src/components/ui` (shadcn/ui, Radix). Need another one? `npx shadcn@latest add tabs` (it reads `components.json`). Browse them at https://ui.shadcn.com/docs/components.
- Colours, radius and fonts are tokens in `src/app/globals.css`. Use the Tailwind names (`bg-primary`, `text-muted-foreground`, `border`, `rounded-lg`) and never a raw hex value, so the app stays consistent and dark mode keeps working.
- Shared building blocks in `src/components/common`: `PageHeader`, `EmptyState` (GEN-04), `ConfirmDialog` for delete and cancel (GEN-03), `FormField` with error messages (GEN-02), `ComingSoon` (placeholder pages).
- Toasts for success and error feedback: `import { toast } from "sonner"`.
- Icons: `lucide-react`.
- Page width: wrap content in `container-page` (already done by the site layout).

## Animations

[Motion](https://motion.dev/docs/react) is installed. Ready-made helpers in `src/components/motion` work in Server Components too:

```tsx
<FadeIn>...</FadeIn>
<FadeIn inView from="left" delay={0.1}>...</FadeIn>   // when scrolled into view
<Stagger className="grid gap-4">
  {items.map((item) => <StaggerItem key={item.id}>...</StaggerItem>)}
</Stagger>
```

For anything custom, use `motion` and `AnimatePresence` from `"motion/react"` in a Client Component. Pages already fade in on navigation (`app/(site)/template.tsx`). Animations are switched off for users who ask their system for reduced motion. Keep them short (under 400 ms) and use them for feedback and orientation, not decoration.

## Folder structure

```
src/
  app/
    (auth)/             login, register, password reset (centred card layout)
    (site)/             everything with the header and footer
      (signed-in)/      any logged-in role: profile, notifications
      (traveller)/      role user: bookings, my itineraries, my posts
      admin/            role admin
      moderator/        airline/ and hotel/ moderators
      flights/ hotels/ blog/ itineraries/ authors/   public pages
  components/
    ui/                 shadcn/ui components
    common/             shared building blocks
    layout/             header, footer, navigation
    motion/             animation helpers
    auth/               login and register forms
    providers/          session, theme, motion and toasts
  lib/
    api/                typed API client (client.ts for the browser, server.ts for the server)
    auth/               roles, requireUser()
  proxy.ts              sends guests on protected pages to log in
```
