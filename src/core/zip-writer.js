const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) {
      crc = (crc & 1) ? (0xEDB88320 ^ (crc >>> 1)) : (crc >>> 1);
    }
    table[i] = crc >>> 0;
  }
  return table;
})();

const TEXT_ENCODER = new TextEncoder();
const UTF8_FLAG = 0x0800;
const ZIP_VERSION = 20;

function computeCrc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}

function getDosDateTime(date = new Date()) {
  const year = Math.min(2107, Math.max(1980, date.getFullYear()));
  const dosTime =
    ((date.getHours() & 0x1F) << 11) |
    ((date.getMinutes() & 0x3F) << 5) |
    ((date.getSeconds() >> 1) & 0x1F);
  const dosDate =
    (((year - 1980) & 0x7F) << 9) |
    (((date.getMonth() + 1) & 0x0F) << 5) |
    (date.getDate() & 0x1F);
  return { dosTime, dosDate };
}

function normalizeEntryName(name) {
  const cleaned = String(name ?? '')
    .replace(/\\/g, '/')
    .replace(/^\/+/, '');
  if (!cleaned) {
    throw new Error('ZIP dosya adı boş olamaz.');
  }
  return cleaned;
}

async function toUint8Array(data) {
  if (data instanceof Uint8Array) {
    return data;
  }
  if (data instanceof ArrayBuffer) {
    return new Uint8Array(data);
  }
  if (ArrayBuffer.isView(data)) {
    return new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  }
  if (data instanceof Blob) {
    return new Uint8Array(await data.arrayBuffer());
  }
  throw new TypeError('Desteklenmeyen dosya verisi türü. Uint8Array, ArrayBuffer veya Blob bekleniyor.');
}

/**
 * Verilen dosyaları standart ZIP STORE (method 0) formatında paketler.
 * @param {Array<{ name: string, data: Uint8Array | ArrayBuffer | Blob }>} files
 * @returns {Promise<Blob>}
 */
export async function createZipBlob(files = []) {
  if (!Array.isArray(files)) {
    throw new TypeError('files parametresi bir dizi olmalıdır.');
  }
  if (files.length > 0xFFFF) {
    throw new RangeError('Standart ZIP en fazla 65535 dosya içerebilir.');
  }

  const { dosTime, dosDate } = getDosDateTime();
  const blobParts = [];
  const centralParts = [];
  let localOffset = 0;
  let centralSize = 0;

  for (const file of files) {
    if (!file || typeof file !== 'object') {
      throw new TypeError('Geçersiz ZIP dosya girdisi.');
    }

    const nameBytes = TEXT_ENCODER.encode(normalizeEntryName(file.name));
    const dataBytes = await toUint8Array(file.data);
    const size = dataBytes.byteLength;
    const crc = computeCrc32(dataBytes);

    const localHeader = new Uint8Array(30 + nameBytes.byteLength);
    const localView = new DataView(localHeader.buffer);
    localView.setUint32(0, 0x04034B50, true);
    localView.setUint16(4, ZIP_VERSION, true);
    localView.setUint16(6, UTF8_FLAG, true);
    localView.setUint16(8, 0, true);
    localView.setUint16(10, dosTime, true);
    localView.setUint16(12, dosDate, true);
    localView.setUint32(14, crc, true);
    localView.setUint32(18, size, true);
    localView.setUint32(22, size, true);
    localView.setUint16(26, nameBytes.byteLength, true);
    localView.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    const centralHeader = new Uint8Array(46 + nameBytes.byteLength);
    const centralView = new DataView(centralHeader.buffer);
    centralView.setUint32(0, 0x02014B50, true);
    centralView.setUint16(4, ZIP_VERSION, true);
    centralView.setUint16(6, ZIP_VERSION, true);
    centralView.setUint16(8, UTF8_FLAG, true);
    centralView.setUint16(10, 0, true);
    centralView.setUint16(12, dosTime, true);
    centralView.setUint16(14, dosDate, true);
    centralView.setUint32(16, crc, true);
    centralView.setUint32(20, size, true);
    centralView.setUint32(24, size, true);
    centralView.setUint16(28, nameBytes.byteLength, true);
    centralView.setUint16(30, 0, true);
    centralView.setUint16(32, 0, true);
    centralView.setUint16(34, 0, true);
    centralView.setUint16(36, 0, true);
    centralView.setUint32(38, 0, true);
    centralView.setUint32(42, localOffset, true);
    centralHeader.set(nameBytes, 46);

    blobParts.push(localHeader, dataBytes);
    centralParts.push(centralHeader);

    localOffset += localHeader.byteLength + size;
    centralSize += centralHeader.byteLength;
  }

  const eocd = new Uint8Array(22);
  const eocdView = new DataView(eocd.buffer);
  eocdView.setUint32(0, 0x06054B50, true);
  eocdView.setUint16(4, 0, true);
  eocdView.setUint16(6, 0, true);
  eocdView.setUint16(8, files.length, true);
  eocdView.setUint16(10, files.length, true);
  eocdView.setUint32(12, centralSize, true);
  eocdView.setUint32(16, localOffset, true);
  eocdView.setUint16(20, 0, true);

  return new Blob([...blobParts, ...centralParts, eocd], { type: 'application/zip' });
}

/**
 * HTMLCanvasElement.toBlob için Promise sarmalayıcısı.
 * @param {HTMLCanvasElement} canvas
 * @param {string} [format='image/webp']
 * @param {number} [quality=0.9]
 * @returns {Promise<Blob>}
 */
export function canvasToBlob(canvas, format = 'image/webp', quality = 0.9) {
  return new Promise((resolve, reject) => {
    if (!canvas || typeof canvas.toBlob !== 'function') {
      reject(new TypeError('Geçerli bir HTMLCanvasElement gerekli.'));
      return;
    }

    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error(`Canvas Blob çıktısı oluşturulamadı (${format}).`));
        }
      },
      format,
      quality
    );
  });
}

/**
 * Tarayıcıda Blob indirmesini tetikler ve Object URL belleğini temizler.
 * @param {Blob} blob
 * @param {string} filename
 */
export function triggerDownload(blob, filename) {
  if (!(blob instanceof Blob)) {
    throw new TypeError('İndirme için geçerli bir Blob gerekli.');
  }

  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename || 'download';
  link.style.display = 'none';

  document.body.appendChild(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}
