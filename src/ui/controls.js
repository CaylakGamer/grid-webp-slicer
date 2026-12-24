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
  const marginTopInput = document.getElementById('margin-top');
  const marginRightInput = document.getElementById('margin-right');
  const marginBottomInput = document.getElementById('margin-bottom');
  const marginLeftInput = document.getElementById('margin-left');
  const cellInsetInput = document.getElementById('cell-inset');
  const marginTopValue = document.getElementById('margin-top-value');
  const marginRightValue = document.getElementById('margin-right-value');
  const marginBottomValue = document.getElementById('margin-bottom-value');
  const marginLeftValue = document.getElementById('margin-left-value');
  const cellInsetValue = document.getElementById('cell-inset-value');
  const resetCropBtn = document.getElementById('reset-crop-btn');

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
    marginTopInput.value = String(snapshot.marginTop);
    marginTopValue.textContent = `${snapshot.marginTop}%`;
    marginRightInput.value = String(snapshot.marginRight);
    marginRightValue.textContent = `${snapshot.marginRight}%`;
    marginBottomInput.value = String(snapshot.marginBottom);
    marginBottomValue.textContent = `${snapshot.marginBottom}%`;
    marginLeftInput.value = String(snapshot.marginLeft);
    marginLeftValue.textContent = `${snapshot.marginLeft}%`;
    cellInsetInput.value = String(snapshot.cellInset);
    cellInsetValue.textContent = `${snapshot.cellInset}%`;
    resetCropBtn.disabled =
      snapshot.marginTop === 0
      && snapshot.marginRight === 0
      && snapshot.marginBottom === 0
      && snapshot.marginLeft === 0
      && snapshot.cellInset === 0;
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

  function payGuncelle(alan, input, output) {
    const mevcut = getState();
    const ustSinir = Math.max(0, Number(input.max) || 100);
    const deger = Math.round(
      sayiSinirla(input.value, 0, ustSinir, mevcut[alan])
    );
    setState({ [alan]: deger });
    input.value = String(deger);
    output.textContent = `${deger}%`;
  }

  function marginTopGuncelle() {
    payGuncelle('marginTop', marginTopInput, marginTopValue);
  }

  function marginRightGuncelle() {
    payGuncelle('marginRight', marginRightInput, marginRightValue);
  }

  function marginBottomGuncelle() {
    payGuncelle('marginBottom', marginBottomInput, marginBottomValue);
  }

  function marginLeftGuncelle() {
    payGuncelle('marginLeft', marginLeftInput, marginLeftValue);
  }

  function cellInsetGuncelle() {
    payGuncelle('cellInset', cellInsetInput, cellInsetValue);
  }

  function kirpmayiSifirla() {
    setState({
      marginTop: 0,
      marginRight: 0,
      marginBottom: 0,
      marginLeft: 0,
      cellInset: 0,
    });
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
  marginTopInput.addEventListener('input', marginTopGuncelle);
  marginRightInput.addEventListener('input', marginRightGuncelle);
  marginBottomInput.addEventListener('input', marginBottomGuncelle);
  marginLeftInput.addEventListener('input', marginLeftGuncelle);
  cellInsetInput.addEventListener('input', cellInsetGuncelle);
  resetCropBtn.addEventListener('click', kirpmayiSifirla);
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
    marginTopInput.removeEventListener('input', marginTopGuncelle);
    marginRightInput.removeEventListener('input', marginRightGuncelle);
    marginBottomInput.removeEventListener('input', marginBottomGuncelle);
    marginLeftInput.removeEventListener('input', marginLeftGuncelle);
    cellInsetInput.removeEventListener('input', cellInsetGuncelle);
    resetCropBtn.removeEventListener('click', kirpmayiSifirla);
    exportBtn.removeEventListener('click', disaAktarTiklandi);
    dropzone.classList.remove('is-dragover');
  };
}
