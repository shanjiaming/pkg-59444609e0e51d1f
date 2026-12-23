"use strict";
function makeHarbour(canvas, level) {
  const W = 960,
    H = 540,
    pi = Math.PI,
    tau = pi * 2;
  const screen = canvas.getContext("2d", { alpha: false });
  let c = screen;
  const ink = "#0c213c",
    ice = "#89e1da",
    foam = "#d9f9ed",
    amber = "#ffcf69",
    hot = "#ff715d",
    white = "#fff2d7";
  function at(x, y, draw, scale = 1, r = 0) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.rotate(r);
    draw();
    c.restore();
  }
  function rect(x, y, w, h, color, rad = 0) {
    c.fillStyle = color;
    if (!rad) {
      c.fillRect(x, y, w, h);
      return;
    }
    c.beginPath();
    c.roundRect(x, y, w, h, rad);
    c.fill();
  }
  function oval(x, y, a, b, color, angle = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, a, b, angle, 0, tau);
    c.fill();
  }
  function path(points, color, width = 0) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    if (width) {
      c.lineWidth = width;
      c.lineJoin = "round";
      c.lineCap = "round";
      c.strokeStyle = color;
      c.stroke();
    } else {
      c.closePath();
      c.fillStyle = color;
      c.fill();
    }
  }
  function glow(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color + "bb");
    g.addColorStop(0.46, color + "38");
    g.addColorStop(1, color + "00");
    rect(x - r, y - r, 2 * r, 2 * r, g);
  }
  function vertical(y, h, colors) {
    let g = c.createLinearGradient(0, y, 0, y + h);
    colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
    return g;
  }
  function rng(seed) {
    let a = 1 + seed;
    return () => (a = (Math.imul(1664525, a) + 1013904223) >>> 0) / 4294967296;
  }
  function star(x, y, r, color) {
    path(
      [
        x,
        y - r * 1.6,
        x + 0.22 * r,
        y - 0.28 * r,
        x + r,
        y,
        x + 0.22 * r,
        y + 0.28 * r,
        x,
        y + r * 1.6,
        x - 0.22 * r,
        y + 0.28 * r,
        x - r,
        y,
        x - 0.22 * r,
        y - 0.28 * r,
      ],
      color,
    );
  }
  function makeLayer(w, h, fn) {
    const a = document.createElement("canvas");
    a.width = w * 1.5;
    a.height = h * 1.5;
    c = a.getContext("2d");
    c.scale(1.5, 1.5);
    fn();
    c = screen;
    return a;
  }
  function blit(b, x, y = 0) {
    c.drawImage(b, x, y, b.width / 1.5, b.height / 1.5);
  }
  function label(str, x, y, size = 15, col = white, weight = 700, align = "center") {
    c.fillStyle = col;
    c.font = weight + " " + size + "px system-ui, sans-serif";
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(str, x, y);
  }
  function beacon(x, y, scale = 1, muted = false) {
    at(
      x,
      y,
      () => {
        const pale = muted ? "#87718f" : white,
          rust = muted ? "#614c74" : "#d45345",
          edge = muted ? "#494774" : ink;
        path([-29, 0, -16, -117, 16, -117, 29, 0], edge);
        path([-24, -2, -12, -113, 12, -113, 24, -2], pale);
        path([-21, -34, -18, -55, 16, -70, 18, -49], rust);
        path([-16, -81, -14, -99, 12, -109, 14, -90], rust);
        path([5, -113, 13, -113, 25, -2, 12, -2], muted ? "#63577e" : "#b44f5250");
        rect(-25, -127, 50, 11, edge, 3);
        rect(-21, -150, 42, 24, edge, 3);
        rect(-16, -145, 32, 15, amber, 1);
        path([-25, -150, 0, -168, 25, -150], rust);
        path([0, -164, 0, -178], edge, 3);
        rect(-8, -80, 8, 12, edge, 3);
        rect(-1, -46, 8, 12, edge, 3);
        rect(-9, -25, 18, 25, edge, [9, 9, 0, 0]);
        if (!muted) {
          rect(-5, -20, 10, 17, "#a25041", 4);
          rect(-2, -16, 4, 6, amber);
        }
        for (let i = -10; i <= 10; i += 10) rect(i, -146, 2, 17, edge);
        glow(0, -137, 42, amber);
        oval(0, -138, 5, 5, white);
      },
      scale,
    );
  }
  const sky = makeLayer(1120, 540, () => {
    const random = rng(73);
    rect(
      0,
      0,
      1120,
      427,
      vertical(0, 414, ["#112347", "#354576", "#925d87", "#f09a83", "#ffd18e"]),
    );
    for (let i = 0; i < 158; i++) {
      const x = random() * 1120,
        y = random() * 243;
      if (i % 11 === 0) star(x, y, 1 + random() * 2, "#ffeed2");
      else oval(x, y, random() + 0.2, 0.8, "#e9f9ff90");
    }
    glow(730, 126, 180, "#f6a264");
    oval(730, 126, 53, 53, "#ffdf9c");
    oval(713, 111, 15, 7, "#fff2c75c", -0.38);
    oval(745, 149, 11, 10, "#ffe8a2");
    oval(730, 152, 3, 4, "#ffe8a2");
    for (let j = 0; j < 26; j++) {
      const x = -50 + random() * 1150,
        y = 80 + random() * 260,
        r = 8 + random() * 24;
      const color = j % 2 ? "#f5ab9c37" : "#442d693a";
      c.beginPath();
      c.moveTo(x - r * 3, y);
      c.bezierCurveTo(
        x - r * 1.1,
        y - r * 0.6,
        x - r * 1.4,
        y - r * 1.6,
        x + r * 0.6,
        y - r * 0.68,
      );
      c.bezierCurveTo(x + r * 2, y - r * 1.2, x + r * 2.3, y - r * 0.2, x + r * 4, y);
      c.fillStyle = color;
      c.fill();
      rect(x - r * 2.4, y + 4, r * 2, 0.9, "#ffc79270");
    }
    rect(
      0,
      408,
      1120,
      132,
      vertical(408, 130, ["#f9a58c", "#766492", "#365777", "#163b59", "#102840"]),
    );
    for (let i = 0; i < 390; i++) {
      let x = random() * 1120,
        y = random() * 129 + 411;
      rect(x, y, random() * 28 + 2, random() + 0.35, i % 3 ? "#edbaa44a" : "#0b4a6077", 1);
    }
  });
  const ridge = makeLayer(1440, 440, () => {
    const random = rng(912);
    for (let band = 0; band < 2; band++) {
      let pts = [0, 408];
      for (let i = 0; i <= 1500; i += 22) {
        const y = 366 - 42 * Math.sin(i * 0.014 + band * 1.5) - random() * 30 - 57 * (1 - band);
        pts.push(i, y);
      }
      path(pts.concat(1500, 410), band ? "#665782" : "#b47788");
    }
    for (let i = 0; i < 85; i++) {
      let x = random() * 1470,
        y = 374 + random() * 29,
        w = 9 + random() * 22;
      rect(x, y, w, 409 - y, "#534c74");
      path([x - 1, y, x + w * 0.45, y - w * 0.4, x + w + 1, y], "#534c74");
      for (let j = 1; j < w - 2; j += 6) if (random() > 0.5) rect(x + j, y + 5, 2, 3, "#ecae81");
    }
    beacon(564, 356, 0.68, true);
    beacon(1197, 360, 0.75, true);
    path([565, 263, 783, 218, 771, 252, 564, 265], "#ffe49938");
  });
  const front = makeLayer(1820, 490, () => {
    const rand = rng(10);
    for (let x = -50; x < 1910; x += 32 + rand() * 40) {
      let y = 340 + 72 * Math.sin((x + 360) * 0.014) + rand() * 39,
        w = 22 + rand() * 43;
      path(
        [x - w, y + 42, x, y - 40, x + w, y + 10, x + w * 1.5, 436, x - w * 1.6, 436],
        "#2e4165",
      );
      for (let j = 0; j < 5; j++) {
        const u = x - 39 + rand() * 60,
          v = y + 14 + rand() * 40,
          r = 5 + rand() * 9;
        rect(u, v - 41, 3, 53, "#2a405d");
        for (let k = 0; k < 3; k++)
          path(
            [
              u - r * (k + 1) * 0.5,
              v - 20 + 12 * k,
              u,
              v - r * 4 - 18 + 15 * k,
              u + r * (k + 1) * 0.55,
              v - 20 + 12 * k,
            ],
            "#2a405d",
          );
      }
      if (rand() < 0.38) {
        rect(x - 18, y - 38, 53, 66, "#233859");
        path([x - 26, y - 38, x - 1, y - 65, x + 40, y - 38], "#1f3156");
        for (let k = 0; k < 4; k++)
          for (let l = 0; l < 3; l++)
            if (rand() > 0.43) rect(x - 13 + k * 12, y - 32 + l * 16, 6, 8, "#dfa271", 1);
      }
    }
  });
  function background(camera, time) {
    blit(sky, -camera * 0.054);
    for (let i = 0; i < 12; i++)
      star(
        30 + ((i * 193) % 882),
        23 + ((i * 33) % 156),
        1.45 + Math.sin(time * 2.2 + i * 11) * 0.88,
        "#fff5d5",
      );
    blit(ridge, -camera * 0.19);
    for (let i = 0; i < 28; i++) {
      rect(
        730 - camera * 0.054 + Math.cos(i * 9) * 60 + Math.sin(time * 2 + i * 2) * 14,
        411 + i * 3,
        10 + Math.cos(i) * 9,
        1.25,
        "#ffe9ba9c",
        1,
      );
    }
    for (let i = 0; i < 3; i++) {
      const x = ((((time * 24 + i * 28 + 400 - camera * 0.11) % 1250) + 1250) % 1250) - 130,
        y = 166 + Math.sin(time * 0.73 + i * 7) * 13 + i * 12;
      let a = Math.sin(time * 4 + i * 0.46) * 4;
      path([x - 8, y - a, x - 3, y - 1, x, y + 2, x + 3, y - 1, x + 8, y - a], "#30335f", 1.7);
    }
    blit(front, -camera * 0.34);
    rect(0, 435, 960, 90, vertical(435, 90, ["#203e5c", "#2b5873", "#103047"]));
    for (let i = 0; i < 74; i++) {
      const x =
        ((i * 413.7 + 100 * Math.sin(i) + 1160 - camera * 0.31 + Math.sin(time + i * 7) * 15) %
          1110) -
        46;
      rect(
        x,
        440 + ((i * 33.17) % 93),
        7 + ((i * 39) % 47),
        0.6 + (i % 2),
        i % 3 ? "#cebbe845" : "#6ebac989",
        1,
      );
    }
  }

  function lantern(x, y) {
    rect(x - 2, y - 59, 4, 59, "#191f39");
    path([x, y - 50, x, y - 59, x + 6, y - 64, x + 18, y - 64, x + 20, y - 55], ink, 3);
    rect(x + 13, y - 55, 14, 22, ink, 5);
    rect(x + 15, y - 50, 10, 12, amber, 3);
    glow(x + 20, y - 44, 30, "#ffb243");
  }
  function island(p, t, state) {
    let { x, y, w, style, tag, gone, life } = p;
    if (style === "ferry") {
      const mid = x + w / 2,
        reference = level.surfaces.find((a) => a.tag === tag);
      for (let i = -1; i <= 1; i += 0.25)
        oval(
          reference.x + w / 2 + (p.dx || 0) * i,
          reference.y + (p.dy || 0) * i + 42,
          2.8,
          2.8,
          foam,
        );
      for (const side of [-1, 1]) {
        let m = mid + side * w * 0.28;
        rect(m - 9, y + 17, 18, 13, ink, 4);
        rect(m - 5, y + 20, 10, 9, ice, 3);
        glow(m, y + 30, 24, ice);
        oval(m, y + 35, 3 + Math.abs(Math.sin(t * 16)) * 16, 1.7, foam);
      }
      rect(x, y, w, 25, ink, 9);
      rect(x + 2, y + 2, w - 4, 16, "#2d7784", 6);
      rect(x + 2, y + 2, w - 4, 4, ice, 4);
      at(
        mid,
        y + 12,
        () => {
          path([-16, 0, 16, 0, -16, 0, -10, -4, -16, 0, -10, 4], foam, 2);
          path([10, -4, 16, 0, 10, 4], foam, 2);
        },
        1,
        p.dy ? pi / 2 : 0,
      );
      for (let j = 10; j < w / 2 - 27; j += 11) {
        rect(x + j, y + 10, 4, 4, ice);
        rect(x + w - j - 5, y + 10, 4, 4, ice);
      }
      return;
    }
    if (style === "glass") {
      if (gone) {
        c.save();
        c.setLineDash([6, 7]);
        path([x, y, x + w, y], "#ffb693b8", 2);
        c.restore();
        rect(
          x + w / 2 - 16,
          y + 8,
          32 * (1 - (life - level.physics.breakDelay) / level.physics.returnDelay),
          3,
          amber,
        );
        return;
      }
      let q = (life || 0) / level.physics.breakDelay;
      at(x + Math.sin(t * 52) * 3 * q, y, () => {
        rect(0, 0, w, 19, ink, 5);
        rect(2, 1, w - 4, 14, q > 0.72 ? "#ff6352" : "#e67457", 4);
        for (let u = 11; u < w - 13; u += 22) {
          path([u + 6, 1, u + 1, 8, u + 4, 11, u - 1, 16], ink, 2.5);
        }
        rect(0, 0, w * (1 - q), 3, "#ffe59f", 2);
        for (let u = 4; u < w - 5; u += 19) path([u, 19, u + 7, 27, u + 14, 19], hot);
      });
      return;
    }
    let rand = rng(x);
    if (style === "rock") {
      rect(x + 7, y + 9, w - 14, 565 - y, vertical(y, 514 - y, ["#253d56", "#152b45", "#0d1d34"]));
      for (let j = x + 9; j < x + w - 15; j += 18) {
        let h = 23 + rand() * 82;
        path(
          [j, y + 6, j + 15, y + 6, j + 11, y + h, j + 6, y + h + 12, j, y + h],
          j % 2 ? "#30485e" : "#20374f",
        );
        rect(j + 1, y + 12, 2, h * 0.44, "#46627e");
        for (let k = 0; k < 4; k++)
          rect(
            j + rand() * 10,
            y + 14 + rand() * (526 - y),
            rand() * 6 + 1,
            rand() * 9 + 4,
            "#0a1e3459",
            1,
          );
      }
      for (let j = x + 5; j < x + w - 18; j += 13) {
        const h = rand() * 10;
        oval(j, y - 2, 4, h, "#124559", -0.5);
        oval(j + 4, y - 3, 2, h * 1.3, "#266374", 0.5);
        if (h > 7) oval(j + 8, y - 8, 2, 2, amber);
      }
      if (tag === "tower") {
        beacon(level.dock[0], y, 1);
        path(
          [
            level.dock[0] + 2,
            y - 137,
            level.dock[0] - 320,
            y - 109 + Math.sin(t) * 6,
            level.dock[0] - 330,
            y - 174,
            level.dock[0],
            y - 139,
          ],
          "#ffedac46",
        );
      }
      if (tag === "quay") {
        lantern(x + 31, y);
        sign(x + 183, y, "→", 27);
      }
      if (p.save) {
        let active = state.post.tag === tag;
        const u = p.save - 28;
        rect(u - 3, y - 87, 6, 91, ink, 2);
        path(
          [
            u,
            y - 83,
            u + 52,
            y - 79 + Math.sin(t * 3.5) * 4,
            u + 40,
            y - 65,
            u + 51,
            y - 50 + Math.cos(t * 3.5) * 5,
            u,
            y - 53,
          ],
          active ? ice : "#df705e",
        );
        oval(u, y - 86, 5, 5, amber);
        label(active ? "✓" : tag.slice(-1), u + 20, y - 67, 19, ink);
        lantern(x + w - 34, y);
      }
      rect(x, y, w, 15, ink, 3);
      rect(x, y, w, 8, "#278a83", 3);
      rect(x + 1, y, w - 2, 3, "#98e8cb", 3);
      for (let j = x + 5; j < x + w - 12; j += 11)
        rect(j, y + 4, 5 + rand() * 5, 3 + rand() * 8, "#278a83", 2);
    } else {
      for (const q of [x + 14, x + w - 18]) {
        rect(q - 5, y - 9, 11, 37, ink, 2);
        rect(q - 4, y + 5, 8, 26, "#663f43", 2);
        rect(q - 7, y + 20, 15, 5, "#be815b", 2);
      }
      path([x + 15, y + 21, x + w / 2, y + 34, x + w - 16, y + 21], "#573745", 3);
      for (let q = 0; q < 5; q++) {
        const u = x + 20 + ((w - 40) * q) / 4,
          v = y + 25 + 10 * (1 - Math.abs(q - 2) / 2);
        oval(u, v, 3, 4, amber);
        glow(u, v, 12, amber);
      }
      rect(x, y, w, 15, ink, 3);
      for (let j = 1; j < w - 1; j += 23) {
        rect(x + j, y, Math.min(22, w - j - 1), 11, "#b0694e", 2);
        rect(x + j, y, Math.min(22, w - j - 1), 3, "#ffda8b", 1);
      }
    }
  }
  function sign(x, y, txt, sz) {
    rect(x - 3, y - 51, 6, 51, ink);
    rect(x - 22, y - 49, 44, 28, ink, 4);
    rect(x - 20, y - 47, 40, 24, "#785053", 4);
    label(txt, x, y - 37, sz, white);
  }
  function letter(x, y, open = false) {
    at(
      x,
      y,
      () => {
        rect(-17, -12, 34, 25, ink, 4);
        rect(-15, -10, 30, 21, white, 3);
        path([-14, 8, 0, -2, 14, 8], "#dc945d", 1.8);
        path([-14, -8, 0, 3, 14, -8], "#bc634e", 2);
        oval(0, 2, 4, 4, hot);
      },
      1,
      open ? -0.12 : 0,
    );
  }
  function firefly(x, y, t) {
    glow(x, y, 31, "#ffd859");
    at(
      x,
      y,
      () => {
        let a = 0.5 + 0.34 * Math.cos(t * 12);
        oval(-6, -5, 5, 10, "#fff1ac", -a);
        oval(6, -5, 5, 10, "#fff1ac", a);
        oval(0, 2, 6, 9, "#65523e");
        oval(0, 6, 5, 5, "#fff372");
        rect(-4, -2, 8, 3, amber, 1);
        star(10, 6, 3, white);
      },
      1,
      Math.sin(t * 3) * 0.14,
    );
  }
  function courier(p, t) {
    const speed = Math.abs(p.vx) / level.physics.speed;
    const foot = p.on ? Math.sin(t * 20) * 5.1 * speed : 3.7;
    if (p.on) oval(p.x, p.y, 19, 4, "#081a3ebb");
    at(p.x, p.y, () => {
      c.scale(p.look, 1);
      for (const dir of [-1, 1]) {
        const knee = dir * foot;
        path([dir * 5, -12, dir * 6 + knee, -3 - Math.max(0, knee * 0.74)], ink, 6);
        rect(dir * 6 + knee - 4, -6 - Math.max(0, knee * 0.74), 11, 6, ink, 2);
      }
      at(0, -Math.abs(foot) * 0.5 - Math.sin(t * 3) * 0.85, () => {
        let q = Math.sin(t * 11) * 3;
        path(
          [
            -4,
            -27,
            -26 - speed * 5,
            -25 + q,
            -32 - speed * 5,
            -18 + q,
            -25,
            -19 + q,
            -18,
            -16 + q,
            -5,
            -20,
          ],
          hot,
        );
        path([-10, -29, 7, -29, 15, -9, 1, -6, -16, -9], ink);
        path([-8, -27, 6, -27, 12, -10, 2, -9, -13, -11], amber);
        rect(-18, -25, 12, 14, "#592941", 3);
        rect(-16, -24, 10, 10, "#ae543d", 3);
        rect(-15, -21, 7, 3, white, 1);
        oval(6 + foot, -15, 5, 5, ink);
        oval(6 + foot, -15, 3.5, 3.5, "#f59a4b");
        oval(0, -35, 17.3, 16.6, ink);
        oval(0, -35, 15.4, 14.4, "#ffb535");
        oval(-3, -40, 10, 6, "#ffcf4d");
        oval(5, -34, 12.2, 10.8, "#1a2941");
        rect(1, -37, 3.3, 6.3, white, 2);
        rect(11, -37, 3.3, 6.3, white, 2);
        rect(-3, -31, 5, 2, "#f18a6d", 1);
        rect(-6, -46, 25, 4, "#ffdb71", 2);
        rect(-10, -26, 23, 5, hot, 3);
        path([-9, -47, -11, -54, -5, -51, -1, -54, 0, -47], "#ffe485");
      });
    });
  }
  function render(s, t, cam, fx) {
    screen.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    background(cam, t);
    at(-cam, 0, () => {
      for (const p of s.platforms)
        if (p.x + p.w >= cam - 20 && p.x <= cam + W + 10) island(p, t, s);
      level.letters.forEach(([x, y], i) => {
        if (!s.letters[i]) {
          let v = y + Math.sin(t * 3 + i) * 3;
          glow(x, v, 44, "#ffcd56");
          letter(x, v, true);
          star(x + 22, v - 15, 3, white);
        }
      });
      level.fireflies.forEach(([x, y], i) => {
        if (!s.lights[i]) firefly(x, y + Math.cos(t * 3 + i) * 4, t);
      });
      if (!s.recover && s.phase !== "lost") courier(s.rider, t);
      fx.forEach((a) => {
        let dt = t - a.time;
        if (dt < 0 || dt > a.age) return;
        c.save();
        c.globalAlpha = 1 - dt / a.age;
        if (a.text) {
          label(a.text, a.x, a.y - dt * 35, 16, ink, 900);
          label(a.text, a.x, a.y - 1 - dt * 35, 15, white, 800);
        } else star(a.x + a.dx * dt, a.y + a.dy * dt + 135 * dt * dt, a.size, a.color);
        c.restore();
      });
    });
    for (let j = 0; j < 2; j++) {
      const pts = [0, 550];
      for (let x = -10; x <= 970; x += 5)
        pts.push(
          x,
          506 + 16 * j + Math.cos(x * 0.04 + t * 2 - j * 5) * 5 + Math.sin(x * 0.027 - t * 3) * 3,
        );
      path(pts.concat(970, 550), j ? "#08283f" : "#195572");
      path(pts.slice(2), j ? "#27607b" : "#89d6ce", 2);
    }
    if (s.miss > 0) {
      const target = level.letters[s.letters.indexOf(false)][0] < s.rider.x ? "←" : "→";
      rect(287, 74, 386, 46, "#0c213ce0", 12);
      label(target + "  请带齐三封信，再到塔门交件", 480, 97, 19, white);
    }
  }
  return render;
}
