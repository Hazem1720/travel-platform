"use client";

import { Check } from "lucide-react";

import { Bar, Roll, Stage, Swap, type Act } from "@/components/stageshow/kit";

import "./room-pick-demo.css";

// A Stageshow demo for the empty hotel search: how picking rooms works, drawn
// as the real room picker in miniature. Beats: the pointer ticks the Double,
// the stub's total rolls to $300; it ticks the Twin, the total rolls to $570
// and the line says the two rooms sleep four; it presses Continue to book.
// Plays once when it scrolls into view; the poster (reduced motion, first
// paint) is that finished choice. The rooms are an example, said on the page.
//
// Real strings: the two rooms, their prices, the total and the button. The
// third room and each room's beds line are filler bars.

type S = { double: boolean; twin: boolean };

const ROOMS = [
  { key: "double", type: "Double", no: "101", total: 30000, night: "$100" },
  { key: "twin", type: "Twin", no: "102", total: 27000, night: "$90" },
] as const;

const usd = (cents: number) =>
  new Intl.NumberFormat("en", { style: "currency", currency: "USD" }).format(
    cents / 100,
  );

async function script(a: Act<S>) {
  await a.wait(800);
  await a.move({ at: "tick-double", x: 0.5, y: 0.5 });
  await a.click({ at: "tick-double", x: 0.5, y: 0.5 });
  a.set({ double: true });
  await a.wait(900);
  await a.move({ at: "tick-twin", x: 0.5, y: 0.5 });
  await a.click({ at: "tick-twin", x: 0.5, y: 0.5 });
  a.set({ twin: true });
  await a.wait(1100);
  await a.move({ at: "continue", x: 0.42, y: 0.55 });
  await a.click({ at: "continue", x: 0.42, y: 0.55 });
  await a.wait(1600);
}

export function RoomPickDemo() {
  return (
    <Stage<S>
      width={560}
      height={390}
      compact={{ below: 560, width: 358, height: 380 }}
      initial={{ double: false, twin: false }}
      poster={{ double: true, twin: true }}
      script={script}
      play="once"
      cursor={{ at: { wide: { x: 530, y: 120 }, compact: { x: 330, y: 160 } } }}
      className="rpd"
    >
      {(s) => {
        const picked = ROOMS.filter((r) => s[r.key]);
        const total = picked.reduce((n, r) => n + r.total, 0);
        const sleeps = picked.length * 2;
        return (
          <div className="rpd-scene">
            <div className="rpd-list">
              {ROOMS.map((r) => {
                const on = s[r.key];
                return (
                  <div
                    key={r.key}
                    className="rpd-room"
                    data-on={on || undefined}
                  >
                    <span
                      className="rpd-tick"
                      data-target={`tick-${r.key}`}
                      data-cursor="pointer"
                    >
                      <Check className="rpd-tick__mark" aria-hidden />
                    </span>
                    <span className="rpd-room__what">
                      <span className="rpd-room__type">
                        {r.type}
                        <span className="rpd-room__no">Room {r.no}</span>
                      </span>
                      <Bar w={92} h={6} tone={2} />
                    </span>
                    <span className="rpd-room__price">
                      <span className="rpd-fare">{usd(r.total)}</span>
                      <span className="rpd-room__night">
                        {r.night} × 3 nights
                      </span>
                    </span>
                  </div>
                );
              })}
              {[64, 52].map((w) => (
                <div key={w} className="rpd-room rpd-room--filler" aria-hidden>
                  <span className="rpd-tick" />
                  <span className="rpd-room__what">
                    <Bar w={w} h={8} tone={3} />
                    <Bar w={92} h={6} tone={2} />
                  </span>
                  <span className="rpd-room__price">
                    <Bar w={70} h={10} tone={3} />
                  </span>
                </div>
              ))}
            </div>

            <div className="rpd-stub">
              <span className="rpd-label">Your rooms</span>
              <span className="rpd-total">
                <Roll>{usd(total)}</Roll>
              </span>
              <span className="rpd-line">
                <Swap id={picked.length}>
                  {picked.length
                    ? `${picked.length} room${picked.length === 1 ? "" : "s"} · sleeps ${sleeps}`
                    : "Tick the rooms you want"}
                </Swap>
              </span>
              <span
                className="rpd-continue"
                data-target="continue"
                data-cursor="pointer"
              >
                Continue to book
              </span>
            </div>
          </div>
        );
      }}
    </Stage>
  );
}
