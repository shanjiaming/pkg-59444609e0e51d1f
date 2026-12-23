"use strict";
// Coordinates denote the horizontal centre of the boots and the floor under them.
function makeCrossing(level, emit = () => {}) {
  const t = level.physics,
    dt = 1 / t.tickHz,
    pi2 = Math.PI * 2;
  const approach = (v, target, limit) => v + Math.max(-limit, Math.min(limit, target - v));
  const offset = (p, frame) => (p.period ? Math.sin((pi2 * frame) / p.period) : 0);
  let phase, age, rider, post, platforms, lives, recover, letters, lights, clock, miss, touches;
  function floors(frame) {
    return level.surfaces.map((p) => ({
      ...p,
      x: p.x + (p.dx || 0) * offset(p, frame),
      y: p.y + (p.dy || 0) * offset(p, frame),
      life: null,
      gone: false,
    }));
  }
  function respawn() {
    rider = {
      x: post.x,
      y: post.y,
      vx: 0,
      vy: 0,
      on: post.tag,
      look: 1,
      grace: t.grace,
      buffer: 0,
    };
    recover = 0;
    miss = 0;
    platforms = floors(age);
    touches = false;
  }
  function reset(start = false) {
    phase = start ? "play" : "ready";
    age = 0;
    clock = 0;
    post = { x: level.start[0], y: level.start[1], tag: level.surfaces[0].tag };
    lives = t.lives;
    letters = [false, false, false];
    lights = [false, false, false];
    respawn();
    if (start) emit("go", rider);
  }
  function pause() {
    if (phase === "play") {
      phase = "pause";
      rider.buffer = 0;
    } else if (phase === "pause") phase = "play";
    else return;
    emit(phase, rider);
  }
  function pickup(list, bits, name) {
    list.forEach(([x, y], i) => {
      if (
        !bits[i] &&
        Math.abs(rider.x - x) <= t.halfWidth + 13 &&
        rider.y >= y - 13 &&
        rider.y - t.bodyHeight <= y + 13
      ) {
        bits[i] = true;
        emit(name, { x, y, index: i });
      }
    });
  }
  function leap() {
    rider.on = null;
    rider.vy = -t.leap;
    rider.grace = rider.buffer = 0;
    emit("leap", rider);
  }
  function advance(input = {}) {
    if (phase !== "play") return;
    clock++;
    if (recover) {
      if (--recover === 0) {
        respawn();
        emit("resume", rider);
      }
      return;
    }
    if (miss > 0) miss--;
    age++;
    const p = rider,
      ox = p.x,
      oy = p.y,
      oldFloor = p.on;
    let carryX = 0,
      carryY = 0;
    for (let i = 0; i < platforms.length; i++) {
      let a = platforms[i],
        base = level.surfaces[i];
      a.py = a.y;
      const old = a.x;
      a.x = base.x + (base.dx || 0) * offset(base, age);
      a.y = base.y + (base.dy || 0) * offset(base, age);
      if (a.life !== null) {
        a.life++;
        if (a.life === t.breakDelay) {
          a.gone = true;
          emit("break", { x: a.x + a.w / 2, y: a.y });
        }
        if (a.life >= t.breakDelay + t.returnDelay) {
          a.gone = false;
          a.life = null;
        }
      }
      if (a.tag === p.on) {
        if (a.gone) {
          p.on = null;
          p.grace = 0;
        } else {
          carryX = a.x - old;
          carryY = a.y - a.py;
        }
      }
    }
    if (input.jump && !touches) p.buffer = t.buffer;
    touches = !!input.jump;
    const move = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (move) p.look = move;
    p.vx = approach(p.vx, move * t.speed, (move ? t.thrust : t.brake) * dt);
    if (p.on) p.grace = t.grace;
    if (p.buffer > 0 && p.grace > 0) leap();
    if (!input.jump && p.vy < -t.release) p.vy = -t.release;
    p.x = Math.max(t.halfWidth, Math.min(level.world[0] - t.halfWidth, ox + p.vx * dt + carryX));
    if (p.x === t.halfWidth || p.x === level.world[0] - t.halfWidth) p.vx = 0;
    if (p.on) {
      const s = platforms.find((a) => a.tag === p.on);
      if (p.x + t.halfWidth <= s.x || p.x - t.halfWidth >= s.x + s.w) p.on = null;
      else p.y = oy + carryY;
    }
    if (!p.on) {
      p.vy += t.gravity * dt;
      p.y = oy + p.vy * dt;
      let best = null,
        alpha = 2;
      for (const a of platforms) {
        if (
          a.tag === oldFloor ||
          a.gone ||
          oy > a.py + 0.001 ||
          p.y < a.y ||
          p.y - oy <= a.y - a.py
        )
          continue;
        // Sweep against the moving top edge. Keep only the first crossing.
        const f = Math.max(0, (a.py - oy) / (p.y - oy - (a.y - a.py)));
        const xx = ox + (p.x - ox) * f;
        const base = level.surfaces[platforms.indexOf(a)];
        const ax = base.x + (base.dx || 0) * (offset(a, age - 1) * (1 - f) + offset(a, age) * f);
        if (f > alpha || xx + t.halfWidth <= ax || xx - t.halfWidth >= ax + a.w) continue;
        alpha = f;
        best = a;
      }
      if (best) {
        p.y = best.y;
        p.vy = 0;
        p.on = best.tag;
        p.grace = t.grace;
        emit("land", p);
        if (best.style === "glass" && best.life === null) {
          best.life = 0;
          emit("crack", p);
        }
        if (best.save && post.tag !== best.tag) {
          post = { x: best.save, y: p.y, tag: p.on };
          emit("save", post);
        }
        if (p.buffer > 0) leap();
      }
    }
    if (!p.on && p.grace > 0) p.grace--;
    if (p.buffer > 0) p.buffer--;
    if (p.y > level.world[1] + 38) {
      lives--;
      recover = 72;
      emit("fall", { x: p.x, y: 510 });
      if (!lives) {
        phase = "lost";
        recover = 0;
        emit("lost", p);
      }
      return;
    }
    pickup(level.letters, letters, "letter");
    pickup(level.fireflies, lights, "light");
    if (p.on === "tower" && Math.abs(p.x - level.dock[0]) <= 36) {
      if (letters.every(Boolean)) {
        phase = "won";
        emit("won", p);
      } else if (!miss) {
        miss = 220;
        emit("missing", p);
      }
    }
  }
  function snapshot() {
    return {
      phase,
      age,
      clock,
      lives,
      recover,
      miss,
      rider: { ...rider },
      post: { ...post },
      letters: [...letters],
      lights: [...lights],
      platforms: platforms.map((a) => ({ ...a })),
    };
  }
  reset();
  return { advance, reset, pause, snapshot };
}
if (typeof module !== "undefined") module.exports = makeCrossing;
