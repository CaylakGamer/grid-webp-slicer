import { getState, setState, subscribe } from './state.js';
import { sliceImageToCanvases } from './core/grid-slicer.js';
import { cleanBackground } from './core/bg-cleaner.js';
import {
  canvasToBlob,
  createZipBlob,
  triggerDownload,
} from './core/zip-writer.js';
import { applyTranslations, getLang, onLangChange, setLang, t } from './i18n.js';
import {
  dosyaBilgisiGoster,
  dosyaBilgisiniYenile,
  initControls,
} from './ui/controls.js';
import { renderGridOverlay, renderSliceResults } from './ui/preview.js';

const ISLEME_GECIKMESI = 200;
const GIRDI_ANAHTARLARI = [
  'image',
  'rows',
  'cols',
  'cleanBg',
  'threshold',
  'quality',
  'format',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'cellInset',
];
const DIL_DUGMELERI = [
  { id: 'lang-en', lang: 'en' },
  { id: 'lang-tr', lang: 'tr' },
];

applyTranslations();

const actionsSection = document.getElementById('section-actions');
const exportButton = document.getElementById('export-btn');
const fileInput = document.getElementById('file-input');
const fileInfo = document.getElementById('file-info');

if (!actionsSection || !exportButton || !fileInput || !fileInfo) {
  throw new Error(t('errors.controlsMissing'));
}

const resetButton = document.createElement('button');
resetButton.type = 'button';
resetButton.id = 'reset-btn';
resetButton.className = exportButton.className;
resetButton.style.marginTop = '8px';
resetButton.textContent = t('action.reset');

const statusElement = document.createElement('p');
statusElement.id = 'app-status';
statusElement.className = 'empty-hint';
statusElement.style.margin = '12px 0 0';
statusElement.setAttribute('role', 'status');
statusElement.setAttribute('aria-live', 'polite');
statusElement.setAttribute('aria-atomic', 'true');

actionsSection.append(resetButton, statusElement);

let oncekiGirdiler = girdileriAl(getState());
let girdiRevizyonu = 0;
let tamamlananRevizyon = -1;
let islemZamanlayici = null;
let aktifIslem = null;
let zipSuruyor = false;
let sonDurum = { key: 'status.initial', params: {} };

function girdileriAl(snapshot) {
  return {
    image: snapshot.image,
    rows: snapshot.rows,
    cols: snapshot.cols,
    cleanBg: snapshot.cleanBg,
    threshold: snapshot.threshold,
    quality: snapshot.quality,
    format: snapshot.format,
    marginTop: snapshot.marginTop,
    marginRight: snapshot.marginRight,
    marginBottom: snapshot.marginBottom,
    marginLeft: snapshot.marginLeft,
    cellInset: snapshot.cellInset,
  };
}

function cropOptions(snapshot) {
  return {
    marginTop: snapshot.marginTop,
    marginRight: snapshot.marginRight,
    marginBottom: snapshot.marginBottom,
    marginLeft: snapshot.marginLeft,
    cellInset: snapshot.cellInset,
  };
}

function ceviriMetni(tanim) {
  return typeof tanim === 'string' ? tanim : t(tanim.key, tanim.params);
}

function ceviriHatasi(key, params = {}) {
  const error = new Error(t(key, params));
  error.i18n = { key, params };
  return error;
}

function durumYenile() {
  if (!statusElement) {
    return;
  }

  const { key, params } = sonDurum;
  statusElement.textContent = t(
    key,
    params.message === undefined
      ? params
      : { ...params, message: ceviriMetni(params.message) }
  );
}

function durumGoster(key, params = {}) {
  sonDurum = { key, params };
  durumYenile();
}

function hataAciklamasi(kaynak) {
  if (kaynak && typeof kaynak.key === 'string') {
    return kaynak;
  }
  if (kaynak && kaynak.i18n) {
    return kaynak.i18n;
  }
  return kaynak && typeof kaynak.message === 'string' && kaynak.message
    ? kaynak.message
    : { key: 'errors.unknown' };
}

function hataGoster(key, error) {
  durumGoster(key, { message: hataAciklamasi(error) });
}

function dilSeciciDurumunuGuncelle() {
  const aktifDil = getLang();
  for (const { id, lang } of DIL_DUGMELERI) {
    const button = document.getElementById(id);
    if (button) {
      button.setAttribute('aria-pressed', String(aktifDil === lang));
    }
  }
}

function dilSeciciyiBagla() {
  for (const { id, lang } of DIL_DUGMELERI) {
    document.getElementById(id)?.addEventListener('click', () => setLang(lang));
  }
  dilSeciciDurumunuGuncelle();
}

function kontrolleriGuncelle() {
  const hasImage = Boolean(getState().image);
  const islemSuruyor = Boolean(aktifIslem);
  const islemBekliyor = islemZamanlayici !== null;

  // Debounce sırasında dışa aktarma, beklemeyi atlayıp işlemi hemen başlatabilir.
  exportButton.disabled = !hasImage || islemSuruyor || zipSuruyor;
  resetButton.disabled = !hasImage || islemSuruyor || islemBekliyor || zipSuruyor;

  if (zipSuruyor) {
    exportButton.textContent = t('export.zipPreparing');
  } else if (islemSuruyor) {
    exportButton.textContent = t('export.cellsProcessing');
  } else {
    exportButton.textContent = t('export.default');
  }
}

function tarayiciyaAraVer() {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function zamanlayiciyiTemizle() {
  if (islemZamanlayici !== null) {
    clearTimeout(islemZamanlayici);
    islemZamanlayici = null;
  }
}

function guncelSonucVarMi() {
  const snapshot = getState();
  return Boolean(
    snapshot.image
    && tamamlananRevizyon === girdiRevizyonu
    && Array.isArray(snapshot.slices)
    && snapshot.slices.length > 0
  );
}

function islemGecerliMi(islem) {
  return aktifIslem === islem && islem.revizyon === girdiRevizyonu;
}

function tekilIndir(slice, index) {
  try {
    if (!slice || !(slice.blob instanceof Blob)) {
      throw ceviriHatasi('errors.sliceDataMissing');
    }

    const filename = slice.filename
      || `hucre-${String(index + 1).padStart(3, '0')}.webp`;
    triggerDownload(slice.blob, filename);
    durumGoster('status.sliceDownloadStarted', { index: index + 1 });
  } catch (error) {
    hataGoster('errors.sliceDownloadFailed', error);
  }
}

function sonucKartlariniTemizle() {
  // preview.js bu çağrıda önceki Blob Object URL kayıtlarını da serbest bırakır.
  renderSliceResults([], tekilIndir, {
    excludedIndices: [],
    onToggleExclude: hucreHaricTutmayiDegistir,
  });
}

function hucreHaricTutmayiDegistir(cellIndex, isIncluded) {
  const haricSet = new Set(
    (getState().excludedIndices || []).map((value) => Number(value))
  );
  const anahtar = Number(cellIndex);
  if (isIncluded) {
    haricSet.delete(anahtar);
  } else {
    haricSet.add(anahtar);
  }
  const sonrakiHaricler = Array.from(haricSet).sort((a, b) => a - b);
  setState({ excludedIndices: sonrakiHaricler });

  const snapshot = getState();
  renderSliceResults(snapshot.slices, tekilIndir, {
    excludedIndices: sonrakiHaricler,
    onToggleExclude: hucreHaricTutmayiDegistir,
  });
}

async function hucreleriIsle(islem) {
  // Ağır canvas işleminden önce durum metninin ve düğmelerin çizilmesine izin ver.
  await tarayiciyaAraVer();
  if (!islemGecerliMi(islem)) {
    return false;
  }

  const snapshot = getState();
  if (!snapshot.image) {
    return false;
  }

  durumGoster('status.slicing');
  const cells = sliceImageToCanvases(
    snapshot.image,
    snapshot.rows,
    snapshot.cols,
    cropOptions(snapshot)
  );
  const slices = [];

  for (const cell of cells) {
    if (!islemGecerliMi(islem)) {
      return false;
    }

    await tarayiciyaAraVer();
    if (!islemGecerliMi(islem)) {
      return false;
    }

    const outputCanvas = snapshot.cleanBg
      ? cleanBackground(cell.canvas, { threshold: snapshot.threshold })
      : cell.canvas;
    const blob = await canvasToBlob(
      outputCanvas,
      snapshot.format,
      snapshot.quality
    );

    if (!islemGecerliMi(islem)) {
      return false;
    }
    if (blob.type !== 'image/webp') {
      throw ceviriHatasi('errors.webpUnsupported');
    }

    slices.push({
      index: cell.index,
      row: cell.row,
      col: cell.col,
      width: outputCanvas.width,
      height: outputCanvas.height,
      blob,
      filename: `hucre-${String(cell.index + 1).padStart(3, '0')}.webp`,
    });
  }

  if (!islemGecerliMi(islem)) {
    return false;
  }

  tamamlananRevizyon = islem.revizyon;
  setState({ slices });
  const guncelHaricler = Array.isArray(getState().excludedIndices)
    ? getState().excludedIndices
    : [];
  renderSliceResults(slices, tekilIndir, {
    excludedIndices: guncelHaricler,
    onToggleExclude: hucreHaricTutmayiDegistir,
  });
  durumGoster(
    slices.length === 1 ? 'status.slicesReadyOne' : 'status.slicesReadyMany',
    { count: slices.length }
  );
  return true;
}

function islemiBaslat(revizyon) {
  if (aktifIslem) {
    return aktifIslem.promise;
  }
  if (revizyon !== girdiRevizyonu || !getState().image) {
    return Promise.resolve(false);
  }

  const islem = {
    revizyon,
    promise: null,
  };
  aktifIslem = islem;
  kontrolleriGuncelle();
  durumGoster('status.processing');

  islem.promise = hucreleriIsle(islem)
    .catch((error) => {
      if (islemGecerliMi(islem)) {
        tamamlananRevizyon = -1;
        setState({ slices: [] });
        sonucKartlariniTemizle();
        hataGoster('errors.processingFailed', error);
      }
      return false;
    })
    .finally(() => {
      if (aktifIslem !== islem) {
        return;
      }

      aktifIslem = null;

      // Eski çalışma bırakıldıktan sonra yalnızca en güncel revizyon başlatılır.
      if (
        islem.revizyon !== girdiRevizyonu
        && getState().image
        && islemZamanlayici === null
      ) {
        void islemiBaslat(girdiRevizyonu);
        return;
      }

      kontrolleriGuncelle();
    });

  return islem.promise;
}

function islemiPlanla() {
  zamanlayiciyiTemizle();
  durumGoster('status.settingsReceived');

  islemZamanlayici = setTimeout(() => {
    islemZamanlayici = null;

    // Eski işlem sürüyorsa yeni revizyon onun finally adımında başlatılır.
    if (aktifIslem) {
      kontrolleriGuncelle();
      return;
    }

    void islemiBaslat(girdiRevizyonu);
  }, ISLEME_GECIKMESI);
}

function girdilerDegisti(snapshot) {
  girdiRevizyonu += 1;
  tamamlananRevizyon = -1;
  zamanlayiciyiTemizle();

  if (snapshot.slices.length > 0) {
    setState({ slices: [] });
  }
  sonucKartlariniTemizle();

  try {
    renderGridOverlay(
      snapshot.image,
      snapshot.rows,
      snapshot.cols,
      cropOptions(snapshot)
    );
  } catch (error) {
    hataGoster('errors.previewFailed', error);
  }

  if (!snapshot.image) {
    durumGoster('status.waitingForImage');
    return;
  }

  islemiPlanla();
}

async function guncelSonuclariHazirla() {
  // Dışa aktarma debounce beklemesini atlar ve aynı revizyonu hemen işler.
  zamanlayiciyiTemizle();
  kontrolleriGuncelle();

  while (getState().image) {
    if (guncelSonucVarMi()) {
      return true;
    }

    if (aktifIslem) {
      const devamEdenIslem = aktifIslem;
      const basarili = await devamEdenIslem.promise;

      if (
        !basarili
        && devamEdenIslem.revizyon === girdiRevizyonu
        && !guncelSonucVarMi()
      ) {
        return false;
      }
      continue;
    }

    const basarili = await islemiBaslat(girdiRevizyonu);
    if (!basarili) {
      return guncelSonucVarMi();
    }
  }

  return false;
}

async function zipDisaAktar() {
  if (zipSuruyor) {
    return;
  }
  if (!getState().image) {
    durumGoster('status.zipNeedsImage');
    return;
  }

  let hazir = false;
  try {
    hazir = await guncelSonuclariHazirla();
  } catch (error) {
    hataGoster('errors.preparationFailed', error);
    return;
  }

  if (!hazir || zipSuruyor) {
    return;
  }

  const snapshot = getState();
  const zipRevizyonu = girdiRevizyonu;
  const haricSet = new Set(
    (snapshot.excludedIndices || []).map((value) => Number(value))
  );
  const seciliHucreler = snapshot.slices.filter(
    (slice, indeks) => !haricSet.has(
      Number.isInteger(slice?.index) ? slice.index : indeks
    )
  );

  if (seciliHucreler.length === 0) {
    durumGoster('status.zipNoSelected');
    return;
  }

  const files = seciliHucreler.map((slice) => ({
    name: slice.filename,
    data: slice.blob,
  }));

  zipSuruyor = true;
  kontrolleriGuncelle();
  durumGoster('status.zipPreparing');

  try {
    await tarayiciyaAraVer();
    const zipBlob = await createZipBlob(files);

    if (zipRevizyonu !== girdiRevizyonu) {
      durumGoster('status.zipCancelled');
      return;
    }

    triggerDownload(zipBlob, 'grid-hucreleri.zip');
    durumGoster(
      files.length === 1 ? 'status.zipReadyOne' : 'status.zipReadyMany',
      { count: files.length }
    );
  } catch (error) {
    hataGoster('errors.zipFailed', error);
  } finally {
    zipSuruyor = false;
    kontrolleriGuncelle();
  }
}

function uygulamayiSifirla() {
  if (resetButton.disabled) {
    return;
  }

  setState({
    image: null,
    rows: 3,
    cols: 3,
    cleanBg: false,
    threshold: 30,
    quality: 0.9,
    format: 'image/webp',
    slices: [],
    marginTop: 0,
    marginRight: 0,
    marginBottom: 0,
    marginLeft: 0,
    cellInset: 0,
    excludedIndices: [],
  });

  fileInput.value = '';
  dosyaBilgisiGoster('upload.initialInfo');
  durumGoster('status.reset');
  kontrolleriGuncelle();
}

initControls({
  onExport: zipDisaAktar,
  onError: (tanim) => hataGoster('errors.prefix', tanim),
});

// Önceki değerler karşılaştırılır; slices güncellemeleri yeni işlem tetiklemez.
subscribe((snapshot, changedKeys = []) => {
  const sonrakiGirdiler = girdileriAl(snapshot);
  const girdiDegisti = GIRDI_ANAHTARLARI.some(
    (key) => !Object.is(oncekiGirdiler[key], sonrakiGirdiler[key])
  );
  oncekiGirdiler = sonrakiGirdiler;

  if (['image', 'rows', 'cols'].some((key) => changedKeys.includes(key))) {
    setState({ excludedIndices: [] });
  }

  if (girdiDegisti) {
    girdilerDegisti(snapshot);
  }

  kontrolleriGuncelle();
});

resetButton.addEventListener('click', uygulamayiSifirla);

onLangChange(() => {
  dilSeciciDurumunuGuncelle();
  resetButton.textContent = t('action.reset');
  kontrolleriGuncelle();
  durumYenile();
  dosyaBilgisiniYenile();

  const snapshot = getState();
  try {
    renderGridOverlay(
      snapshot.image,
      snapshot.rows,
      snapshot.cols,
      cropOptions(snapshot)
    );
  } catch (error) {
    hataGoster('errors.previewFailed', error);
  }
  renderSliceResults(snapshot.slices, tekilIndir, {
    excludedIndices: Array.isArray(snapshot.excludedIndices)
      ? snapshot.excludedIndices
      : [],
    onToggleExclude: hucreHaricTutmayiDegistir,
  });
});

dilSeciciyiBagla();
renderGridOverlay(null, 3, 3, cropOptions(getState()));
sonucKartlariniTemizle();
kontrolleriGuncelle();
durumGoster('status.initial');
