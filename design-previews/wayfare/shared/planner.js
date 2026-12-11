// Animated faux trip planner (a stageshow-style illustration, not a live app).
// Story per trip: a booked flight and hotel are dragged into day 1, a sight is
// added to day 2, the budget rolls in the traveller's currency, the trip is
// shared. Then the cursor opens the next trip tab, which is the loop's reset.

const RATE = { USD: 48.6, EUR: 51.2, JPY: 0.32 }; // sample EGP rates
const egp = (amount, cur) => Math.round(amount * RATE[cur]);
const fmt = (n) => n.toLocaleString("en-US");

const TRIPS = [
  {
    tab: "Paris", title: "Paris", sub: "Dec 18 to 21 · 1 traveller", budget: 60000,
    days: [["Thu", "18"], ["Fri", "19"], ["Sat", "20"], ["Sun", "21"]],
    flight: { route: "CAI → CDG", main: "Kestrel KS 804", time: "09:10", meta: "09:10 to 12:55", price: 389, cur: "USD", sym: "$" },
    hotel: { main: "Hôtel Rivoli Marais", time: "15:00", meta: "3 nights", price: 480, cur: "EUR", sym: "€" },
    sight: { query: "Louvre", main: "Louvre Museum", time: "10:00", price: 22, cur: "EUR", sym: "€" },
  },
  {
    tab: "Tokyo", title: "Tokyo", sub: "Jan 6 to 10 · 1 traveller", budget: 90000,
    days: [["Tue", "6"], ["Wed", "7"], ["Thu", "8"], ["Fri", "9"]],
    flight: { route: "CAI → HND", main: "Lumen Air LM 482", time: "18:55", meta: "22:40 to 18:55 +1", price: 780, cur: "USD", sym: "$" },
    hotel: { main: "Asakusa Riverside Inn", time: "21:00", meta: "4 nights", price: 64000, cur: "JPY", sym: "¥" },
    sight: { query: "Senso", main: "Senso-ji Temple", time: "09:30", price: 0, cur: "JPY", sym: "¥" },
  },
];

const CURSOR = `<svg viewBox="0 0 24 24"><path d="m6.148 18.473 1.863-1.003 1.615-.839-2.568-4.816h4.332l-11.379-11.408v16.015l3.316-3.221z" fill="#fff"/><path d="m6.431 17 1.765-.941-2.775-5.202h3.604l-8.025-8.043v11.188l2.53-2.442z" fill="#000"/></svg>`;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const EASE = "cubic-bezier(.45,0,.2,1)";
const OUT = "cubic-bezier(.2,.8,.2,1)";

function rollHTML(str) {
  return [...str].map((ch) => (/\d/.test(ch)
    ? `<span class="d"><span style="transform:translateY(-${ch}em)">${[...Array(10).keys()].map((n) => `<b>${n}</b>`).join("")}</span></span>`
    : `<span>${ch}</span>`)).join("");
}

function itemHTML(kind, t) {
  const ic = { flight: "ph-airplane-landing", hotel: "ph-bed", sight: "ph-bank" }[kind];
  const price = t.price === 0 ? "Free" : `${t.sym}${fmt(t.price)}`;
  const extra = kind === "flight" ? `<small>${t.route}</small>` : kind === "hotel" ? `<small>${t.meta}</small>` : "";
  return `<div class="pl-item" data-kind="${kind}"><time>${t.time}</time><i class="ph-fill ${ic} pl-ic"></i><span class="pl-t">${kind === "hotel" ? "Check in · " : ""}${t.main}${extra}</span><span class="pl-p">${price}</span></div>`;
}

export function mountPlanner(host) {
  host.classList.add("pl-host");
  host.setAttribute("role", "img");
  host.setAttribute("aria-label", "Illustration: a booked flight and hotel dragged into day one of a Paris trip, a museum added to day two, the budget updating in Egyptian pounds, and the trip shared.");
  host.innerHTML = `<div class="pl-frame"><div class="pl-stage" aria-hidden="true">
    <div class="pl-window">
      <div class="pl-top">
        <div class="pl-tabs">${TRIPS.map((t, i) => `<button class="pl-tab${i ? "" : " is-on"}" tabindex="-1">${t.tab}</button>`).join("")}</div>
        <div class="pl-budget">
          <div class="pl-budget-row"><span class="pl-budget-label">Left to spend</span><span class="pl-budget-val"><small>EGP</small><span class="pl-roll"></span></span></div>
          <div class="pl-meter"><i></i></div>
        </div>
        <button class="pl-share" tabindex="-1"><i class="ph ph-link"></i><span>Share trip</span></button>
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

  const $ = (s) => host.querySelector(s);
  const frame = $(".pl-frame"), stage = $(".pl-stage"), cursor = $(".pl-cursor");
  let scale = 1, cur = { x: 700, y: 420 }, visible = false, token = 0;

  function layout() {
    const w = host.clientWidth;
    const compact = w < 620;
    host.classList.toggle("is-compact", compact);
    const dw = compact ? 380 : 900, dh = compact ? 640 : 500;
    scale = w / dw;
    stage.style.transform = `scale(${scale})`;
    frame.style.height = `${dh * scale}px`;
  }
  new ResizeObserver(layout).observe(host);
  layout();

  const rel = (el) => {
    const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect();
    return { x: (r.left - s.left) / scale, y: (r.top - s.top) / scale, w: r.width / scale, h: r.height / scale };
  };

  function setBudget(trip, spent, instant) {
    const left = trip.budget - spent;
    const roll = $(".pl-roll");
    const str = fmt(left);
    if (instant || roll.childElementCount !== str.length) roll.innerHTML = rollHTML(str);
    else [...roll.children].forEach((c, i) => {
      const inner = c.firstElementChild;
      if (inner) inner.style.transform = `translateY(-${str[i]}em)`;
    });
    $(".pl-meter i").style.width = `${Math.min(100, (spent / trip.budget) * 100)}%`;
  }

  function render(trip, done) {
    $(".pl-h").textContent = trip.title;
    $(".pl-sub").textContent = trip.sub;
    const days = $(".pl-days");
    const fillers = [[], [], [[58, 30]], [[44]]];
    days.innerHTML = trip.days.map(([d, n], i) => `<div class="pl-day"><div class="pl-dlabel"><b>${n}</b><span>${d}</span></div><div class="pl-items">${
      i === 0 && done ? itemHTML("flight", trip.flight) + itemHTML("hotel", trip.hotel) : ""}${
      i === 1 ? (done ? itemHTML("sight", trip.sight) : "") + `<div class="pl-filler"><span class="pl-bar" style="width:52%"></span></div>` + (done ? "" : `<button class="pl-add" tabindex="-1"><i class="ph ph-plus"></i>Add a place</button>`) : ""}${
      fillers[i].map((ws) => `<div class="pl-filler">${ws.map((w) => `<span class="pl-bar" style="width:${w}%"></span>`).join("")}</div>`).join("")}${
      i === 0 && !done ? `<div class="pl-filler"><span class="pl-bar" style="width:36%"></span></div>` : ""}</div></div>`).join("");
    const fc = $('.pl-card[data-kind="flight"]'), hc = $('.pl-card[data-kind="hotel"]');
    fc.innerHTML = `<div class="pl-card-top"><i class="ph-fill ph-airplane-tilt"></i>${trip.flight.route}</div><div class="pl-card-main">${trip.flight.main}</div><div class="pl-card-meta"><span>${trip.flight.meta}</span><span>${trip.flight.sym}${fmt(trip.flight.price)}</span></div>`;
    hc.innerHTML = `<div class="pl-card-top"><i class="ph-fill ph-bed"></i>${trip.hotel.meta}</div><div class="pl-card-main">${trip.hotel.main}</div><div class="pl-card-meta"><span>Check in ${trip.hotel.time}</span><span>${trip.hotel.sym}${fmt(trip.hotel.price)}</span></div>`;
    [fc, hc].forEach((c) => { c.style.cssText = ""; c.className = "pl-card"; c.hidden = !!done; });
    $(".pl-tray-empty").style.display = done ? "block" : "none";
    const share = $(".pl-share");
    share.style.width = "";
    share.innerHTML = done ? `<i class="ph ph-check"></i><span>Link copied</span>` : `<i class="ph ph-link"></i><span>Share trip</span>`;
    const spent = done ? egp(trip.flight.price, trip.flight.cur) + egp(trip.hotel.price, trip.hotel.cur) + egp(trip.sight.price, trip.sight.cur) : 0;
    setBudget(trip, spent, true);
    host.querySelectorAll(".pl-tab").forEach((t, i) => t.classList.toggle("is-on", TRIPS[i] === trip));
    return spent;
  }

  // ---- motion primitives (all cancel when the token changes) ----
  const live = (t) => t === token;
  async function wait(ms, t) {
    const end = performance.now() + ms;
    while (performance.now() < end) {
      if (!live(t)) throw new Error("stop");
      await sleep(Math.min(120, end - performance.now()));
      while (!visible) { if (!live(t)) throw new Error("stop"); await sleep(200); }
    }
  }
  function placeCursor(x, y) { cur = { x, y }; cursor.style.transform = `translate(${x}px, ${y}px)`; }
  async function move(x, y, t, extra) {
    const d = Math.hypot(x - cur.x, y - cur.y);
    const dur = Math.max(420, Math.min(950, d * 1.5));
    const from = cur;
    cursor.animate([{ transform: `translate(${from.x}px, ${from.y}px)` }, { transform: `translate(${x}px, ${y}px)` }], { duration: dur, easing: EASE, fill: "forwards" });
    if (extra) extra(dur, from);
    placeCursor(x, y);
    await wait(dur, t);
  }
  const center = (el, dx = 0, dy = 0) => { const r = rel(el); return [r.x + r.w / 2 + dx, r.y + r.h / 2 + dy]; };
  async function click(el, t) {
    cursor.classList.add("is-down"); el?.classList.add("is-pressed");
    await wait(140, t);
    cursor.classList.remove("is-down"); el?.classList.remove("is-pressed");
    await wait(120, t);
  }
  async function grow(el, to, dur = 380) {
    el.animate([{ height: "0px", opacity: 0 }, { height: `${to}px`, opacity: 1 }], { duration: dur, easing: OUT, fill: "forwards" });
  }
  async function enter(el) {
    el.animate([{ opacity: 0, transform: "translateY(6px) scale(.98)", filter: "blur(3px)" }, { opacity: 1, transform: "none", filter: "blur(0)" }], { duration: 420, easing: OUT });
  }

  async function dragCard(card, items, before, t) {
    const [cx, cy] = center(card, 10, -4);
    await move(cx, cy, t);
    cursor.classList.add("is-down");
    await wait(120, t);
    const r = rel(card);
    const lifted = card.cloneNode(true);
    lifted.classList.add("is-lifted");
    Object.assign(lifted.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px` });
    stage.appendChild(lifted);
    lifted.animate([{ transform: "rotate(0) scale(1)" }, { transform: "rotate(-2deg) scale(1.03)" }], { duration: 200, easing: OUT, fill: "forwards" });
    card.classList.add("is-ghost");
    // Open a slot where it will land, so the rows below make room first.
    const slot = document.createElement("div");
    slot.className = "pl-slot";
    items.insertBefore(slot, before);
    grow(slot, 40, 420);
    await wait(260, t);
    const s = rel(slot);
    const tx = s.x + 24, ty = s.y + 8;
    const dx = tx - r.x, dy = ty - r.y;
    await move(cx + dx, cy + dy, t, (dur) => {
      lifted.animate([{ transform: "translate(0,0) rotate(-2deg) scale(1.03)" }, { transform: `translate(${dx}px, ${dy}px) rotate(-1deg) scale(.96)` }], { duration: dur, easing: EASE, fill: "forwards" });
    });
    cursor.classList.remove("is-down");
    lifted.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: "forwards" });
    const tmp = document.createElement("div");
    tmp.innerHTML = itemHTML(card.dataset.kind, card.dataset.kind === "flight" ? current.flight : current.hotel);
    const item = tmp.firstElementChild;
    slot.replaceWith(item);
    enter(item);
    // The tray card leaves and the one below it closes the gap.
    const h = rel(card).h;
    card.animate([{ height: `${h}px`, opacity: 0.35, paddingTop: "12px", paddingBottom: "12px", marginBottom: "0px" }, { height: "0px", opacity: 0, paddingTop: "0px", paddingBottom: "0px", marginBottom: "-10px" }], { duration: 380, easing: OUT, fill: "forwards" });
    await wait(400, t);
    lifted.remove();
    card.hidden = true;
    card.getAnimations().forEach((a) => a.cancel());
  }

  let current = TRIPS[0];
  async function scene(trip, t) {
    current = trip;
    let spent = render(trip, false);
    const days = host.querySelectorAll(".pl-day .pl-items");
    await wait(900, t);
    // Beat 1: flight into day 1
    await dragCard($('.pl-card[data-kind="flight"]'), days[0], days[0].firstChild, t);
    spent += egp(trip.flight.price, trip.flight.cur); setBudget(trip, spent);
    await wait(500, t);
    // Beat 2: hotel into day 1, under the flight
    await dragCard($('.pl-card[data-kind="hotel"]'), days[0], days[0].children[1], t);
    spent += egp(trip.hotel.price, trip.hotel.cur); setBudget(trip, spent);
    const empty = $(".pl-tray-empty"); empty.style.display = "block"; enter(empty);
    await wait(600, t);
    // Beat 3: add a sight to day 2
    const add = host.querySelector(".pl-add");
    await move(...center(add, -20, 2), t);
    await click(add, t);
    const field = document.createElement("div");
    field.className = "pl-field";
    field.innerHTML = `<i class="ph ph-magnifying-glass"></i><span class="q"></span><span class="pl-caret"></span>`;
    add.replaceWith(field); enter(field);
    await wait(250, t);
    for (const ch of trip.sight.query) { field.querySelector(".q").textContent += ch; await wait(70 + Math.random() * 60, t); }
    const sugg = document.createElement("div");
    sugg.className = "pl-sugg";
    sugg.innerHTML = `<i class="ph-fill ph-map-pin"></i>${trip.sight.main}<small>${trip.title}</small>`;
    days[1].appendChild(sugg); grow(sugg, 40, 300);
    await wait(380, t);
    await move(...center(sugg, -30, 2), t);
    await click(sugg, t);
    const tmp = document.createElement("div");
    tmp.innerHTML = itemHTML("sight", trip.sight);
    const item = tmp.firstElementChild;
    sugg.animate([{ opacity: 1 }, { opacity: 0, height: "0px" }], { duration: 260, easing: OUT, fill: "forwards" });
    field.replaceWith(item); enter(item);
    await wait(260, t); sugg.remove();
    spent += egp(trip.sight.price, trip.sight.cur); setBudget(trip, spent);
    await wait(900, t);
    // Beat 4: share
    const share = $(".pl-share");
    await move(...center(share, 4, 4), t);
    await click(share, t);
    const w0 = share.offsetWidth;
    share.innerHTML = `<i class="ph ph-check"></i><span>Link copied</span>`;
    share.style.width = "auto";
    const w1 = share.offsetWidth;
    share.style.width = `${w0}px`; share.offsetWidth; share.style.width = `${w1}px`;
    share.querySelector("span").animate([{ opacity: 0, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }], { duration: 300, easing: OUT });
    await move(cur.x + 30, cur.y + 60, t);
    await wait(2400, t);
    // Reset with a cause: open the next trip's tab.
    const next = TRIPS[(TRIPS.indexOf(trip) + 1) % TRIPS.length];
    const tab = [...host.querySelectorAll(".pl-tab")][TRIPS.indexOf(next)];
    await move(...center(tab), t);
    await click(tab, t);
    const body = $(".pl-body");
    await body.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(-14px)" }], { duration: 220, easing: EASE }).finished;
    render(next, false);
    body.animate([{ opacity: 0, transform: "translateX(14px)" }, { opacity: 1, transform: "none" }], { duration: 360, easing: OUT });
    return next;
  }

  async function run() {
    const t = ++token;
    let trip = TRIPS[0];
    placeCursor(rel(stage).w * 0.8, rel(stage).h * 0.85);
    try { for (;;) trip = await scene(trip, t); } catch (e) { if (e.message !== "stop") console.error(e); }
  }

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  function start() {
    token++;
    if (reduce.matches) { cursor.style.display = "none"; render(TRIPS[0], true); return; }
    cursor.style.display = "";
    run();
  }
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.25 }).observe(host);
  reduce.addEventListener("change", start);
  // Poster frame first, so screenshots and slow starts show the finished plan.
  render(TRIPS[0], true);
  setTimeout(start, 1200);
  let lastCompact = host.classList.contains("is-compact");
  new ResizeObserver(() => {
    const c = host.classList.contains("is-compact");
    if (c !== lastCompact) { lastCompact = c; start(); }
  }).observe(host);
  return { restart: start };
}
