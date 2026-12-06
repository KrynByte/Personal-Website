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

  const dots = [];
  for (let row = 0; row < resolution; row++) {
    for (let column = 0; column < resolution; column++) {
      const x = 2 * column / (resolution - 1) - 1;
      const z = 2 * row / (resolution - 1) - 1;
      dots.push({ x, z, y: terrainHeight(x, z) });
    }
  }
  const meanHeight = dots.reduce((sum, dot) => sum + dot.y, 0) / dots.length;
  for (const dot of dots) dot.y -= meanHeight;

  let width = 0;
  let height = 0;
  let angle = .35;
  let lastTime;
  let frameId;

  function draw() {
    const scale = Math.min(width * .32, height * .40, 225);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    for (const dot of dots) {
      // Rotate the terrain around its vertical axis, then project from a fixed tilt.
      const x = dot.x * cos - dot.z * sin;
      const z = dot.x * sin + dot.z * cos;
      const screenX = width / 2 + x * scale;
      const screenY = height / 2 + (z * sinTilt - dot.y * cosTilt) * scale;
      const radius = Math.max(.8, Math.min(1.6, scale * .009));
      ctx.moveTo(screenX + radius, screenY);
      ctx.arc(screenX, screenY, radius, 0, 2 * Math.PI);
    }
    ctx.fill();
  }

  function animate(time) {
    const delta = lastTime === undefined ? 0 : Math.min(time - lastTime, 50);
    lastTime = time;
    angle = (angle + delta * .00024) % (2 * Math.PI);
    draw();
    frameId = requestAnimationFrame(animate);
  }

  function resize() {
    const bounds = area.getBoundingClientRect();
    width = bounds.width;
    height = bounds.height;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }

  function updateMotion() {
    cancelAnimationFrame(frameId);
    lastTime = undefined;
    if (reducedMotion.matches) draw();
    else frameId = requestAnimationFrame(animate);
  }

  reducedMotion.addEventListener('change', updateMotion);
  new ResizeObserver(resize).observe(area);
  resize();
  updateMotion();
})();
