export const iso = (t) => new Date(t * 1000).toISOString().slice(0, 19);
export const epoch = (s) => Date.parse(s + "Z") / 1000;
export function offset(n, prefix = true) {
  const v = Math.abs(n),
    pad = (x) => String(x).padStart(2, "0");
  return (
    (prefix ? "UTC" : "") +
    (n < 0 ? "−" : "+") +
    pad(Math.floor(v / 3600)) +
    ":" +
    pad(Math.floor(v / 60) % 60) +
    (v % 60 ? ":" + pad(v % 60) : "")
  );
}
export function duration(n) {
  const v = Math.abs(n);
  return (
    [
      [Math.floor(v / 3600), "hour"],
      [Math.floor(v / 60) % 60, "minute"],
      [v % 60, "second"],
    ]
      .filter(([x]) => x)
      .map(([x, u]) => x + " " + u + (x === 1 ? "" : "s"))
      .join(" ") || "0 seconds"
  );
}
export function rule(rows, t) {
  let l = 0,
    h = rows.length;
  while (l + 1 < h) {
    const m = (l + h) >> 1;
    if (rows[m][0] <= t) l = m;
    else h = m;
  }
  return rows[l];
}
export function changes(rows) {
  return rows
    .slice(1)
    .map(([at, to, name], i) => ({
      at,
      to,
      name,
      from: rows[i][1],
      old: rows[i][2],
      delta: to - rows[i][1],
      year: iso(at + rows[i][1] - 1).slice(0, 4),
    }));
}
export function resolve(rows, wall, start, end) {
  return [...new Set(rows.map(([, o]) => wall - o))]
    .filter((t) => t >= start && t < end && t + rule(rows, t)[1] === wall)
    .sort((a, b) => a - b);
}
export function jump(e) {
  return !e.delta
    ? "Offset unchanged"
    : duration(e.delta) + (e.delta < 0 ? " back" : " forward");
}
