import { t } from '../i18n.js';
import { getState, setState, subscribe } from '../state.js';

const GORSEL_UZANTILARI = /\.(png|jpe?g|webp|gif|bmp|avif)$/i;

let sonDosyaMesaji = { key: 'upload.initialInfo', params: {} };

function dosyaBilgisiYaz() {
  const fileInfo = document.getElementById('file-info');
  if (fileInfo) {
    fileInfo.textContent = t(sonDosyaMesaji.key, sonDosyaMesaji.params);
  }
}

export function dosyaBilgisiGoster(key, params = {}) {
  sonDosyaMesaji = { key, params };
  dosyaBilgisiYaz();
}

export function dosyaBilgisiniYenile() {
  dosyaBilgisiYaz();
}

function sayiSinirla(deger, min, max, yedek) {
  const ham = String(deger ?? '').trim();
  if (ham === '') {
    return yedek;
  }
  const sayi = Number(ham);
  if (!Number.isFinite(sayi)) {
    return yedek;
  }
  return Math.min(max, Math.max(min, sayi));
}

export function initControls(callbacks = {}) {
  const fileInput = document.getElementById('file-input');
  const dropzone = document.getElementById('dropzone');
  const rowsInput = document.getElementById('rows-input');
  const colsInput = document.getElementById('cols-input');
  const cleanBgInput = document.getElementById('clean-bg-input');
  const thresholdInput = document.getElementById('threshold-input');
  const thresholdValue = document.getElementById('threshold-value');
  const qualityInput = document.getElementById('quality-input');
  const qualityValue = document.getElementById('quality-value');
  const exportBtn = document.getElementById('export-btn');

  function hataGoster(key) {
    dosyaBilgisiGoster(key);
    callbacks.onError?.({ key, params: {} });
  }

  function kontrolleriSenkronizeEt(snapshot) {
    if (rowsInput.value !== String(snapshot.rows)) {
      rowsInput.value = String(snapshot.rows);
    }
    if (colsInput.value !== String(snapshot.cols)) {
      colsInput.value = String(snapshot.cols);
    }
    cleanBgInput.checked = Boolean(snapshot.cleanBg);
    thresholdInput.value = String(snapshot.threshold);
    thresholdValue.textContent = String(snapshot.threshold);
    qualityInput.value = String(snapshot.quality);
    qualityValue.textContent = `%${Math.round(snapshot.quality * 100)}`;
    exportBtn.disabled = !snapshot.image;
  }

  function gorselYukle(file) {
    if (!file) {
      return;
    }

    fileInput.value = '';

    const turGecerli = file.type ? file.type.startsWith('image/') : false;
    if (!turGecerli && !GORSEL_UZANTILARI.test(file.name || '')) {
      hataGoster('errors.invalidFileType');
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(objectUrl);
      setState({ image, slices: [] });
      dosyaBilgisiGoster('file.loadedInfo', {
        name: file.name,
        width: image.naturalWidth,
        height: image.naturalHeight,
      });
      callbacks.onImageLoad?.(image, file);
    };

    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      hataGoster('errors.imageLoad');
    };

    image.src = objectUrl;
  }

  function satirGuncelle() {
    const mevcut = getState();
    const deger = Math.round(sayiSinirla(rowsInput.value, 1, 32, mevcut.rows));
    setState({ rows: deger });
    rowsInput.value = String(deger);
  }

  function sutunGuncelle() {
    const mevcut = getState();
    const deger = Math.round(sayiSinirla(colsInput.value, 1, 32, mevcut.cols));
    setState({ cols: deger });
    colsInput.value = String(deger);
  }

  function esikGuncelle() {
    const mevcut = getState();
    const deger = Math.round(
      sayiSinirla(thresholdInput.value, 0, 255, mevcut.threshold)
    );
    setState({ threshold: deger });
    thresholdInput.value = String(deger);
    thresholdValue.textContent = String(deger);
  }

  function kaliteGuncelle() {
    const mevcut = getState();
    const deger = sayiSinirla(qualityInput.value, 0.1, 1, mevcut.quality);
    setState({ quality: deger });
    qualityInput.value = String(deger);
    qualityValue.textContent = `%${Math.round(deger * 100)}`;
  }

  function dosyaSecildi() {
    const file = fileInput.files?.[0];
    gorselYukle(file);
  }

  function surukleUzerinde(event) {
    event.preventDefault();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'copy';
    }
    dropzone.classList.add('is-dragover');
  }

  function surukleAyrildi() {
    dropzone.classList.remove('is-dragover');
  }

  function birakildi(event) {
    event.preventDefault();
    dropzone.classList.remove('is-dragover');
    const file = event.dataTransfer?.files?.[0];
    gorselYukle(file);
  }

  function arkaPlanDegisti() {
    setState({ cleanBg: cleanBgInput.checked });
  }

  function disaAktarTiklandi() {
    callbacks.onExport?.(getState());
  }

  fileInput.addEventListener('change', dosyaSecildi);
  dropzone.addEventListener('dragover', surukleUzerinde);
  dropzone.addEventListener('dragleave', surukleAyrildi);
  dropzone.addEventListener('drop', birakildi);
  rowsInput.addEventListener('input', satirGuncelle);
  colsInput.addEventListener('input', sutunGuncelle);
  cleanBgInput.addEventListener('change', arkaPlanDegisti);
  thresholdInput.addEventListener('input', esikGuncelle);
  qualityInput.addEventListener('input', kaliteGuncelle);
  exportBtn.addEventListener('click', disaAktarTiklandi);

  const unsubscribe = subscribe((snapshot) => {
    kontrolleriSenkronizeEt(snapshot);
  });

  kontrolleriSenkronizeEt(getState());

  return function temizle() {
    unsubscribe();
    fileInput.removeEventListener('change', dosyaSecildi);
    dropzone.removeEventListener('dragover', surukleUzerinde);
    dropzone.removeEventListener('dragleave', surukleAyrildi);
    dropzone.removeEventListener('drop', birakildi);
    rowsInput.removeEventListener('input', satirGuncelle);
    colsInput.removeEventListener('input', sutunGuncelle);
    cleanBgInput.removeEventListener('change', arkaPlanDegisti);
    thresholdInput.removeEventListener('input', esikGuncelle);
    qualityInput.removeEventListener('input', kaliteGuncelle);
    exportBtn.removeEventListener('click', disaAktarTiklandi);
    dropzone.classList.remove('is-dragover');
  };
}
