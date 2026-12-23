// 日夜调光 · 10种滑块UI · 夏夏的AI灵感 · MIT
// XiaxiaSliders.daylight.mount(canvas, options) 绑定交互。draw 绘制数值，demo 按时间演示。
(() => {
  const cfg = { "colors": { "7": ["#0F1526", "#070A14"] }, "names": { "6": "日夜调光" }, "headY": 946 };
  const W = 1440;
  const H = 1080;
  const CX = W / 2;
  const CY = H / 2;
  const BPM = 128;
  const BEAT = 60 / BPM;
  const BAR = BEAT * 4;
  const TAU = Math.PI * 2;
  const FONT_CN = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';
  const FONT_NUM = '"SF Pro Display", "Helvetica Neue", -apple-system, sans-serif';
  const FONT_MONO = '"SF Mono", "Menlo", "JetBrains Mono", monospace';
  const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const lerp = (a, b, t) => a + (b - a) * t;
  const mod = (a, m) => (a % m + m) % m;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const springHit = (dt, freq = 18, damp = 6.2) => dt > 0 ? Math.exp(-damp * dt) * Math.sin(freq * dt) : 0;
  const hash1 = (n) => {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return s - Math.floor(s);
  };
  const mixRGB = (a, b, t) => [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];
  const rgb = (v, a = 1) => `rgba(${v[0]},${v[1]},${v[2]},${clamp(a)})`;
  function roundPath(c, x, y, w, h, r) {
    const rr = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.roundRect(x, y, w, h, rr);
  }
  function linearGrad(c, x0, y0, x1, y1, stops2) {
    const g = c.createLinearGradient(x0, y0, x1, y1);
    for (const [p, col] of stops2) g.addColorStop(p, col);
    return g;
  }
  function haze(c, x, y, rx, ry, col, a) {
    if (a <= 2e-3 || rx <= 0 || ry <= 0) return;
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, rgb(col, a));
    g.addColorStop(0.28, rgb(col, a * 0.56));
    g.addColorStop(0.64, rgb(col, a * 0.16));
    g.addColorStop(1, rgb(col, 0));
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
    c.restore();
  }
  function uiText(c, str, x, y, size, color, weight = 500, align = "center", fam = FONT_CN) {
    c.save();
    c.font = `${weight} ${size}px ${fam}`;
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(str, x, y);
    c.restore();
  }
  const grainPattern = (() => {
    const g = document.createElement("canvas");
    g.width = 160;
    g.height = 160;
    const gc = g.getContext("2d");
    const img = gc.createImageData(160, 160);
    let seed = 418927;
    for (let i = 0; i < img.data.length; i += 4) {
      seed = seed * 1664525 + 1013904223 >>> 0;
      const bv = seed >>> 24 & 255, d = bv > 128 ? 255 : 0;
      img.data[i] = d;
      img.data[i + 1] = d;
      img.data[i + 2] = d;
      img.data[i + 3] = Math.round((seed >>> 16 & 15) * 0.52);
    }
    gc.putImageData(img, 0, 0);
    return gc.createPattern(g, "repeat");
  })();
  const X = CX;
  const Y = 513;
  const P = Math.PI;
  const S = smoothstep;
  const Ht = springHit;
  const R = hash1;
  const cos = Math.cos;
  const sin = Math.sin;
  const { at, names } = cfg;
  const txt = uiText;
  const nn = (v) => String(v).padStart(2, "0");
  const pulse = (t, x, up = 0.1, down = 0.19) => S(x - up, x, t) * (1 - S(x, x + down, t));
  function rect(c, x, y, w, h, r, f, s, l = 1) {
    if (w <= 5e-3 || h <= 5e-3) return;
    roundPath(c, x, y, w, h, Math.max(0, r));
    draw(c, f, s, l);
  }
  function dot(c, x, y, r, f, s, l = 1) {
    if (r <= 5e-3) return;
    c.beginPath();
    c.arc(x, y, r, 0, TAU);
    draw(c, f, s, l);
  }
  function draw(c, f, s, l = 1) {
    if (f) {
      c.fillStyle = f;
      c.fill();
    }
    if (s && l > 0) {
      c.strokeStyle = s;
      c.lineWidth = l;
      c.stroke();
    }
  }
  function path(c, pts, closed = false) {
    c.beginPath();
    pts.forEach((p, j) => j ? c.lineTo(...p) : c.moveTo(...p));
    if (closed) c.closePath();
  }
  function poly(c, pts, f, s, l = 1) {
    path(c, pts, true);
    draw(c, f, s, l);
  }
  function line(c, pts, col, l = 3, cap2 = "round") {
    if (l < 1e-3) return;
    c.save();
    c.lineCap = cap2;
    c.lineJoin = "round";
    path(c, pts);
    draw(c, null, col, l);
    c.restore();
  }
  function grad(c, x1, y1, x2, y2, ...cols) {
    return linearGrad(c, x1, y1, x2, y2, cols.map((a, i) => typeof a === "string" ? [i / (cols.length - 1), a] : a));
  }
  function paint(c, f) {
    c.fillStyle = f;
    c.fillRect(0, 0, W, H);
  }
  function spot(c, a, b, x = X, y = Y, r = 1030) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    paint(c, g);
  }
  function grain(c, f = 0.33) {
    c.save();
    c.globalAlpha *= f;
    paint(c, grainPattern);
    c.restore();
  }
  function over(c, a, fn) {
    if (a < 1e-3) return;
    c.save();
    c.globalAlpha *= clamp(a);
    fn();
    c.restore();
  }
  function place(c, x, y, k, a, fn, sy = k) {
    if (Math.abs(k) < 1e-4 || Math.abs(sy) < 1e-4) return;
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.scale(k, sy);
    fn();
    c.restore();
  }
  function bg(c, i, p, input) {
    const arr = cfg.colors[i];
    spot(c, arr[0], arr[1]);
    backdrop(c, i, p, input);
    grain(c, 0.37);
  }
  function cap(c, i, p, alpha = 1, input) {
    if (i < 1 || i > 10 || alpha <= 3e-3) return;
    const dark = isDark(i, p, input), fg = dark ? "#fbfbff" : "#171a24";
    over(c, alpha, () => {
      const x = X - (78 * names[i - 1].length + 169) * 0.5, y = cfg.headY + 13 * (1 - alpha);
      txt(c, nn(i), x + 48, y + 2, 78, fg, 706, "center", FONT_NUM);
      rect(c, x + 133, y - 32, 4.1, 64, 2, dark ? "#ffffff61" : "#151e335e");
      txt(c, names[i - 1], x + 171, y, 78, fg, 650, "left");
    });
  }
  function sparks(c, b, col, count = 78) {
    for (let j = 0; j < count; j++) {
      const x = mod(R(j + 21) * W + 12 * b, H + 360), y = mod(R(j * 73) * H - 6 * b, H);
      over(c, 0.35 + 0.25 * cos(j + 3 * b), () => dot(c, x, y, 0.95 + R(j * 1.41) * 2.28, col));
    }
  }
  function drawCursor() {
  }
  function getSunriseV(lt) {
    const p = clamp(lt / BAR);
    return clamp(0.065 + 0.864 * S(0.11, 0.746, p) + 0.064 * Ht(p - 0.706, 33, 8));
  }
  function drawSL07_SunriseDimmer(c, lt, manual) {
    const mini = false;
    const p = clamp(lt / BAR);
    const v = manual ? manual.value : getSunriseV(lt);
    const grip = manual ? Number(manual.down) : smoothstep(0.04, 0.1, p) * (1 - smoothstep(0.82, 0.9, p));
    const day = smoothstep(0.26, 0.7, v);
    const w = 304, h = 54, r = 27;
    const tx = lerp(-w / 2 + 28, w / 2 - 28, v);
    c.save();
    c.save();
    c.shadowColor = day > 0.5 ? "rgba(245,158,11,0.24)" : "rgba(56,189,248,0.22)";
    c.shadowBlur = 28;
    c.shadowOffsetY = 10;
    roundPath(c, -w / 2, -h / 2, w, h, r);
    const trA = mixRGB([26, 34, 58], [255, 255, 255], day);
    const trB = mixRGB([14, 18, 34], [255, 245, 228], day);
    c.fillStyle = linearGrad(c, 0, -h / 2, 0, h / 2, [[0, `rgb(${trA})`], [1, `rgb(${trB})`]]);
    c.fill();
    c.restore();
    roundPath(c, -w / 2, -h / 2, w, h, r);
    c.strokeStyle = day > 0.5 ? "rgba(245,158,11,0.42)" : "rgba(148,185,255,0.28)";
    c.lineWidth = 1.5;
    c.stroke();
    c.save();
    roundPath(c, -w / 2 + 4, -h / 2 + 4, w - 8, h - 8, r - 4);
    c.clip();
    const fw = Math.max(46, tx - -w / 2 + 26);
    c.fillStyle = linearGrad(c, -w / 2, 0, tx + 26, 0, [
      [0, day > 0.4 ? "rgba(253,224,71,0.34)" : "rgba(96,165,250,0.25)"],
      [1, day > 0.4 ? "rgba(251,146,60,0.52)" : "rgba(147,197,253,0.42)"]
    ]);
    roundPath(c, -w / 2 + 4, -h / 2 + 4, fw, h - 8, r - 4);
    c.fill();
    c.restore();
    c.save();
    c.translate(tx, 0);
    c.scale(1 + 0.06 * grip, 1 + 0.06 * grip);
    c.shadowColor = day > 0.5 ? "rgba(245,158,11,0.45)" : "rgba(147,197,253,0.45)";
    c.shadowBlur = 16;
    c.beginPath();
    c.arc(0, 0, 21, 0, TAU);
    c.fillStyle = day > 0.5 ? "#FFFBEB" : "#1E293B";
    c.fill();
    c.shadowBlur = 0;
    c.rotate(v * 2.4);
    if (mini) c.scale(1.63, 1.63);
    if (day > 0.45) {
      c.fillStyle = "#F59E0B";
      c.strokeStyle = "#F59E0B";
      c.lineWidth = 1.9;
      c.lineCap = "round";
      c.beginPath();
      c.arc(0, 0, 5.2, 0, TAU);
      c.fill();
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        c.beginPath();
        c.moveTo(Math.cos(a) * 8, Math.sin(a) * 8);
        c.lineTo(Math.cos(a) * 11, Math.sin(a) * 11);
        c.stroke();
      }
    } else {
      c.fillStyle = mini ? "#fff9cb" : "#93C5FD";
      c.fill(new Path2D("M6 4 A8 8 0 0 1 -4 -6 A8.5 8.5 0 1 0 6 4 Z"));
    }
    c.restore();
    if (!mini) {
      uiText(c, `${Math.round(v * 100)}%`, 0, -59, 19.5, v > 0.417 ? rgb(mixRGB([27, 16, 11], [124, 49, 7], S(0.43, 0.66, v))) : rgb(mixRGB([191, 219, 254], [252, 252, 255], S(0.245, 0.38, v))), 600, "center", FONT_MONO);
      const cx = lerp(tx + 46, tx + 10, smoothstep(0, 0.14, p));
      const cy = lerp(74, 14, smoothstep(0, 0.14, p)) + smoothstep(0.78, 0.94, p) * 52;
      drawCursor(c, cx, cy, grip, day < 0.5, smoothstep(0, 0.06, p) * (1 - smoothstep(0.86, 0.96, p)));
    }
    c.restore();
    return v;
  }
  const daylight = (p, input) => S(0.16, 0.85, input ? input.value : getSunriseV(p * BAR));
  const isDark = (i, p, input) => (input ? input.value : getSunriseV(p * BAR)) < 0.391;
  function backdrop(c, i, p, input) {
    if (i === 7) {
      const f = daylight(p, input);
      const dawn = sin(f * P);
      const high = mixRGB(mixRGB([12, 20, 41], [88, 98, 167], S(0.03, 0.5, f)), [255, 225, 169], S(0.39, 0.96, f));
      const low = mixRGB(mixRGB([22, 34, 68], [252, 158, 115], S(0.04, 0.58, f)), [255, 244, 214], S(0.56, 1, f));
      paint(c, grad(c, 0, 0, 0, H, rgb(high), rgb(low)));
      over(c, 1 - f, () => sparks(c, p, "#fff4c6", 134));
      haze(c, X + 425 * (f - 0.5), Y + 458 - 578 * f, 686, 633, [255, 238, 182], 0.62 * dawn);
      over(c, f, () => haze(c, X - 370 + 740 * f, Y - 130, 561, 558, [255, 255, 255], 0.64));
      over(c, f * 0.72, () => {
        for (const [j, xx] of [102, 327, 965, 1276].entries()) {
          const x = xx - 91 + 175 * p, y = 207 + 29 * sin(4 * j + 1.1 * p);
          const ww = 127 + 66 * cos(j * 3.7);
          haze(c, x, y, ww * 1.3, 63, [255, 255, 255], 0.49);
          rect(c, x, y, ww, 10, 5, "#fffefa99");
          rect(c, x - 48, y + 24, ww * 0.64, 8, 4, "#fffcf76e");
        }
      });
    } else if (i === 1 || i === 5 || i === 9) {
      const tone = i === 1 ? [83, 166, 255] : i === 5 ? [34, 145, 190] : [123, 146, 178];
      haze(c, X + 320 * sin(5 * p), Y, 778, 398, tone, 0.105);
      if (i === 1) haze(c, 930, Y, 585, 388, [107, 113, 236], 0.062);
      if (i === 9) {
        for (let k = 0; k < 5; k++) {
          let x = 26 + 417 * k - 259 * p;
          poly(c, [[x, 0], [x + 114, 0], [x - 418, H], [x - 535, H]], "#e0f1ff06");
        }
      }
    } else if (i === 8) {
      for (let j = -1; j < 24; j++) {
        line(c, [[0, 63 * j], [W, 63 * j]], "#9071210f", 2);
        line(c, [[j * 63, 0], [j * 63, H]], "#9071210f", 2);
      }
    } else if (i === 6) {
      haze(c, X - 367, Y + 39, 561, 419, [115, 191, 255], 0.17);
      haze(c, X + 367, Y + 39, 564, 435, [255, 127, 95], 0.21);
    }
  }
  function pose(i, p, mini = false) {
    const z = [0, 3.45, 2.69, 3.12, 3.42, 3.21, 3.48, 3.43, 3.5, 3.5, 3.56][i];
    const y = Y + [0, 64, 40, 4, 2, -25, 116, 39, 13, 41, 12][i];
    let k = 1 + 0.043 * S(0.025, 0.916, p);
    if (i === 2) k += 0.048 * (1 - pulse(p, 0.256, 0.201, 0.17) - pulse(p, 0.741, 0.195, 0.18));
    if (i === 8) k += 0.039 * Ht(p - 0.6, 46, 13);
    if (i === 10) k += 0.028 * Ht(p - 0.58, 52, 12);
    return [X, mini ? Y : y, mini ? 3.31 : z * k];
  }
  const spec = { "n": 7, "key": "daylight", "name": "日夜调光", "span": 248, "initial": 0.21 };
  const drawMaterial = drawSL07_SunriseDimmer;
  /*! 画面坐标固定为 1440 × 1080。拖动时镜头停止推近，指针位置与有效滑程一一对应。 */
  const number = spec.n;
  const multi = number === 9;
  const initial = spec.initial;
  const stops = [0, 100, 100, 100, 100, 4, 12, 100, 8, 80, 100][number];
  const oneStep = 1 / stops;
  const gap = 13 / 80;
  const finite = (x, fallback) => Number.isFinite(x) ? x : fallback;
  const copy = (v) => multi ? [...v] : v;
  const manualPhase = number === 2 ? 0.26 : 0.5;
  const [anchorX, anchorY, zoom] = pose(number, manualPhase);
  const factors = ["0.5×", "1×", "1.5×", "2×", "3×"];
  const roundValue = (x) => Math.round(clamp(x) * stops) / stops;
  function normalized(value) {
    if (multi) {
      const a = Array.isArray(value) ? value : initial;
      const low = Math.min(1 - gap, roundValue(finite(a[0], initial[0])));
      return [low, Math.max(low + gap, roundValue(finite(a[1], initial[1])))].map((n) => Math.round(n * 80) / 80);
    }
    return roundValue(finite(value, initial));
  }
  function caption(value) {
    if (multi) return value.map((v) => "¥" + Math.round(100 + 800 * v)).join(" – ");
    if (number === 5) return factors[Math.round(value * 4)];
    if (number === 6) return Math.round(value * 12 + 16) + "°C";
    if (number === 8) return Math.round(value * 8) + " / 8";
    if (number === 3) return String(Math.round(value * 100));
    return Math.round(value * 100) + "%";
  }
  function renderFrame(canvas, p, input, options = {}) {
    const c = canvas.getContext("2d"), scale = Math.min(canvas.width / W, canvas.height / H);
    if (!scale) return copy(initial);
    c.save();
    try {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, canvas.width, canvas.height);
      c.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
      c.beginPath();
      c.rect(0, 0, W, H);
      c.clip();
      if (!options.transparent) bg(c, number, p, input);
      const [x, y, k] = pose(number, p);
      let result;
      place(c, x, y, k, 0, () => {
        result = drawMaterial(c, p * BAR, input);
        if (input?.focus) {
          const hx = ((multi ? input.value[input.handle] : input.value) - 0.5) * spec.span;
          c.save();
          if (number === 10) c.rotate(input.tilt);
          c.setLineDash([4, 3]);
          const dark = isDark(number, p, input);
          dot(c, hx, 0, number === 3 ? 52 : number === 4 ? 45 : 34, null, dark ? "#a4ddff" : "#1358cf", 1.9);
          c.restore();
        }
      });
      if (options.labels !== false) cap(c, number, p, 1, input);
      return result;
    } finally {
      c.restore();
    }
  }
  function demo(canvas, phase, options) {
    return renderFrame(canvas, clamp(finite(phase, 0)), null, options);
  }
  function idle(value) {
    return {
      value,
      time: 0,
      hit: 0,
      down: false,
      spring: 0,
      velocity: 0,
      tilt: 0,
      age: 3,
      left: false,
      full: value === 1,
      handle: 0,
      slot: Math.round(value * stops) || 0
    };
  }
  function drawValue(canvas, value, options) {
    return renderFrame(canvas, manualPhase, idle(normalized(value)), options);
  }
  /*! 每次挂载只管理传入的画布。销毁时收回事件监听、无障碍节点和动画。 */
  const mounted = new WeakMap();
  function mount(canvas, options = {}) {
    mounted.get(canvas)?.destroy();
    const controls = [canvas], listeners = [];
    const oldAttrs = ["tabindex", "role", "aria-label", "aria-valuenow", "aria-valuetext", "aria-valuemin", "aria-valuemax", "aria-orientation"].map((attr) => [attr, canvas.getAttribute(attr)]);
    const oldTouch = canvas.style.touchAction;
    canvas.style.touchAction = "none";
    if (multi) {
      const high = document.createElement("span");
      high.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)";
      canvas.after(high);
      controls.push(high);
    }
    const secondary = number === 2 || number === 5 || number === 8 || number === 10;
    const staticMotion = options.reducedMotion ?? matchMedia("(prefers-reduced-motion: reduce)").matches;
    let current = normalized(options.value), state = idle(copy(current)), active = options.active !== false;
    let pointer = null, moving = false, lastX = 0, lastTick = -10, lastWhen = 0, frame = 0, remove = false;
    let impulse = 0, velocity = 0, tiltSpeed = 0, speed = 0, now = 0, elapsed = 0, origin = 0;
    const listen = (el, name, fn) => {
      el.addEventListener(name, fn);
      listeners.push(() => el.removeEventListener(name, fn));
    };
    const notify = (type, power = 1) => options.onSound?.(type, copy(current), power, state.handle);
    function accessible() {
      controls.forEach((el, j) => {
        const low = multi ? j ? Math.round(100 + 800 * (current[0] + gap)) : 100 : number === 6 ? 16 : 0;
        const high = multi ? j ? 900 : Math.round(100 + 800 * (current[1] - gap)) : number === 6 ? 28 : stops;
        const pos = multi ? Math.round(100 + 800 * current[j]) : Math.round(current * stops) + (number === 6 ? 16 : 0);
        el.setAttribute("aria-valuemin", low);
        el.setAttribute("aria-valuemax", high);
        el.setAttribute("aria-valuenow", pos);
        el.setAttribute("aria-valuetext", multi ? pos + " 元" : caption(current));
      });
    }
    function draw2() {
      if (!active || remove) return;
      renderFrame(canvas, manualPhase, state, options);
    }
    function request() {
      if (!remove && active && !frame && !document.hidden) frame = requestAnimationFrame(advance);
    }
    function hit(dir = 1) {
      state.age = 0;
      impulse = dir < 0 ? -1 : 1;
      state.hit = 1;
    }
    function advance(t) {
      frame = 0;
      if (!active || remove || document.hidden) return;
      const dt = now ? clamp((t - now) / 1e3, 1e-3, 0.052) : 1 / 60;
      now = t;
      elapsed += dt;
      state.time = staticMotion ? 0 : elapsed;
      state.age += dt;
      state.hit = staticMotion ? 0 : Math.exp(-12 * state.age);
      state.spring = staticMotion ? 0 : impulse * Ht(state.age, 36, 9);
      speed *= Math.exp(-dt * 10);
      state.velocity = staticMotion ? 0 : speed;
      let unsettled = false;
      if (secondary && !(number === 2 && state.down)) {
        const gravity = number === 10;
        const steps = Math.ceil(dt * 240), h = dt / steps;
        for (let i = 0; i < steps; i++) {
          const distance = current - state.value;
          const stiffness = gravity ? 60 : number === 2 ? 570 : number === 5 ? 1060 : 1240;
          const damping = gravity ? 10.6 : number === 2 ? 16.3 : number === 5 ? 38 : 39;
          velocity += (distance * stiffness - velocity * damping) * h;
          state.value += velocity * h;
          if (gravity) {
            const tiltTarget = clamp(distance * 0.59 + velocity * 0.034, -0.236, 0.236);
            tiltSpeed += ((tiltTarget - state.tilt) * 265 - tiltSpeed * 23) * h;
            state.tilt += tiltSpeed * h;
            if (state.value >= 1 && velocity > 0 || state.value <= 0 && velocity < 0) {
              const wall = state.value >= 1 ? 1 : 0;
              state.value = wall;
              if (Math.abs(velocity) > 0.092) {
                hit(wall ? 1 : -1);
                state.full = wall === 1 && current === 1;
                state.left = wall === 0 && current === 0;
                notify("impact", Math.min(1, Math.abs(velocity) * 0.68));
              }
              velocity = Math.abs(velocity) < 0.09 ? 0 : -velocity * 0.37;
            }
          }
        }
        if (staticMotion || Math.abs(current - state.value) < 25e-5 && Math.abs(velocity) < 6e-3) {
          state.value = current;
          velocity = 0;
          if (gravity) state.full = current === 1;
        } else unsettled = true;
        if (gravity && (Math.abs(state.tilt) > 3e-4 || Math.abs(tiltSpeed) > 3e-3) && !staticMotion) unsettled = true;
        else if (gravity) state.tilt = tiltSpeed = 0;
      }
      draw2();
      if (unsettled || !staticMotion && (state.age < 0.8 || Math.abs(speed) > 0.01 || number === 1 || number === 9)) request();
      else now = 0;
    }
    function setValue(value, emit = false) {
      const next = normalized(value);
      const before = multi ? current[state.handle] : current, after = multi ? next[state.handle] : next;
      const changed = multi ? next.some((v, i) => v !== current[i]) : next !== current;
      if (!changed) return;
      current = next;
      state.slot = Math.round(after * stops);
      if (!secondary || staticMotion || number === 2 && state.down) state.value = copy(current);
      if (number === 10) {
        state.full = current === 1 && (staticMotion || state.value === 1);
        state.left = false;
      }
      if (emit) {
        const precise = number === 5 || number === 6 || number === 8;
        if (precise || !state.down || after === 0 || after === 1) hit(after - before);
        const cell = number === 3 ? 40 : number === 9 ? 16 : number === 7 ? 4 : 10;
        if (precise || !state.down || Math.round(after * cell) !== Math.round(before * cell)) {
          const stamp = performance.now();
          if (stamp - lastTick > 33 || after === 1 || after === 0) {
            notify("step", precise || !state.down ? 0.93 : 0.48);
            lastTick = stamp;
          }
        }
      }
      accessible();
      request();
      if (emit) options.onInput?.(copy(current));
    }
    function activate() {
      if (remove) return;
      if (!active) {
        active = true;
        now = 0;
        state = idle(copy(current));
        velocity = tiltSpeed = speed = impulse = 0;
        options.onActivate?.();
        accessible();
        draw2();
        request();
      }
    }
    function reset(value = initial) {
      current = normalized(value);
      state = idle(copy(current));
      velocity = tiltSpeed = speed = impulse = now = 0;
      accessible();
      draw2();
      request();
    }
    function coordinate(e) {
      const box = canvas.getBoundingClientRect();
      const scale = Math.min(canvas.width / W, canvas.height / H) * box.width / canvas.width;
      return 0.5 + (e.clientX - box.left - box.width * 0.5) / (scale * zoom * spec.span);
    }
    function changeAt(raw) {
      if (multi) {
        const v = copy(current);
        if (state.handle === 0) v[0] = clamp(raw, 0, v[1] - gap);
        else v[1] = clamp(raw, v[0] + gap, 1);
        setValue(v, true);
      } else setValue(raw, true);
    }
    function move(e) {
      if (e.pointerId !== pointer) return;
      const raw = coordinate(e), ts = e.timeStamp, diff = raw - lastX;
      if (Math.abs(diff) > 1e-5) {
        const v = clamp(diff * 1e3 / Math.max(6, ts - lastWhen), -4.1, 4.1);
        if (v * speed < -0.65 && number === 6) hit(v);
        speed = 0.52 * speed + 0.48 * v;
        if (Math.abs(raw - origin) > 5e-3) moving = true;
      }
      lastX = raw;
      lastWhen = ts;
      changeAt(raw);
      if (number === 2) {
        const out = raw - clamp(raw);
        state.value = out ? clamp(raw) + Math.sign(out) * 0.279 * (1 - Math.exp(-Math.abs(out) * 5.8)) : current;
      }
      draw2();
      request();
    }
    function release(e) {
      if (e.pointerId !== pointer) return;
      if (e.type === "pointerup" && Math.abs(coordinate(e) - lastX) > 1e-5) move(e);
      const id = pointer;
      pointer = null;
      state.down = false;
      if (canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
      if (!active || remove) return;
      if (number === 2 && state.value !== current) {
        velocity = 0;
        hit(state.value < 0 ? 1 : -1);
        notify("spring", 1);
      } else if (number !== 10 && number !== 5 && number !== 8) {
        hit(speed);
        notify("release", moving ? 0.62 : 0.45);
      }
      moving = false;
      request();
      if (e.type !== "pointercancel") options.onChange?.(copy(current));
    }
    listen(canvas, "pointerdown", (e) => {
      if (e.button !== 0 || pointer !== null || !e.isPrimary) return;
      e.preventDefault();
      activate();
      pointer = e.pointerId;
      canvas.setPointerCapture(pointer);
      origin = lastX = coordinate(e);
      lastWhen = e.timeStamp;
      state.handle = multi && Math.abs(current[1] - origin) < Math.abs(current[0] - origin) ? 1 : 0;
      controls[state.handle].focus({ preventScroll: true });
      state.focus = false;
      state.down = true;
      moving = false;
      speed = 0;
      if (number === 2) velocity = 0;
      notify("press", 0.44);
      move(e);
    });
    listen(canvas, "pointermove", move);
    for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) listen(canvas, event, release);
    controls.forEach((el, j) => {
      el.tabIndex = 0;
      el.setAttribute("role", "slider");
      el.setAttribute("aria-orientation", "horizontal");
      el.setAttribute("aria-label", spec.name + (multi ? j ? "上限" : "下限" : ""));
      listen(el, "focus", () => {
        if (!active && el.matches(":focus-visible")) activate();
        state.handle = j;
        state.focus = true;
        draw2();
      });
      listen(el, "blur", () => {
        state.focus = false;
        draw2();
      });
      listen(el, "keydown", (e) => {
        const step = oneStep * (e.shiftKey ? Math.min(10, Math.max(1, Math.round(stops / 10))) : 1);
        const jump = Math.max(oneStep, Math.round(stops * 0.1) * oneStep);
        const dx = { ArrowLeft: -step, ArrowRight: step, ArrowDown: -step, ArrowUp: step, PageDown: -jump, PageUp: jump };
        if (!Object.prototype.hasOwnProperty.call(dx, e.key) && !["Home", "End"].includes(e.key)) return;
        e.preventDefault();
        activate();
        state.handle = j;
        state.focus = true;
        const x = multi ? current[j] : current;
        changeAt(e.key === "Home" ? 0 : e.key === "End" ? 1 : x + dx[e.key]);
        draw2();
        options.onChange?.(copy(current));
      });
    });
    listen(document, "visibilitychange", () => {
      now = 0;
      if (!document.hidden) request();
    });
    const api = {
      get value() {
        return copy(current);
      },
      get active() {
        return active;
      },
      set value(v) {
        activate();
        setValue(v);
      },
      get description() {
        return caption(current);
      },
      reset,
      activate,
      draw: draw2,
      pause() {
        if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
        pointer = null;
        state.down = false;
        active = false;
        cancelAnimationFrame(frame);
        frame = now = 0;
      },
      destroy() {
        remove = true;
        api.pause();
        listeners.forEach((off) => off());
        if (multi) controls[1].remove();
        for (const [attr, v] of oldAttrs) {
          if (v === null) canvas.removeAttribute(attr);
          else canvas.setAttribute(attr, v);
        }
        canvas.style.touchAction = oldTouch;
        mounted.delete(canvas);
      }
    };
    mounted.set(canvas, api);
    accessible();
    draw2();
    request();
    return api;
  }
  window.XiaxiaSliders = window.XiaxiaSliders || {};
  window.XiaxiaSliders[spec.key] = Object.freeze({ mount, draw: drawValue, demo, caption });
})();
