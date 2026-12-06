function createNoiseTrail(canvas, context) {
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
  stage.addEventListener('pointermove', event => {
    if (!grid || event.pointerType !== 'mouse' || reducedMotion.matches) return;
    const bounds = canvas.getBoundingClientRect();
    const localX = event.clientX - bounds.left, localY = event.clientY - bounds.top;
    if (localX < 0 || localY < 0 || localX >= bounds.width || localY >= bounds.height) {
      previousPointer = undefined;
      return;
    }
    const x = localX * grid.image.width / (bounds.width * grid.tileSize);
    const y = localY * grid.image.height / (bounds.height * grid.tileSize);
    // Break the trail across scroll jumps on backgrounds that move with the page.
    if (previousPointer?.left !== bounds.left || previousPointer?.top !== bounds.top) previousPointer = undefined;
    const start = previousPointer ?? { x, y };
    const dx = x - start.x, dy = y - start.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) * 2));
    const time = performance.now();
    for (let step = 1; step <= steps; step++) {
      darkenNear(start.x + dx * step / steps, start.y + dy * step / steps, time);
    }
    previousPointer = { x, y, left: bounds.left, top: bounds.top };
    if (tiles.size && frame === undefined) frame = requestAnimationFrame(draw);
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { previousPointer = undefined; });

  return function setGrid(nextGrid) {
    grid = nextGrid;
    tiles.clear();
    previousPointer = undefined;
  };
}
