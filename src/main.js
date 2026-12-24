import { getState, setState, subscribe } from './state.js';
import { sliceImageToCanvases } from './core/grid-slicer.js';
import { cleanBackground } from './core/bg-cleaner.js';
import {
  canvasToBlob,
  createZipBlob,
  triggerDownload,
} from './core/zip-writer.js';
import { initControls } from './ui/controls.js';
import { renderGridOverlay, renderSliceResults } from './ui/preview.js';

const ISLEME_GECIKMESI = 200;
const BASLANGIC_DOSYA_BILGISI = 'PNG, JPG, WebP';
const GIRDI_ANAHTARLARI = [
  'image',
  'rows',
  'cols',
  'cleanBg',
  'threshold',
  'quality',
  'format',
];

const actionsSection = document.getElementById('section-actions');
const exportButton = document.getElementById('export-btn');
const fileInput = document.getElementById('file-input');
const fileInfo = document.getElementById('file-info');

if (!actionsSection || !exportButton || !fileInput || !fileInfo) {
  throw new Error('Uygulama kontrolleri bulunamadı.');
}

const resetButton = document.createElement('button');
resetButton.type = 'button';
resetButton.id = 'reset-btn';
resetButton.className = exportButton.className;
resetButton.style.marginTop = '8px';
resetButton.textContent = 'Sıfırla';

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

function girdileriAl(snapshot) {
  return {
    image: snapshot.image,
    rows: snapshot.rows,
    cols: snapshot.cols,
    cleanBg: snapshot.cleanBg,
    threshold: snapshot.threshold,
    quality: snapshot.quality,
    format: snapshot.format,
  };
}

function durumGoster(mesaj) {
  statusElement.textContent = mesaj;
}

function hataMetni(error) {
  return error && typeof error.message === 'string' && error.message
    ? error.message
    : 'Bilinmeyen bir hata oluştu.';
}

function hataGoster(mesaj) {
  durumGoster(`Hata: ${mesaj}`);
}

function kontrolleriGuncelle() {
  const hasImage = Boolean(getState().image);
  const islemSuruyor = Boolean(aktifIslem);
  const islemBekliyor = islemZamanlayici !== null;

  // Debounce sırasında dışa aktarma, beklemeyi atlayıp işlemi hemen başlatabilir.
  exportButton.disabled = !hasImage || islemSuruyor || zipSuruyor;
  resetButton.disabled = !hasImage || islemSuruyor || islemBekliyor || zipSuruyor;

  if (zipSuruyor) {
    exportButton.textContent = 'ZIP Hazırlanıyor…';
  } else if (islemSuruyor) {
    exportButton.textContent = 'Hücreler İşleniyor…';
  } else {
    exportButton.textContent = 'ZIP Olarak Dışa Aktar';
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
      throw new Error('İndirilebilir hücre verisi bulunamadı.');
    }

    const filename = slice.filename
      || `hucre-${String(index + 1).padStart(3, '0')}.webp`;
    triggerDownload(slice.blob, filename);
    durumGoster(`Hücre ${index + 1} için indirme başlatıldı.`);
  } catch (error) {
    hataGoster(`Hücre indirilemedi: ${hataMetni(error)}`);
  }
}

function sonucKartlariniTemizle() {
  // preview.js bu çağrıda önceki Blob Object URL kayıtlarını da serbest bırakır.
  renderSliceResults([], tekilIndir);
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

  durumGoster('Hücreler kesiliyor ve WebP çıktıları hazırlanıyor…');
  const cells = sliceImageToCanvases(snapshot.image, snapshot.rows, snapshot.cols);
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
      throw new Error('Tarayıcınız WebP çıktısı oluşturamadı.');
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
  renderSliceResults(slices, tekilIndir);
  durumGoster(`${slices.length} hücre WebP olarak hazırlandı.`);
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
  durumGoster('Hücreler işleniyor…');

  islem.promise = hucreleriIsle(islem)
    .catch((error) => {
      if (islemGecerliMi(islem)) {
        tamamlananRevizyon = -1;
        setState({ slices: [] });
        sonucKartlariniTemizle();
        hataGoster(`Hücreler işlenemedi: ${hataMetni(error)}`);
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
  durumGoster('Ayarlar alındı; hücreler yeniden hazırlanacak…');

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
    renderGridOverlay(snapshot.image, snapshot.rows, snapshot.cols);
  } catch (error) {
    hataGoster(`Izgara önizlemesi çizilemedi: ${hataMetni(error)}`);
  }

  if (!snapshot.image) {
    durumGoster('Görsel bekleniyor.');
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
    durumGoster('ZIP oluşturmak için önce bir görsel yükleyin.');
    return;
  }

  let hazir = false;
  try {
    hazir = await guncelSonuclariHazirla();
  } catch (error) {
    hataGoster(`Hücreler hazırlanamadı: ${hataMetni(error)}`);
    return;
  }

  if (!hazir || zipSuruyor) {
    return;
  }

  const snapshot = getState();
  const zipRevizyonu = girdiRevizyonu;
  const files = snapshot.slices.map((slice) => ({
    name: slice.filename,
    data: slice.blob,
  }));

  zipSuruyor = true;
  kontrolleriGuncelle();
  durumGoster('ZIP dosyası hazırlanıyor…');

  try {
    await tarayiciyaAraVer();
    const zipBlob = await createZipBlob(files);

    if (zipRevizyonu !== girdiRevizyonu) {
      durumGoster('Ayarlar değiştiği için ZIP indirmesi iptal edildi.');
      return;
    }

    triggerDownload(zipBlob, 'grid-hucreleri.zip');
    durumGoster(`${files.length} hücre ZIP olarak hazırlandı; indirme başlatıldı.`);
  } catch (error) {
    hataGoster(`ZIP hazırlanamadı veya indirilemedi: ${hataMetni(error)}`);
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
  });

  fileInput.value = '';
  fileInfo.textContent = BASLANGIC_DOSYA_BILGISI;
  durumGoster('Uygulama sıfırlandı.');
  kontrolleriGuncelle();
}

initControls({
  onExport: zipDisaAktar,
  onError: hataGoster,
});

// Önceki değerler karşılaştırılır; slices güncellemeleri yeni işlem tetiklemez.
subscribe((snapshot) => {
  const sonrakiGirdiler = girdileriAl(snapshot);
  const girdiDegisti = GIRDI_ANAHTARLARI.some(
    (key) => !Object.is(oncekiGirdiler[key], sonrakiGirdiler[key])
  );
  oncekiGirdiler = sonrakiGirdiler;

  if (girdiDegisti) {
    girdilerDegisti(snapshot);
  }

  kontrolleriGuncelle();
});

resetButton.addEventListener('click', uygulamayiSifirla);

renderGridOverlay(null, 3, 3);
sonucKartlariniTemizle();
kontrolleriGuncelle();
durumGoster('Başlamak için bir görsel yükleyin.');
