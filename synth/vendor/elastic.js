// 橡皮筋 · 10种滑块UI · 夏夏的AI灵感 · MIT
// XiaxiaSliders.elastic.mount(canvas, options) 绑定交互。draw 绘制数值，demo 按时间演示。
(() => {
  const cfg = { "colors": { "2": ["#fffaff", "#e8e1fd"] }, "names": { "1": "橡皮筋" }, "headY": 946 };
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
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  const springHit = (dt, freq = 18, damp = 6.2) => dt > 0 ? Math.exp(-damp * dt) * Math.sin(freq * dt) : 0;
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
  const S = smoothstep;
  const Ht = springHit;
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
  function arc(c, x, y, r, a, b, col, l = 3, cap2 = "round") {
    if (r <= 0 || b <= a || l <= 1e-3) return;
    c.save();
    c.lineCap = cap2;
    c.beginPath();
    c.arc(x, y, r, a, b);
    draw(c, null, col, l);
    c.restore();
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
  function con(c, x, y, a, ...cols) {
    const g = c.createConicGradient(a, x, y);
    cols.forEach((f, i) => g.addColorStop(i / (cols.length - 1), f));
    return g;
  }
  function ball(c, x, y, r, ...cols) {
    const g = c.createRadialGradient(x - r * 0.29, y - r * 0.48, 0.05, x, y, r);
    cols.forEach((v, j) => g.addColorStop(j / (cols.length - 1), v));
    return g;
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
  function bg(c, i, p) {
    const arr = cfg.colors[i];
    spot(c, arr[0], arr[1]);
    backdrop(c, i, p);
    grain(c, 0.37);
  }
  function cap(c, i, p, alpha = 1) {
    if (i < 1 || i > 10 || alpha <= 3e-3) return;
    const dark = isDark(i, p), fg = dark ? "#fbfbff" : "#171a24";
    over(c, alpha, () => {
      const x = X - (78 * names[i - 1].length + 169) * 0.5, y = cfg.headY + 13 * (1 - alpha);
      txt(c, nn(i), x + 48, y + 2, 78, fg, 706, "center", FONT_NUM);
      rect(c, x + 133, y - 32, 4.1, 64, 2, dark ? "#ffffff61" : "#151e335e");
      txt(c, names[i - 1], x + 171, y, 78, fg, 650, "left");
    });
  }
  function drawCursor() {
  }
  function shadowShape(c, color, blur, dy, fn, dx = 0) {
    const s = c.getTransform(), k = Math.sqrt(s.a * s.a + s.b * s.b);
    c.save();
    c.shadowBlur = blur * k;
    c.shadowOffsetY = dy * k;
    c.shadowOffsetX = dx * k;
    c.shadowColor = color;
    fn();
    c.restore();
  }
  function pearl(c, x, y, rx, ry, energy, ink, slots = true) {
    place(c, x, y, rx / 23, 0, () => {
      shadowShape(c, "#15326a42", 5.5, 3.4, () => dot(c, 0, 0, 22.6, "#b3bccd"));
      dot(c, 0, 0, 23, con(c, 0, 0, -2.2, "#fafcff", "#cddaf0", "#f8fbff", "#94a2b8", "#d0d7e5", "#fff", "#fafcff"), "#62759535", 0.45);
      dot(c, 0, -0.9, 21.7, ball(c, -7.3, -9.2, 31.7, "#ffffff", "#fefefe", "#e4ebf7"), "#ffffffc7", 0.8);
      arc(c, 0, -0.9, 20.1, -2.55, -0.37, "#fff", 1.2);
      if (slots) for (let j = -1; j <= 1; j++) {
        const h = 5 + (j === 0 ? 4.7 : 0.8) + energy * (2 + 2 * cos(j * 3.2));
        rect(c, j * 5.35 - 1.37, -h * 0.5 - 0.75, 2.74, h, 1.37, ink);
      }
      else dot(c, 0, -0.75, 3.6, ink);
    }, ry / 23);
  }
  function drawSL02_RubberBand(c, lt, manual) {
    const mini = false;
    const p = clamp(lt / BAR);
    const baseW = 286;
    const limL = -baseW / 2 + 16;
    const limR = baseW / 2 - 16;
    const span = limR - limL;
    const maxL = mini ? 30 : 71;
    const maxR = mini ? 35 : 74;
    const startX = lerp(limL, limR, 0.27);
    const leftPeakX = limL - maxL;
    const midRestX = lerp(limL, limR, 0.34);
    const rightPeakX = limR + maxR;
    const endRestX = lerp(limL, limR, 0.85);
    const dt2End = (0.48 - 0.26) * BAR;
    const txAtP48 = midRestX + (leftPeakX - midRestX) * Math.cos(dt2End * 23) * Math.exp(-dt2End * 7.6);
    const leftPullAtP48 = -maxL * Math.cos(dt2End * 32) * Math.exp(-dt2End * 11);
    const tense = (head, knee, stop) => 0.968 * S(head, knee, p) + 0.032 * S(knee, stop, p);
    let leftPull = 0, rightPull = 0, tx = startX, bowY = 0, grip = 0, popY = 0;
    if (manual) {
      tx = limL + manual.value * span;
      leftPull = Math.min(tx - limL, 0);
      rightPull = Math.max(tx - limR, 0);
      grip = manual.down ? 1 : 0;
      bowY = manual.spring * 17;
      popY = -Math.abs(manual.spring) * 16;
    } else if (p < 0.26) {
      const u = tense(0.016, 0.154, 0.26);
      tx = lerp(startX, leftPeakX, u);
      leftPull = Math.min(0, tx - limL);
      grip = smoothstep(0.02, 0.08, p);
    } else if (p < 0.48) {
      const dt = (p - 0.26) * BAR;
      tx = midRestX + (leftPeakX - midRestX) * Math.cos(dt * 23) * Math.exp(-dt * 7.6);
      leftPull = -maxL * Math.cos(dt * 32) * Math.exp(-dt * 11);
      bowY = Math.sin(dt * 42) * Math.exp(-dt * 7.2) * 18 * (1 - smoothstep(0.43, 0.48, p));
      popY = -Math.abs(Math.sin(Math.min(1, dt * 4.5) * Math.PI)) * 18 * Math.exp(-dt * 3.6);
    } else if (p < 0.74) {
      const u = tense(0.48, 0.655, 0.74);
      tx = lerp(txAtP48, rightPeakX, u);
      leftPull = leftPullAtP48 * (1 - smoothstep(0.48, 0.54, p));
      rightPull = Math.max(0, tx - limR);
      grip = smoothstep(0.48, 0.52, p);
    } else {
      const dt = (p - 0.74) * BAR;
      tx = endRestX + (rightPeakX - endRestX) * Math.cos(dt * 23) * Math.exp(-dt * 7.2);
      rightPull = maxR * Math.cos(dt * 32) * Math.exp(-dt * 11);
      bowY = -Math.sin(dt * 42) * Math.exp(-dt * 6.8) * 20;
      popY = -Math.abs(Math.sin(Math.min(1, dt * 4.2) * Math.PI)) * 22 * Math.exp(-dt * 3.2);
    }
    const pct = Math.round((tx - limL) / span * 100);
    const leftX = Math.min(tx, -baseW / 2 + leftPull);
    const rightX = Math.max(tx, baseW / 2 + rightPull);
    const leftOver = Math.max(0, -leftPull);
    const rightOver = Math.max(0, rightPull);
    const stretchMag = Math.max(leftOver, rightOver);
    const leftRatio = clamp(leftOver / maxL);
    const rightRatio = clamp(rightOver / maxR);
    c.save();
    if (!mini) {
      const badgeSc = 1 + stretchMag * 8e-4;
      c.save();
      c.translate(clamp(tx, -192, 192), -57 + popY);
      c.scale(badgeSc, badgeSc);
      roundPath(c, -35, -15, 70, 30, 15);
      c.fillStyle = pct < 0 ? "#7C3AED" : pct > 100 ? "#EF4444" : "#18191C";
      c.fill();
      uiText(c, `${pct}%`, 0, 0, 17.7, "#FFFFFF", 700, "center", FONT_MONO);
      c.restore();
    }
    const taut = Math.max(leftRatio, rightRatio);
    const trackH = 18.9 - 13.6 * taut;
    if (taut > 1e-3) {
      over(c, taut, () => {
        rect(c, -baseW / 2, -9.4, baseW, 18.8, 9.4, "#9787c719", "#7564b52b", 1.1);
        for (const d of [-1, 1]) dot(c, d * 127, 0, 4.2, "#9687c655");
      });
    }
    c.save();
    c.lineCap = "round";
    c.shadowColor = "rgba(15,23,42,0.08)";
    c.shadowBlur = 16;
    c.shadowOffsetY = 6;
    c.strokeStyle = "#b9b8cf";
    c.lineWidth = trackH;
    c.beginPath();
    c.moveTo(leftX, 0);
    c.quadraticCurveTo((leftX + rightX) / 2, bowY, rightX, 0);
    c.stroke();
    c.restore();
    c.save();
    c.lineCap = "round";
    const anchor0 = -baseW / 2;
    const fillX0 = Math.min(anchor0, tx);
    const fillX1 = Math.max(anchor0 + 8, tx);
    let fillCol;
    if (leftOver > 4 && tx < anchor0 + 14) {
      fillCol = linearGrad(c, fillX0, 0, fillX1, 0, [[0, "#EC4899"], [0.55, "#7C3AED"], [1, "#3B82F6"]]);
      c.shadowColor = `rgba(124,58,237,${0.42 * leftRatio})`;
      c.shadowBlur = 18 * leftRatio;
    } else if (rightOver > 4) {
      fillCol = linearGrad(c, fillX0, 0, fillX1, 0, [[0, "#3B82F6"], [0.62, "#8B5CF6"], [1, "#EF4444"]]);
      c.shadowColor = `rgba(239,68,68,${0.4 * rightRatio})`;
      c.shadowBlur = 18 * rightRatio;
    } else {
      fillCol = linearGrad(c, fillX0, 0, fillX1, 0, [[0, "#3B82F6"], [1, "#6366F1"]]);
    }
    c.strokeStyle = fillCol;
    c.lineWidth = trackH;
    c.beginPath();
    c.moveTo(fillX0, 0);
    c.quadraticCurveTo((fillX0 + fillX1) / 2, bowY * 0.9, fillX1, 0);
    c.stroke();
    c.restore();
    if (!mini && leftOver > 4) {
      const a = smoothstep(4, 18, leftOver);
      c.save();
      c.setLineDash([4, 4]);
      c.strokeStyle = `rgba(124,58,237,${0.75 * a})`;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(limL, -25);
      c.lineTo(limL, 25);
      c.stroke();
      c.setLineDash([]);
      uiText(c, "0%", limL, 39, 15.5, `rgba(124,58,237,${0.93 * a})`, 600, "center", FONT_MONO);
      c.restore();
    }
    if (!mini && rightOver > 4) {
      const a = smoothstep(4, 18, rightOver);
      c.save();
      c.setLineDash([4, 4]);
      c.strokeStyle = `rgba(239,68,68,${0.75 * a})`;
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(limR, -25);
      c.lineTo(limR, 25);
      c.stroke();
      c.setLineDash([]);
      uiText(c, "100%", limR, 39, 15.5, `rgba(239,68,68,${0.93 * a})`, 600, "center", FONT_MONO);
      c.restore();
    }
    c.save();
    c.translate(tx, bowY * 0.48);
    const sx = 1 + taut * (mini ? 0.41 : 0.639);
    const snap = manual ? manual.spring : Ht((p - 0.26) * BAR, 42, 12) + Ht((p - 0.74) * BAR, 42, 12);
    c.scale(sx - 0.159 * snap, 1 / Math.pow(sx, 0.87) + 0.16 * snap);
    pearl(c, 0, 0, 22.8 + grip, 22.8 + grip, grip, leftOver > 1 ? "#7f41ec" : rightOver > 1 ? "#fc4e68" : "#5868f8", false);
    c.restore();
    if (!mini) {
      drawCursor();
    }
    c.restore();
    return (tx - limL) / span;
  }
  const isDark = () => false;
  function backdrop(c, i, p) {
    if (i === 1 || i === 5 || i === 9) {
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
  const spec = { "n": 2, "key": "elastic", "name": "橡皮筋", "span": 254, "initial": 0.34 };
  const drawMaterial = drawSL02_RubberBand;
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
