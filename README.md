# Grid WebP Slicer

Zero-dependency, offline browser tool for slicing NxN sprite/sticker grids into transparent WebP files and ZIP archives.

## Live Demo

[https://caylakgamer.github.io/grid-webp-slicer/](https://caylakgamer.github.io/grid-webp-slicer/)

<!-- ![Grid WebP Slicer Demo](docs/demo.gif) -->

## Features

- **100% client-side & offline** — no server upload, zero npm/CDN dependencies
- **NxN custom grid slicing** — configurable rows and columns
- **Outer crop margins & cell inset trimming** — top/right/bottom/left margins plus per-cell inset for precise trimming
- **Background removal** — corner-based flood-fill detection with threshold control
- **Per-cell include/exclude selection** — pick exactly which cells go into the export
- **WebP quality control** — adjustable output quality
- **Native ZIP export** — zero-dependency ZIP writer built in
- **EN/TR language switcher** — full bilingual interface

## How to Use

1. Load an image (PNG, JPG, or WebP) by selecting a file or dragging it onto the dropzone.
2. Set the grid size (rows × columns, up to 32×32).
3. Optionally adjust the crop margins and cell inset sliders to trim extra space around cells.
4. Optionally enable background transparency and tune the cleanup threshold.
5. Deselect any cells you don't want exported.
6. Click **Export as ZIP** to download all selected cells as WebP files in a single ZIP archive (or download individual cells).

## Run Locally

The project uses ES Modules, so it must be served over HTTP (opening `index.html` via `file://` will not work). Start a local server:

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000) in your browser.

## Project Structure

```
index.html              Interface skeleton
css/style.css           Dark, minimal theme and responsive layout
src/main.js             Entry point and module wiring
src/state.js            Central application state
src/core/grid-slicer.js NxN grid calculation and canvas cell cropping
src/core/bg-cleaner.js  Background transparency and shadow/stain cleanup
src/core/zip-writer.js  Zero-dependency local ZIP packer
src/ui/controls.js      File upload and settings slider events
src/ui/preview.js       Live grid overlay and sliced WebP cell previews
src/i18n.js             EN/TR dictionary, language detection, DOM translation
```

## License

This project is licensed under the [MIT License](LICENSE).

<details>
<summary>Türkçe Özet</summary>

**Grid WebP Slicer**, sprite/sticker ızgara görsellerini NxN hücrelere bölüp şeffaf WebP dosyalarına ve ZIP arşivine dönüştüren, tamamen tarayıcıda çalışan, sunucusuz ve bağımlılıksız bir araçtır.

Kısa kullanım özeti:

1. PNG, JPG veya WebP bir görseli sürükleyip bırakın veya seçin.
2. Satır × sütun ızgara boyutunu ayarlayın.
3. İsterseniz dış kırpma paylarını ve hücre içi tıraşlamayı ayarlayın.
4. İsterseniz arka planı şeffaflaştırıp temizleme eşiğini ayarlayın.
5. ZIP'e dahil etmek istemediğiniz hücreleri işaretleyip çıkarın.
6. **ZIP Olarak Dışa Aktar** düğmesiyle seçili tüm hücreleri WebP olarak indirin.

Projeyi yerel olarak çalıştırmak için bir HTTP sunucusu gerekir (ES Modules kullanıldığından `file://` ile açılmaz): `python -m http.server 8000` komutuyla `http://localhost:8000` adresini açın.

Kaynak kod MIT lisansı ile dağıtılmaktadır.

</details>