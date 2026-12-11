// The homepage's animated trip planner: an illustration of the product, not
// the real editor. Story per trip: a booked flight and hotel are dragged into
// day 1, a sight is added to day 2, the budget rolls in the traveller's
// currency, the trip is shared. Then the cursor opens the next trip's tab,
// which is the loop's reset. Built imperatively for frame-exact timing.
//
// All trips, prices and rates below are sample data.

export type IconName =
  | "link"
  | "check"
  | "plus"
  | "search"
  | "landing"
  | "bed"
  | "landmark"
  | "plane"
  | "pin";
export type Icons = Record<IconName, string>;

const RATE = { USD: 48.6, EUR: 51.2, JPY: 0.32 } as const; // sample EGP rates
type Currency = keyof typeof RATE;
type Booking = {
  main: string;
  time: string;
  meta: string;
  price: number;
  cur: Currency;
};
type Trip = {
  tab: string;
  /** The airport code on the day stubs, as on the real trip page. */
  code: string;
  /** The currency of the sample stops already in the plan. */
  local: Currency;
  title: string;
  sub: string;
  budget: number;
  days: [string, string][];
  flight: Booking & { route: string };
  hotel: Booking;
  sight: Booking & { query: string };
  /** Sample stops already in the plan, per day: [time, place, price]. */
  stops: [string, string, number][][];
};

const egp = (amount: number, cur: Currency) => Math.round(amount * RATE[cur]);
const fmt = (n: number) => n.toLocaleString("en-US");
/** "EUR 12.00", "JPY 2,580": the currency code first, as on the trip page. */
const money = (amount: number, cur: Currency) =>
  `${cur} ${amount.toLocaleString("en-US", {
    minimumFractionDigits: cur === "JPY" ? 0 : 2,
    maximumFractionDigits: cur === "JPY" ? 0 : 2,
  })}`;

const TRIPS: Trip[] = [
  {
    tab: "Paris",
    code: "CDG",
    local: "EUR",
    title: "Paris",
    sub: "Dec 18 to 21 · 1 traveller",
    budget: 60000,
    stops: [
      [["13:30", "RER B train to the city", 12]],
      [["15:00", "Walk along the Seine", 0]],
      [["19:30", "Dinner in Le Marais", 45]],
      [["10:00", "Montmartre and Sacré-Cœur", 0]],
    ],
    days: [
      ["Thu", "18"],
      ["Fri", "19"],
      ["Sat", "20"],
      ["Sun", "21"],
    ],
    flight: {
      route: "CAI → CDG",
      main: "Kestrel KS 804",
      time: "09:10",
      meta: "09:10 to 12:55",
      price: 389,
      cur: "USD",
    },
    hotel: {
      main: "Hôtel Rivoli Marais",
      time: "15:00",
      meta: "3 nights",
      price: 480,
      cur: "EUR",
    },
    sight: {
      query: "Louvre",
      main: "Louvre Museum",
      time: "10:00",
      meta: "",
      price: 22,
      cur: "EUR",
    },
  },
  {
    tab: "Tokyo",
    code: "HND",
    local: "JPY",
    title: "Tokyo",
    sub: "Jan 6 to 10 · 1 traveller",
    budget: 90000,
    stops: [
      [["20:10", "Keisei Skyliner to Ueno", 2580]],
      [["13:00", "Tsukiji outer market", 0]],
      [["18:00", "Shibuya Sky at sunset", 2500]],
      [["14:00", "teamLab Planets", 3800]],
    ],
    days: [
      ["Tue", "6"],
      ["Wed", "7"],
      ["Thu", "8"],
      ["Fri", "9"],
    ],
    flight: {
      route: "CAI → HND",
      main: "Lumen Air LM 482",
      time: "18:55",
      meta: "22:40 to 18:55 +1",
      price: 780,
      cur: "USD",
    },
    hotel: {
      main: "Asakusa Riverside Inn",
      time: "21:00",
      meta: "4 nights",
      price: 64000,
      cur: "JPY",
    },
    sight: {
      query: "Senso",
      main: "Senso-ji Temple",
      time: "09:30",
      meta: "",
      price: 0,
      cur: "JPY",
    },
  },
];

const CURSOR = `<svg viewBox="0 0 24 24"><path d="m6.148 18.473 1.863-1.003 1.615-.839-2.568-4.816h4.332l-11.379-11.408v16.015l3.316-3.221z" fill="#fff"/><path d="m6.431 17 1.765-.941-2.775-5.202h3.604l-8.025-8.043v11.188l2.53-2.442z" fill="#000"/></svg>`;
const EASE = "cubic-bezier(.45,0,.2,1)";
const OUT = "cubic-bezier(.2,.8,.2,1)";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class Stop extends Error {}

function rollHTML(str: string) {
  return [...str]
    .map((ch) =>
      /\d/.test(ch)
        ? `<span class="d"><span style="transform:translateY(-${ch}em)">${Array.from({ length: 10 }, (_, n) => `<b>${n}</b>`).join("")}</span></span>`
        : `<span>${ch}</span>`,
    )
    .join("");
}

export function mountPlanner(host: HTMLElement, icons: Icons): () => void {
  const ic = (name: IconName, cls = "") =>
    icons[name].replace("<svg", `<svg class="${cls}" aria-hidden="true"`);
  const itemHTML = (
    kind: "flight" | "hotel" | "sight",
    t: Trip["flight"] | Booking,
  ) => {
    const icon = (
      { flight: "landing", hotel: "bed", sight: "landmark" } as const
    )[kind];
    const price = money(t.price, t.cur);
    const extra =
      kind === "flight"
        ? `<small>${(t as Trip["flight"]).route}</small>`
        : kind === "hotel"
          ? `<small>${t.meta}</small>`
          : "";
    return `<div class="pl-item" data-kind="${kind}"><time>${t.time}</time>${ic(icon, "pl-ic")}<span class="pl-t">${kind === "hotel" ? "Check in · " : ""}${t.main}${extra}</span><span class="pl-p${t.price === 0 ? " is-zero" : ""}">${price}</span></div>`;
  };

  host.classList.add("pl-host");
  host.innerHTML = `<div class="pl-frame"><div class="pl-stage" aria-hidden="true">
    <div class="pl-window">
      <div class="pl-top">
        <div class="pl-tabs">${TRIPS.map((t, i) => `<span class="pl-tab${i ? "" : " is-on"}">${t.tab}</span>`).join("")}</div>
        <div class="pl-budget">
          <div class="pl-budget-row"><span class="pl-budget-label">Left to spend</span><span class="pl-budget-val"><small>EGP</small><span class="pl-roll"></span></span></div>
          <div class="pl-meter"><i></i></div>
        </div>
        <span class="pl-share"></span>
      </div>
      <div class="pl-body">
        <div class="pl-main">
          <div class="pl-title"><div class="pl-h"></div><div class="pl-sub"></div></div>
          <div class="pl-days"></div>
        </div>
        <div class="pl-tray">
          <div class="pl-tray-h">Booked, not planned yet</div>
          <div class="pl-card" data-kind="flight"></div>
          <div class="pl-card" data-kind="hotel"></div>
          <div class="pl-tray-empty">Everything is in the plan</div>
        </div>
      </div>
    </div>
    <div class="pl-cursor">${CURSOR}</div>
  </div></div>`;

  const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
    host.querySelector(s) as T;
  const frame = $(".pl-frame");
  const stage = $(".pl-stage");
  const cursor = $(".pl-cursor");
  let scale = 1;
  let cur = { x: 700, y: 420 };
  let visible = false;
  let token = 0;
  let current = TRIPS[0];
  const shareIdle = `${ic("link")}<span>Share trip</span>`;
  const shareDone = `${ic("check")}<span>Link copied</span>`;

  function layout() {
    const w = host.clientWidth;
    const compact = w < 620;
    host.classList.toggle("is-compact", compact);
    const dw = compact ? 380 : 900;
    const dh = compact ? 700 : 540;
    scale = w / dw;
    stage.style.transform = `scale(${scale})`;
    frame.style.height = `${dh * scale}px`;
  }

  const rel = (el: Element) => {
    const r = el.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    return {
      x: (r.left - s.left) / scale,
      y: (r.top - s.top) / scale,
      w: r.width / scale,
      h: r.height / scale,
    };
  };

  function setBudget(trip: Trip, spent: number, instant = false) {
    const left = trip.budget - spent;
    const roll = $(".pl-roll");
    const str = fmt(left);
    if (instant || roll.childElementCount !== str.length)
      roll.innerHTML = rollHTML(str);
    else
      [...roll.children].forEach((c, i) => {
        const inner = c.firstElementChild as HTMLElement | null;
        if (inner) inner.style.transform = `translateY(-${str[i]}em)`;
      });
    $(".pl-meter i").style.width =
      `${Math.min(100, (spent / trip.budget) * 100)}%`;
  }

  function render(trip: Trip, done: boolean) {
    $(".pl-h").textContent = trip.title;
    $(".pl-sub").textContent = trip.sub;
    const stop = ([time, place, price]: [string, string, number]) =>
      `<div class="pl-item" data-kind="plan"><time>${time}</time>${ic("pin", "pl-ic")}<span class="pl-t">${place}</span><span class="pl-p${price === 0 ? " is-zero" : ""}">${money(price, trip.local)}</span></div>`;
    $(".pl-days").innerHTML = trip.days
      .map(([d, n], i) => {
        let items = trip.stops[i].map(stop).join("");
        if (i === 0 && done)
          items =
            itemHTML("flight", trip.flight) +
            itemHTML("hotel", trip.hotel) +
            items;
        if (i === 1)
          items += done
            ? itemHTML("sight", trip.sight)
            : `<span class="pl-add">${ic("plus")}Add a place</span>`;
        return `<div class="pl-day"><div class="pl-dlabel"><span class="pl-dnum">Day ${i + 1}</span><b>${trip.code}</b><span>${d} ${n}</span></div><div class="pl-items">${items}</div></div>`;
      })
      .join("");
    const fc = $('.pl-card[data-kind="flight"]');
    const hc = $('.pl-card[data-kind="hotel"]');
    fc.innerHTML = `<div class="pl-card-top">${ic("plane")}${trip.flight.route}</div><div class="pl-card-main">${trip.flight.main}</div><div class="pl-card-meta"><span>${trip.flight.meta}</span><span>${money(trip.flight.price, trip.flight.cur)}</span></div>`;
    hc.innerHTML = `<div class="pl-card-top">${ic("bed")}${trip.hotel.meta}</div><div class="pl-card-main">${trip.hotel.main}</div><div class="pl-card-meta"><span>Check in ${trip.hotel.time}</span><span>${money(trip.hotel.price, trip.hotel.cur)}</span></div>`;
    [fc, hc].forEach((c) => {
      c.style.cssText = "";
      c.className = "pl-card";
      c.hidden = done;
    });
    $(".pl-tray-empty").style.display = done ? "block" : "none";
    const share = $(".pl-share");
    share.style.width = "";
    share.innerHTML = done ? shareDone : shareIdle;
    const spent = done
      ? egp(trip.flight.price, trip.flight.cur) +
        egp(trip.hotel.price, trip.hotel.cur) +
        egp(trip.sight.price, trip.sight.cur)
      : 0;
    setBudget(trip, spent, true);
    host
      .querySelectorAll(".pl-tab")
      .forEach((t, i) => t.classList.toggle("is-on", TRIPS[i] === trip));
    return spent;
  }

  // ---- motion primitives; each throws Stop once the run is superseded ----
  async function wait(ms: number, t: number) {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (t !== token) throw new Stop();
      await sleep(Math.min(120, end - performance.now()));
      while (!visible) {
        if (t !== token) throw new Stop();
        await sleep(200);
      }
    }
  }
  function placeCursor(x: number, y: number) {
    cur = { x, y };
    cursor.style.transform = `translate(${x}px, ${y}px)`;
  }
  async function move(
    x: number,
    y: number,
    t: number,
    extra?: (dur: number) => void,
  ) {
    const dur = Math.max(
      420,
      Math.min(950, Math.hypot(x - cur.x, y - cur.y) * 1.5),
    );
    cursor.animate(
      [
        { transform: `translate(${cur.x}px, ${cur.y}px)` },
        { transform: `translate(${x}px, ${y}px)` },
      ],
      { duration: dur, easing: EASE, fill: "forwards" },
    );
    extra?.(dur);
    placeCursor(x, y);
    await wait(dur, t);
  }
  const center = (el: Element, dx = 0, dy = 0): [number, number] => {
    const r = rel(el);
    return [r.x + r.w / 2 + dx, r.y + r.h / 2 + dy];
  };
  async function click(el: Element, t: number) {
    cursor.classList.add("is-down");
    el.classList.add("is-pressed");
    await wait(140, t);
    cursor.classList.remove("is-down");
    el.classList.remove("is-pressed");
    await wait(120, t);
  }
  const grow = (el: HTMLElement, to: number, dur = 380) =>
    el.animate(
      [
        { height: "0px", opacity: 0 },
        { height: `${to}px`, opacity: 1 },
      ],
      { duration: dur, easing: OUT, fill: "forwards" },
    );
  const enter = (el: Element) =>
    el.animate(
      [
        {
          opacity: 0,
          transform: "translateY(6px) scale(.98)",
          filter: "blur(3px)",
        },
        { opacity: 1, transform: "none", filter: "blur(0)" },
      ],
      { duration: 420, easing: OUT },
    );
  const fromHTML = (html: string) => {
    const tmp = document.createElement("div");
    tmp.innerHTML = html;
    return tmp.firstElementChild as HTMLElement;
  };

  async function dragCard(
    card: HTMLElement,
    items: HTMLElement,
    before: Node | null,
    t: number,
  ) {
    const [cx, cy] = center(card, 10, -4);
    await move(cx, cy, t);
    cursor.classList.add("is-down");
    await wait(120, t);
    const r = rel(card);
    const lifted = card.cloneNode(true) as HTMLElement;
    lifted.classList.add("is-lifted");
    Object.assign(lifted.style, {
      left: `${r.x}px`,
      top: `${r.y}px`,
      width: `${r.w}px`,
    });
    stage.appendChild(lifted);
    lifted.animate(
      [
        { transform: "rotate(0) scale(1)" },
        { transform: "rotate(-2deg) scale(1.03)" },
      ],
      { duration: 200, easing: OUT, fill: "forwards" },
    );
    card.classList.add("is-ghost");
    // Open a slot first, so the rows below make room before it lands.
    const slot = document.createElement("div");
    slot.className = "pl-slot";
    items.insertBefore(slot, before);
    grow(slot, 40, 420);
    await wait(260, t);
    const s = rel(slot);
    const dx = s.x + 24 - r.x;
    const dy = s.y + 8 - r.y;
    await move(cx + dx, cy + dy, t, (dur) => {
      lifted.animate(
        [
          { transform: "translate(0,0) rotate(-2deg) scale(1.03)" },
          { transform: `translate(${dx}px, ${dy}px) rotate(-1deg) scale(.96)` },
        ],
        { duration: dur, easing: EASE, fill: "forwards" },
      );
    });
    cursor.classList.remove("is-down");
    lifted.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: 220,
      fill: "forwards",
    });
    const kind = card.dataset.kind === "flight" ? "flight" : "hotel";
    const item = fromHTML(
      itemHTML(kind, kind === "flight" ? current.flight : current.hotel),
    );
    slot.replaceWith(item);
    enter(item);
    const h = rel(card).h;
    card.animate(
      [
        {
          height: `${h}px`,
          opacity: 0.35,
          paddingTop: "12px",
          paddingBottom: "12px",
          marginBottom: "0px",
        },
        {
          height: "0px",
          opacity: 0,
          paddingTop: "0px",
          paddingBottom: "0px",
          marginBottom: "-10px",
        },
      ],
      { duration: 380, easing: OUT, fill: "forwards" },
    );
    await wait(400, t);
    lifted.remove();
    card.hidden = true;
    card.getAnimations().forEach((a) => a.cancel());
  }

  async function scene(trip: Trip, t: number): Promise<Trip> {
    current = trip;
    let spent = render(trip, false);
    const days = host.querySelectorAll<HTMLElement>(".pl-day .pl-items");
    await wait(900, t);
    await dragCard(
      $('.pl-card[data-kind="flight"]'),
      days[0],
      days[0].firstChild,
      t,
    );
    spent += egp(trip.flight.price, trip.flight.cur);
    setBudget(trip, spent);
    await wait(500, t);
    await dragCard(
      $('.pl-card[data-kind="hotel"]'),
      days[0],
      days[0].children[1],
      t,
    );
    spent += egp(trip.hotel.price, trip.hotel.cur);
    setBudget(trip, spent);
    const empty = $(".pl-tray-empty");
    empty.style.display = "block";
    enter(empty);
    await wait(600, t);

    const add = $(".pl-add");
    await move(...center(add, -20, 2), t);
    await click(add, t);
    const field = fromHTML(
      `<div class="pl-field">${ic("search")}<span class="q"></span><span class="pl-caret"></span></div>`,
    );
    add.replaceWith(field);
    enter(field);
    await wait(250, t);
    for (const ch of trip.sight.query) {
      field.querySelector(".q")!.textContent += ch;
      await wait(70 + Math.random() * 60, t);
    }
    const sugg = fromHTML(
      `<div class="pl-sugg">${ic("pin")}${trip.sight.main}<small>${trip.title}</small></div>`,
    );
    days[1].appendChild(sugg);
    grow(sugg, 40, 300);
    await wait(380, t);
    await move(...center(sugg, -30, 2), t);
    await click(sugg, t);
    const item = fromHTML(itemHTML("sight", trip.sight));
    sugg.animate([{ opacity: 1 }, { opacity: 0, height: "0px" }], {
      duration: 260,
      easing: OUT,
      fill: "forwards",
    });
    field.replaceWith(item);
    enter(item);
    await wait(260, t);
    sugg.remove();
    spent += egp(trip.sight.price, trip.sight.cur);
    setBudget(trip, spent);
    await wait(900, t);

    const share = $(".pl-share");
    await move(...center(share, 4, 4), t);
    await click(share, t);
    const w0 = share.offsetWidth;
    share.innerHTML = shareDone;
    share.style.width = "auto";
    const w1 = share.offsetWidth;
    share.style.width = `${w0}px`;
    void share.offsetWidth;
    share.style.width = `${w1}px`;
    share.querySelector("span")?.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 300, easing: OUT },
    );
    await move(cur.x + 30, cur.y + 60, t);
    await wait(2400, t);

    const next = TRIPS[(TRIPS.indexOf(trip) + 1) % TRIPS.length];
    const tab = host.querySelectorAll(".pl-tab")[TRIPS.indexOf(next)];
    await move(...center(tab), t);
    await click(tab, t);
    const body = $(".pl-body");
    await body.animate(
      [
        { opacity: 1, transform: "none" },
        { opacity: 0, transform: "translateX(-14px)" },
      ],
      { duration: 220, easing: EASE },
    ).finished;
    render(next, false);
    body.animate(
      [
        { opacity: 0, transform: "translateX(14px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 360, easing: OUT },
    );
    return next;
  }

  async function run() {
    const t = ++token;
    let trip = TRIPS[0];
    const s = rel(stage);
    placeCursor(s.w * 0.8, s.h * 0.85);
    try {
      for (;;) trip = await scene(trip, t);
    } catch (e) {
      if (!(e instanceof Stop)) console.error(e);
    }
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function start() {
    token++;
    if (reduce.matches) {
      cursor.style.display = "none";
      render(TRIPS[0], true);
      return;
    }
    cursor.style.display = "";
    void run();
  }

  let lastCompact: boolean | null = null;
  const ro = new ResizeObserver(() => {
    layout();
    const c = host.classList.contains("is-compact");
    if (lastCompact !== null && c !== lastCompact) start();
    lastCompact = c;
  });
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), {
    threshold: 0.25,
  });
  io.observe(host);
  reduce.addEventListener("change", start);
  layout();
  // Poster frame first: screenshots and slow starts show the finished plan.
  render(TRIPS[0], true);
  const timer = window.setTimeout(start, 1200);

  return () => {
    token++;
    window.clearTimeout(timer);
    ro.disconnect();
    io.disconnect();
    reduce.removeEventListener("change", start);
    host.innerHTML = "";
  };
}
