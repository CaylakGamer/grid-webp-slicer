export const DEFAULT_CLEAN_OPTIONS = {
  threshold: 30,
  feather: 12,
  autoTrim: false,
  cornerSampleSize: 2,
  decontaminate: true,
};

function createCanvas(width, height, refCanvas) {
  const doc = refCanvas?.ownerDocument || document;
  const canvas = doc.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function detectCornerBackground(data, width, height, sampleSize = 2) {
  const sx = Math.min(Math.max(1, sampleSize), width);
  const sy = Math.min(Math.max(1, sampleSize), height);
  const corners = [
    [0, 0],
    [width - sx, 0],
    [0, height - sy],
    [width - sx, height - sy],
  ];

  const sampled = new Set();
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let totalWeight = 0;

  for (const [startX, startY] of corners) {
    for (let dy = 0; dy < sy; dy++) {
      const y = startY + dy;
      for (let dx = 0; dx < sx; dx++) {
        const x = startX + dx;
        const pixelIndex = y * width + x;
        if (sampled.has(pixelIndex)) continue;
        sampled.add(pixelIndex);

        const offset = pixelIndex * 4;
        const alpha = data[offset + 3];
        if (alpha === 0) continue;

        sumR += data[offset] * alpha;
        sumG += data[offset + 1] * alpha;
        sumB += data[offset + 2] * alpha;
        totalWeight += alpha;
      }
    }
  }

  if (totalWeight === 0) {
    return null;
  }

  return {
    r: sumR / totalWeight,
    g: sumG / totalWeight,
    b: sumB / totalWeight,
  };
}

function colorDistance(r, g, b, bg) {
  const dr = r - bg.r;
  const dg = g - bg.g;
  const db = b - bg.b;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

function clampByte(value) {
  return value < 0 ? 0 : value > 255 ? 255 : Math.round(value);
}

/**
 * Şeffaf dış boşlukları kırparak yeni bir <canvas> döndürür.
 * Görsel tamamen şeffafsa 1x1 şeffaf bir <canvas> döner.
 */
export function trimTransparentCanvas(canvas, alphaThreshold = 0) {
  const { width, height } = canvas;
  if (width === 0 || height === 0) {
    return createCanvas(1, 1, canvas);
  }

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const { data } = ctx.getImageData(0, 0, width, height);

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    const rowOffset = y * width;
    for (let x = 0; x < width; x++) {
      if (data[(rowOffset + x) * 4 + 3] > alphaThreshold) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return createCanvas(1, 1, canvas);
  }

  const trimmedWidth = maxX - minX + 1;
  const trimmedHeight = maxY - minY + 1;
  const outCanvas = createCanvas(trimmedWidth, trimmedHeight, canvas);
  const outCtx = outCanvas.getContext('2d');
  outCtx.drawImage(
    canvas,
    minX,
    minY,
    trimmedWidth,
    trimmedHeight,
    0,
    0,
    trimmedWidth,
    trimmedHeight
  );

  return outCanvas;
}

/**
 * Kaynak <canvas>'ı değiştirmeden arka planı temizlenmiş yeni bir <canvas> döndürür.
 */
export function cleanBackground(sourceCanvas, options = {}) {
  const config = { ...DEFAULT_CLEAN_OPTIONS, ...options };
  const threshold = Math.max(0, Number(config.threshold) || 0);
  const feather = Math.max(0, Number(config.feather) || 0);
  const maxReach = threshold + feather;

  const { width, height } = sourceCanvas;
  const outCanvas = createCanvas(Math.max(1, width), Math.max(1, height), sourceCanvas);
  if (width === 0 || height === 0) {
    return outCanvas;
  }

  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });
  outCtx.drawImage(sourceCanvas, 0, 0);

  const imageData = outCtx.getImageData(0, 0, width, height);
  const { data } = imageData;
  const bg = detectCornerBackground(data, width, height, config.cornerSampleSize);

  if (bg && maxReach > 0) {
    const totalPixels = width * height;
    const visited = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (index) => {
      if (visited[index]) return;
      visited[index] = 1;

      const offset = index * 4;
      const alpha = data[offset + 3];
      if (alpha === 0) {
        queue[tail++] = index;
        return;
      }

      const dist = colorDistance(data[offset], data[offset + 1], data[offset + 2], bg);
      if (dist <= threshold) {
        data[offset + 3] = 0;
        queue[tail++] = index;
      } else if (feather > 0 && dist < maxReach) {
        const t = (dist - threshold) / feather;
        const smoothAlpha = t * t * (3 - 2 * t);

        if (config.decontaminate) {
          const unmix = Math.max(smoothAlpha, 0.25);
          const bgFactor = 1 - smoothAlpha;
          data[offset] = clampByte((data[offset] - bgFactor * bg.r) / unmix);
          data[offset + 1] = clampByte((data[offset + 1] - bgFactor * bg.g) / unmix);
          data[offset + 2] = clampByte((data[offset + 2] - bgFactor * bg.b) / unmix);
        }

        data[offset + 3] = clampByte(alpha * smoothAlpha);
        queue[tail++] = index;
      }
    };

    for (let x = 0; x < width; x++) {
      tryEnqueue(x);
      if (height > 1) {
        tryEnqueue((height - 1) * width + x);
      }
    }
    for (let y = 1; y < height - 1; y++) {
      const rowOffset = y * width;
      tryEnqueue(rowOffset);
      if (width > 1) {
        tryEnqueue(rowOffset + width - 1);
      }
    }

    while (head < tail) {
      const current = queue[head++];
      const x = current % width;
      const y = (current - x) / width;

      if (x > 0) tryEnqueue(current - 1);
      if (x + 1 < width) tryEnqueue(current + 1);
      if (y > 0) tryEnqueue(current - width);
      if (y + 1 < height) tryEnqueue(current + width);
    }

    outCtx.putImageData(imageData, 0, 0);
  }

  if (config.autoTrim) {
    return trimTransparentCanvas(outCanvas);
  }

  return outCanvas;
}
