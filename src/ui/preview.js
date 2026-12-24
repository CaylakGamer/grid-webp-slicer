import { t } from '../i18n.js';
import { calculateGridLayout } from '../core/grid-slicer.js';

const MAX_PREVIEW_DIMENSION = 1400;
const CHECKERBOARD_IMAGE =
  'linear-gradient(45deg, #d1d5db 25%, transparent 25%, transparent 75%, #d1d5db 75%), ' +
  'linear-gradient(45deg, #d1d5db 25%, transparent 25%, transparent 75%, #d1d5db 75%)';
const CHECKERBOARD_SIZE = '16px 16px';
const CHECKERBOARD_POSITION = '0 0, 8px 8px';

let trackedObjectUrls = [];

export function renderGridOverlay(image, rows, cols, options = {}) {
  const canvas = document.getElementById('preview-canvas');
  if (!canvas) {
    return;
  }

  const stage = document.getElementById('preview-stage');
  const emptyHint = document.getElementById('preview-empty');
  const meta = document.getElementById('preview-meta');
  const dimensions = getImageDimensions(image);

  if (dimensions.width <= 0 || dimensions.height <= 0) {
    showEmptyPreview(canvas, emptyHint, meta);
    return;
  }

  const context = canvas.getContext('2d');
  if (!context) {
    showEmptyPreview(canvas, emptyHint, meta);
    return;
  }

  const safeRows = normalizeGridCount(rows);
  const safeCols = normalizeGridCount(cols);
  const availableWidth = getContentWidth(stage);
  const maxWidth = availableWidth > 0
    ? Math.min(availableWidth, MAX_PREVIEW_DIMENSION)
    : MAX_PREVIEW_DIMENSION;
  const scale = Math.min(
    1,
    maxWidth / dimensions.width,
    MAX_PREVIEW_DIMENSION / dimensions.width,
    MAX_PREVIEW_DIMENSION / dimensions.height
  );
  const drawWidth = Math.max(1, Math.round(dimensions.width * scale));
  const drawHeight = Math.max(1, Math.round(dimensions.height * scale));

  canvas.width = drawWidth;
  canvas.height = drawHeight;
  canvas.hidden = false;
  if (emptyHint) {
    emptyHint.hidden = true;
  }
  if (meta) {
    meta.textContent = t('preview.meta', {
      width: dimensions.width,
      height: dimensions.height,
      rows: safeRows,
      cols: safeCols,
    });
  }

  context.clearRect(0, 0, drawWidth, drawHeight);
  context.imageSmoothingEnabled = true;
  if ('imageSmoothingQuality' in context) {
    context.imageSmoothingQuality = 'high';
  }
  context.drawImage(image, 0, 0, drawWidth, drawHeight);

  const layout = calculateGridLayout(
    dimensions.width,
    dimensions.height,
    safeRows,
    safeCols,
    options
  );
  const scaleX = drawWidth / dimensions.width;
  const scaleY = drawHeight / dimensions.height;

  drawCropOverlay(context, drawWidth, drawHeight, layout, scaleX, scaleY);
  drawGridLines(context, drawWidth, drawHeight, layout, scaleX, scaleY);
  drawCellInsetLines(context, drawWidth, drawHeight, layout, scaleX, scaleY);
  drawCellLabels(context, drawWidth, drawHeight, layout, scaleX, scaleY);
}

export function renderSliceResults(slices, onDownloadSingle, options = {}) {
  const grid = document.getElementById('slices-grid');
  if (!grid) {
    return;
  }

  const excludedIndices = Array.isArray(options.excludedIndices)
    ? options.excludedIndices
    : [];
  const onToggleExclude = typeof options.onToggleExclude === 'function'
    ? options.onToggleExclude
    : null;
  const excludedSet = new Set(excludedIndices.map((value) => Number(value)));

  const count = document.getElementById('slices-count');
  revokeTrackedObjectUrls();
  grid.replaceChildren();

  const entries = (Array.isArray(slices) ? slices : [])
    .map((slice, index) => ({ slice, index }))
    .filter(({ slice }) => slice !== null && slice !== undefined);

  if (entries.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty-hint';
    empty.id = 'slices-empty';
    empty.textContent = t('slices.empty');
    grid.append(empty);
    if (count) {
      count.textContent = t('slices.countZero');
    }
    return;
  }

  const fragment = document.createDocumentFragment();
  for (const { slice, index } of entries) {
    const cellIndex = Number.isInteger(slice.index) ? slice.index : index;
    fragment.append(createSliceCard(slice, index, onDownloadSingle, {
      excluded: excludedSet.has(cellIndex),
      onToggleExclude,
    }));
  }
  grid.append(fragment);
  if (count) {
    const excludedCount = entries.reduce((toplam, { slice, index }) => {
      const anahtar = Number.isInteger(slice.index) ? slice.index : index;
      return excludedSet.has(anahtar) ? toplam + 1 : toplam;
    }, 0);

    if (excludedCount > 0) {
      count.textContent = t('slices.countSelected', {
        selected: entries.length - excludedCount,
        total: entries.length,
      });
    } else {
      count.textContent = entries.length === 1
        ? t('slices.countOne')
        : t('slices.countMany', { count: entries.length });
    }
  }
}

function showEmptyPreview(canvas, emptyHint, meta) {
  canvas.width = 0;
  canvas.height = 0;
  canvas.hidden = true;
  if (emptyHint) {
    emptyHint.hidden = false;
  }
  if (meta) {
    meta.textContent = t('preview.waiting');
  }
}

function getImageDimensions(image) {
  if (!image || typeof image !== 'object') {
    return { width: 0, height: 0 };
  }
  const width = Number(image.naturalWidth ?? image.videoWidth ?? image.width ?? 0);
  const height = Number(image.naturalHeight ?? image.videoHeight ?? image.height ?? 0);
  return {
    width: Number.isFinite(width) && width > 0 ? width : 0,
    height: Number.isFinite(height) && height > 0 ? height : 0,
  };
}

function normalizeGridCount(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) {
    return 1;
  }
  return Math.max(1, Math.floor(numeric));
}

function getContentWidth(element) {
  if (!element) {
    return 0;
  }
  const style = window.getComputedStyle(element);
  const paddingLeft = parseFloat(style.paddingLeft) || 0;
  const paddingRight = parseFloat(style.paddingRight) || 0;
  return Math.max(0, element.clientWidth - paddingLeft - paddingRight);
}

function drawCropOverlay(context, width, height, layout, scaleX, scaleY) {
  const { cropRect } = layout;
  const x = Math.round(cropRect.x * scaleX);
  const y = Math.round(cropRect.y * scaleY);
  const w = Math.max(1, Math.round(cropRect.width * scaleX));
  const h = Math.max(1, Math.round(cropRect.height * scaleY));

  if (x <= 0 && y <= 0 && w >= width && h >= height) {
    return;
  }

  context.save();
  context.fillStyle = 'rgba(2, 6, 23, 0.55)';

  if (y > 0) {
    context.fillRect(0, 0, width, y);
  }
  if (y + h < height) {
    context.fillRect(0, y + h, width, height - y - h);
  }
  if (x > 0) {
    context.fillRect(0, y, x, h);
  }
  if (x + w < width) {
    context.fillRect(x + w, y, width - x - w, h);
  }

  context.strokeStyle = 'rgba(248, 250, 252, 0.95)';
  context.lineWidth = 2;
  context.strokeRect(x, y, w, h);

  context.restore();
}

function drawGridLines(context, width, height, layout, scaleX, scaleY) {
  const { cropRect, cells } = layout;
  const cols = cells.length > 0 ? cells[cells.length - 1].col + 1 : 1;
  const rows = cells.length > 0 ? cells[cells.length - 1].row + 1 : 1;

  const verticalPositions = [];
  for (let col = 0; col <= cols; col += 1) {
    const x = col === cols
      ? cropRect.x + cropRect.width
      : cells[col].outerRect.x;
    verticalPositions.push(x * scaleX);
  }

  const horizontalPositions = [];
  for (let row = 0; row <= rows; row += 1) {
    const y = row === rows
      ? cropRect.y + cropRect.height
      : cells[row * cols].outerRect.y;
    horizontalPositions.push(y * scaleY);
  }

  const lineWidth = Math.max(1.2, Math.min(3, Math.min(width, height) / 280));
  const strokePass = (color, thickness) => {
    context.save();
    context.strokeStyle = color;
    context.lineWidth = thickness;
    context.beginPath();

    for (const x of verticalPositions) {
      context.moveTo(x, 0);
      context.lineTo(x, height);
    }

    for (const y of horizontalPositions) {
      context.moveTo(0, y);
      context.lineTo(width, y);
    }

    context.stroke();
    context.restore();
  };

  strokePass('rgba(2, 6, 23, 0.65)', lineWidth + 2);
  strokePass('rgba(56, 189, 248, 0.95)', lineWidth);
}

function drawCellInsetLines(context, width, height, layout, scaleX, scaleY) {
  const hasInset = layout.cells.some((cell) => (
    cell.innerRect.x !== cell.outerRect.x
    || cell.innerRect.y !== cell.outerRect.y
    || cell.innerRect.width !== cell.outerRect.width
    || cell.innerRect.height !== cell.outerRect.height
  ));

  if (!hasInset) {
    return;
  }

  context.save();
  context.strokeStyle = 'rgba(248, 113, 113, 0.9)';
  context.lineWidth = 1;
  context.setLineDash([4, 4]);

  for (const cell of layout.cells) {
    const x = Math.max(0, Math.round(cell.innerRect.x * scaleX));
    const y = Math.max(0, Math.round(cell.innerRect.y * scaleY));
    const w = Math.min(width - x, Math.max(1, Math.round(cell.innerRect.width * scaleX)));
    const h = Math.min(height - y, Math.max(1, Math.round(cell.innerRect.height * scaleY)));
    context.strokeRect(x, y, w, h);
  }

  context.restore();
}

function drawCellLabels(context, width, height, layout, scaleX, scaleY) {
  const { cells } = layout;
  if (cells.length === 0) {
    return;
  }

  const cols = cells[cells.length - 1].col + 1;
  const firstCell = cells[0];
  const cellWidth = firstCell.outerRect.width * scaleX;
  const cellHeight = firstCell.outerRect.height * scaleY;
  if (cellWidth < 36 || cellHeight < 28) {
    return;
  }

  const fontSize = Math.max(10, Math.min(14, Math.floor(Math.min(cellWidth, cellHeight) * 0.22)));
  const badgeHeight = fontSize + 8;
  const padding = 6;

  context.save();
  context.font = `600 ${fontSize}px ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`;
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  for (const cell of cells) {
    const label = String(cell.index + 1);
    const badgeWidth = Math.ceil(context.measureText(label).width) + 10;
    if (badgeWidth > cellWidth - padding * 2 || badgeHeight > cellHeight - padding * 2) {
      continue;
    }

    const x = Math.round(cell.outerRect.x * scaleX) + padding;
    const y = Math.round(cell.outerRect.y * scaleY) + padding;
    drawRoundedRect(context, x, y, badgeWidth, badgeHeight, 4);
    context.fillStyle = 'rgba(2, 6, 23, 0.72)';
    context.fill();
    context.fillStyle = '#f8fafc';
    context.fillText(label, x + badgeWidth / 2, y + badgeHeight / 2 + 0.5);
  }

  context.restore();
}

function drawRoundedRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
}

function createSliceCard(slice, index, onDownloadSingle, options = {}) {
  const cellIndex = Number.isInteger(slice?.index) ? slice.index : index;
  const card = document.createElement('article');
  card.className = 'slice-card';
  if (options.excluded) {
    card.classList.add('is-excluded');
  }
  card.style.display = 'flex';
  card.style.flexDirection = 'column';
  card.style.gap = '8px';

  const preview = createCheckerboardPreview();
  const dimensions = getSliceDimensions(slice);
  const source = resolveSliceSource(slice);

  const meta = document.createElement('div');
  meta.className = 'slice-meta';
  meta.style.display = 'flex';
  meta.style.alignItems = 'center';
  meta.style.justifyContent = 'space-between';
  meta.style.gap = '8px';
  meta.style.fontSize = '12px';

  const label = document.createElement('span');
  label.className = 'slice-label';
  label.textContent = `#${index + 1}`;

  const size = document.createElement('span');
  size.className = 'slice-size';
  const updateSize = () => {
    size.textContent = dimensions.width > 0 && dimensions.height > 0
      ? t('common.dimensions', {
        width: dimensions.width,
        height: dimensions.height,
      })
      : t('slice.unknownDimensions');
  };
  updateSize();

  if (source) {
    const image = document.createElement('img');
    image.className = 'slice-thumb';
    image.alt = t('slice.previewAlt', { index: index + 1 });
    image.loading = 'lazy';
    image.decoding = 'async';
    image.style.display = 'block';
    image.style.maxWidth = '100%';
    image.style.maxHeight = '160px';
    image.style.width = 'auto';
    image.style.height = 'auto';
    image.style.objectFit = 'contain';
    image.addEventListener('load', () => {
      if (!dimensions.width || !dimensions.height) {
        dimensions.width = image.naturalWidth || dimensions.width;
        dimensions.height = image.naturalHeight || dimensions.height;
        updateSize();
      }
    });
    image.src = source;
    preview.append(image);
  } else {
    const placeholder = document.createElement('span');
    placeholder.className = 'slice-placeholder';
    placeholder.textContent = t('slice.noPreview');
    placeholder.style.color = '#64748b';
    placeholder.style.fontSize = '12px';
    preview.append(placeholder);
  }

  meta.append(label, size);
  card.append(preview, meta);

  if (typeof options.onToggleExclude === 'function') {
    const toggle = document.createElement('label');
    toggle.className = 'slice-include-toggle';
    toggle.style.display = 'flex';
    toggle.style.alignItems = 'center';
    toggle.style.gap = '6px';
    toggle.style.fontSize = '12px';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'slice-include-toggle';
    checkbox.checked = !options.excluded;
    checkbox.setAttribute(
      'aria-label',
      t('slice.includeAria', { index: index + 1 })
    );
    checkbox.addEventListener('change', () => {
      options.onToggleExclude(cellIndex, checkbox.checked);
    });

    toggle.append(checkbox);
    toggle.style.cursor = 'pointer';
    card.append(toggle);
  }

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'slice-download';
  button.textContent = t('slice.download');
  button.setAttribute('aria-label', t('slice.downloadAria', { index: index + 1 }));
  const canDownload = Boolean(source) && typeof onDownloadSingle === 'function';
  button.disabled = !canDownload;
  if (canDownload) {
    button.addEventListener('click', () => {
      onDownloadSingle(slice, index);
    });
  } else {
    button.title = !source
      ? t('slice.noDownloadablePreview')
      : t('slice.noDownloadHandler');
  }

  card.append(button);
  return card;
}

function createCheckerboardPreview() {
  const preview = document.createElement('div');
  preview.className = 'slice-preview';
  preview.style.display = 'flex';
  preview.style.alignItems = 'center';
  preview.style.justifyContent = 'center';
  preview.style.minHeight = '120px';
  preview.style.padding = '8px';
  preview.style.boxSizing = 'border-box';
  preview.style.borderRadius = '8px';
  preview.style.overflow = 'hidden';
  preview.style.backgroundColor = '#f3f4f6';
  preview.style.backgroundImage = CHECKERBOARD_IMAGE;
  preview.style.backgroundSize = CHECKERBOARD_SIZE;
  preview.style.backgroundPosition = CHECKERBOARD_POSITION;
  return preview;
}

function getSliceDimensions(slice) {
  if (!slice || typeof slice !== 'object') {
    return { width: 0, height: 0 };
  }
  const rawWidth = slice.width ?? slice.w ?? slice.dimensions?.width;
  const rawHeight = slice.height ?? slice.h ?? slice.dimensions?.height;
  const width = Number(rawWidth);
  const height = Number(rawHeight);
  return {
    width: Number.isFinite(width) && width > 0 ? width : 0,
    height: Number.isFinite(height) && height > 0 ? height : 0,
  };
}

function resolveSliceSource(slice) {
  if (typeof slice === 'string') {
    return slice;
  }
  if (!slice) {
    return null;
  }
  if (slice instanceof Blob) {
    return trackObjectUrl(URL.createObjectURL(slice));
  }
  if (typeof slice === 'object') {
    const directSource = slice.url || slice.objectUrl || slice.previewUrl || slice.src || slice.dataUrl;
    if (typeof directSource === 'string' && directSource) {
      return directSource;
    }
    if (slice.blob instanceof Blob) {
      return trackObjectUrl(URL.createObjectURL(slice.blob));
    }
  }
  return null;
}

function trackObjectUrl(url) {
  trackedObjectUrls.push(url);
  return url;
}

function revokeTrackedObjectUrls() {
  for (const url of trackedObjectUrls) {
    URL.revokeObjectURL(url);
  }
  trackedObjectUrls = [];
}
