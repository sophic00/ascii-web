/*
 * runScene: the parts every prototype needs around its drawing code.
 * Fixed time step, resize, pointer, pausing, and a still frame for people
 * who ask their system for less motion (unless ME.alwaysMove is on).
 *
 * Movement is worked out 60 times a second and blended in between, so it is
 * even on any screen. `track` lists what to blend: arrays, or [object, keys].
 * List each object once, with all its keys: values are remembered per object.
 * When something jumps to a new place, call `scene.cut(object)` in that step,
 * or it is drawn halfway there for a moment.
 *
 * `fonts` lists the other fonts that `setup` or `resize` draws with.
 */
(() => {
  const STEP = 1 / 60;

  window.clamp = (v, lo = 0, hi = 1) => (v < lo ? lo : v > hi ? hi : v);
  window.mix = (a, b, t) => a + (b - a) * t;
  window.smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  window.hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
  window.mixRgb = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
  /** Repeatable random numbers from a seed. */
  window.seeded = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  window.hashText = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619), 2166136261);
  window.hash2 = (x, y) => {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  window.noise2 = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi);
    return mix(
      mix(hash2(xi, yi), hash2(xi + 1, yi), u),
      mix(hash2(xi, yi + 1), hash2(xi + 1, yi + 1), u),
      v
    );
  };

  window.runScene = async ({ canvas, grid: opts, settle = 4, fonts = [], setup, resize, step, draw, click, track }) => {
    await Promise.all([`${opts.weight || 500} 16px ${opts.family}`, ...fonts].map((f) => document.fonts.load(f).catch(() => {})));
    let grid;
    try {
      grid = new GlyphGrid(canvas, opts);
    } catch (err) {
      console.error(err);
      canvas.remove();
      return;
    }
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: -9999, y: -9999, active: false, speed: 0, moved: 0 };
    const scene = { grid, pointer, time: 0, paused: false, alpha: 1, get still() { return !window.ME?.alwaysMove && calm.matches; } };
    let raf = 0, last = 0, acc = 0;
    const before = new Map(), after = new Map(), jumped = new Set();
    scene.cut = (...objects) => objects.forEach((o) => jumped.add(o));

    const each = (fn) => {
      for (const t of track?.(scene) || []) Array.isArray(t) && Array.isArray(t[1]) ? fn(t[0], t[1]) : fn(t, null);
    };
    const copy = (store) => each((o, keys) => {
      const n = keys ? keys.length : o.length;
      let p = store.get(o);
      if (!p || p.length !== n) store.set(o, (p = new Float64Array(n)));
      if (keys) for (let i = 0; i < n; i++) p[i] = o[keys[i]];
      else for (let i = 0; i < n; i++) p[i] = o[i];
    });
    const tick = () => {
      copy(before);
      scene.time += STEP;
      step(scene, STEP);
      for (const o of jumped) before.delete(o); // Nothing to blend from.
      jumped.clear();
    };
    const paint = (alpha = 1, dt) => {
      const time = scene.time;
      scene.alpha = alpha;
      if (alpha < 1) {
        copy(after);
        scene.time -= (1 - alpha) * STEP;
        each((o, keys) => {
          const p = before.get(o), q = after.get(o);
          if (p && p.length === q.length) for (let i = 0; i < q.length; i++) o[keys ? keys[i] : i] = mix(p[i], q[i], alpha);
        });
      }
      draw(scene);
      if (alpha < 1) each((o, keys) => {
        const q = after.get(o);
        for (let i = 0; i < q.length; i++) o[keys ? keys[i] : i] = q[i];
      });
      scene.time = time;
      grid.flush(dt);
    };
    const advance = (seconds) => {
      for (let t = 0; t < seconds; t += STEP) tick();
      paint();
    };
    /** Show the result of a change when nothing is animating. */
    scene.refresh = (seconds = 2) => {
      if (scene.still || scene.paused) advance(seconds);
    };
    // Even pacing matters more than raw speed. If a frame takes too long for this
    // screen, draw every second one; if that is still too much, use bigger cells.
    const pace = { every: 1, beat: 0, work: 0, gap: 99, seen: 0, last: 0, strain: 0 };
    const keepUp = (work) => {
      pace.work += (work - pace.work) * 0.06;
      if (++pace.seen < 50) return;
      if (pace.gap < 50) pace.beat = pace.gap; // How often this screen refreshes.
      if (pace.every === 2 && pace.beat > 12) pace.every = 1; // Moved to a slower screen.
      const room = pace.gap * pace.every;
      if (pace.every === 1 && pace.gap < 10 && pace.work > room * 0.62) pace.every = 2;
      pace.strain = pace.work > room * 0.8 ? pace.strain + 1 : 0;
      if (pace.strain >= 4 && (opts.grow || 1) < 1.5) { // Slow for a few seconds, not just a hiccup.
        pace.strain = 0;
        opts.grow = grid.opts.grow = (opts.grow || 1) * 1.2;
        grid.resize();
        resize?.(scene);
      }
      pace.seen = 0;
      pace.gap = 99;
    };
    scene.pace = pace;
    const frame = (now) => {
      if (now - pace.last > 3) pace.gap = Math.min(pace.gap, now - pace.last);
      pace.last = now;
      // Go by time, not by counting refreshes: if the browser skipped one, draw now and don't wait for another.
      if (now - last < pace.beat * (pace.every - 0.5)) return void (raf = requestAnimationFrame(frame));
      const started = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      acc += dt;
      let n = 0;
      while (acc >= STEP && n++ < 4) {
        tick();
        acc -= STEP;
      }
      if (acc >= STEP) acc = 0;
      pointer.speed *= 0.9;
      // A cursor left lying still is forgotten, and the scene goes back to its own life.
      if (pointer.active && now - pointer.moved > 6000) pointer.active = false;
      paint(acc / STEP, dt);
      keepUp(performance.now() - started);
      raf = requestAnimationFrame(frame);
    };
    const schedule = () => {
      cancelAnimationFrame(raf);
      if (scene.paused || document.hidden) return;
      if (scene.time < 1) advance(scene.still ? settle : Math.min(settle, 3));
      if (scene.still) return paint();
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };

    setup?.(scene);
    resize?.(scene);
    let w = innerWidth, h = innerHeight;
    new ResizeObserver(() => {
      if (w === innerWidth && h === innerHeight) return;
      w = innerWidth;
      h = innerHeight;
      grid.resize();
      resize?.(scene);
      if (scene.still || scene.paused) paint();
    }).observe(canvas);

    const at = (e) => {
      const r = canvas.getBoundingClientRect();
      return [e.clientX - r.left, e.clientY - r.top];
    };
    addEventListener("pointermove", (e) => {
      const [x, y] = at(e);
      if (pointer.active) pointer.speed = Math.min(80, pointer.speed + Math.hypot(x - pointer.x, y - pointer.y) * 0.2);
      Object.assign(pointer, { x, y, active: true, moved: performance.now() });
    }, { passive: true });
    const gone = () => (pointer.active = false);
    document.documentElement.addEventListener("pointerleave", gone);
    addEventListener("blur", gone);
    addEventListener("pointerup", (e) => e.pointerType === "touch" && gone());
    addEventListener("click", (e) => {
      if (e.target.closest("a, button, input, label, form") || String(getSelection())) return;
      const [x, y] = at(e);
      click?.(scene, x, y);
      scene.refresh(1);
    });

    const button = document.querySelector("[data-pause]");
    const label = () => button && (button.textContent = scene.paused ? "Play" : "Pause");
    button?.addEventListener("click", () => {
      scene.paused = !scene.paused;
      label();
      schedule();
    });
    const motion = () => {
      if (button) button.hidden = scene.still;
      schedule();
    };
    calm.addEventListener("change", motion);
    document.addEventListener("visibilitychange", schedule);
    label();
    motion();
    scene.advance = advance;
    window.scene = scene;
    return scene;
  };

  /** Page elements as boxes in canvas pixels. */
  window.boxesOf = (canvas, selector) => {
    const o = canvas.getBoundingClientRect();
    return [...document.querySelectorAll(selector)]
      .map((n) => n.getBoundingClientRect())
      .filter((b) => b.width && b.height)
      .map((b) => ({ left: b.left - o.left, right: b.right - o.left, top: b.top - o.top, bottom: b.bottom - o.top }));
  };
})();
