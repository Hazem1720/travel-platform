/** Bar widths (1, 2 or 4 px) for a decorative barcode drawn from a route. */
export function routeBars(seed: string, count = 46): number[] {
  let s = [...seed].reduce((n, c, i) => n + c.charCodeAt(0) * (i + 7), 13);
  const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: count }, () =>
    r() < 0.3 ? 4 : r() < 0.6 ? 2 : 1,
  );
}
