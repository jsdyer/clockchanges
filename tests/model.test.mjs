import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { epoch, rule, resolve, changes, offset } from "../web/model.mjs";
const d = JSON.parse(fs.readFileSync("web/zones.json")),
  rows = (z) => d.zones[d.aliases[z] || z];
test("Newfoundland repeats Saturday, Samoa drops Friday, and seconds survive", () => {
  const r = rows("America/St_Johns"),
    t = epoch("1988-10-30T01:31:00");
  assert.equal(rule(r, t)[1] - rule(r, t - 1)[1], -7200);
  assert.equal(
    resolve(r, epoch("1988-10-29T23:55:00"), d.start, d.end).length,
    2,
  );
  assert.deepEqual(
    resolve(rows("Pacific/Apia"), epoch("2011-12-30T12:00:00"), d.start, d.end),
    [],
  );
  assert.equal(offset(-12652), "UTC−03:30:52");
});
test("all transitions sort, label changes stay distinct and new rules work", () => {
  for (const r of Object.values(d.zones))
    assert.ok(r.every(([t], i) => (i ? t > r[i - 1][0] : t === d.start)));
  assert.equal(
    changes([
      [0, 30, "a"],
      [72, 30, "b"],
    ])[0].delta,
    0,
  );
  assert.ok(changes(rows("America/New_York")).some((e) => e.year === "2050"));
});
