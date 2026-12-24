// Synthetic relief, sampled in the intro and echoed as ASCII in the margins.
(() => {
  const field = document.querySelector('.ascii-field');
  const map = document.querySelector('.ascii-surface');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (!map?.getContext('2d') || !field?.getContext('2d') || !window.ResizeObserver) return;
  map.dataset.drawn = '';

  const pointer = { x: 0, y: 0, time: -Infinity, speed: 0 };
  const clamp = x => Math.max(0, Math.min(1, x));
  const noise = (x, y) => Math.abs(Math.sin(x * 127.1 + y * 311.7) * 43758.5453) % 1;
  const bell = x => Math.exp(-x * x);
  const glyphs = '.:-=+*x#%';
  const glitch = '/+<>x01∂∇#';
  let frame, last = 0, backdrop, plot, fieldActive;

  function prepare(canvas) {
    const { width, height } = canvas.getBoundingClientRect();
    const ctx = canvas.getContext('2d');
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(6000000 / (width * height)));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.scale(scale, scale);
    ctx.font = '12px monospace';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    const ink = ctx.createLinearGradient(0, height, width, 0);
    ink.addColorStop(0, '#9de1cf');
    ink.addColorStop(.4, '#b8bcff');
    ink.addColorStop(.72, '#ffa997');
    ink.addColorStop(1, '#ffe0ac');
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    return { ctx, width, height };
  }

  // Warp the sampling coordinates to bend the ridges around the central saddle.
  function relief(u, v) {
    const x = u + .04 * Math.sin(9 * v + 3 * u) + .018 * Math.sin(17 * v - 5 * u);
    const y = v + .065 * Math.cos(9 * u + 2 * v) + .021 * Math.cos(15 * u - 8 * v);
    return 1.08 * bell((x - .66) / .205) * bell((y - .38) / .225)
      + .77 * bell((x - .33) / .205) * bell((y - .58) / .235)
      + .48 * bell((x - .65) / .22) * bell((y - .7) / .14);
  }

  function terrain() {
    const layer = prepare(map);
    const { width, height } = layer;
    const cols = Math.ceil(width / 3), rows = Math.ceil(height / 3);
    const samples = [];
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const u = i / cols, v = j / rows;
        const edge = clamp(Math.min(u, 1 - u, v, 1 - v) * 6);
        samples.push({ x: width * u, y: height * v, edge, base: relief(u, v), lift: 0 });
      }
    }
    // One pixel per height sample is enough for the soft colour under the contours.
    const tint = document.createElement('canvas');
    tint.width = cols + 1;
    tint.height = rows + 1;
    const brush = tint.getContext('2d');
    return { ...layer, samples, cols, rows, brush, pixels: brush.createImageData(cols + 1, rows + 1) };
  }

  // Join interpolated edge crossings at each height (marching squares).
  function contours({ ctx, samples, cols, rows }) {
    const lines = [];
    const step = .071;
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const k = j * (cols + 1) + i;
        const a = samples[k], b = samples[k + 1], c = samples[k + cols + 2], d = samples[k + cols + 1];
        const lo = Math.min(a.z, b.z, c.z, d.z), hi = Math.max(a.z, b.z, c.z, d.z);
        for (let n = 1 + Math.floor(lo / step); n * step <= hi; n++) {
          const line = lines[n] ??= new Path2D();
          const ring = [a, b, c, d, a];
          const level = n * step;
          let start = true;
          for (let e = 0; e < 4; e++) {
            const p = ring[e], q = ring[e + 1];
            if ((p.z < level) === (q.z < level)) continue;
            const t = (level - p.z) / (q.z - p.z);
            const x = p.x + t * (q.x - p.x), y = p.y + t * (q.y - p.y);
            if (start) line.moveTo(x, y);
            else line.lineTo(x, y);
            start = !start;
          }
        }
      }
    }
    ctx.lineCap = 'round';
    lines.forEach((line, n) => {
      ctx.lineWidth = n % 4 === 0 ? 1.5 : .9;
      ctx.globalAlpha = Math.min(.98, .23 + .056 * n + (n % 4 === 0 ? .14 : 0));
      ctx.stroke(line);
    });
  }

  function drawMap(time, active) {
    const { ctx, samples, width, height, cols, brush, pixels } = plot;
    const rect = map.getBoundingClientRect();
    if (active && (rect.bottom < 0 || rect.top > innerHeight)) return;
    const px = pointer.x - rect.left, py = pointer.y - rect.top;
    const inside = px >= 0 && py >= 0 && px <= width && py <= height;
    // In the margins the entire window acts as a trackpad. On the map, follow the cursor.
    const x = inside ? px : width * (.12 + .76 * pointer.x / innerWidth);
    const y = inside ? py : height * (.15 + .7 * pointer.y / innerHeight);
    const impulse = pointer.speed * (inside ? .86 : .4);
    const decay = active ? Math.exp((last - time) / 580) : 0;
    ctx.clearRect(0, 0, width, height);
    let channel = 0;
    for (const p of samples) {
      p.lift *= decay;
      if (impulse) {
        const hill = bell((p.x - x) / (width * .13)) * bell((p.y - y) / (height * .17));
        p.lift += impulse * hill * (1 - p.lift);
      }
      p.z = (p.base + p.lift) * p.edge;
      pixels.data[channel++] = 162 + 120 * p.lift;
      pixels.data[channel++] = 156 + 28 * p.lift;
      pixels.data[channel++] = 255 - 140 * p.lift;
      pixels.data[channel++] = (17 * p.base + 110 * p.lift) * p.edge;
    }
    brush.putImageData(pixels, 0, 0);
    ctx.globalAlpha = 1;
    ctx.drawImage(brush.canvas, 0, 0, width, height);
    contours(plot);
    // A coarse character grid makes the changes in height visible between contours.
    for (let j = 2; j < plot.rows; j += 4) {
      for (let i = 2; i < cols; i += 4) {
        const p = samples[j * (cols + 1) + i];
        ctx.globalAlpha = Math.min(.88, p.z * .53 + .065 * p.edge);
        const symbol = p.lift > .1 && noise(i, j) < p.lift
          ? glitch[Math.floor(noise(i, j + Math.floor(time / 90)) * glitch.length)]
          : glyphs[Math.floor(clamp(p.z) * 8)];
        ctx.fillText(symbol, p.x, p.y);
      }
    }
  }

  // Keep the text column quiet. The outer contours fade into the page.
  function margins(width, height) {
    const points = [];
    const gutter = Math.max(0, (width - 784) / 2);
    for (let x = 5; x < width; x += 11) {
      const edge = Math.min(x, width - x);
      const fade = clamp((gutter - edge) / 100);
      if (!fade) continue;
      for (let y = 6; y < height; y += 14) {
        const n = noise(x, y);
        const t = y / height + (x < width / 2 ? .05 : .42);
        const axis = gutter * (.37 + .25 * Math.sin(t * 9 + .55 * Math.cos(t * 11)));
        const spread = 38 + 46 * (.5 + .5 * Math.cos(t * 16));
        const distance = (edge - axis) / spread;
        const band = .5 + .5 * Math.cos(9 * distance + y / 75);
        const strength = fade * bell(distance * .75) * (.25 + .75 * band);
        if (n > Math.max(.39, strength * 1.4)) continue;
        const glyph = glyphs[Math.floor((strength * .6 + n * .28) * 8)];
        points.push({ x, y, glyph, alpha: strength * .4, fade });
      }
    }
    return points;
  }

  function drawField(time, energy) {
    const { ctx, width, height, points } = backdrop;
    const { x: px, y: py } = pointer;
    ctx.clearRect(0, 0, width, height);
    const tick = Math.floor(time / 75);
    for (const point of points) {
      let { x, y, glyph, alpha } = point;
      if (energy > 0) {
        const dx = x - px, dy = y - py;
        const intensity = energy * point.fade * clamp(1 - (dx * dx + dy * dy) / 18000) ** 2;
        if (intensity > .01) {
          const n = noise(x + tick, y);
          if (n < intensity) glyph = glitch[Math.floor(noise(y, x + tick) * glitch.length)];
          x += (n - .5) * 15 * intensity;
          y += Math.sin(dx * .085 - time * .012) * 11 * intensity;
          alpha += intensity * .9;
        }
      }
      if (alpha < .015) continue;
      ctx.globalAlpha = Math.min(alpha, 1);
      ctx.fillText(glyph, x, y);
    }
  }

  function draw(time) {
    const age = Math.max(0, time - pointer.time);
    const active = !reduced.matches && age < 2850;
    // Render at most 30 fps, then paint one final resting frame and stop.
    if (!active || time - last >= 1000 / 30) {
      const nearMargin = Math.abs(pointer.x - backdrop.width / 2) > 784 / 2 - 135;
      const energy = active && nearMargin ? clamp(1 - age / 630) : 0;
      if (backdrop.points.length && (fieldActive || energy)) drawField(time, energy);
      fieldActive = energy > 0;
      drawMap(time, active);
      pointer.speed = 0;
      last = time;
    }
    frame = active ? requestAnimationFrame(draw) : null;
  }

  function layout() {
    cancelAnimationFrame(frame);
    frame = null;
    pointer.time = -Infinity;
    pointer.speed = 0;
    plot = null;
    if (!map.clientWidth || !map.clientHeight || !field.clientWidth) return;
    backdrop = prepare(field);
    backdrop.points = margins(backdrop.width, backdrop.height);
    fieldActive = true;
    plot = terrain();
    draw(performance.now());
  }

  window.addEventListener('pointermove', event => {
    if (!plot || reduced.matches || event.pointerType === 'touch') return;
    const now = performance.now();
    const dt = now - pointer.time;
    const distance = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
    if (!distance) return;
    const speed = dt > 180 ? .55 : clamp(distance / Math.max(dt, 4) / 1.3);
    pointer.speed = Math.max(pointer.speed, speed);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.time = now;
    if (!frame) frame = requestAnimationFrame(draw);
  }, { passive: true });

  const resize = new ResizeObserver(layout);
  resize.observe(field);
  resize.observe(map);
  reduced.addEventListener('change', layout);
})();
