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
  const resolution = 29;
  const peaks = [
    { x: random(-.42, -.14), z: random(-.28, .12), height: random(.90, 1.08), spread: .26 },
    { x: random(.22, .47), z: random(.20, .43), height: random(.58, .77), spread: .20 },
    { x: random(.16, .40), z: random(-.47, -.26), height: random(.45, .64), spread: .22 },
  ];

  function terrainHeight(x, z) {
    return peaks.reduce((height, peak) => {
      const distanceSquared = (x - peak.x) ** 2 + (z - peak.z) ** 2;
      return height + peak.height * Math.exp(-distanceSquared / (2 * peak.spread ** 2));
    }, 0);
  }

  const targets = [];
  for (let row = 0; row < resolution; row++) {
    for (let column = 0; column < resolution; column++) {
      const x = 2 * column / (resolution - 1) - 1;
      const z = 2 * row / (resolution - 1) - 1;
      targets.push({ x, z, y: terrainHeight(x, z) });
    }
  }
  const meanHeight = targets.reduce((sum, dot) => sum + dot.y, 0) / targets.length;
  for (const target of targets) target.y -= meanHeight;

  const dots = targets.map(home => ({ home, x: 0, y: 0, vx: 0, vy: 0 }));
  function shuffleTargets() {
    // A random cyclic permutation gives every dot a different home.
    for (let i = dots.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * i);
      [dots[i].home, dots[j].home] = [dots[j].home, dots[i].home];
    }
  }
  shuffleTargets();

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
      const screenY = height / 2 + (z * sinTilt - dot.home.y * cosTilt) * scale;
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
  }

  const tickMs = 1000 / 180;
  let elapsed = 0;
  function animate(time) {
    const delta = lastTime === undefined ? 0 : Math.min(time - lastTime, 50);
    lastTime = time;
    elapsed += delta;
    while (elapsed >= tickMs) {
      angle = (angle + tickMs * .00024) % (2 * Math.PI);
      step();
      elapsed -= tickMs;
    }
    draw();
    frameId = requestAnimationFrame(animate);
  }

  function resize() {
    const bounds = area.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    for (const dot of dots) {
      dot.x = width ? dot.x * bounds.width / width : random(0, bounds.width);
      dot.y = height ? dot.y * bounds.height / height : random(0, bounds.height);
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

  function updateMotion() {
    cancelAnimationFrame(frameId);
    lastTime = undefined;
    if (reducedMotion.matches) { step(true); draw(); }
    else frameId = requestAnimationFrame(animate);
  }

  area.querySelector('.terrain-scatter').addEventListener('click', () => {
    shuffleTargets();
    for (const dot of dots) {
      dot.vx = random(-4, 4);
      dot.vy = random(-4, 4);
    }
  });
  reducedMotion.addEventListener('change', updateMotion);
  new ResizeObserver(resize).observe(area);
  resize();
  updateMotion();
})();
