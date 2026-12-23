"use strict";
const test = require("node:assert/strict");
const level = require("../reference/route.js");
const engine = require("../reference/tide.js");
const guide = require("./pilot.cjs");
const fs = require("node:fs"),
  path = require("node:path");
test.deepEqual(
  level,
  JSON.parse(fs.readFileSync(path.join(__dirname, "../inputs/route.json"), "utf8")),
);
test.equal(level.surfaces.length, 15);
test.deepEqual(
  level.surfaces.filter((p) => p.save).map((p) => p.save),
  [1100, 2060],
);
function stepper() {
  let tape = [],
    evt = [];
  const engine0 = engine(level, (name, p) => {
    evt.push({ name, x: p.x, y: p.y, tag: p.on });
  });
  engine0.reset(true);
  function run(k, n = 1) {
    for (let j = 0; j < n; j++) {
      engine0.advance({ left: !!(k & 4), right: !!(k & 1), jump: !!(k & 2) });
      tape.push(k);
    }
    return engine0.snapshot();
  }
  return { ...engine0, tape, evt, run };
}
function routeTest(variant, chunk) {
  const g = stepper(),
    controller = guide(variant);
  let s = g.snapshot(),
    start,
    k = 0;
  while (s.phase === "play" && s.clock < 3999) {
    if (s.clock % chunk === 0) k = controller(s);
    s = g.run(k);
    if (s.phase === "play" && s.rider.on) {
      let a = s.platforms.find((a) => a.tag === s.rider.on);
      test.ok(!a.gone);
      test.ok(Math.abs(a.y - s.rider.y) < 0.001);
    }
    if (s.miss > 0 && !start) {
      start = s.clock;
      test.equal(s.phase, "play");
      test.deepEqual(s.letters, [true, false, true]);
    }
  }
  test.equal(s.phase, variant === "loss" ? "lost" : "won", variant + "/" + chunk);
  test.deepEqual(g.run(7, 24), s);
  test.equal(s.lives, variant === "loss" ? 0 : variant === "recover" ? 2 : 3);
  const events = (name) => g.evt.filter((a) => a.name === name);
  test.equal(events("fall").length, 3 - s.lives);
  test.equal(events("letter").length, variant === "loss" ? 0 : 3);
  test.equal(events("light").length, s.lights.filter(Boolean).length);
  if (variant === "turn") test.ok(start && events("missing").length >= 1 && start < s.clock);
  if (variant === "full") test.deepEqual(s.lights, [true, true, true]);
  if (variant === "recover") test.equal(events("resume")[0].x, 1100);
  if (variant === "bare") {
    test.equal(s.lights[1], false);
    test.ok(events("land").some((a) => a.tag === "basin"));
  }
  if (chunk === 2) {
    console.log(
      variant,
      s.phase,
      "ticks",
      s.clock,
      "lives",
      s.lives,
      "mail",
      events("letter").length,
      "lights",
      events("light").length,
      "blocked",
      start || "none",
    );
  }
  g.reset(true);
  test.deepEqual(g.snapshot(), stepper().snapshot());
}
for (const mode of ["loss", "full", "bare", "turn", "recover"])
  for (let chunk = 1; chunk <= 8; chunk++) routeTest(mode, chunk);
function hold(time) {
  const g = stepper();
  let h = 421;
  for (let i = 0; i < 240; i++) h = Math.min(h, g.run(i < time ? 2 : 0).rider.y);
  test.equal(g.evt.filter((a) => a.name === "leap").length, 1);
  return 421 - h;
}
const low = hold(1),
  high = hold(240);
test.ok(low > 28 && low < 33 && high > 98 && high < 101);
console.log("leap px", low.toFixed(2), high.toFixed(2));
{
  const g = stepper();
  let s = g.run(1, 72);
  test.ok(s.rider.vx === 246 && s.rider.on === "quay");
  g.pause();
  const prev = g.snapshot();
  test.deepEqual(g.run(7, 120), prev);
  g.pause();
  test.deepEqual(g.snapshot(), s);
  const snap = g.snapshot();
  snap.lives = 0;
  snap.rider.x = 3000;
  snap.letters[0] = true;
  snap.platforms[0].gone = true;
  test.deepEqual(g.snapshot(), s);
}
function off(wait) {
  const g = stepper();
  while (g.run(1).rider.on !== null) test.ok(g.tape.length < 100);
  g.run(1, wait);
  return g.run(3).rider.vy;
}
test.ok(off(7) < 0 && off(15) > 0);
function buffer(early) {
  const g = stepper();
  g.run(2, 54);
  g.run(0, 36 - early);
  g.run(2, early + 4);
  return g.evt.filter((e) => e.name === "leap").length;
}
test.equal(buffer(5), 2);
test.equal(buffer(23), 1);
for (const tag of ["east", "up", "tile"]) {
  const g = stepper(),
    play = guide("full");
  let s = g.snapshot();
  while (s.rider.on !== tag && s.clock < 1600 && s.phase === "play") s = g.run(play(s));
  test.equal(s.rider.on, tag);
  if (tag === "tile") {
    const before = g.run(0, 125);
    test.equal(before.rider.on, tag);
    test.equal(before.platforms[5].life, 125);
    const after = g.run(0);
    test.equal(after.rider.on, null);
    test.ok(after.platforms[5].gone);
    const save = g.run(0, 180);
    test.equal(save.rider.on, "flag1");
    test.equal(save.lives, 2);
    test.deepEqual(save.letters, [true, false, false]);
    test.equal(save.platforms[5].gone, false);
  } else {
    let dist = g.run(0, 20),
      tile = dist.platforms.find((a) => a.tag === tag),
      dx = dist.rider.x - tile.x;
    for (let i = 0; i < tile.period; i++) {
      let b = g.run(0),
        surface = b.platforms.find((a) => a.tag === tag);
      test.ok(Math.abs(b.rider.x - surface.x - dx) < 0.001);
      test.ok(Math.abs(b.rider.y - surface.y) < 0.001);
    }
  }
}
console.log(
  "PASS 40 routes • contact, collection, reversal, jump grace/buffer, snapshot isolation, pause, reset, falling, fragile timeout, XY carrier periods",
);

// All tests below use only the ordinary input transitions and the default level.
function reach(target) {
  const g = stepper(),
    play = guide("full");
  let s = g.snapshot();
  while (!target(s) && s.clock < 1900 && s.phase === "play") s = g.run(play(s));
  test.ok(target(s));
  return g;
}
{
  const g = reach((s) => s.rider.on === "loft");
  let s = g.run(0, 52);
  const crack = g.evt.filter((e) => e.name === "break");
  test.equal(crack.length, 1);
  test.ok(s.platforms[5].gone);
  let wait = 414 - s.platforms[5].life;
  test.equal(g.run(0, wait - 1).platforms[5].gone, true);
  test.equal(g.run(0).platforms[5].gone, false);
}
{
  const g = reach((s) => s.rider.on === "flag2"),
    prev = g.snapshot();
  let s = prev;
  while (s.recover === 0 && s.clock < 1450) s = g.run(1);
  test.equal(s.recover, 72);
  test.equal(g.run(0, 71).recover, 1);
  const b = g.run(0);
  test.equal(b.rider.x, 2060);
  test.equal(b.rider.y, 374);
  test.deepEqual(b.letters, prev.letters);
  test.deepEqual(b.lights, prev.lights);
  const go = guide("full");
  while ((s = g.snapshot()).phase === "play" && s.clock < 2950) g.run(go(s));
  test.equal(s.phase, "won");
  test.equal(s.lives, 2);
  test.ok(s.lights.every(Boolean));
}
{
  const g = reach((s) => s.rider.on === "tower" && s.rider.x < 3200);
  let s = g.run(3, 20);
  test.ok(Math.abs(s.rider.x - 3242) < 36);
  test.ok(s.letters.every(Boolean));
  test.equal(s.phase, "play");
  s = g.run(2, 80);
  test.equal(s.phase, "won");
}
console.log(
  "PASS timed rebuild, second checkpoint, full collection after rescue, airborne gate rejected",
);
