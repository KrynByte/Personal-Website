(() => {
  const canvas = document.querySelector('.noise-background');
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) return;
  const setTrailGrid = createNoiseTrail(canvas, context);

  const tileSize = 16;
  const whiteCounts = [0, 29, 64, 112, 160, 224, 256];
  const smooth = value => value * value * (3 - 2 * value);

  function gridValue(x, y, seed) {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + seed;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }

  function valueNoise(x, y, scale, seed) {
    const gx = x / scale;
    const gy = y / scale;
    const left = Math.floor(gx);
    const top = Math.floor(gy);
    const fx = smooth(gx - left);
    const fy = smooth(gy - top);
    const a = gridValue(left, top, seed);
    const b = gridValue(left + 1, top, seed);
    const c = gridValue(left, top + 1, seed);
    const d = gridValue(left + 1, top + 1, seed);
    const upper = a + (b - a) * fx;
    const lower = c + (d - c) * fx;
    return upper + (lower - upper) * fy;
  }

  function whiteCount(column, row, columns, rows) {
    const x = (column + .5) / columns;
    const y = (row + 1.5) / rows;
    const seed = 17431;
    const broad = valueNoise(x * 7, y * 7, 1.7, seed);
    const medium = valueNoise(x * 18 + 30, y * 18 - 11, 1.3, seed + 7919);
    const fine = valueNoise(x * 34 - 20, y * 34 + 9, 1.1, seed + 15401);
    const field = broad * .69 + medium * .23 + fine * .08;
    const vignette = Math.hypot((x - .5) * .76, (y - .5) * .8);
    const glow = Math.max(
      Math.exp(-1.7 * (((x - .30) / .34) ** 2 + ((y - .52) / .25) ** 2)),
      Math.exp(-1.7 * (((x - .68) / .25) ** 2 + ((y - .52) / .25) ** 2))
    );
    const linkDim = Math.max(
      Math.exp(-1.8 * (((x - .84) / .18) ** 2 + ((y - .72) / .27) ** 2)),
      Math.exp(-1.8 * (((x - .76) / .24) ** 2 + ((y - .72) / .27) ** 2))
    );
    const value = (field + (1 - field) * glow) * (1 - linkDim) - vignette * .2;
    const level = Math.max(0, Math.min(6, Math.floor(value * 7)));
    return whiteCounts[level];
  }

  function paintTile(image, column, row, count) {
    const { width, height, data } = image;
    const offset = (column * 73 + (row + 1) * 151) % 256;
    const top = row * tileSize, left = column * tileSize;
    for (let y = 0; y < tileSize && top + y < height; y++) {
      for (let x = 0; x < tileSize && left + x < width; x++) {
        const on = (x * 149 + y * 53 + offset) % 256 < count ? 255 : 0;
        const i = ((top + y) * width + left + x) * 4;
        data[i] = data[i + 1] = data[i + 2] = on;
        data[i + 3] = 255;
      }
    }
  }

  function draw() {
    const rect = canvas.getBoundingClientRect();
    // Draw one backing pixel per dither cell and let CSS scale it to roughly 3px.
    const width = Math.max(1, Math.ceil(rect.width / 3));
    const height = Math.max(1, Math.min(4096, Math.ceil(rect.height / 3)));
    canvas.width = width;
    canvas.height = height;
    const columns = Math.ceil(width / tileSize);
    const rows = Math.ceil(height / tileSize);
    const image = context.createImageData(width, height);
    const baseCounts = new Uint16Array(columns * rows);

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const count = whiteCount(column, row, columns, rows);
        baseCounts[row * columns + column] = count;
        paintTile(image, column, row, count);
      }
    }

    context.putImageData(image, 0, 0);
    setTrailGrid({ image, tileSize, cols: columns, rows, baseCounts, paintTile });
  }

  new ResizeObserver(draw).observe(canvas);
})();
