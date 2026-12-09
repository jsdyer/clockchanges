import { $, el, svg, button, fold, get, share, find } from "./ui.mjs";
import {
  iso,
  epoch,
  rule,
  changes,
  resolve,
  duration,
  jump,
  offset,
} from "./model.mjs";
const examples = [
  ["Newfoundland’s extra Saturday", "America/St_Johns", "1988-10-30T01:31:00"],
  ["Samoa skips Friday", "Pacific/Apia", "2011-12-30T10:00:00"],
  ["A half-hour jump", "Australia/Lord_Howe", "2024-10-05T15:30:00"],
  ["Yukon’s last jump", "America/Whitehorse", "2020-03-08T10:00:00"],
  ["Vancouver in 2026", "America/Vancouver", "2026-03-08T10:00:00"],
  ["Nepal adds 15 minutes", "Asia/Kathmandu", "1985-12-31T18:30:00"],
];
const day = (t) =>
  new Date(t * 1000).toLocaleDateString("en-CA", {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const display = (t) => iso(t).replace("T", " ");
async function start() {
  const db = await get("./zones.json"),
    names = Object.keys({ ...db.zones, ...db.aliases }).sort(),
    rows = (z) => db.zones[db.aliases[z] || z];
  const q = new URLSearchParams(location.hash.slice(1)),
    valid = (s, f) => (names.includes(s) ? s : f);
  let zones = [
      valid(q.get("zone"), examples[0][1]),
      valid(q.get("a"), "America/Halifax"),
      valid(q.get("b"), "America/Vancouver"),
    ],
    events = [],
    at,
    t,
    event,
    timer;
  const clamp = (v) => Math.max(db.start, Math.min(db.end - 1, v));
  const city = (z) =>
    z === "America/St_Johns"
      ? "St. John’s"
      : z.split("/").at(-1).replaceAll("_", " ");
  function select(s, n) {
    s.replaceChildren(
      ...names.map((z) => new Option(z.replaceAll("_", " "), z)),
    );
    s.value = zones[n];
    s.onchange = () => {
      zones[n] = s.value;
      if (n === 0) year(+iso(t).slice(0, 4));
      else paint();
    };
  }
  select($("zone"), 0);
  for (const n of [1, 2]) {
    const box = el("div"),
      label = el("label", "Comparison clock " + n),
      s = el("select"),
      digits = el("strong"),
      date = el("span");
    select(s, n);
    digits.id = "time" + n;
    date.id = "date" + n;
    label.append(s);
    box.append(label, digits, date);
    $("peers").append(box);
  }
  const matches = names
    .map((z) => ({ label: z, key: fold(z), zone: z }))
    .concat(
      db.towns.map(([name, cc, z]) => ({
        label: name + ", " + cc + " · " + z,
        key: fold(name + " " + cc),
        zone: z,
      })),
    );
  find("find", "matches", matches, (r) => {
    zones[0] = r.zone;
    year(+$("year").value);
  });
  function stop() {
    clearInterval(timer);
    timer = null;
    $("play").textContent = event ? "Replay jump" : "Play";
  }
  function paint() {
    const [, o, n] = rule(rows(zones[0]), t);
    $("day").textContent = day(t + o);
    $("digits").textContent = iso(t + o).slice(11);
    $("abbr").textContent = n + " · " + offset(o);
    $("utc").textContent = display(t) + " UTC";
    $("slide").value = t - at;
    $("slide").setAttribute("aria-valuetext", display(t + o) + " " + n);
    for (const i of [1, 2]) {
      const [, v, label] = rule(rows(zones[i]), t);
      $("time" + i).textContent = iso(t + v).slice(11);
      $("date" + i).textContent =
        day(t + v) + " · " + label + " · " + offset(v);
    }
    const plot = $("timeline");
    plot.replaceChildren();
    const radius = event ? 7200 : 43200;
    const X = (v) => 184 + (595 * (v - at + radius)) / (2 * radius);
    for (const [i, z] of zones.entries()) {
      const y = 28 + i * 52;
      plot.append(
        svg(
          "text",
          { x: 4, y: y + 6, fill: "#14254a", "font-size": 17 },
          city(z),
        ),
        svg("rect", {
          x: 184,
          y: y - 3,
          width: 595,
          height: 6,
          fill: "#4775b5",
        }),
      );
      for (const [j, h] of [-1, -0.5, 0, 0.5, 1].entries()) {
        const v = at + h * radius,
          local = iso(v + rule(rows(z), v)[1]);
        plot.append(
          svg("circle", { cx: X(v), cy: y, r: 5, fill: "#14254a" }),
          svg(
            "text",
            {
              x: X(v),
              y: y + 23,
              "text-anchor": ["start", "middle", "middle", "middle", "end"][j],
              "font-size": 15,
              fill: "#14254a",
            },
            local.slice(5, 16).replace("T", " "),
          ),
        );
      }
    }
    plot.append(
      svg("line", {
        x1: X(t),
        x2: X(t),
        y1: 7,
        y2: 145,
        stroke: "#d88900",
        "stroke-width": 3,
      }),
    );
    const available = [
      "America/Vancouver",
      "America/Whitehorse",
      "America/Dawson_Creek",
      "America/Edmonton",
      "America/Regina",
      "America/Winnipeg",
      "America/Toronto",
      "America/Halifax",
      "America/St_Johns",
      "America/Iqaluit",
      "America/New_York",
      "America/Phoenix",
      "Pacific/Apia",
      "Pacific/Kiritimati",
      "Europe/London",
      "Europe/Dublin",
      "Europe/Paris",
      "Asia/Kathmandu",
      "Asia/Kolkata",
      "Australia/Lord_Howe",
      "Africa/Casablanca",
    ].includes(zones[0]);
    const history = $("historyChart");
    history.textContent = available
      ? "See this zone across the years"
      : "Browse time zone charts";
    history.href = available
      ? "/datadrawer/?" +
        new URLSearchParams({
          drawer: "clocks",
          id: zones[0] + "|1",
          compare: zones[0] + "|7",
        }) +
        "#explore"
      : "/datadrawer/?group=clocks";
    share({ zone: zones[0], a: zones[1], b: zones[2], at, t });
  }
  function jumpTo(z, anchor, instant = anchor) {
    stop();
    zones[0] = z;
    $("zone").value = z;
    events = changes(rows(z));
    at = clamp(anchor);
    t = clamp(instant);
    event = events.find((e) => e.at === at);
    stop();
    const y = event?.year || iso(at + rule(rows(z), at)[1]).slice(0, 4);
    $("year").value = y;
    $("where").textContent = city(z) + " · " + y;
    $("story").textContent = event
      ? event.delta === 0
        ? "A new clock label"
        : jump(event)
      : "Compare a day in " + city(z);
    $("switch").textContent = event
      ? display(at - 1 + event.from) +
        " " +
        event.old +
        " → " +
        display(at + event.to) +
        " " +
        event.name
      : "Move through the day to compare local dates and offsets.";
    const radius = event ? 180 : 43200;
    $("slide").min = Math.max(-radius, db.start - at);
    $("slide").max = Math.min(radius, db.end - 1 - at);
    $("slide").step = 1;
    $("sliderLabel").textContent = event
      ? "Three minutes either side of the change"
      : "Twelve hours either side of the selected instant";
    for (const id of ["before", "after"]) $(id).hidden = !event;
    const chosen = events.filter((e) => e.year === y);
    $("yearChanges").replaceChildren(
      ...chosen.map((e) => {
        const b = button(
          iso(e.at + e.from - 1).slice(0, 10) + " · " + jump(e),
          () => jumpTo(z, e.at),
        );
        b.setAttribute("aria-pressed", e === event);
        return b;
      }),
    );
    if (!chosen.length)
      $("yearChanges").textContent = "No recorded change in " + y + ".";
    $("prev").disabled = !events.some((e) => e.at < at);
    $("next").disabled = !events.some((e) => e.at > at);
    $("local").value = iso(
      event
        ? at +
            Math.min(event.from, event.to) +
            Math.floor(Math.abs(event.delta) / 2)
        : t + rule(rows(z), t)[1],
    );
    $("answer").replaceChildren();
    const actual = events.filter((e) => e.delta);
    $("stats").textContent =
      city(z) +
      " has " +
      actual.length +
      " offset changes in the 1900–2050 edition. A label change alone adds no jump.";
    $("eras").replaceChildren();
    for (let start = 1900; start <= 2050; start += 10) {
      const group = actual.filter(
        (e) => +e.year >= start && +e.year < start + 10,
      );
      const b = button(String(start) + (start === 2050 ? "" : "s"), () =>
          jumpTo(z, group[0].at),
        ),
        bar = el("i");
      b.disabled = !group.length;
      bar.style.width = Math.min(72, group.length * 2.6) + "%";
      b.append(bar, String(group.length));
      $("eras").append(b);
    }
    $("history").replaceChildren(
      ...events.map((e) => {
        const tr = el("tr"),
          td = el("td");
        td.append(
          button(display(e.at), () => {
            jumpTo(z, e.at);
            $("where").scrollIntoView();
          }),
        );
        tr.append(
          td,
          el(
            "td",
            display(e.at - 1 + e.from) +
              " " +
              e.old +
              " → " +
              display(e.at + e.to) +
              " " +
              e.name,
          ),
          el("td", jump(e)),
        );
        return tr;
      }),
    );
    paint();
  }
  function year(y) {
    if (y < 1900 || y > 2050 || !Number.isInteger(y)) return;
    const z = zones[0],
      e = changes(rows(z)).find((e) => +e.year === y);
    jumpTo(z, e?.at ?? epoch(y + "-07-01T12:00:00"));
  }
  $("year").onchange = () => year(+$("year").value);
  $("examples").append(
    ...examples.map(([label, z, s]) =>
      button(label, () => jumpTo(z, epoch(s))),
    ),
  );
  $("now").onclick = () => jumpTo(zones[0], Math.floor(Date.now() / 1000));
  $("prev").onclick = () =>
    jumpTo(zones[0], events.filter((e) => e.at < at).at(-1).at);
  $("next").onclick = () => jumpTo(zones[0], events.find((e) => e.at > at).at);
  const unusual = Object.entries(db.zones).flatMap(([z, r]) =>
    changes(r)
      .filter((e) => Math.abs(e.delta) !== 3600 && e.delta && e.year >= 1970)
      .map((e) => [z, e.at]),
  );
  $("random").onclick = () =>
    jumpTo(...unusual[Math.floor(Math.random() * unusual.length)]);
  $("slide").oninput = () => {
    stop();
    t = at + Number($("slide").value);
    paint();
  };
  $("before").onclick = () => {
    stop();
    t = at - 1;
    paint();
  };
  $("after").onclick = () => {
    stop();
    t = at;
    paint();
  };
  $("play").onclick = () => {
    if (timer) {
      stop();
      return;
    }
    t = event ? at - 6 : clamp(at - 43200);
    paint();
    $("play").textContent = "Pause";
    timer = setInterval(
      () => {
        t = clamp(t + (event ? 1 : 1800));
        paint();
        if (t >= at + (event ? 6 : 43200) || t === db.end - 1) stop();
      },
      event ? 420 : 170,
    );
  };
  $("convert").onsubmit = (e) => {
    e.preventDefault();
    const v = $("local").value,
      wall = epoch(v.length === 16 ? v + ":00" : v),
      z = zones[0],
      found = resolve(rows(z), wall, db.start, db.end);
    const skipped = events.find(
      (e) => e.delta > 0 && wall >= e.at + e.from && wall < e.at + e.to,
    );
    $("answer").replaceChildren(
      el(
        "p",
        found.length === 2
          ? "That time happened twice. Choose an instant."
          : found.length
            ? "One matching instant."
            : skipped
              ? "That time was skipped when the clock moved forward."
              : "Outside the available UTC range.",
      ),
    );
    for (const x of found)
      $("answer").append(
        button(display(x) + " UTC · " + rule(rows(z), x)[2], () =>
          jumpTo(z, x),
        ),
      );
    if (skipped)
      $("answer").append(
        button("Replay the missing time", () => jumpTo(z, skipped.at)),
      );
  };
  const a = el("a", "IANA time zone database " + db.version);
  a.href =
    "https://data.iana.org/time-zones/releases/tzdata" + db.version + ".tar.gz";
  $("edition").append(
    a,
    ". The last second under the old offset and the first under the new offset are consecutive UTC seconds. History covers 1900–2050 UTC.",
  );
  const start =
    q.has("at") && Number.isSafeInteger(+q.get("at"))
      ? clamp(+q.get("at"))
      : epoch(examples[0][2]);
  const radius = changes(rows(zones[0])).some((e) => e.at === start)
    ? 180
    : 43200;
  const focus =
    q.has("t") &&
    Number.isSafeInteger(+q.get("t")) &&
    Math.abs(+q.get("t") - start) <= radius
      ? +q.get("t")
      : start;
  jumpTo(zones[0], start, focus);
}
start().catch((e) => {
  $("error").textContent =
    "The time zone edition could not load. Reload to try again.";
  console.error(e);
});
