"use strict";
// Playwright keyboard events. The inspection clock advances animation callbacks during
// the winning pass to avoid missed inputs when recording under load. --live uses wall time.
const assert = require("node:assert/strict");
const { chromium, webkit } = require("playwright");
const { pathToFileURL } = require("node:url"),
  path = require("node:path"),
  pilot = require("./pilot.cjs");
const safari = process.env.TEST_BROWSER === "webkit";
(async () => {
  const browser = await (safari ? webkit : chromium).launch({
    headless: true,
    executablePath: safari ? undefined : process.env.CHROME_BIN,
  });
  try {
    const ctx = await browser.newContext({
      viewport: { width: 1280, height: 870 },
      offline: true,
      locale: "zh-CN",
      hasTouch: true,
    });
    const page = await ctx.newPage();
    const issues = [];
    page.on("pageerror", (e) => issues.push(e.message));
    page.on("request", (r) => {
      if (/^https?:/.test(r.url())) issues.push("unexpected network");
    });
    page.on("requestfailed", (r) => issues.push(r.failure()?.errorText));
    const state = () => page.evaluate(() => window.readHarbour());
    const capture = async (label) => {
      if (process.argv.includes("--capture"))
        await page.screenshot({ path: path.join(__dirname, label + ".png") });
    };
    console.log(
      safari ? "WebKit" : "Chromium",
      browser.version(),
      "Playwright",
      require("playwright/package.json").version,
      "Node",
      process.version,
    );
    const live = process.argv.includes("--live");
    page.setDefaultTimeout(15000);
    if (!live)
      await page.addInitScript(() => {
        const native = requestAnimationFrame.bind(window);
        let stepping = false,
          carry = [],
          t = 0;
        function schedule(fn) {
          if (stepping) {
            carry.push(fn);
            return 0;
          }
          return native((time) => {
            if (stepping) carry.push(fn);
            else fn(time);
          });
        }
        window.requestAnimationFrame = schedule;
        window.takeClock = () => {
          stepping = true;
          t = performance.now();
        };
        window.advanceDisplay = () => {
          const queue = carry;
          carry = [];
          t += 1000 / 30;
          for (const fn of queue) fn(t);
          return window.readHarbour();
        };
        window.releaseClock = () => {
          stepping = false;
          const queue = carry;
          carry = [];
          for (const fn of queue) schedule(fn);
        };
      });
    await page.goto(pathToFileURL(path.resolve(__dirname, "../reference/index.html")).href);
    await page.waitForFunction(() => window.readHarbour?.().phase === "ready");
    await page.waitForTimeout(160);
    await capture("opening");
    await page.click("#start");
    await page.waitForFunction(() => readHarbour().clock > 12);
    await page.keyboard.press("p");
    const resting = await state();
    assert.equal(resting.phase, "pause");
    await page.waitForTimeout(240);
    assert.deepEqual(await state(), resting);
    await page.click("#start");
    await page.click("#sound");
    assert.equal((await state()).sound, false);
    await page.click("#sound");
    assert.equal((await state()).sound, true);
    await page.keyboard.press("r");
    await page.keyboard.down("ArrowRight");
    await page.waitForFunction(() => readHarbour().phase === "lost", {}, { timeout: 38000 });
    await page.keyboard.up("ArrowRight");
    assert.equal((await state()).lives, 0);
    if (!live) await page.evaluate(() => takeClock());
    console.log(
      live
        ? "Wall clock"
        : "Full collection at 30 controlled display callbacks per simulated second • other stages real time",
    );
    await page.click("#start");
    let driver = pilot("full"),
      prev = 0,
      s,
      start = Date.now(),
      maxGap = 0,
      last = 0,
      edges = 0;
    while ((s = await state()).phase === "play" && Date.now() - start < 88000) {
      const k = driver(s);
      maxGap = Math.max(maxGap, s.clock - last);
      last = s.clock;
      for (const [mask, key] of [
        [1, "ArrowRight"],
        [2, "Space"],
        [4, "ArrowLeft"],
      ]) {
        if ((k & mask) !== (prev & mask)) {
          await page.keyboard[k & mask ? "down" : "up"](key);
          edges++;
        }
      }
      prev = k;
      if (live) await page.waitForTimeout(16);
      else await page.evaluate(() => advanceDisplay());
    }
    await page.keyboard.up("ArrowRight");
    await page.keyboard.up("Space");
    console.log(
      "keyboard",
      s.phase,
      s.clock,
      "ticks • lives",
      s.lives,
      "mail",
      s.letters.filter(Boolean).length,
      "lights",
      s.lights.filter(Boolean).length,
      "• input events",
      edges,
      "longest sampling gap",
      maxGap,
      "ticks",
    );
    assert.equal(s.phase, "won");
    assert.equal(s.lives, 3);
    assert.ok(s.letters.every(Boolean));
    assert.ok(s.lights.every(Boolean));
    if (!live) await page.evaluate(() => releaseClock());
    await capture("delivery");
    await page.click("#start");
    await page.waitForFunction(() => readHarbour().phase === "play");
    assert.deepEqual((await state()).letters, [false, false, false]);
    await page.keyboard.press("p");
    for (const [width, height] of [
      [1280, 870],
      [768, 980],
      [390, 844],
      [320, 720],
      [844, 390],
    ]) {
      await page.setViewportSize({ width, height });
      const box = await page.locator("canvas").boundingBox();
      assert.ok(Math.abs(box.width / box.height - 16 / 9) < 0.01);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      if (width < 850) {
        for (const k of ["left", "right", "jump"]) {
          const r = await page.locator("[data-key=" + k + "]").boundingBox();
          assert.ok(r.width >= 44 && r.height >= 44 && r.y + r.height <= height + 1);
        }
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.tap("#start");
    await capture("touch");
    const btn = page.locator("[data-key=right]");
    let box = await btn.boundingBox();
    await page.mouse.move(box.x + 3, box.y + 4);
    await page.mouse.down();
    await page.waitForFunction(() => readHarbour().rider.x > 114);
    await page.mouse.move(10, 20);
    await page.mouse.up();
    await page.waitForFunction(() => readHarbour().rider.vx === 0);
    await page.tap("[data-key=jump]");
    await page.waitForFunction(() => readHarbour().rider.y < 410);
    await page.evaluate(() => window.dispatchEvent(new Event("blur")));
    assert.equal((await state()).phase, "pause");
    await page.setViewportSize({ width: 1280, height: 870 });
    await page.click("#redo");
    await page.keyboard.down("ArrowRight");
    await page.waitForFunction(() => readHarbour().rider.x > 175);
    await page.keyboard.down("Space");
    await page.waitForFunction(() => readHarbour().rider.x > 388);
    await page.keyboard.up("ArrowRight");
    await page.keyboard.up("Space");
    await page.waitForFunction(() => readHarbour().letters[0] === true);
    await capture("harbour");
    assert.deepEqual(issues, []);
    console.log(
      "PASS offline • pause/resume • sound toggle • loss • restart • completion • reset • pointer capture • touch • blur • five viewports • no page errors",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
