"use strict";
function pilot(variant = "full") {
  const gap = {
    quay: 28,
    tin: 32,
    pier: 32,
    east: 23,
    flag1: 29,
    tile: 26,
    loft: 22,
    basin: 24,
    flag2: 25,
    up: 19,
    chip: 28,
    rain: 22,
    ledge: 22,
  };
  const rev = {
    tower: 24,
    ledge: 18,
    rain: 24,
    chip: 26,
    up: 22,
    flag2: 22,
    basin: 22,
    loft: 25,
    tile: 26,
    flag1: 24,
    east: 21,
    pier: 26,
    tin: 22,
  };
  let left = false,
    met = false,
    stop = -1,
    press = -1,
    bonus = false,
    high = false;
  return (s) => {
    let p = s.rider,
      f = s.platforms.find((a) => a.tag === p.on),
      t = s.clock;
    if (variant === "bare" || variant === "recover") {
      if (p.on === "loft" && !s.letters[1] && p.x >= 1543) {
        press = t + 49;
        stop = t + 70;
      }
    }
    if (variant === "recover") {
      if (p.on === "flag1" && s.lives === 3) met = true;
      if (s.lives !== 3) met = false;
      if (met) return 1;
    }
    if (variant === "loss") return 1;
    if (variant === "turn" && s.miss && !met) {
      met = left = true;
    }
    if (p.on === "loft" && left && p.x <= 1580) {
      left = false;
      press = t + 51;
      stop = t + 70;
    }
    if (variant === "full") {
      if (!high && p.on === "loft" && p.x >= 1542) {
        high = true;
        press = t + 50;
        stop = t + 74;
      }
      if (!bonus && p.on === "chip") {
        bonus = true;
        press = t + 50;
        stop = t + 79;
      }
    }
    if (
      f &&
      t >= stop &&
      t >= press &&
      ((left && p.x - f.x <= rev[p.on]) || (!left && f.x + f.w - p.x <= gap[p.on]))
    )
      press = t + 50;
    if (
      f &&
      p.on === "loft" &&
      s.letters[1] &&
      press === t + 50 &&
      ["bare", "recover"].includes(variant)
    )
      press = t + 5;
    return (t < stop ? 0 : left ? 4 : 1) + (t < press ? 2 : 0);
  };
}
module.exports = pilot;
