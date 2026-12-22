function createNoiseTrail(canvas, context, { touch = false, preventPan = false } = {}) {
  const duration = 3000;
  const radius = 1.5;
  const darkness = .78;
  const tiles = new Map();
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let grid, previousPointer, frame;

  function strengthAt(tile, time) {
    const elapsed = Math.max(0, Math.min(1, (time - tile.time) / duration));
    return tile.strength * (1 - elapsed * elapsed * (3 - 2 * elapsed));
  }

  function darkenNear(x, y, time) {
    const { cols, rows, baseCounts } = grid;
    for (let ty = Math.max(0, Math.floor(y - radius)); ty <= Math.min(rows - 1, Math.floor(y + radius)); ty++) {
      for (let tx = Math.max(0, Math.floor(x - radius)); tx <= Math.min(cols - 1, Math.floor(x + radius)); tx++) {
        const index = ty * cols + tx;
        if (!baseCounts[index]) continue;
        const strength = darkness * (1 - Math.hypot(tx + .5 - x, ty + .5 - y) / radius);
        const tile = tiles.get(index);
        if (strength > (tile ? strengthAt(tile, time) : 0)) {
          tiles.set(index, { tx, ty, time, strength, whiteCount: tile?.whiteCount ?? baseCounts[index] });
        }
      }
    }
  }

  function draw(time) {
    const { image, tileSize, baseCounts, paintTile } = grid;
    for (const [index, tile] of tiles) {
      const baseCount = baseCounts[index];
      const whiteCount = Math.round(baseCount * (1 - strengthAt(tile, time)));
      if (whiteCount !== tile.whiteCount) {
        paintTile(image, tile.tx, tile.ty, whiteCount);
        context.putImageData(image, 0, 0, tile.tx * tileSize, tile.ty * tileSize, tileSize, tileSize);
        tile.whiteCount = whiteCount;
      }
      if (whiteCount === baseCount) tiles.delete(index);
    }
    frame = tiles.size ? requestAnimationFrame(draw) : undefined;
  }

  const stage = canvas.parentElement;
  function trace({ clientX, clientY }, id) {
    if (!grid || reducedMotion.matches) return;
    const bounds = canvas.getBoundingClientRect();
    const localX = clientX - bounds.left, localY = clientY - bounds.top;
    if (localX < 0 || localY < 0 || localX >= bounds.width || localY >= bounds.height) {
      previousPointer = undefined;
      return;
    }
    const x = localX * grid.image.width / (bounds.width * grid.tileSize);
    const y = localY * grid.image.height / (bounds.height * grid.tileSize);
    // Start fresh when the input changes or the canvas moves with the page.
    const continuous = previousPointer?.id === id &&
      previousPointer.left === bounds.left && previousPointer.top === bounds.top;
    const start = continuous ? previousPointer : { x, y };
    const dx = x - start.x, dy = y - start.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2));
    const time = performance.now();
    for (let step = 1; step <= steps; step++) {
      darkenNear(start.x + dx * step / steps, start.y + dy * step / steps, time);
    }
    previousPointer = { id, x, y, left: bounds.left, top: bounds.top };
    if (tiles.size && frame === undefined) frame = requestAnimationFrame(draw);
  }
  // Use one input stream per finger, even when Safari also emits pointer events.
  const nativeTouch = touch && 'ontouchstart' in window;
  if (nativeTouch) {
    function traceTouch(event) {
      if (event.touches.length !== 1) {
        previousPointer = undefined;
        return;
      }
      // Reserve single-finger drags for the artwork, leaving taps and pinches alone.
      if (preventPan && event.type === 'touchmove' && event.cancelable) event.preventDefault();
      const finger = event.touches[0];
      trace(finger, `touch-${finger.identifier}`);
    }
    stage.addEventListener('touchstart', traceTouch, { passive: true });
    stage.addEventListener('touchmove', traceTouch, { passive: !preventPan });
    for (const type of ['touchend', 'touchcancel']) {
      stage.addEventListener(type, () => { previousPointer = undefined; }, { passive: true });
    }
  }

  function tracePointer(event) {
    if (!event.isPrimary || (!touch && event.pointerType !== 'mouse')) return;
    if (nativeTouch && event.pointerType === 'touch') return;
    trace(event, event.pointerId);
  }
  stage.addEventListener('pointermove', tracePointer, { passive: true });
  if (touch) stage.addEventListener('pointerdown', tracePointer, { passive: true });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) {
    stage.addEventListener(type, event => {
      if (previousPointer?.id === event.pointerId) previousPointer = undefined;
    });
  }

  return function setGrid(nextGrid) {
    grid = nextGrid;
    tiles.clear();
    previousPointer = undefined;
  };
}
