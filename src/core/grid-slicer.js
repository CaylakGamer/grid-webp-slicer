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
 * Verilen görseli eşit NxN ızgara hücrelerine böler ve her hücreyi ayrı bir
 * offscreen canvas üzerine birebir kopyalar. Orijinal görseli değiştirmez.
 *
 * @param {HTMLImageElement|ImageBitmap} image
 * @param {number} rows
 * @param {number} cols
 * @param {number} [padding=0]
 * @returns {Array<{ index: number, row: number, col: number, width: number, height: number, canvas: HTMLCanvasElement|OffscreenCanvas }>}
 */
export function sliceImageToCanvases(image, rows, cols, padding = 0) {
  const sourceImage = rows === undefined && image && typeof image === 'object' && 'image' in image
    ? image.image
    : image;
  const rects = calculateGridRects(image, rows, cols, padding);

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
