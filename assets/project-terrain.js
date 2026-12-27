(() => {
  const area = document.querySelector('.terrain-area');
  const canvas = area.querySelector('.terrain-field');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const random = (min, max) => min + Math.random() * (max - min);
  const tilt = Math.PI / 7;
  const sinTilt = Math.sin(tilt);
  const cosTilt = Math.cos(tilt);
  const gridSize = 29;
  const wells = [
    { x: random(-.42, -.14), z: random(-.28, .12), depth: random(.90, 1.08), spread: .26 },
    { x: random(.22, .47), z: random(.20, .43), depth: random(.58, .77), spread: .20 },
    { x: random(.16, .40), z: random(-.47, -.26), depth: random(.45, .64), spread: .22 },
  ];

  function terrainHeight(x, z) {
    return wells.reduce((height, well) => {
      const distanceSquared = (x - well.x) ** 2 + (z - well.z) ** 2;
      return height - well.depth * Math.exp(-distanceSquared / (2 * well.spread ** 2));
    }, 0);
  }

  const dots = Array.from({ length: gridSize ** 2 }, (_, index) => {
    const x = 2 * (index % gridSize) / (gridSize - 1) - 1;
    const z = 2 * Math.floor(index / gridSize) / (gridSize - 1) - 1;
    return { x: 0, y: 0, vx: 0, vy: 0, home: { x, z, y: terrainHeight(x, z) } };
  });
  const meanHeight = dots.reduce((sum, dot) => sum + dot.home.y, 0) / dots.length;

  const randomStart = () => ({ x: random(-1, 1), z: random(-1, 1) });
  const fallMs = 360;
  const rippleMs = 900;
  const trail = [];
  let marker = randomStart();
  // Let the grid form before the first drop.
  let fallElapsed = -650;
  let atMinimum = false;
  let rippleRemaining = 0;

  function dropMarker(point) {
    marker = point;
    trail.length = 0;
    fallElapsed = 0;
    atMinimum = false;
    rippleRemaining = 0;
  }

  function descend() {
    if (fallElapsed < fallMs) {
      fallElapsed = Math.min(fallMs, fallElapsed + tickMs);
      return;
    }
    if (atMinimum) {
      rippleRemaining = Math.max(0, rippleRemaining - tickMs);
      return;
    }

    // The negative gradient points toward a weighted average of the well centers.
    let dx = 0, dz = 0, total = 0;
    for (const well of wells) {
      const x = well.x - marker.x, z = well.z - marker.z;
      const variance = well.spread ** 2;
      const weight = well.depth * Math.exp(-(x * x + z * z) / (2 * variance)) / variance;
      dx += weight * x;
      dz += weight * z;
      total += weight;
    }
    // Normalize to cross flat edges, then ease to a stop near a minimum.
    const distance = Math.hypot(dx, dz) / total;
    if (distance < .001) {
      atMinimum = true;
      rippleRemaining = rippleMs;
      return;
    }
    const stepSize = Math.min(.035, .00032 * tickMs / distance) / total;
    const last = trail[trail.length - 1];
    if (!last || Math.hypot(marker.x - last.x, marker.z - last.z) >= .008) {
      trail.push({ ...marker });
    }
    marker.x += dx * stepSize;
    marker.z += dz * stepSize;
  }

  let width = 0;
  let height = 0;
  let angle = .35;
  let lastTime;
  let frameId;

  function step(snap = false) {
    const scale = Math.min(width * .32, height * .40, 225);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (const dot of dots) {
      // Rotate the terrain around its vertical axis, then project from a fixed tilt.
      const x = dot.home.x * cos - dot.home.z * sin;
      const z = dot.home.x * sin + dot.home.z * cos;
      const screenX = width / 2 + x * scale;
      const screenY = height / 2 + (z * sinTilt - (dot.home.y - meanHeight) * cosTilt) * scale;
      if (snap) {
        dot.x = screenX;
        dot.y = screenY;
        dot.vx = dot.vy = 0;
        continue;
      }
      const dx = screenX - dot.x;
      const dy = screenY - dot.y;
      const damping = .90 + .095 * Math.min(Math.hypot(dx, dy) / 100, 1);
      dot.vx = (dot.vx + dx * .004125) * damping;
      dot.vy = (dot.vy + dy * .004125) * damping;
      dot.x += dot.vx * .5;
      dot.y += dot.vy * .5;
    }
  }

  // Split each grid cell along the same diagonal for drawing and hit testing.
  function onGrid(point) {
    const u = (point.x + 1) * (gridSize - 1) / 2;
    const v = (point.z + 1) * (gridSize - 1) / 2;
    const col = Math.min(gridSize - 2, Math.floor(u));
    const row = Math.min(gridSize - 2, Math.floor(v));
    const index = row * gridSize + col;
    const du = u - col, dv = v - row;
    const a = dots[index], b = dots[index + 1], c = dots[index + gridSize];
    const d = dots[index + gridSize + 1];
    const interpolate = axis => du + dv <= 1
      ? a[axis] * (1 - du - dv) + b[axis] * du + c[axis] * dv
      : d[axis] * (du + dv - 1) + b[axis] * (1 - dv) + c[axis] * (1 - du);
    return { x: interpolate('x'), y: interpolate('y') };
  }

  function pickPoint(x, y) {
    let point;
    let frontHeight = -Infinity;
    function testTriangle(a, b, c) {
      // Barycentric coordinates recover the surface position from the projected triangle.
      const bx = b.x - a.x, by = b.y - a.y;
      const cx = c.x - a.x, cy = c.y - a.y;
      const det = bx * cy - by * cx;
      if (Math.abs(det) < 1e-8) return;
      const u = ((x - a.x) * cy - (y - a.y) * cx) / det;
      const v = ((y - a.y) * bx - (x - a.x) * by) / det;
      const w = 1 - u - v;
      if (u < 0 || v < 0 || w < 0) return;
      const interpolate = axis => a.home[axis] * w + b.home[axis] * u + c.home[axis] * v;
      // At a shared screen position the higher surface is closer to the viewer.
      const height = interpolate('y');
      if (height > frontHeight) {
        frontHeight = height;
        point = { x: interpolate('x'), z: interpolate('z') };
      }
    }
    for (let row = 0; row < gridSize - 1; row++) {
      for (let col = 0; col < gridSize - 1; col++) {
        const i = row * gridSize + col;
        testTriangle(dots[i], dots[i + 1], dots[i + gridSize]);
        testTriangle(dots[i + gridSize + 1], dots[i + 1], dots[i + gridSize]);
      }
    }
    return point;
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    const radius = Math.max(.8, Math.min(1.6, width * .32 * .009, height * .40 * .009));
    for (const dot of dots) {
      ctx.moveTo(dot.x + radius, dot.y);
      ctx.arc(dot.x, dot.y, radius, 0, 2 * Math.PI);
    }
    ctx.fill();

    if (fallElapsed < 0 && !reducedMotion.matches) return;
    const dot = onGrid(marker);
    if (fallElapsed < fallMs && !reducedMotion.matches) {
      const progress = fallElapsed / fallMs;
      const dropHeight = Math.min(height * .18, 72, Math.max(0, dot.y - radius * 3));
      dot.y -= dropHeight * (1 - progress ** 2);
    }
    if (rippleRemaining > 0) {
      const remaining = rippleRemaining / rippleMs;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, radius * (3 + 30 * (1 - remaining ** 2)), 0, 2 * Math.PI);
      ctx.strokeStyle = `rgba(255, 52, 52, ${.85 * remaining})`;
      ctx.lineWidth = radius * 1.5;
      ctx.stroke();
    }

    if (trail.length) {
      ctx.beginPath();
      for (const point of trail) {
        const { x, y } = onGrid(point);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(dot.x, dot.y);
      ctx.strokeStyle = 'rgba(255, 52, 52, .7)';
      ctx.lineWidth = radius * 1.4;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.fillStyle = '#ff3434';
    ctx.beginPath();
    ctx.arc(dot.x, dot.y, radius * 3, 0, 2 * Math.PI);
    ctx.fill();
  }

  const tickMs = 1000 / 180;
  let elapsed = 0;
  let entranceDelay = 180;
  function animate(time) {
    const delta = lastTime === undefined ? 0 : Math.min(time - lastTime, 50);
    lastTime = time;
    const hold = Math.min(entranceDelay, delta);
    entranceDelay -= hold;
    elapsed += delta - hold;
    while (elapsed >= tickMs) {
      angle = (angle + tickMs * .00024) % (2 * Math.PI);
      descend();
      step();
      elapsed -= tickMs;
    }
    draw();
    frameId = requestAnimationFrame(animate);
  }

  function resize() {
    const bounds = area.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const side = Math.min(bounds.width, bounds.height);
    const left = (bounds.width - side) / 2;
    const top = (bounds.height - side) / 2;
    for (const dot of dots) {
      dot.x = width ? dot.x * bounds.width / width : random(left, left + side);
      dot.y = height ? dot.y * bounds.height / height : random(top, top + side);
    }
    width = bounds.width;
    height = bounds.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reducedMotion.matches) step(true);
    draw();
  }

  function finishWithoutMotion() {
    fallElapsed = fallMs;
    // Keep the work bounded even for a start near a saddle point.
    for (let i = 0; i < 4000 && !atMinimum; i++) descend();
    rippleRemaining = 0;
  }

  function updateMotion() {
    cancelAnimationFrame(frameId);
    lastTime = undefined;
    if (reducedMotion.matches) {
      finishWithoutMotion();
      step(true);
      draw();
    } else {
      frameId = requestAnimationFrame(animate);
    }
  }

  area.querySelector('.terrain-drop').addEventListener('click', event => {
    const bounds = canvas.getBoundingClientRect();
    // Keyboard activation has no pointer location.
    const point = event.detail === 0 ? randomStart() : pickPoint(
      (event.clientX - bounds.left) * width / bounds.width,
      (event.clientY - bounds.top) * height / bounds.height
    );
    if (!point) return;
    dropMarker(point);
    if (reducedMotion.matches) finishWithoutMotion();
    draw();
  });
  reducedMotion.addEventListener('change', updateMotion);
  new ResizeObserver(resize).observe(area);
  resize();
  updateMotion();
})();
