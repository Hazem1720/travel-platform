// Shared flight-results behaviour for the Passport and Floating Islands previews.
// Pages insert resultsShell() and style its classes; each page supplies its own
// row template, so the look stays the page's own.
import { byCode, searchFlights, tagFlights, sortFlights, fmtTime, fmtDur, money } from "./data.js";

export function resultsShell() {
  const slot = (i, name, range) => `<button class="tchip" type="button" data-slot="${i}" aria-pressed="false">${name}<small>${range}</small></button>`;
  return `
  <div class="r-grid">
    <div>
      <button class="filters-toggle" type="button" aria-expanded="false" aria-controls="filters">Filters</button>
      <aside class="filters" id="filters" aria-label="Filters">
        <div><h2>Stops</h2>
          <label class="check"><input type="checkbox" name="stop" value="0" checked /><span>Nonstop</span><span class="n" data-n="0"></span></label>
          <label class="check"><input type="checkbox" name="stop" value="1" checked /><span>1 stop</span><span class="n" data-n="1"></span></label></div>
        <div><h2>Departure time</h2><div class="times">${slot(0, "Night", "00 to 06")}${slot(1, "Morning", "06 to 12")}${slot(2, "Afternoon", "12 to 18")}${slot(3, "Evening", "18 to 24")}</div></div>
        <div><h2><label for="maxp">Max price</label></h2><input class="range" id="maxp" type="range" /><div class="range-val"><span data-r="minp"></span><output for="maxp" data-r="maxp"></output></div></div>
        <div><h2>Airlines</h2><div data-r="carriers"></div></div>
      </aside>
    </div>
    <div>
      <div class="sorts" role="group" aria-label="Sort flights">
        ${["best", "cheapest", "fastest", "earliest"].map((s, i) => `<button class="sort" type="button" data-sort="${s}" aria-pressed="${i === 0}"><b>${s[0].toUpperCase() + s.slice(1)}</b><span data-s="${s}"></span></button>`).join("")}
      </div>
      <div class="flist" aria-live="polite"></div>
      <p class="r-note">Sample flights and prices for this preview. All times are local to each airport.</p>
    </div>
  </div>`;
}

export function mountResults({ root, form, row, empty, skeleton, onPick, enter, reduce }) {
  const $ = (s) => root.querySelector(s), $$ = (s) => [...root.querySelectorAll(s)];
  const state = { list: [], sort: "best", stops: new Set([0, 1]), slots: new Set(), maxPrice: Infinity, carriers: new Set(), picked: null };
  const slotOf = (m) => Math.floor((((m % 1440) + 1440) % 1440) / 360);
  const filtered = () => state.list.filter((f) => state.stops.has(f.stops) && f.price <= state.maxPrice && state.carriers.has(f.carrier) && (!state.slots.size || state.slots.has(slotOf(f.dep))));

  function resetFilters() {
    state.stops = new Set([0, 1]); state.slots.clear();
    const r = $("#maxp"); r.value = r.max; state.maxPrice = +r.max;
    state.carriers = new Set(state.list.map((x) => x.carrier));
    $$("input[name=stop], input[name=carrier]").forEach((i) => (i.checked = true));
    $$(".tchip").forEach((b) => b.setAttribute("aria-pressed", "false"));
    $('[data-r="maxp"]').textContent = money(state.maxPrice);
  }

  function render() {
    const list = filtered();
    for (const n of [0, 1]) $(`[data-n="${n}"]`).textContent = state.list.filter((f) => f.stops === n).length;
    for (const s of ["best", "cheapest", "fastest", "earliest"]) {
      const top = sortFlights(list, s)[0];
      $(`[data-s="${s}"]`).textContent = top ? (s === "fastest" ? fmtDur(top.duration) : s === "earliest" ? fmtTime(top.dep) : money(top.price)) : "None";
    }
    $$(".sort").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.sort === state.sort)));
    const box = $(".flist"), sorted = sortFlights(list, state.sort);
    if (!sorted.length) {
      box.innerHTML = empty();
      box.querySelector("[data-reset]").onclick = () => { resetFilters(); render(); };
      return;
    }
    const pax = +form.pax.value;
    box.innerHTML = sorted.map((f, i) => row(f, { pax, i, picked: state.picked === f.id, via: f.via && byCode(f.via) })).join("");
    if (!reduce && enter) [...box.children].forEach((el, i) => enter(el, i));
    box.querySelectorAll("[data-pick]").forEach((b) => b.addEventListener("click", () => {
      const f = state.list.find((x) => x.id === b.dataset.pick);
      state.picked = state.picked === f.id ? null : f.id;
      box.querySelectorAll("[data-id]").forEach((el) => onPick(el, el.dataset.id === state.picked));
      if (state.picked) onPick.toast?.(`${f.flightNo} selected. Next: passenger details.`);
    }));
  }

  $$(".sort").forEach((b) => b.addEventListener("click", () => { state.sort = b.dataset.sort; render(); }));
  $("#filters").addEventListener("change", (e) => {
    if (e.target.name === "stop") state.stops = new Set($$("input[name=stop]:checked").map((i) => +i.value));
    if (e.target.name === "carrier") state.carriers = new Set($$("input[name=carrier]:checked").map((i) => i.value));
    render();
  });
  $("#maxp").addEventListener("input", (e) => { state.maxPrice = +e.target.value; $('[data-r="maxp"]').textContent = money(state.maxPrice); render(); });
  $$(".tchip").forEach((b) => b.addEventListener("click", () => {
    const s = +b.dataset.slot, on = b.getAttribute("aria-pressed") === "true";
    b.setAttribute("aria-pressed", String(!on)); on ? state.slots.delete(s) : state.slots.add(s); render();
  }));
  $(".filters-toggle").addEventListener("click", (e) => { const open = $("#filters").classList.toggle("is-open"); e.currentTarget.setAttribute("aria-expanded", String(open)); });

  return {
    run() {
      const f = byCode(form.from.value), t = byCode(form.to.value);
      state.list = tagFlights(searchFlights(f.code, t.code, form.dep.value || "2026-12-18", form.cabin.value));
      state.picked = null; state.sort = "best";
      const prices = state.list.map((x) => x.price), r = $("#maxp");
      r.min = Math.min(...prices); r.max = Math.max(...prices); r.step = 1;
      $('[data-r="minp"]').textContent = money(+r.min);
      $('[data-r="carriers"]').innerHTML = [...new Set(state.list.map((x) => x.carrier))].map((c) => `<label class="check"><input type="checkbox" name="carrier" value="${c}" checked /><span>${c}</span><span class="n">${state.list.filter((x) => x.carrier === c).length}</span></label>`).join("");
      resetFilters();
      $(".flist").innerHTML = skeleton();
      setTimeout(render, reduce ? 0 : 650);
      return { from: f, to: t };
    },
  };
}
