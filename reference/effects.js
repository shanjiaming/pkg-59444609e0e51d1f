"use strict";
// Playback of four edited, non-musical Foley samples. No synthesized soundtrack.
function makeEffects() {
  let ac = null,
    bus = null,
    enabled = true;
  const buffers = new Map();
  let muted = false,
    blocked = false;
  function unlock() {
    if (!enabled || blocked) return;
    try {
      if (!ac) {
        ac = new AudioContext();
        bus = ac.createGain();
        bus.gain.value = 0.66;
        bus.connect(ac.destination);
        for (const [id, raw] of Object.entries(foley)) {
          const bytes = Uint8Array.from(atob(raw), (c) => c.charCodeAt(0));
          // Decode the supplied 44-byte-header mono WAV directly, including offline WebKit.
          const rawView = new DataView(bytes.buffer);
          const count = rawView.getUint32(40, true) / 2;
          const rate = rawView.getUint32(24, true);
          if (
            count * 2 + 44 !== bytes.length ||
            rate !== 24000 ||
            rawView.getUint16(22, true) !== 1
          )
            throw Error("Unexpected sample format");
          const data = ac.createBuffer(1, count, rate);
          const track = data.getChannelData(0);
          for (let i = 0; i < count; i++) track[i] = rawView.getInt16(44 + i * 2, true) / 32768;
          buffers.set(id, data);
        }
      }
      if (ac.state === "suspended") ac.resume().catch(() => {});
    } catch {
      blocked = true;
      enabled = false;
    }
  }
  const sources = new Set();
  function stop() {
    for (let src of sources) {
      try {
        src.stop();
      } catch {}
    }
    sources.clear();
  }
  function play(name) {
    if (!enabled || blocked || muted || !ac || ac.state !== "running" || !buffers.has(name)) return;
    const src = ac.createBufferSource();
    const amp = ac.createGain();
    amp.gain.value = name === "leap" ? 0.5 : 0.78;
    src.buffer = buffers.get(name);
    src.connect(amp);
    amp.connect(bus);
    src.onended = () => {
      sources.delete(src);
      src.disconnect();
      amp.disconnect();
    };
    sources.add(src);
    src.start();
  }
  function toggle(snapshot) {
    enabled = !enabled;
    muted = snapshot.phase === "pause";
    if (!enabled) stop();
    else {
      unlock();
      play("letter");
    }
  }
  function event(type) {
    if (type === "go" || type === "pause") {
      stop();
      muted = type === "pause";
      return;
    }
    if (type === "play") {
      muted = false;
      return;
    }
    if (!Object.hasOwn(foley, type) || !enabled || !ac || muted) return;
    if (buffers.has(type)) play(type);
  }
  return { event, unlock, toggle, on: () => enabled && !blocked };
}
