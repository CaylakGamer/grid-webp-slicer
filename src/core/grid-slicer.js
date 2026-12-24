/**
 * Verilen kaynak nesnesinden (HTMLImageElement, ImageBitmap, Canvas veya boyut nesnesi)
 * piksel cinsinden genişlik ve yüksekliği güvenli biçimde çıkarır.
 *
 * @param {HTMLImageElement|ImageBitmap|HTMLCanvasElement|{width:number,height:number}} source
 * @returns {{ width: number, height: number }}
 */
function resolveDimensions(source) {
  if (!source || typeof source !== 'object') {
    throw new TypeError('Geçerli bir görsel kaynağı veya boyut nesnesi gerekli.');
  }

  const rawWidth = 'naturalWidth' in source && source.naturalWidth > 0
    ? source.naturalWidth
    : source.width;
  const rawHeight = 'naturalHeight' in source && source.naturalHeight > 0
    ? source.naturalHeight
    : source.height;

  const width = Math.round(Number(rawWidth));
  const height = Math.round(Number(rawHeight));

  if (!Number.isFinite(width) || width < 1 || !Number.isFinite(height) || height < 1) {
    throw new RangeError('Görsel genişlik ve yüksekliği pozitif tam sayı olmalıdır.');
  }

  return { width, height };
}

/**
 * Çalışma ortamına uygun yeni bir offscreen canvas üretir.
 *
 * @param {number} width
 * @param {number} height
 * @returns {HTMLCanvasElement|OffscreenCanvas}
 */
function createCellCanvas(width, height) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(width, height);
  }

  throw new Error('Bu ortamda Canvas oluşturulamıyor.');
}

/**
 * Görsel boyutlarına, satır/sütun sayısına ve opsiyonel iç boşluğa (padding) göre
 * piksel kayması yapmayan hücre sınırlarını hesaplar.
 *
 * Hem `(imageOrSource, rows, cols, padding)` hem de `(width, height, rows, cols, padding)`
 * imzalarını destekler.
 *
 * @param {number|HTMLImageElement|ImageBitmap|{width:number,height:number}} sourceOrWidth
 * @param {number} rowsOrHeight
 * @param {number} colsOrRows
 * @param {number} [paddingOrCols=0]
 * @param {number} [maybePadding=0]
 * @returns {Array<{ index: number, row: number, col: number, x: number, y: number, width: number, height: number }>}
 */
export function calculateGridRects(
  sourceOrWidth,
  rowsOrHeight,
  colsOrRows,
  paddingOrCols = 0,
  maybePadding = 0
) {
  let totalWidth;
  let totalHeight;
  let rows;
  let cols;
  let padding;

  if (typeof sourceOrWidth === 'number') {
    totalWidth = Math.round(Number(sourceOrWidth));
    totalHeight = Math.round(Number(rowsOrHeight));
    rows = colsOrRows;
    cols = paddingOrCols;
    padding = maybePadding;
  } else if (sourceOrWidth && typeof sourceOrWidth === 'object' && rowsOrHeight === undefined) {
    const dims = resolveDimensions(sourceOrWidth.image ?? sourceOrWidth);
    totalWidth = dims.width;
    totalHeight = dims.height;
    rows = sourceOrWidth.rows;
    cols = sourceOrWidth.cols;
    padding = sourceOrWidth.padding ?? 0;
  } else {
    const dims = resolveDimensions(sourceOrWidth);
    totalWidth = dims.width;
    totalHeight = dims.height;
    rows = rowsOrHeight;
    cols = colsOrRows;
    padding = paddingOrCols;
  }

  if (!Number.isFinite(totalWidth) || totalWidth < 1 || !Number.isFinite(totalHeight) || totalHeight < 1) {
    throw new RangeError('Görsel genişlik ve yüksekliği pozitif olmalıdır.');
  }

  const rowCount = Math.trunc(Number(rows));
  const colCount = Math.trunc(Number(cols));

  if (!Number.isFinite(rowCount) || rowCount < 1 || !Number.isFinite(colCount) || colCount < 1) {
    throw new RangeError('Satır ve sütun değerleri en az 1 olmalıdır.');
  }

  const pad = Math.max(0, Math.round(Number(padding) || 0));
  const rects = [];
  let index = 0;

  for (let row = 0; row < rowCount; row += 1) {
    const y0 = Math.round((row * totalHeight) / rowCount);
    const y1 = Math.round(((row + 1) * totalHeight) / rowCount);
    const outerHeight = Math.max(1, y1 - y0);
    const padY = Math.min(pad, Math.max(0, Math.floor((outerHeight - 1) / 2)));
    const y = Math.min(totalHeight - 1, y0 + padY);
    const height = Math.max(1, outerHeight - padY * 2);

    for (let col = 0; col < colCount; col += 1) {
      const x0 = Math.round((col * totalWidth) / colCount);
      const x1 = Math.round(((col + 1) * totalWidth) / colCount);
      const outerWidth = Math.max(1, x1 - x0);
      const padX = Math.min(pad, Math.max(0, Math.floor((outerWidth - 1) / 2)));
      const x = Math.min(totalWidth - 1, x0 + padX);
      const width = Math.max(1, outerWidth - padX * 2);

      rects.push({
        index,
        row,
        col,
        x,
        y,
        width,
        height,
      });

      index += 1;
    }
  }

  return rects;
}

/**
 * Görsel boyutlarına, satır/sütun sayısına ve opsiyonel dış kırpma payı ile
 * hücre içi tıraşlama değerlerine göre aktif kesim alanını ve her hücrenin
 * dış/tıraşlanmış dikdörtgenlerini hesaplar. Piksel kayması yapmaz ve hiçbir
 * dikdörtgen görsel sınırlarının dışına taşmaz.
 *
 * @param {number} width
 * @param {number} height
 * @param {number} rows
 * @param {number} cols
 * @param {object} [options={}]
 * @param {number} [options.marginTop=0] Üst dış kırpma payı (yüzde, 0-45)
 * @param {number} [options.marginRight=0] Sağ dış kırpma payı (yüzde, 0-45)
 * @param {number} [options.marginBottom=0] Alt dış kırpma payı (yüzde, 0-45)
 * @param {number} [options.marginLeft=0] Sol dış kırpma payı (yüzde, 0-45)
 * @param {number} [options.cellInset=0] Hücre içi kenar tıraşlama (yüzde, 0-25)
 * @returns {{ cropRect: { x: number, y: number, width: number, height: number }, cells: Array<{ index: number, row: number, col: number, outerRect: { x: number, y: number, width: number, height: number }, innerRect: { x: number, y: number, width: number, height: number } }> }}
 */
export function calculateGridLayout(width, height, rows, cols, options = {}) {
  const totalWidth = Math.round(Number(width));
  const totalHeight = Math.round(Number(height));
  const rowCount = Math.trunc(Number(rows));
  const colCount = Math.trunc(Number(cols));

  if (!Number.isFinite(totalWidth) || totalWidth < 1 || !Number.isFinite(totalHeight) || totalHeight < 1) {
    throw new RangeError('Görsel genişlik ve yüksekliği pozitif olmalıdır.');
  }

  if (!Number.isFinite(rowCount) || rowCount < 1 || !Number.isFinite(colCount) || colCount < 1) {
    throw new RangeError('Satır ve sütun değerleri en az 1 olmalıdır.');
  }

  const normalizePct = (value, max) => {
    const numeric = Number(value);
    if (!Number.isFinite(numeric) || numeric <= 0) {
      return 0;
    }
    return Math.min(numeric, max);
  };

  let marginLeft = normalizePct(options.marginLeft ?? 0, 45);
  let marginRight = normalizePct(options.marginRight ?? 0, 45);
  let marginTop = normalizePct(options.marginTop ?? 0, 45);
  let marginBottom = normalizePct(options.marginBottom ?? 0, 45);

  const horizontalTotal = marginLeft + marginRight;
  if (horizontalTotal > 90) {
    const factor = 90 / horizontalTotal;
    marginLeft *= factor;
    marginRight *= factor;
  }

  const verticalTotal = marginTop + marginBottom;
  if (verticalTotal > 90) {
    const factor = 90 / verticalTotal;
    marginTop *= factor;
    marginBottom *= factor;
  }

  const cropX = Math.min(Math.round((totalWidth * marginLeft) / 100), totalWidth - 1);
  const cropY = Math.min(Math.round((totalHeight * marginTop) / 100), totalHeight - 1);
  const rightPx = Math.min(Math.round((totalWidth * marginRight) / 100), Math.max(0, totalWidth - cropX - 1));
  const bottomPx = Math.min(Math.round((totalHeight * marginBottom) / 100), Math.max(0, totalHeight - cropY - 1));
  const cropRightEdge = totalWidth - rightPx;
  const cropBottomEdge = totalHeight - bottomPx;
  const cropRect = {
    x: cropX,
    y: cropY,
    width: Math.max(1, cropRightEdge - cropX),
    height: Math.max(1, cropBottomEdge - cropY),
  };

  const insetPct = normalizePct(options.cellInset ?? 0, 25);
  const cells = [];
  let index = 0;

  for (let row = 0; row < rowCount; row += 1) {
    const outerY0 = cropRect.y + Math.round((row * cropRect.height) / rowCount);
    const outerY1 = cropRect.y + Math.round(((row + 1) * cropRect.height) / rowCount);
    const outerHeight = Math.max(1, outerY1 - outerY0);

    for (let col = 0; col < colCount; col += 1) {
      const outerX0 = cropRect.x + Math.round((col * cropRect.width) / colCount);
      const outerX1 = cropRect.x + Math.round(((col + 1) * cropRect.width) / colCount);
      const outerWidth = Math.max(1, outerX1 - outerX0);

      const outerRect = { x: outerX0, y: outerY0, width: outerWidth, height: outerHeight };
      const insetX = Math.min(
        Math.round((outerWidth * insetPct) / 100),
        Math.floor((outerWidth - 1) / 2)
      );
      const insetY = Math.min(
        Math.round((outerHeight * insetPct) / 100),
        Math.floor((outerHeight - 1) / 2)
      );

      const innerRect = {
        x: outerX0 + insetX,
        y: outerY0 + insetY,
        width: Math.max(1, outerWidth - insetX * 2),
        height: Math.max(1, outerHeight - insetY * 2),
      };

      cells.push({ index, row, col, outerRect, innerRect });
      index += 1;
    }
  }

  return { cropRect, cells };
}

/**
 * Verilen görseli eşit NxN ızgara hücrelerine böler ve her hücreyi ayrı bir
 * offscreen canvas üzerine birebir kopyalar. Orijinal görseli değiştirmez.
 *
 * Geriye dönük uyum: 4. parametre sayısal gönderilirse eski piksel tabanlı
 * `padding` davranışı korunur; nesne gönderilirse yüzde tabanlı dış kırpma
 * payı ve hücre içi tıraşlama seçenekleri uygulanır.
 *
 * @param {HTMLImageElement|ImageBitmap} image
 * @param {number} rows
 * @param {number} cols
 * @param {number|object} [options=0]
 * @returns {Array<{ index: number, row: number, col: number, width: number, height: number, canvas: HTMLCanvasElement|OffscreenCanvas }>}
 */
export function sliceImageToCanvases(image, rows, cols, options = {}) {
  const sourceImage = rows === undefined && image && typeof image === 'object' && 'image' in image
    ? image.image
    : image;

  if (typeof options === 'number') {
    const rects = calculateGridRects(image, rows, cols, options);

    return rects.map(({ index, row, col, x, y, width, height }) => {
      const canvas = createCellCanvas(width, height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      if (!ctx) {
        throw new Error('Canvas 2D bağlamı alınamadı.');
      }

      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(sourceImage, x, y, width, height, 0, 0, width, height);

      return {
        index,
        row,
        col,
        width,
        height,
        canvas,
      };
    });
  }

  const dims = resolveDimensions(sourceImage);
  const layout = calculateGridLayout(dims.width, dims.height, rows, cols, options);

  return layout.cells.map(({ index, row, col, innerRect }) => {
    const width = innerRect.width;
    const height = innerRect.height;
    const canvas = createCellCanvas(width, height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (!ctx) {
      throw new Error('Canvas 2D bağlamı alınamadı.');
    }

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(sourceImage, innerRect.x, innerRect.y, width, height, 0, 0, width, height);

    return {
      index,
      row,
      col,
      width,
      height,
      canvas,
    };
  });
}
