(() => {
  const canvas = document.querySelector('#field'), ctx = canvas.getContext('2d');
  const cubeFrame = canvas.parentElement;
  const area = cubeFrame.parentElement, count = 400, particles = [];
  const graphCanvas = area.querySelector('.cube-graph');
  const graph = graphCanvas.getContext('2d');
  const scatterButton = area.querySelector('.cube-scatter');
  const ticksPerFrame = 3;
  const historyDuration = 12_000, sampleInterval = 100;
  const graphMax = 350, graphLineWidth = 4;
  const samples = [];
  let width = 1, height = 1, dpr = 1, angle = 0;
  let centerX = 0, cubeScale = 1;
  const rand = (a, b) => a + Math.random() * (b - a);
  function target() {
    const face = Math.floor(Math.random() * 6);
    const edgeWeightedCoordinate = () => {
      // The cubic bias pulls uniformly sampled coordinates toward either edge.
      const value = rand(-1, 1);
      return Math.sign(value) * (1 - Math.pow(1 - Math.abs(value), 3));
    };
    const u = edgeWeightedCoordinate(), v = edgeWeightedCoordinate();
    const p = [[1,u,v],[-1,u,v],[u,1,v],[u,-1,v],[u,v,1],[u,v,-1]][face];
    return p;
  }
  for (let i = 0; i < count; i++) particles.push({ x: 0, y: 0, vx: 0, vy: 0, home: target() });
  // Every dot is generated the same way, so keep a stable subset for the trace.
  const errorParticles = particles.slice(0, 30);
  function resize() {
    const box = area.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
    const frameBox = cubeFrame.getBoundingClientRect();
    centerX = frameBox.left - box.left + frameBox.width / 2;
    cubeScale = frameBox.width * .2436;
    width = box.width; height = box.height;
    canvas.width = graphCanvas.width = Math.round(width*dpr);
    canvas.height = graphCanvas.height = Math.round(height*dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    graph.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of particles) {
      if (!p.started) { p.x = Math.random() * width; p.y = Math.random() * height; p.started = true; }
    }
  }
  function project(p) {
    const c = Math.cos(angle), s = Math.sin(angle);
    const x = p[0]*c - p[2]*s, z = p[0]*s + p[2]*c;
    const cy = Math.cos(angle*.73), sy = Math.sin(angle*.73), y = p[1]*cy-z*sy, depth = p[1]*sy+z*cy;
    const perspective = 1/(1+depth*.22);
    return [centerX+x*cubeScale*perspective, height/2+y*cubeScale*perspective];
  }
  function drawErrorGraph(time, meanError) {
    const lastSample = samples.at(-1);
    if (lastSample && time - lastSample.time > historyDuration) samples.length = 0;
    const liveSample = { time, error: meanError };
    if (!lastSample || time - lastSample.time >= sampleInterval) {
      samples.push(liveSample);
    }
    const startTime = time - historyDuration;
    // Keep a point just offscreen so the trace scrolls cleanly through the left edge.
    while (samples.length > 1 && samples[1].time < startTime) samples.shift();

    const inset = graphLineWidth / 2;
    const plotHeight = height - graphLineWidth;
    graph.clearRect(0, 0, width, height);
    if (width <= 0 || plotHeight <= 0) return;

    graph.strokeStyle = '#fff';
    graph.lineWidth = graphLineWidth;
    graph.lineCap = 'round';
    graph.lineJoin = 'round';
    const xFor = sample => (sample.time - startTime) / historyDuration * width;
    const yFor = sample => inset + (1 - Math.min(sample.error, graphMax) / graphMax) * plotHeight;
    const trace = samples.at(-1) === liveSample ? samples : [...samples, liveSample];
    let previousX = xFor(trace[0]), previousY = yFor(trace[0]);
    graph.beginPath();
    graph.moveTo(previousX, previousY);
    for (let index = 1; index < trace.length; index++) {
      const x = xFor(trace[index]), y = yFor(trace[index]);
      const dx = x - previousX, dy = y - previousY;
      // Keep the handles close to the straight segment for a lightly smoothed trace.
      graph.bezierCurveTo(previousX + .375 * dx, previousY + .25 * dy, x - .375 * dx, y - .25 * dy, x, y);
      previousX = x;
      previousY = y;
    }
    graph.stroke();
  }

  function frame(time) {
    for (let tick = 0; tick < ticksPerFrame; tick++) {
      angle += .0033333333333333335;
      for (const p of particles) {
        const [tx,ty] = project(p.home);
        // Spring-like gravity with damping, advanced at the faster tick rate.
        const dx = tx-p.x, dy = ty-p.y, distance = Math.hypot(dx,dy);
        p.vx += dx*.004125; p.vy += dy*.004125;
        const damping = .90 + .095 * Math.min(distance/100, 1);
        p.vx *= damping; p.vy *= damping; p.x += p.vx*.5; p.y += p.vy*.5;
      }
    }
    let totalError = 0;
    for (const p of errorParticles) {
      const [tx, ty] = project(p.home);
      totalError += Math.hypot(tx - p.x, ty - p.y);
    }
    drawErrorGraph(time, totalError / errorParticles.length);
    ctx.clearRect(0,0,width,height); ctx.fillStyle = '#fff';
    for (const p of particles) {
      ctx.beginPath(); ctx.arc(p.x,p.y,1.7,0,Math.PI*2); ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  scatterButton.addEventListener('click', () => {
    for (const p of particles) {
      p.vx = rand(-4,4); p.vy = rand(-4,4); p.home = target();
    }
  });
  new ResizeObserver(resize).observe(area);
  resize();
  requestAnimationFrame(frame);
})();
