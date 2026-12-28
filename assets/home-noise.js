// Gradient noise assigns one of seven brightness levels to every tile.
// Each tile is 16x16 binary pixels, so the full image remains 1-bit.
const canvas = document.querySelector('#noise');
const ctx = canvas.getContext('2d', { alpha: false });
const stage = canvas.parentElement;
const isHome = stage.classList.contains('stage');
const setTrailGrid = createNoiseTrail(canvas, ctx, {
  touch: true, preventPan: isHome, idlePath: isHome ? createIdlePath : null,
});

// Travel between opposite edges. Blend two waves around a gently drifting
// centerline, leaving enough room for both waves inside the other two edges.
function createIdlePath(width, height) {
  const horizontal = Math.random() < .5;
  const reverse = Math.random() < .5;
  const start = .25 + Math.random() * .5;
  const end = .25 + Math.random() * .5;
  const phase = Math.random() * 2 * Math.PI;
  const turns = 1.4 + Math.random() * 1.4;
  const amplitude = Math.min(.17, .11 * (horizontal ? width / height : height / width));
  return t => {
    const along = reverse ? 1 - t : t;
    const angle = t * turns * 2 * Math.PI;
    const wave = Math.sin(angle + phase) + .35 * Math.sin(2.3 * angle - phase);
    const across = start + (end - start) * t + amplitude * wave;
    return horizontal ? { x: along * width, y: across * height }
      : { x: across * width, y: along * height };
  };
}
const identity = stage.querySelector('.identity');
const pageLinks = stage.querySelector('.page-links');
const seed = crypto.getRandomValues(new Uint32Array(1))[0] || Date.now();
const TILE = 16;
// Number of white pixels in each 256-pixel tile. Intermediate densities
// are spread evenly using an offset permutation, avoiding a bright clump.
const WHITE_COUNTS = [0, 29, 64, 112, 160, 224, 256];
function smooth(t) { return t * t * (3 - 2 * t); }
function valueNoise(x, y, scale, seed) {
  const gx = x / scale, gy = y / scale;
  const x0 = Math.floor(gx), y0 = Math.floor(gy);
  const fx = smooth(gx - x0), fy = smooth(gy - y0);
  const at = (ix, iy) => {
    // Stable pseudo-random lattice values, independent of traversal order.
    let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + seed;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const a = at(x0, y0), b = at(x0 + 1, y0);
  const c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
  const top = a + (b - a) * fx, bottom = c + (d - c) * fx;
  return top + (bottom - top) * fy;
}
function paintTile(image, tx, ty, micro, whiteCount) {
  const { width, height, data } = image;
  // A modular permutation distributes the selected pixel ranks throughout
  // the tile; tile offsets vary the pattern while preserving its density.
  const offset = (tx * 73 + ty * 151) % 256;
  for (let py = 0; py < TILE; py++) for (let px = 0; px < TILE; px++) {
    const rank = (px * 149 + py * 53 + offset) % 256;
    const on = rank < whiteCount ? 255 : 0;
    const left = (tx * TILE + px) * micro, top = (ty * TILE + py) * micro;
    for (let dy = 0; dy < micro && top + dy < height; dy++) {
      for (let dx = 0; dx < micro && left + dx < width; dx++) {
        const i = ((top + dy) * width + left + dx) * 4;
        data[i] = data[i + 1] = data[i + 2] = on;
        data[i + 3] = 255;
      }
    }
  }
}
function textMasks(tileSizeCss, stageRect) {
  const masks = [];
  const addMask = (element, whiteCount, padding = 0) => {
    const rect = element.getBoundingClientRect();
    const left = rect.left - stageRect.left - padding;
    const right = rect.right - stageRect.left + padding;
    const top = rect.top - stageRect.top - padding;
    const bottom = rect.bottom - stageRect.top + padding;
    masks.push({
      left: Math.floor(left / tileSizeCss),
      right: Math.ceil(right / tileSizeCss) - 1,
      top: Math.floor(top / tileSizeCss),
      bottom: Math.ceil(bottom / tileSizeCss) - 1,
      whiteCount,
    });
  };
  if (identity) addMask(identity, TILE * TILE, 8);
  pageLinks?.querySelectorAll('a').forEach(link => addMask(link, 0));
  return masks;
}
function draw() {
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const stageRect = stage.getBoundingClientRect();
  const w = Math.max(1, Math.floor(stageRect.width * dpr));
  const h = Math.max(1, Math.floor(stageRect.height * dpr));
  canvas.width = w; canvas.height = h;
  // Each large square is a 16x16 micro-pixel tile. Scale tile size with
  // the display, keeping individual squares visibly larger than the sample.
  const micro = Math.max(2, Math.round(3 * dpr));
  const tileSize = TILE * micro;
  const tileSizeCss = tileSize / dpr;
  if (identity) {
    identity.style.transform = 'none';
    const identityRect = identity.getBoundingClientRect();
    const identityCol = Math.floor((identityRect.left - stageRect.left - 8) / tileSizeCss);
    const identityX = stageRect.left + (identityCol + .5) * tileSizeCss;
    const identityY = stageRect.top + Math.max(8, stageRect.height * .4 - identityRect.height / 2 - tileSizeCss / 2);
    identity.style.transform = `translate(${identityX - identityRect.left}px, ${identityY - identityRect.top}px)`;
  }
  if (pageLinks) pageLinks.style.transform = `translateY(${tileSizeCss / 2}px)`;
  const masks = textMasks(tileSizeCss, stageRect);
  const cols = Math.ceil(w / tileSize), rows = Math.ceil(h / tileSize);
  const image = ctx.createImageData(w, h);
  const baseCounts = new Uint16Array(cols * rows);
  for (let ty = 0; ty < rows; ty++) for (let tx = 0; tx < cols; tx++) {
    const nx = (tx + .5) / cols, ny = (ty + .5) / rows;
    const broad = valueNoise(nx * 7, ny * 7, 1.7, seed);
    const medium = valueNoise(nx * 18 + 30, ny * 18 - 11, 1.3, seed + 7919);
    const fine = valueNoise(nx * 34 - 20, ny * 34 + 9, 1.1, seed + 15401);
    const field = broad * .69 + medium * .23 + fine * .08;
    const vignette = Math.hypot((nx - .5) * .76, (ny - .5) * .8);
    // Soft text-localized lift multiplies the noise field toward white.
    const textGlow = Math.max(
      Math.exp(-(((nx - .30) / .34) ** 2 + ((ny - .52) / .25) ** 2) * 1.7),
      Math.exp(-(((nx - .68) / .25) ** 2 + ((ny - .52) / .25) ** 2) * 1.7)
    );
    const liftedField = field + (1 - field) * textGlow;
    // A second smooth gradient dims the noise to black around the links.
    const linkDim = Math.max(
      Math.exp(-(((nx - .84) / .18) ** 2 + ((ny - .72) / .27) ** 2) * 1.8),
      Math.exp(-(((nx - .76) / .24) ** 2 + ((ny - .72) / .27) ** 2) * 1.8)
    );
    const value = Math.max(0, Math.min(1, liftedField * (1 - linkDim) - vignette * .2));
    const level = Math.min(6, Math.floor(value * 7));
    const textMask = masks.find(mask => tx >= mask.left && tx <= mask.right && ty >= mask.top && ty <= mask.bottom);
    const whiteCount = textMask?.whiteCount ?? WHITE_COUNTS[level];
    paintTile(image, tx, ty, micro, whiteCount);
    baseCounts[ty * cols + tx] = whiteCount;
  }
  ctx.putImageData(image, 0, 0);
  setTrailGrid({
    image, tileSize, cols, rows, baseCounts,
    paintTile: (image, tx, ty, count) => paintTile(image, tx, ty, micro, count),
  });
}

addEventListener('resize', draw, { passive: true });
draw();
// Measure again once the web fonts have settled on the first load.
document.fonts.ready.then(draw);
