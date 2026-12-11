---
name: Wayfare
description: Plan the trip. Book it. Share it. A 1970s airline in teal, paper and livery stripes.
colors:
  background: "oklch(0.985 0.004 95)"
  foreground: "oklch(0.22 0.04 215)"
  card: "oklch(1 0 0)"
  primary: "oklch(0.42 0.08 205)"
  primary-foreground: "oklch(0.99 0.004 95)"
  secondary: "oklch(0.95 0.016 200)"
  secondary-foreground: "oklch(0.28 0.06 210)"
  accent: "oklch(0.84 0.15 85)"
  accent-foreground: "oklch(0.23 0.05 215)"
  muted: "oklch(0.955 0.011 90)"
  muted-foreground: "oklch(0.44 0.035 215)"
  border: "oklch(0.89 0.014 95)"
  input: "oklch(0.87 0.018 95)"
  ring: "oklch(0.55 0.1 205)"
  success: "oklch(0.58 0.13 165)"
  warning: "oklch(0.8 0.15 75)"
  destructive: "oklch(0.55 0.2 28)"
  chrome: "oklch(0.42 0.08 205)"
  chrome-deep: "oklch(0.34 0.07 208)"
  chrome-foreground: "oklch(0.99 0.004 95)"
  chrome-muted: "oklch(0.86 0.04 200)"
  livery-1: "oklch(0.72 0.17 52)"
  livery-2: "oklch(0.84 0.15 85)"
  livery-3: "oklch(0.6 0.19 32)"
  stub-ink: "oklch(0.24 0.05 215)"
  slot: "oklch(0.2 0.04 215)"
typography:
  display:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(1.75rem, 3.2vw, 2.75rem)"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(1.5rem, 2.4vw, 2.1rem)"
    fontWeight: 700
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  code:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "clamp(1.75rem, 4.6vw, 3.5rem)"
    fontWeight: 700
    lineHeight: 0.95
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Switzer, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 700
    lineHeight: 1.375
  body:
    fontFamily: "Switzer, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  lead:
    fontFamily: "Switzer, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Azeret Mono, ui-monospace, monospace"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.12em"
  clock:
    fontFamily: "Azeret Mono, ui-monospace, monospace"
    fontSize: "1rem"
    fontWeight: 700
    fontFeature: "\"tnum\""
rounded:
  sm: "10px"
  md: "12px"
  lg: "14px"
  xl: "18px"
  card: "20px"
  2xl: "22px"
  full: "9999px"
spacing:
  gutter-sm: "16px"
  gutter-md: "24px"
  gutter-lg: "32px"
  card: "20px"
  ticket: "24px"
  section: "96px"
  section-lg: "112px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.primary-foreground}"
    rounded: "{rounded.xl}"
    height: "44px"
    padding: "0 24px"
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
    rounded: "{rounded.sm}"
    height: "32px"
    padding: "0 12px"
  button-stub:
    backgroundColor: "{colors.stub-ink}"
    textColor: "{colors.chrome-foreground}"
    rounded: "{rounded.2xl}"
    height: "56px"
    width: "100%"
  button-on-chrome:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
    rounded: "{rounded.xl}"
    height: "44px"
    padding: "0 24px"
  field-tile:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.xl}"
    height: "44px"
    padding: "0 16px"
  pass-cell:
    textColor: "{colors.foreground}"
    typography: "{typography.label}"
    padding: "16px 12px 4px"
  button-outline-chrome:
    textColor: "{colors.chrome-foreground}"
    rounded: "{rounded.xl}"
    padding: "8px 16px"
  ticket-main:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.2xl}"
    padding: "24px 32px"
  ticket-stub:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-foreground}"
    rounded: "{rounded.2xl}"
    padding: "24px"
  chrome-bar:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.chrome-foreground}"
    height: "64px"
  route-banner:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.chrome-foreground}"
    rounded: "{rounded.2xl}"
    padding: "24px 32px"
  trip-card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.foreground}"
    rounded: "{rounded.card}"
    padding: "{spacing.card}"
  destination-postcard:
    backgroundColor: "{colors.card}"
    rounded: "{rounded.2xl}"
    padding: "14px 16px"
---

# Design System: Wayfare

## Overview

**Creative North Star: "The Seventies Airline"**

Wayfare is drawn as a 1970s airline that happens to sell trips. The brand is a livery: deep teal chrome on every bar and band, paper-white ticket stock for anything you fill in or read, and three stripes (tangerine, mustard, red) that sweep through heroes, cap every ticket and make up the tail-fin logo. Search is a boarding pass, results are tickets with a torn-off stub, destinations are postcards with a photo over a ticket stub. The metaphor is carried by real objects with working parts, never by a stock travel hero of beach photos and feature cards.

The energy is youthful and colourful but the operating surfaces stay plain and scannable: big airport codes and times, local clocks, honest fares in mono figures. Motion is mechanical and physical (stripes paint in, code letters flip like a departures board, the pass prints out of a slot, the destination postcards rise into place) and every piece of it stops under reduced motion. Dark mode is the same airline at night: the chrome darkens to a deep night teal that still reads as teal against an even darker ground, the paper turns to deep teal card stock, and the mustard and stripes keep their brightness.

All art is SVG or CSS, with one exception: each of the eight course cities has one real photograph of a landmark (Unsplash License, credited under the postcards, files in `frontend/src/assets/destinations/`), shown only on the homepage destination postcards. Everywhere else places are represented by their airport codes, cities, sights and local time.

**Key Characteristics:**
- Teal chrome bars, paper ticket surfaces, one mustard stub per ticket.
- Livery stripes (tangerine, mustard, red, in that order) as the signature mark.
- Fraunces for display lines and codes, Switzer for reading and controls, Azeret Mono for labels and clocks.
- Ticket geometry: 22px corners, round notches at the perforation, a dashed tear line.
- Physical, interruptible motion that always has a reduced-motion fallback.

## Colors

A cool teal ink and chrome on warm paper, lit by a mustard action colour and three hot livery stripes.

### Primary
- **Airline Teal** (`primary`): links, the active trip toggle, the primary button on paper, the flight-path line and plane on the pass. In dark mode it lifts to a pale aqua (oklch(0.8 0.09 195)) so it reads on night card.
- **Chrome Teal** (`chrome`, `chrome-deep`): the header, footer, hero band, route banner and the closing "Where to next?" band. In light mode chrome equals primary; at night it is oklch(0.28 0.065 205) (deep oklch(0.22 0.055 207)), kept a step above the night ground (oklch(0.16 0.025 215)) so bars still read as teal. `chrome-deep` colours the pass's drop shadow, the Night chip on the destination postcards and the night tint over their photos.

### Secondary
- **Stub Mustard** (`accent`): the ticket stub, the Select button on results, every primary action placed on chrome, the active nav underline, text selection, and the highlighted "Share it." in the hero. It is the action colour of the world.
- **Pale Aqua Wash** (`secondary`): quiet fills (focused field on the pass, active mobile nav row, airline monogram, neutral badges).

### Tertiary
- **Livery Tangerine, Mustard, Red** (`livery-1`, `livery-2`, `livery-3`): the three stripes. `livery-1` also fills the Evening chip and tints evening photos on the destination postcards, one plan chip and one trip band, always with `stub-ink` text. `livery-2` equals `accent`. `livery-3` appears only inside the stripes.

### Neutral
- **Ticket Paper** (`background`, `card`): page ground and ticket stock. Card is pure white in light mode, oklch(0.23 0.035 215) at night over a oklch(0.16 0.025 215) ground.
- **Ink** (`foreground`, `muted-foreground`): text, in deep teal-black, and secondary text. At night text keeps three clear levels: titles and names near-white (`foreground`, about 15:1 on card), secondary text a step down (`muted-foreground` oklch(0.68 0.025 205), about 6:1 on card and at least 5:1 on every night surface), and colour for what the eye should land on (codes in mustard, times in aqua). Grey text is never raised back toward white: that flattens the page into one level.
- **Paper Grey** (`muted`, `border`, `input`): field tiles, the muted band behind the planner, rules and dashed perforations.
- **Stub Ink** (`stub-ink`): the dark Search button on the stub and text on tangerine.
- **Chrome Muted** (`chrome-muted`): secondary text on chrome. At night oklch(0.7 0.03 200), about 5.3:1 on night chrome.
- **Slot** (`slot`): the dark printer slot the boarding pass emerges from.
- **Status** (`success`, `warning`, `destructive`): confirmations, holds and errors only.

### Named Rules
**The Token-Only Rule.** Every colour comes from a token in `globals.css` through its Tailwind name (`bg-chrome`, `text-stub-ink`, `bg-livery-1`). No hex, rgb or oklch literal in a component (GEN-17).

**The Stripe Order Rule.** The livery always runs tangerine, mustard, red, top to bottom or left to right, in equal bands with hard edges. Red is never used on its own outside the stripes.

**The Ink-On-Colour Rule.** Every coloured fill is paired with its own ink: primary with `primary-foreground`, accent with `accent-foreground`, tangerine with `stub-ink`, chrome with `chrome-foreground`.

## Typography

**Display Font:** Fraunces, variable, set at 700 with its SOFT axis at 100 (SIL Open Font License, self-hosted at build time through `next/font/google`), fallback Georgia
**Body Font:** Switzer 400–700 (self-hosted, ITF Free Font License), fallback system sans
**Label/Mono Font:** Azeret Mono (Google Fonts via next/font)

**Character:** Fraunces with its SOFT axis turned up is the rounded, friendly serif of 1970s travel posters and airline timetables; it sets the big lines and the codes. It replaced Panchang (Dec 2026), whose very wide, blocky letters shouted at every size. Switzer is a clean neo-grotesk that does all the reading and operating. Azeret Mono is the departures board: labels, clocks, money.

### Hierarchy
- **Display** (Fraunces 700, `text-display`, clamp(1.75rem, 3.2vw, 2.75rem), 1.04): the hero h1, set in two lines top-left.
- **Headline** (Fraunces 700, `text-headline`, clamp(1.5rem, 2.4vw, 2.1rem), 1.05): page titles and the homepage section h2s. Section headings inside a page (Day by day, Rooms, Comments) are `text-section`, clamp(1.15rem, 1.6vw, 1.4rem). The closing band is `text-closing` (to 2.75rem); the route and stay banners are `text-banner`, clamp(1.75rem, 3.4vw, 2.5rem).
- **Code** (Fraunces 700, `text-code`, clamp(1.75rem, 4.6vw, 3.5rem), 0.95): airport codes on the homepage pass; `text-code-sm`, clamp(1.5rem, 4.4vw, 2.75rem), for the editable codes on the flights pass and the hotel city; 1.9rem on the destination postcard stubs (1.5rem on phones), 24px for day codes, 28px for the stub route, 18px for fares, 20px for trip-card routes, and the logo wordmark at 700.
- **Title** (Switzer 700, 1.25rem): card titles, tag city names, plan points (1.125rem).
- **Body** (Switzer 400, 1rem, 1.5) and **Lead** (Switzer 400, 1.125rem, muted): section intros held to about 28rem wide.
- **Label** (Azeret Mono 600, 11px, 0.12em, uppercase): field labels on tickets (From, To, Depart, Route, Local now).
- **Clock** (Azeret Mono 600–700, 13–24px, tabular figures): local clocks on stubs and tags, departure and arrival times on result tickets (24px bold), trip totals, day counts.

### Named Rules
**The Modest Display Rule.** The display face stays modest in size: headings use the role sizes in `globals.css` (`text-display`, `text-headline`, `text-section`, `text-banner`, `text-closing`, `text-code`, `text-code-sm`), never a one-off `clamp()`. Hierarchy comes from the face, the mustard and the three text levels, not from scale; a page title never runs past about 2.1rem.

**The Display Face Rule.** Fraunces sets display lines, airport codes, routes and fares only. Running text, buttons, form controls and nav are Switzer. The base layer applies Fraunces to h1 and h2; everything else opts in with `font-heading`.

**The Departures Board Rule.** Labels and every time of day (local clocks, departure and arrival times) are mono with tabular figures, so they never jitter.

**The One Clock Rule.** Times are 24-hour ("14:00") everywhere, including time pickers (`TimeSelect`, never the browser's time input, which follows the computer's locale). A travel date (a flight, a stay, a trip day) is written "Wed 2 Dec 2026" (`localDate`); the date something happened (posted, reviewed, reported, joined) is "2 Dec 2026" (`postDate`). Routes are "CAI → DXB", rooms "Double · Room 11", and a trip's code is its countries ("FR · DE"), which never change as days are added (GEN-17).

## Layout

One page width for header, footer and every page: centred, max 1280px, with 16px gutters on phones, 24px from 640px and 32px from 1024px. The homepage breaks out of it into full-bleed bands that alternate chrome, paper and muted, each 96px tall in padding (112px from 1024px): the chrome hero, paper postcards, the muted planner, paper shared trips, the chrome "Places to stay" band, paper stories and the chrome closing band, so the paper middle of the page is broken by teal. A livery band runs along the foot of the stays band and the top of the closing band. Section heads are the headline with no lead under it, and the way to the whole list ("See all shared trips", "Search all hotels", "Read all stories") as a quiet outlined pill beside it, its arrow nudging on hover; on phones the pill wraps under the headline. The shared-trips head also carries a dashed flight arc across the space between them (`HeadArc`, from 640px) that paints in as a plane flies it once and lands by the pill (GEN-17).

Tickets are a two-part grid: the main part fluid, the stub a fixed column (300px on the homepage pass, 240px on the flights pass) from 1024px; below that the stub stacks underneath and the perforation turns horizontal. Result cards split at 768px. Destination postcards are a four-column grid from 1024px (all eight in two rows) and two columns below, with square photos at every width. Ruled field cells on a pass run four across from 768px and two across below; the filter bar is a compact two-column grid on phones.

On phones the homepage hero tightens: a one-line product statement replaces the longer description, and the stub keeps only the two clocks and Search (plus the same-city error when it applies). After a search, /flights leads with the route banner and keeps the form folded inside it; an empty /flights shows the title band and the open form.

## Elevation & Depth

Depth is physical and soft: objects (the pass, result tickets, trip cards) cast long, low, tinted drop shadows as if lying on a desk, while bands and bars are flat colour. Shadows are tinted with the world's own ink through `color-mix`, never pure black, and lift on hover rather than sit heavy at rest. The pass also tilts toward the pointer (up to 4 degrees) inside a 1600px perspective, and its printer slot is recessed with an inset shadow mixed from `stub-ink`.

The ink for shadows is `--shadow-ink`: the ink by day, the slot's near-black at night, because the night ink is pale and a shadow mixed from it glows. Every ink shadow below mixes from it (the printed pass mixes from `chrome-deep`, which is dark in both themes).

### Shadow Vocabulary
- **Printed pass** (`drop-shadow(0 30px 40px color-mix(in oklch, var(--chrome-deep), transparent 45%))`): the boarding pass on the teal hero.
- **Ticket on paper** (`drop-shadow(0 24px 30px color-mix(in oklch, var(--shadow-ink), transparent 82%))`): the flights search form.
- **Result ticket at rest** (`0 18px 30px -26px color-mix(in oklch, var(--shadow-ink), transparent 35%)`): flight cards, which rise 2px on hover.
- **Card lift** (`0 30px 50px -28px color-mix(in oklch, var(--shadow-ink), transparent 45%)`): trip cards on hover, with a 6px rise and a 1 degree tilt.
- **Card at rest** (`0 18px 30px -28px color-mix(in oklch, var(--shadow-ink), transparent 40%)`): the stock Card.
- **Overlay** (`overlay-shadow`: a `0 24px 48px -20px` drop at 45% plus a `0 2px 6px -1px` contact shadow at 15%, both from `--shadow-ink`): dialogs, menus and toasts, which float above the page.

### Named Rules
**The Object-Not-Panel Rule.** Only things that are objects in the world (tickets, tags, cards, and the overlays that float over them) cast shadows. Chrome bars, bands and fields are flat.

**The Night Shadow Rule.** Mix every shadow from `--shadow-ink`, never `--foreground`. At night the ink is near-white, so a shadow mixed from it glows instead of falling.

## Shapes

Generous, ticket-like corners: 22px on tickets, route banners and the stub button, 20px on trip cards and the filter bar, 18px on field tiles and buttons, 14px as the base radius. Where a stub meets its ticket, a 13px round notch is cut from top and bottom edges (`ticket-notch`, positioned with `--notch-x`: 100% on the main part, 0 on the stub) and a dashed 2.5px perforation runs between them. Destination postcards are 22px-cornered cards with a 1px `border` ring and no shadow; a dashed 2.5px perforation separates the photo from the stub. A 6–10px livery band caps the top edge of every ticket and sits above the footer and under the route banner. Swap controls and avatars are full circles. Rules are 1px in `border`, solid or dashed (`Separator`, with `variant="dashed"` for the dashed rule); only the perforation is thicker.

## Components

### Buttons
Chunky and confident, always bold Switzer.
- **Shape:** 18px corners on page buttons (`rounded-xl`), 22px on the stub Search button.
- **Primary:** teal fill, paper text, 44px tall at size lg.
- **Accent:** mustard fill with teal-black ink, used for Select on each fare.
- **Stub Search:** full-width, 56px, `stub-ink` fill with paper text, Search icon; rises 2px on hover, presses to 98%.
- **Quiet (`ghost`):** a text button that is not the main action ("See all shared trips", "Back to…", Cancel beside Save, row actions) is outlined, never bare text: a 1px `primary` border at 70% (3.8:1 on paper, 5.7:1 at night), no fill, the `secondary` wash and a full `primary` border on hover. Only the header's icon controls and its "Log in" link use the borderless `plain` variant (GEN-17).
- **On chrome:** inside `chrome-scope` the stock primary button turns mustard automatically; outline buttons take the teal ground with translucent paper borders, and a quiet button's border turns mustard.
- **Focus:** a 3px ring in `ring` at 50%; inside chrome the ring is mustard.

### Chips
- **Plan chips:** 44px rounded squares (12px radius) with a lucide icon, filled teal, tangerine or mustard with their paired ink.
- **Badges:** stock shadcn badges for Selected (primary) and unavailable states (secondary).

### Cards / Containers
- **Trip page header:** a chrome block with a livery band along its foot. The trip title is the one big Fraunces line; the trip code (its countries, "AE" or "FR · DE") is a small mustard tag (12px corners, Fraunces 14px, `accent-foreground` ink) on the line under it, beside the facts: the author's name in `chrome-foreground` semibold, the day count and start date in mono (kept on one line each) and the joins in `chrome-muted`. The code never sits above the title at title size.
- **Day ticket:** a card with a chrome stub (day number label, the city code in Fraunces `accent`, city name, mono date) notched against the activities. Activity names are bold `foreground`, notes and zero costs `muted-foreground`, times mono `primary`. Its footer on `muted` keeps category names and the "Day budget" label grey and the figures `foreground`, the day total bold. At night the ticket carries a 1px `border` ring, because night card and night ground are only about 1.15:1 apart.
- **Trip card:** 20px corners, card fill, 1px border; a coloured band header (route in Fraunces, days in mono), body, and a dashed-rule footer with initials avatar and mono total. Lifts and tilts on hover. Under the band the trip's route leads the body: its airport codes in Fraunces 24px (`primary` by day, mustard `accent` at night, like the postcards) joined by dashed legs with a plane on the first, which nudges forward on hover; a one-city trip flies in to its code, and past three cities the rest are "+n". The route is decorative (the city names are printed under the title). On the homepage the band wipes in from the left as its card rises (`WipeBand`, 450ms clip-path); elsewhere it is still.
- **Flight result ticket:** a stock Card at 22px with no border, the main part carrying a 6px livery band, airline, and 24px bold mono times on a dotted flight line, with a later-day shift ("+1") in bold `primary`; the stub part in `muted` lists each cabin as a card row with a Fraunces fare and Select. Notched and perforated from 768px.
- **Skeleton:** loading placeholders are `muted` shapes at the radius of what they stand in for. They pulse, and hold still under reduced motion. On the teal header they take `secondary` (translucent paper), because `chrome-scope` does not remap `muted`.
- **Empty state:** an empty ticket: paper fill, 20px corners, a 2px dashed edge, a `secondary` icon disc, a Switzer bold title and a muted line, with an optional action. Whole-page messages (not found, errors) add a livery cap.
- **Page header:** the Fraunces 700 headline (`text-headline`) with a muted 1.125rem lead held to 28rem, actions to the right on wide screens. It does not animate: it is on every page, and a fade would hide the title until JavaScript loads. A lead is kept only when it tells the visitor something they need (local times, per-night prices); one that only describes the page is left out (GEN-17).
- **Title band** (`PageHeader band`): the browse pages a visitor lands on (Search flights, Search hotels, Trips people shared, Travel stories) set the page header on a 22px `chrome-scope` block with a livery band along its foot, like the route banner, so they do not open as a plain title on paper. The lead turns `chrome-muted` and a button turns mustard through the scope. Staff, account and detail pages keep the plain header. It does not animate either.
- **Pagination:** outline Previous and Next buttons either side of a mono "Page 2 of 5" with tabular figures.
- **Unread count:** a mono figure on an `accent` pill (20px tall, "99+" past 99), on the user-menu button and its Notifications item. On phones, where that menu sits inside the ☰ menu, the ☰ button carries a plain accent dot. Screen readers get the number as text.
- **Notification list:** one paper card (20px corners) with dashed rules between rows. Unread rows have a light `secondary` tint, a `primary` dot and semibold text; read rows are muted. Times are mono with tabular figures. Above it, a mono "3 unread" (or "All read") and the Mark all as read button.
- **Booking row:** a paper card (20px corners) per booking. A mono reference eyebrow ("No reference yet" before payment), the route or hotel name in the display face, then plain detail lines; the status badge and the mono total sit on the right. Flight rows are links with a chevron; hotel rows, which have no details page yet, carry a small Cancel button instead. Flight times are shown in the departure airport's time zone.
- **Alert:** 12px corners, a 1px border and a small icon. `destructive` and `success` tint the box and colour the text; `warning` (something the visitor must act on, such as replacing a temporary password) tints the box at 15% but keeps the text `foreground`, because warning yellow is too light to read on paper. Its icon is the warning colour darkened toward `warning-foreground` in light mode and plain `warning` in dark.

### Inputs / Fields
- **On a pass (homepage and /flights):** fields are open cells divided by hairline and dashed rules, a mono label over an 18px bold value, no helper text; an optional field says so in its label ("Return · optional") and passenger counts carry short age hints. A focused cell turns its label `primary`.
- **Airport codes:** the big Fraunces codes are the inputs, with the city name beneath. On the homepage an invisible native select sits over each code; on /flights they are transparent text inputs, the To input set right-to-left so it stays flush right. A focused code block tints `secondary`. The flight-path arc, plane and swap button sit between them.
- **Field tile:** outside a pass (the filter bar), fields are borderless `muted` tiles, 18px corners, 44px tall, semibold.
- **Textarea:** the field tile for sentences (reviews, comments, report reasons): 96px at least, growing with its text, regular weight, resizable only in height.
- **Disabled:** 35% opacity (the Return cell in one-way mode). Same-airport errors replace the stub note with an underlined bold message.

### Navigation
- **Header:** sticky 64px `chrome-scope` bar: fin logo and Fraunces wordmark, Switzer semibold links in `chrome-muted` that brighten to paper on hover, and a 3px mustard underline that slides between active links. On mobile the nav drops down as a height-animated panel with the active row in `secondary`.
- **Footer:** `chrome-scope` with an 8px livery band on top, the fin logo, and semibold links.

### Overlays
Paper objects that float over the page, each with the overlay shadow. They open on `--ease-out` (cubic-bezier(0.22, 1, 0.36, 1), the curve MotionProvider uses, so CSS and motion components move alike) and close faster than they open. Under reduced motion they only fade.
- **Confirm dialog** (`AlertDialog`, used through `common/confirm-dialog`): a paper ticket with 22px corners and an 8px livery cap over a `slot` scrim at 60%. The title is Switzer bold 1.25rem (Radix renders it as an h2, so the dialog opts out of Fraunces) and the description 1rem muted. It fades in and scales up from 96% in 250ms and closes in 150ms. On phones the actions stack full width with the confirm on top.
- **Dialog** (`ui/dialog`, for short forms such as the report reason): the same ticket, scrim, title, timing and phone layout as the confirm dialog. Its opening button is the `DialogTrigger`, so focus returns to it when the dialog closes.
- **Menu** (`DropdownMenu`): a paper panel with 18px corners, 6px padding and 12px-cornered rows (a semibold label, medium items, 44px tall on touch screens); the highlighted row is `secondary` and Log out is `destructive`. It scales out of its trigger in 200ms and closes in 150ms; rows never animate.
- **Toast** (Sonner, `ui/sonner`): Switzer 14px on a paper slip with 18px corners, top centre. Each type is a tint of its colour on paper (14% fill, 38% border) with its text pulled toward the ink in oklab, at 4.5:1 or more in both themes: success in `success`, error in `destructive`, info in `primary`, warning in `warning` (by day its text is the brown `warning-foreground`, because light amber turns olive when darkened). Its motion is Sonner's own.

### Boarding Pass (signature)
The homepage search. A paper main part with a livery cap, a trip-type toggle, huge From and To codes with city names, a dashed flight arc with a flying plane and a rotating swap button, and four field cells; a mustard stub with the route, two local clocks, a route-seeded barcode and the Search button. It prints out of a dark slot on arrival, tilts toward the pointer, and on submit (desktop only) the stub tears off along the perforation before navigation. The plane flies the whole arc on a loop (`animate-fly`, 4.2s): its path is rebuilt from the arc's measured width, because a CSS offset-path is in pixels and does not stretch with the drawn arc, and it fades in at take-off and out at landing so the jump back to the start is never seen. Under reduced motion it waits at the top of the arc. It is a plain GET form underneath and works without JavaScript. The /flights search is the same pass printed on paper: editable codes, ruled cells, and a stub with server-rendered LOCAL NOW / THERE clocks and city names, the route barcode (one shared generator, so a route has the same barcode everywhere) and Search. It has no print-out or tear motion.

### Destination Postcards (signature)
The eight course cities as postcards (`components/home/destination-postcards.tsx`), four across from 1024px and two below. Each is a link to the flight search for that city: a square photo of a landmark on top, and below a dashed 2.5px perforation a ticket stub in theme tokens (`card`, so paper by day and dark at night) with the airport code in Fraunces (`primary` by day, mustard `accent` at night), an arrow, "City, Country", and a grey caption naming what the photo shows. The card has a 1px `border` ring and no shadow; hover (fine pointers only) thickens the ring to `primary` (`accent` at night), zooms the photo to 1.04 and nudges the arrow.
The photo carries the live local time in a chip (Morning `primary`, Afternoon `accent`, Evening `livery-1` with `stub-ink`, Night `chrome-deep`, each with its lucide icon), and the photo itself is tinted by the time of day there: a `chrome-deep` multiply at 60% where it is night now, `livery-1` at 30% in the evening, none by day, so the grid shows at a glance where the sun is up. The clock reads every 15 seconds; a tint change fades over 700ms.
Motion: the cards wait hidden (once JavaScript runs) and, as the top of the grid comes up past the bottom eighth of the screen, each card rises 16px and fades in (`animate-card-rise`, 320ms on `--ease-out`, 60ms apart) while its photo settles from 1.08 to 1 (`animate-photo-settle`, 900ms); under reduced motion the cards only fade (`animate-card-fade`) and the photo does not move. The cards are fully readable without JavaScript. Screen readers hear one link per city ("CAI Cairo, Egypt The Pyramids of Giza Local time 20:13, evening. Search flights to Cairo."); the photo is decorative because its caption is printed.

### Stay Cards
The homepage "Places to stay" section (`components/home/stay-card.tsx`) is cut like the postcards: 22px corners, a 1px `border` ring and no shadow, the hotel's first photo (4:3) or, without one, the chrome city placeholder (16:9, which already names the city), then a dashed 2.5px perforation and a stub with the stars, the name, the city in mono caps, the guest rating, and "Rooms from" with the nightly price in Fraunces. Hover (fine pointers only) thickens the ring and zooms the photo like the postcards. The section is a chrome band (plain `bg-chrome`, not `chrome-scope`, so the cards keep their paper tokens), and the cards take `onChrome`: a hotel without a photo gets the `chrome-deep` stamp, because the band's own teal would swallow a `chrome` one, and hover and focus ring in mustard. When the list is scrolled to, the cards rise in a wave and each stamp's airport code drops in letter by letter like a departures board (`FlipCode`, 60ms a letter after the card lands); under reduced motion the letters only fade. The three hotels are real: each course city is searched for one night two weeks out for two guests, the best-rated hotel per city is kept, and the top three are shown; names starting with "TEST " are left out. The "Stories from the road" section after it reuses the blog's `PostCard` for the three newest stories.
### Trip Planner Demo
The homepage illustration (`components/home/planner-demo.tsx`, `planner-engine.ts`, `planner-demo.css`) is a scaled faux trip editor and must look like the real trip pages: days are teal `chrome` stubs with "Day n" and the date in mono caps and the airport code in mustard Fraunces; the trip title is Fraunces; every amount is "EUR 12.00" style (currency code first, mono, two decimals except JPY), with zero amounts in grey; the budget is a mustard `accent` card with a mono caps label and Fraunces figures; the window has a 22px corner and a 1px `border` edge and no cast shadow, and a dragged card is marked by a 2px `ring` instead of a lift shadow. Its sample trips and prices are labelled as samples under it.
### Route Banner
The results heading and the search's disclosure: a 22px chrome block with the route as big codes either side of a mustard plane, city names in `chrome-muted`, the search summary at right, and a livery band along its foot. The whole band is the summary of a native `<details>`; a paper-outline pill (18px corners, `chrome-foreground` border at 45%, wash on hover) reads "Change search" or "Hide search", and the full search pass opens below it. It works without JavaScript.

### Logo
A swept tail fin split into the three livery stripes over a runway line in `currentColor`, beside the Fraunces wordmark.

## Do's and Don'ts

### Do:
- **Do** wrap any teal bar that holds stock components (header, footer, closing band) in `chrome-scope`, so buttons, links, borders and rings remap to read on teal without per-component overrides.
- **Do** use plain `bg-chrome text-chrome-foreground` for a teal band that hosts a paper ticket (the hero, the route banner), so the ticket inside keeps its paper tokens.
- **Do** build tickets from a main part and a stub with `ticket-notch`, a dashed perforation and a livery cap.
- **Do** draw route barcodes with the shared route-seeded generator so the same route prints the same barcode on every pass.
- **Do** fold secondary controls under a chrome band with a native `<details>` and a paper-outline pill, so it works without JavaScript.
- **Do** keep stripes in tangerine, mustard, red order with hard edges (`livery-band`).
- **Do** show times as local to each airport, with mono tabular figures for clocks and money.
- **Do** take icons from `lucide-react`.
- **Do** give every animation a `motion-reduce` fallback that leaves the final state visible.
- **Do** play homepage section motion when the section is scrolled to (`FadeIn inView`, `Stagger inView`, `LiveryRule`), not on page load, so it is seen. Card lists arrive as one wave whose gaps shrink (`stagger` eased), not at an even beat. A livery band painted in on scroll (`LiveryRule`) uses the hero stripes' 1.4s curve; the closing band's plane crosses once (`FlyBy`) and is not shown under reduced motion. The shared-trips arc uses the pass plane's curve over 3.2s; its paint and its plane share that curve so the line is drawn exactly as far as the plane has flown. Under reduced motion the arc is drawn and the plane already parked by the pill.

### Don't:
- **Don't** write a raw colour value in a component; use the token's Tailwind name.
- **Don't** set body copy, buttons or form controls in Fraunces.
- **Don't** use livery red as a fill, button or text colour on its own.
- **Don't** place a mono uppercase label above a headline as an eyebrow; mono labels name fields and data on tickets.
- **Don't** add photography beyond the eight destination postcard photos, stock imagery of people, or invented ratings and testimonials; elsewhere places are shown by code, city, sight and local time. A postcard caption names what its photo actually shows, never a different landmark.
- **Don't** cast shadows from bars, bands or fields; only objects lift.
- **Don't** mix a shadow from `--foreground`; at night it glows. Use `--shadow-ink`.
