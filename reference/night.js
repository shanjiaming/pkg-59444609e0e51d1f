"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const render = makeHarbour($("view"), route);
  const audio = makeEffects();
  const keys = new Set(),
    fingers = new Map();
  let flags = [],
    fx = [],
    elapsed = 0,
    camera = 0,
    active = -1,
    before = 0,
    acc = 0,
    toastEnd = 0,
    lowMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const game = makeCrossing(route, (type, p) => {
    audio.event(type);
    if (type === "resume" || type === "go") {
      camera = Math.max(0, Math.min(route.world[0] - 960, p.x - 326));
      fx.length = 0;
    }
    const colors = {
      land: "#bfefdc",
      crack: "#ff7970",
      break: "#ffb571",
      letter: "#ffcd5a",
      light: "#fbf894",
      save: "#acf6ea",
      won: "#fff0a0",
      fall: "#89c5f0",
    };
    if (colors[type] && !lowMotion)
      for (let i = 0; i < (type === "land" ? 5 : type === "won" ? 32 : 12); i++) {
        fx.push({
          x: p.x,
          y: p.y,
          dx: Math.sin(i * 3.92) * 65,
          dy: -18 - ((i * 27) % 93),
          time: elapsed,
          color: colors[type],
          size: 1.3 + (i % 4),
          age: type === "land" ? 0.18 : 0.68,
        });
      }
    const text = { letter: "信件入袋", light: "夜萤 +1", save: "已存档", crack: "裂板快断了" };
    if (text[type])
      fx.push({
        text: text[type],
        x: p.x,
        y: p.y - (type === "letter" || type === "light" ? 42 : 65),
        time: elapsed,
        age: 0.75,
      });
    if (type === "fall") {
      $("toast").textContent = "掉进海里 · 返回最近的旗台";
      toastEnd = elapsed + 0.75;
    }
  });
  const progress = $("progress");
  route.letters.forEach(
    ([x], i) => (progress.children[i].style.left = (x / route.world[0]) * 100 + "%"),
  );
  route.surfaces
    .filter((p) => p.save)
    .forEach(
      (p, i) => (progress.children[3 + i].style.left = (p.save / route.world[0]) * 100 + "%"),
    );
  const inputs = {
    ArrowLeft: "left",
    KeyA: "left",
    ArrowRight: "right",
    KeyD: "right",
    ArrowUp: "jump",
    KeyW: "jump",
    Space: "jump",
  };
  const pressed = (k) =>
    [...keys].some((v) => inputs[v] === k) || [...fingers.values()].includes(k);
  const clear = () => {
    keys.clear();
    fingers.clear();
    flags = [];
    document.querySelectorAll(".down").forEach((x) => x.classList.remove("down"));
  };
  function format(n) {
    const s = Math.floor(n / 12);
    return (
      [Math.floor(s / 600), Math.floor(s / 10) % 60]
        .map((v) => String(v).padStart(2, "0"))
        .join(":") +
      "." +
      (s % 10)
    );
  }
  function update(s) {
    if (!audio.on()) {
      $("sound").setAttribute("aria-pressed", "false");
      $("sound").querySelector("span").textContent = "声音关";
    }
    const count = s.lights.filter(Boolean).length;
    if (active !== s.phase) {
      active = s.phase;
      const run = active === "play";
      $("hud").hidden = $("progress").hidden = !run;
      $("card").hidden = run;
      $("pause").disabled = !["play", "pause"].includes(active);
      $("pause").querySelector("span").textContent = active === "pause" ? "继续" : "暂停";
      $("pause").setAttribute("aria-label", active === "pause" ? "继续" : "暂停");
      $("pause")
        .querySelector("path")
        .setAttribute("d", active === "pause" ? "M7 5L18 12L7 19Z" : "M8 6V18M16 6V18");
      $("toast").hidden = !run;
      if (!run) {
        const a =
          active === "ready"
            ? ["01　/　晚班航线", "雾港夜邮", "越过海湾，收齐 3 封信，送到东岸灯塔。", "出发"]
            : active === "won"
              ? [
                  "邮戳已盖　/　" +
                    (count === 3 ? (s.lives === 3 ? "一等星邮" : "满萤之旅") : "夜航达成"),
                  "顺利送达",
                  "3 封信 · " + count + " 只夜萤 · 余心 " + s.lives + " · " + format(s.clock),
                  "再跑一趟",
                ]
              : active === "lost"
                ? [
                    "本班结束　/　落水三次",
                    "航线中断",
                    "收回 " + s.letters.filter(Boolean).length + " 封信。试着在板边按住跳跃。",
                    "重新出发",
                  ]
                : [
                    "暂停中　/　" + format(s.clock),
                    "海上稍息",
                    "信件 " +
                      s.letters.filter(Boolean).length +
                      " / 3　·　夜萤 " +
                      count +
                      " / 3　·　余心 " +
                      s.lives,
                    "继续",
                  ];
        $("over").textContent = a[0];
        $("headline").textContent = a[1];
        $("msg").textContent = a[2];
        $("start").firstChild.nodeValue = a[3] + " ";
        clear();
      }
    }
    const show = (k, v) => {
      if ($(k).textContent !== v) $(k).textContent = v;
    };
    show("timer", format(s.clock));
    show("life", "♥ ".repeat(s.lives).trim());
    show("mail", s.letters.filter(Boolean).length + "/3");
    show("bugs", count + "/3");
    s.letters.forEach(
      (b, i) => (progress.children[i].style.background = b ? "#ffd479" : "#1d2840"),
    );
    progress.lastElementChild.style.left = (s.rider.x / route.world[0]) * 100 + "%";
    if (elapsed >= toastEnd) show("toast", "");
  }
  function act(kind) {
    if (kind !== "pause" || active === "pause") audio.unlock();
    clear();
    acc = 0;
    before = 0;
    if (kind === "pause") game.pause();
    else {
      elapsed = 0;
      toastEnd = 0;
      game.reset(true);
    }
    update(game.snapshot());
  }
  function begin() {
    act(active === "pause" ? "pause" : "restart");
  }
  function bind(id, fn) {
    $(id).onclick = (e) => {
      fn();
      e.currentTarget.blur();
    };
  }
  bind("start", begin);
  bind("pause", () => act("pause"));
  bind("redo", () => act("restart"));
  bind("sound", () => {
    audio.toggle(game.snapshot());
    $("sound").setAttribute("aria-pressed", String(audio.on()));
    $("sound").querySelector("span").textContent = audio.on() ? "声音开" : "声音关";
  });
  window.addEventListener("keydown", (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.code;
    if ((k === "Space" || k === "Enter") && document.activeElement?.tagName === "BUTTON") return;
    if (!["KeyP", "KeyR", "Escape", "Enter"].includes(k) && !inputs[k]) return;
    e.preventDefault();
    if (e.repeat) return;
    if (k === "KeyR") {
      act("restart");
      return;
    }
    if (k === "KeyP" || k === "Escape") {
      if (active === "play" || active === "pause") act("pause");
      return;
    }
    if (active !== "play") {
      if (k === "Space" || k === "Enter") begin();
      return;
    }
    if (inputs[k] === "jump" && !pressed("jump")) flags.push("jump");
    keys.add(k);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.code));
  function blur() {
    if (active === "play") act("pause");
    else clear();
  }
  window.addEventListener("blur", blur);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) blur();
  });
  document.querySelectorAll("[data-key]").forEach((b) => {
    b.addEventListener("pointerdown", (e) => {
      e.preventDefault();
      if (active !== "play") return;
      b.setPointerCapture(e.pointerId);
      if (b.dataset.key === "jump" && !pressed("jump")) flags.push("jump");
      fingers.set(e.pointerId, b.dataset.key);
      b.classList.add("down");
    });
    const release = (e) => {
      fingers.delete(e.pointerId);
      if (!pressed(b.dataset.key)) b.classList.remove("down");
    };
    for (let name of ["pointerup", "lostpointercapture", "pointercancel"])
      b.addEventListener(name, release);
  });
  function paint(ms) {
    const d = before ? Math.min(0.1, (ms - before) / 1000) : 0;
    before = ms;
    if (active === "play") {
      acc += d * route.physics.tickHz;
      while (acc + 1e-9 >= 1 && active === "play") {
        elapsed += 1 / route.physics.tickHz;
        game.advance({
          left: pressed("left"),
          right: pressed("right"),
          jump: pressed("jump") || flags.length > 0,
        });
        flags = [];
        acc -= 1;
        const p = game.snapshot().rider;
        camera = Math.max(
          0,
          Math.min(route.world[0] - 960, Math.min(p.x - 265, Math.max(p.x - 415, camera))),
        );
      }
    } else if (active === "ready" && !lowMotion) elapsed += d;
    let s = game.snapshot();
    fx = fx.filter((a) => a.time + a.age > elapsed);
    render(s, elapsed, camera, fx);
    update(s);
    requestAnimationFrame(paint);
  }
  update(game.snapshot());
  Object.defineProperty(window, "readHarbour", {
    value: () => ({ ...game.snapshot(), camera, sound: audio.on() }),
  });
  requestAnimationFrame(paint);
})();
