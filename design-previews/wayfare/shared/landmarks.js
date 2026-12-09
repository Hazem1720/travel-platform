// Hand-authored landmark drawings for the eight course cities, in a 100 x 100
// box with the ground at y = 92. `sil` is a closed silhouette (fill or stroke),
// `det` holds the interior detail lines (stroke only).

function gables(xs, w) {
  return xs.map((x) => {
    const m = x + w / 2, s = w / 7;
    return `M${x} 92 V56 H${x + s} V50 H${x + 2 * s} V44 H${x + 3 * s} V38 H${m + s / 2} V44 H${x + 5 * s} V50 H${x + 6 * s} V56 H${x + w} V92 Z`;
  }).join(" ");
}
function gableDet(xs, w) {
  return xs.map((x) => `M${x + 5} 64 h6 M${x + w - 11} 64 h6 M${x + 5} 76 h6 M${x + w - 11} 76 h6 M${x + w / 2} 50 v6 M${x} 60 H${x + w}`).join(" ");
}

export const LANDMARKS = {
  CAI: {
    name: "Pyramids of Giza",
    sil: "M6 92 L34 46 L62 92 Z M46 92 L68 58 L90 92 Z M74 92 L85 76 L96 92 Z",
    det: "M34 46 L40 92 M68 58 L71 92 M85 76 L86 92 M14 82 L54 82 M78 26 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0",
    rule: "nonzero",
  },
  DXB: {
    name: "Burj Khalifa",
    sil: "M34 92 L39 74 L43 74 L45 54 L47 54 L49 24 L50 4 L51 24 L53 54 L55 54 L57 74 L61 74 L66 92 Z",
    det: "M50 28 V88 M44 82 H56 M46 64 H54 M48 44 H52",
    rule: "nonzero",
  },
  LHR: {
    name: "Big Ben",
    sil: "M39 92 V40 L43 36 V28 L50 12 L57 28 V36 L61 40 V92 Z",
    det: "M43 47 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0 M50 47 V42.5 M50 47 H53.5 M39 60 H61 M45 60 V92 M55 60 V92 M43 32 H57",
    rule: "nonzero",
  },
  JFK: {
    name: "Midtown skyline",
    sil: "M38 92 V48 H42 V38 H46 V28 H49 V10 H51 V28 H54 V38 H58 V48 H62 V92 Z M12 92 V64 H30 V92 Z M68 92 V56 H88 V92 Z M30 92 V74 H38 V92 Z",
    det: "M44 56 V88 M50 52 V88 M56 56 V88 M17 70 V88 M25 70 V88 M74 62 V88 M82 62 V88",
    rule: "nonzero",
  },
  CDG: {
    name: "Eiffel Tower",
    sil: "M28 92 Q41 70 45 42 L48 16 L50 4 L52 16 L55 42 Q59 70 72 92 L61 92 Q50 72 39 92 Z",
    det: "M36 68 H64 M43 44 H57 M47.5 24 H52.5 M40 68 L46 44 M60 68 L54 44",
    rule: "nonzero",
  },
  HND: {
    name: "Senso-ji gate",
    sil: "M14 28 Q50 18 86 28 L86 35 Q50 27 14 35 Z M22 44 H78 V50 H22 Z M29 35 H36 V92 H29 Z M64 35 H71 V92 H64 Z",
    det: "M50 35 V44 M24 92 H41 M59 92 H76",
    rule: "nonzero",
  },
  RUH: {
    name: "Kingdom Centre",
    sil: "M37 92 L41 32 Q50 2 59 32 L63 92 Z M45 30 Q50 16 55 30 L54 42 L46 42 Z",
    det: "M44.5 42 H55.5 M42 56 H58 M41 72 H59",
    rule: "evenodd",
  },
  FRA: {
    name: "Römerberg",
    sil: gables([8, 36, 64], 28),
    det: gableDet([8, 36, 64], 28),
    rule: "nonzero",
  },
};

/** An inline SVG of a landmark. mode: "line" (outline + details) or "fill" (silhouette). */
export function landmarkSVG(code, { mode = "line", cls = "", stroke = 2.2 } = {}) {
  const l = LANDMARKS[code];
  if (mode === "fill") {
    return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${l.sil}" fill="currentColor" fill-rule="${l.rule}"/><path d="${l.det}" fill="none" stroke="var(--lm-detail, rgba(0,0,0,.25))" stroke-width="1.6" stroke-linecap="round"/></svg>`;
  }
  return `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="${stroke}" stroke-linejoin="round" stroke-linecap="round"><path class="lm-sil" d="${l.sil}" pathLength="1"/><path class="lm-det" d="${l.det}" pathLength="1"/></svg>`;
}
