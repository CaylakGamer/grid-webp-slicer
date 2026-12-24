const STORAGE_KEY = 'grid_webp_slicer_lang';

const messages = {
  tr: {
    'document.title': 'Grid WebP Slicer',
    'app.title': 'Grid WebP Slicer',
    'app.subtitle': 'NxN görsel dilimleyici ve arka plan temizleyici',
    'panel.controlsAria': 'Kontrol Paneli',
    'language.label': 'Dil',
    'language.enAria': 'İngilizceye geç',
    'language.trAria': 'Türkçeye geç',
    'upload.heading': 'Görsel Yükle',
    'upload.dropzone': 'Görsel seçin veya sürükleyin',
    'upload.initialInfo': 'PNG, JPG, WebP',
    'file.loadedInfo': '{name} ({width}×{height})',
    'grid.heading': 'Izgara Ayarları',
    'grid.rows': 'Satır (N)',
    'grid.cols': 'Sütun (M)',
    'crop.heading': 'Kırpma ve Kenar Payları',
    'crop.top': 'Üst Pay',
    'crop.right': 'Sağ Pay',
    'crop.bottom': 'Alt Pay',
    'crop.left': 'Sol Pay',
    'crop.cellInset': 'Hücre İçi Tıraşlama',
    'crop.reset': 'Payları Sıfırla',
    'background.heading': 'Arka Plan Temizleme',
    'background.toggle': 'Arka planı şeffaflaştır',
    'background.threshold': 'Temizleme Eşiği',
    'quality.heading': 'Çıktı Kalitesi',
    'quality.webp': 'WebP Kalitesi',
    'export.sectionAria': 'Dışa Aktarma',
    'export.default': 'ZIP Olarak Dışa Aktar',
    'export.zipPreparing': 'ZIP Hazırlanıyor…',
    'export.cellsProcessing': 'Hücreler İşleniyor…',
    'preview.heading': 'Canlı Izgara Önizleme',
    'preview.waiting': 'Görsel bekleniyor',
    'preview.empty': 'Önizleme için sol panelden bir görsel yükleyin.',
    'preview.meta': '{width}×{height} · {rows}×{cols}',
    'slices.heading': 'Kesilmiş Hücreler (WebP)',
    'slices.countZero': '0 hücre',
    'slices.countOne': '1 hücre',
    'slices.countMany': '{count} hücre',
    'slices.countSelected': '{selected}/{total} hücre seçili',
    'slices.empty': 'Henüz kesilmiş hücre yok.',
    'action.reset': 'Sıfırla',
    'common.dimensions': '{width}×{height}',
    'slice.unknownDimensions': 'Boyut bilinmiyor',
    'slice.previewAlt': 'Hücre {index} önizlemesi',
    'slice.includeAria': 'Hücre {index} ZIP\'e dahil et',
    'slice.noPreview': 'Önizleme yok',
    'slice.download': 'İndir',
    'slice.downloadAria': 'Hücre {index} indir',
    'slice.noDownloadablePreview': 'İndirilebilir önizleme yok',
    'slice.noDownloadHandler': 'İndirme işleyicisi tanımlı değil',
    'errors.invalidFileType': 'Geçersiz dosya türü. Lütfen PNG, JPG veya WebP görseli seçin.',
    'errors.imageLoad': 'Görsel yüklenemedi. Lütfen dosyanın bozuk olmadığından emin olun.',
    'errors.controlsMissing': 'Uygulama kontrolleri bulunamadı.',
    'errors.unknown': 'Bilinmeyen bir hata oluştu.',
    'errors.prefix': 'Hata: {message}',
    'errors.sliceDataMissing': 'İndirilebilir hücre verisi bulunamadı.',
    'errors.sliceDownloadFailed': 'Hücre indirilemedi: {message}',
    'errors.webpUnsupported': 'Tarayıcınız WebP çıktısı oluşturamadı.',
    'errors.processingFailed': 'Hücreler işlenemedi: {message}',
    'errors.previewFailed': 'Izgara önizlemesi çizilemedi: {message}',
    'errors.preparationFailed': 'Hücreler hazırlanamadı: {message}',
    'errors.zipFailed': 'ZIP hazırlanamadı veya indirilemedi: {message}',
    'status.sliceDownloadStarted': 'Hücre {index} için indirme başlatıldı.',
    'status.slicing': 'Hücreler kesiliyor ve WebP çıktıları hazırlanıyor…',
    'status.slicesReadyOne': '1 hücre WebP olarak hazırlandı.',
    'status.slicesReadyMany': '{count} hücre WebP olarak hazırlandı.',
    'status.processing': 'Hücreler işleniyor…',
    'status.settingsReceived': 'Ayarlar alındı; hücreler yeniden hazırlanacak…',
    'status.waitingForImage': 'Görsel bekleniyor.',
    'status.zipNeedsImage': 'ZIP oluşturmak için önce bir görsel yükleyin.',
    'status.zipNoSelected': 'ZIP için en az bir hücre seçili olmalıdır.',
    'status.zipPreparing': 'ZIP dosyası hazırlanıyor…',
    'status.zipCancelled': 'Ayarlar değiştiği için ZIP indirmesi iptal edildi.',
    'status.zipReadyOne': '1 hücre ZIP olarak hazırlandı; indirme başlatıldı.',
    'status.zipReadyMany': '{count} hücre ZIP olarak hazırlandı; indirme başlatıldı.',
    'status.reset': 'Uygulama sıfırlandı.',
    'status.initial': 'Başlamak için bir görsel yükleyin.',
  },
  en: {
    'document.title': 'Grid WebP Slicer',
    'app.title': 'Grid WebP Slicer',
    'app.subtitle': 'NxN image slicer and background cleaner',
    'panel.controlsAria': 'Control Panel',
    'language.label': 'Language',
    'language.enAria': 'Switch to English',
    'language.trAria': 'Switch to Turkish',
    'upload.heading': 'Upload Image',
    'upload.dropzone': 'Select or drag an image',
    'upload.initialInfo': 'PNG, JPG, WebP',
    'file.loadedInfo': '{name} ({width}×{height})',
    'grid.heading': 'Grid Settings',
    'grid.rows': 'Rows (N)',
    'grid.cols': 'Columns (M)',
    'crop.heading': 'Crop & Margins',
    'crop.top': 'Top Margin',
    'crop.right': 'Right Margin',
    'crop.bottom': 'Bottom Margin',
    'crop.left': 'Left Margin',
    'crop.cellInset': 'Cell Inset',
    'crop.reset': 'Reset Margins',
    'background.heading': 'Background Cleanup',
    'background.toggle': 'Make the background transparent',
    'background.threshold': 'Cleanup Threshold',
    'quality.heading': 'Output Quality',
    'quality.webp': 'WebP Quality',
    'export.sectionAria': 'Export',
    'export.default': 'Export as ZIP',
    'export.zipPreparing': 'Preparing ZIP…',
    'export.cellsProcessing': 'Processing cells…',
    'preview.heading': 'Live Grid Preview',
    'preview.waiting': 'Waiting for image',
    'preview.empty': 'Upload an image from the left panel to see a preview.',
    'preview.meta': '{width}×{height} · {rows}×{cols}',
    'slices.heading': 'Sliced Cells (WebP)',
    'slices.countZero': '0 cells',
    'slices.countOne': '1 cell',
    'slices.countMany': '{count} cells',
    'slices.countSelected': '{selected}/{total} cells selected',
    'slices.empty': 'No sliced cells yet.',
    'action.reset': 'Reset',
    'common.dimensions': '{width}×{height}',
    'slice.unknownDimensions': 'Dimensions unknown',
    'slice.previewAlt': 'Preview of cell {index}',
    'slice.includeAria': 'Include cell {index} in ZIP',
    'slice.noPreview': 'No preview',
    'slice.download': 'Download',
    'slice.downloadAria': 'Download cell {index}',
    'slice.noDownloadablePreview': 'No downloadable preview',
    'slice.noDownloadHandler': 'No download handler is defined',
    'errors.invalidFileType': 'Invalid file type. Please select a PNG, JPG, or WebP image.',
    'errors.imageLoad': 'The image could not be loaded. Please make sure the file is not corrupted.',
    'errors.controlsMissing': 'Application controls could not be found.',
    'errors.unknown': 'An unknown error occurred.',
    'errors.prefix': 'Error: {message}',
    'errors.sliceDataMissing': 'No downloadable cell data was found.',
    'errors.sliceDownloadFailed': 'The cell could not be downloaded: {message}',
    'errors.webpUnsupported': 'Your browser could not create WebP output.',
    'errors.processingFailed': 'The cells could not be processed: {message}',
    'errors.previewFailed': 'The grid preview could not be rendered: {message}',
    'errors.preparationFailed': 'The cells could not be prepared: {message}',
    'errors.zipFailed': 'The ZIP could not be prepared or downloaded: {message}',
    'status.sliceDownloadStarted': 'Download started for cell {index}.',
    'status.slicing': 'Slicing cells and preparing WebP outputs…',
    'status.slicesReadyOne': '1 cell was prepared as WebP.',
    'status.slicesReadyMany': '{count} cells were prepared as WebP.',
    'status.processing': 'Processing cells…',
    'status.settingsReceived': 'Settings received; cells will be regenerated…',
    'status.waitingForImage': 'Waiting for an image.',
    'status.zipNeedsImage': 'Upload an image before creating a ZIP.',
    'status.zipNoSelected': 'At least one cell must be selected for ZIP export.',
    'status.zipPreparing': 'Preparing the ZIP file…',
    'status.zipCancelled': 'The ZIP download was canceled because the settings changed.',
    'status.zipReadyOne': '1 cell was prepared in a ZIP; the download has started.',
    'status.zipReadyMany': '{count} cells were prepared in a ZIP; the download has started.',
    'status.reset': 'The application has been reset.',
    'status.initial': 'Upload an image to get started.',
  },
};

function detectInitialLang() {
  let savedLang = null;

  try {
    savedLang = localStorage.getItem(STORAGE_KEY);
  } catch {
    savedLang = null;
  }

  if (savedLang === 'en' || savedLang === 'tr') {
    return savedLang;
  }

  const browserLang = typeof navigator !== 'undefined' && typeof navigator.language === 'string'
    ? navigator.language.toLowerCase()
    : '';
  return browserLang.startsWith('tr') ? 'tr' : 'en';
}

let currentLang = detectInitialLang();
const listeners = new Set();

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  if ((lang !== 'en' && lang !== 'tr') || lang === currentLang) {
    return;
  }

  currentLang = lang;

  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Depolama kullanılamasa da geçerli oturumda dil değişimi sürdürülür.
  }

  applyTranslations();

  for (const listener of listeners) {
    listener(currentLang);
  }
}

export function t(key, params = {}) {
  const template = messages[currentLang][key] ?? key;

  return template.replace(/\{(\w+)\}/g, (match, k) => (
    Object.prototype.hasOwnProperty.call(params, k) && params[k] != null
      ? String(params[k])
      : match
  ));
}

export function applyTranslations(root = document) {
  const selector = '[data-i18n], [data-i18n-aria-label], [data-i18n-title]';
  const elements = Array.from(root.querySelectorAll(selector));

  if (typeof root.matches === 'function' && root.matches(selector)) {
    elements.unshift(root);
  }

  for (const element of elements) {
    if (element.hasAttribute('data-i18n')) {
      element.textContent = t(element.getAttribute('data-i18n'));
    }
    if (element.hasAttribute('data-i18n-aria-label')) {
      element.setAttribute('aria-label', t(element.getAttribute('data-i18n-aria-label')));
    }
    if (element.hasAttribute('data-i18n-title')) {
      element.setAttribute('title', t(element.getAttribute('data-i18n-title')));
    }
  }

  if (root === document) {
    document.documentElement.lang = currentLang;
    document.title = t('document.title');
  }
}

export function onLangChange(listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
