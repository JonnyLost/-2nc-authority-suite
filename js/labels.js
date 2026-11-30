(function () {
  const escapeHtml = value => String(value ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const subgenreLine = row => [row.primarySubgenre || row.subgenre, row.secondarySubgenre].filter(Boolean).join(' • ');
  const instrumentLogoUrl = new URL('assets/2nc-logo-white.png', window.location.href).href;
  const treasureHeaderUrl = new URL('assets/treasures-header.svg', window.location.href).href;
  const lengthClass = value => { const n = String(value || '').length; return n > 34 ? ' tight' : n > 22 ? ' compact' : ''; };

  // Shared Letter geometry in inches, also consumed by PrintPacket.
  const addressStock = Object.freeze({ perPage: 30, cols: 3, rows: 10, w: 2.625, h: 1, x: .1875, y: .5, gapX: .125 });
  const supportsAddressStock = mode => mode === 'cd' || mode === 'comic';
  const usesAddressStock = row => supportsAddressStock(row.mode) && row.printStock === 'address30';
  const stockGroups = queue => {
    const groups = { vinyl: [], cd: [], cdAddress: [], comic: [], comicAddress: [], instrument: [], treasure: [] };
    queue.forEach(row => {
      const key = usesAddressStock(row) ? row.mode + 'Address' : row.mode;
      if (Object.hasOwn(groups, key)) groups[key].push(row);
    });
    return groups;
  };

  function printStyles() {
    return `<style>
@page vinylPage{size:letter portrait;margin:0}
@page comicPage{size:letter portrait;margin:0}
@page cdPage{size:letter portrait;margin:.25in}
@page instrumentPage{size:letter portrait;margin:.25in}
@page treasurePage{size:letter portrait;margin:.25in}
*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
html,body{margin:0;padding:0;background:#fff;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif}
.printNotice{padding:12px 16px;font-size:14px;background:#fff3cd;border:1px solid #e5c76b;margin:12px auto;width:calc(100% - 24px);max-width:900px}
.sheet{break-after:page;page-break-after:always;display:grid;align-content:start;justify-content:center;margin:0 auto;position:relative}
.sheet:last-child{break-after:auto;page-break-after:auto}
.sheet.vinyl,.sheet.address30{page:vinylPage;width:8.5in;height:11in;grid-template-columns:repeat(${addressStock.cols},${addressStock.w}in);grid-template-rows:repeat(${addressStock.rows},${addressStock.h}in);column-gap:${addressStock.gapX}in;padding:${addressStock.y}in ${addressStock.x}in;justify-content:start}
.sheet.comic:not(.address30){page:comicPage;width:7.5in;height:10in;grid-template-columns:repeat(2,3.5in);grid-template-rows:repeat(15,.6666667in);column-gap:.5in;margin:.5in auto 0}
.sheet.cd:not(.address30){page:cdPage;width:8in;height:10.125in;grid-template-columns:repeat(4,2in);grid-template-rows:repeat(15,.675in)}
.sheet.instrument{page:instrumentPage;width:6in;grid-template-columns:6in;grid-auto-rows:4in;gap:.25in}
.sheet.treasure{page:treasurePage;width:7.25in;height:10.25in;grid-template-columns:repeat(2,3.5in);grid-template-rows:repeat(2,5in);gap:.25in}
.sheet.treasure:after{content:"";position:absolute;top:0;bottom:0;left:50%;border-left:.65pt dashed #999;pointer-events:none;z-index:5}
.pl{height:.675in;border:.5pt dashed #999;display:flex;align-items:center;justify-content:center;text-align:center;padding:.0625in;overflow:hidden;line-height:1;position:relative;font-family:'Arial Narrow','Avenir Next Condensed',Arial,sans-serif}.pl:before,.pl:after{content:'';position:absolute;left:.10in;right:.10in;height:.35pt;background:#d0d0d0}.pl:before{top:.045in}.pl:after{bottom:.045in}
.pl.vinyl{width:2.625in;height:1in;border:0}.pl.cd{width:2in}.pl.comic{width:3.5in;height:.6666667in;flex-direction:column;padding:.045in .10in}
.pl.vinyl,.pl.cd{flex-direction:column;justify-content:center;gap:1.2pt;padding:.045in .075in}
.pl .musicGenre{font-family:Arial,Helvetica,sans-serif;font-weight:700;color:#5f6368;line-height:1;text-transform:uppercase;letter-spacing:.65pt;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl .musicSubgenres{font-family:Arial,Helvetica,sans-serif;color:#777b80;letter-spacing:.12pt;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pl.vinyl:before,.pl.vinyl:after{display:none}.pl.vinyl.calibrationLabel{border:.5pt dashed #999}.pl.vinyl.calibrationLabel:before{display:block}.pl.vinyl{gap:3pt;padding:.065in .085in}.pl.vinyl .musicGenre{font-size:9pt;letter-spacing:.5pt}.pl.vinyl b{font-size:19pt;line-height:1.04;font-weight:800;letter-spacing:0;display:block;max-width:100%;overflow-wrap:anywhere}.pl.vinyl .musicSubgenres{font-size:7.5pt;letter-spacing:0}.pl.vinyl.artistOnly b{font-size:23pt}.pl.vinyl.compact b{font-size:16pt}.pl.vinyl.tight b{font-size:14pt}
.pl.characterDivider b{font-size:36pt!important;line-height:1!important;font-weight:800!important}.pl.cd.characterDivider b{font-size:27pt!important}.address30 .pl.cd.characterDivider b{font-size:36pt!important}
.pl.vinyl.dividerTemplate b{font-size:24pt}.pl.cd.dividerTemplate b{font-size:16pt}.address30 .pl.cd.dividerTemplate b{font-size:22pt}
.pl.cd .musicGenre{font-size:6.5pt}.pl.cd b{font-size:12.5pt;line-height:1;font-weight:800;letter-spacing:0;max-width:100%;overflow-wrap:anywhere}.pl.cd .musicSubgenres{font-size:5.5pt}
.pl.comic{gap:1pt}.pl.comic small{font-family:Arial,Helvetica,sans-serif;font-size:6pt;font-weight:700;text-transform:uppercase;letter-spacing:.55pt;color:#6d7176;margin-bottom:0;line-height:1}.pl.comic b{font-size:14pt;font-weight:800;letter-spacing:.1pt;line-height:.9}.pl.comic.primary b{text-transform:uppercase;letter-spacing:.6pt}.pl.comic.compact b{font-size:11pt!important}.pl.comic.tight b{font-size:9pt!important;letter-spacing:0!important}
.pl.comic .comicEra{position:absolute;right:.10in;bottom:.045in;font-family:Arial,Helvetica,sans-serif;font-size:4.5pt;font-weight:700;text-transform:uppercase;letter-spacing:.35pt;color:#747980;line-height:1}
.address30 .pl{width:${addressStock.w}in;height:${addressStock.h}in;border:0;padding:.08in .09in}
.address30 .pl:not(.calibrationLabel):before,.address30 .pl:not(.calibrationLabel):after{display:none}
.address30 .pl.calibrationLabel{border:.5pt dashed #999}
.address30 .pl.cd{gap:3pt}
.address30 .pl.cd b{font-size:17pt}
.address30 .pl.cd .musicGenre{font-size:8pt}
.address30 .pl.cd .musicSubgenres{font-size:7pt}
.address30 .pl.comic{gap:2pt}.address30 .pl>*{flex-shrink:0}
.address30 .pl.comic b{display:block;max-width:100%;overflow-wrap:anywhere;line-height:1.05;font-size:14pt!important}
.address30 .pl.comic small{max-width:100%;overflow-wrap:anywhere}
.address30 .pl.comic .comicEra{position:static;align-self:flex-end;max-width:100%;overflow-wrap:anywhere}
.tag{width:6in;height:4in;position:relative;overflow:hidden;color:#df7748;background:#fff}
.tag:after{content:"";position:absolute;inset:0;border:.75pt dashed #777;pointer-events:none;z-index:20}
.orange{position:absolute;left:0;top:0;width:1.55in;height:4in;background:#df7748;color:white;overflow:hidden}
.orange span{position:absolute;left:50%;top:1.66in;transform:translate(-50%,-50%) rotate(-90deg);font-size:49pt;font-weight:800;line-height:1;letter-spacing:-.7pt;white-space:nowrap;text-align:center}
.orange .brandLogo{position:absolute;bottom:.12in;left:.18in;width:.78in;height:auto;object-fit:contain}
.prod{position:absolute;left:1.72in;right:.2in;top:.25in;bottom:.5in;display:flex;align-items:center;justify-content:center;text-align:center;font-family:'Arial Narrow','Avenir Next Condensed',Arial,sans-serif;font-size:30pt;font-weight:800;letter-spacing:.25pt;line-height:1.02}
.tag footer{position:absolute;right:.15in;bottom:.12in;color:#555;font-size:7pt}
.treasureTagPrint{width:3.5in;height:5in;position:relative;overflow:hidden;border:.5pt dashed #999;background:#f58220;padding:.16in}
.treasureInner{width:100%;height:100%;background:#fff;position:relative;overflow:hidden}
.treasureHeaderGeneratedPrint{position:absolute;left:.26in;right:.26in;top:.20in;height:1.40in;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#f58220;text-align:center}
.treasureBrandPrint{display:flex;flex-direction:column;align-items:center;line-height:.88;margin-bottom:.04in}.treasure2ndPrint{font-family:Impact,'Arial Black',Arial,sans-serif;font-size:25pt;letter-spacing:-1.2pt;border:2.2pt solid #f58220;border-bottom-width:1.7pt;padding:0 5pt;line-height:.82}.treasureAndPrint{font-family:Impact,'Arial Narrow',Arial,sans-serif;font-size:10pt;letter-spacing:.2pt;margin-top:2pt}.treasureWordPrint{font-family:Georgia,'Times New Roman',serif;font-size:38pt;font-weight:900;line-height:.86;letter-spacing:-2.1pt;color:#f58220;-webkit-text-stroke:.7pt #1f1f1f;text-shadow:.7pt .7pt 0 #1f1f1f,1.4pt 1.4pt 0 #1f1f1f}.treasureProductPrint{position:absolute;left:.18in;right:.18in;top:1.60in;bottom:.22in;display:flex;align-items:center;justify-content:center;text-align:center;color:#202020;font-family:Impact,'Arial Narrow',Arial,sans-serif;font-size:29pt;line-height:1.28;text-transform:uppercase}
.treasureProductPrint.treasureMultiPrint{display:flex;flex-direction:column;justify-content:center;align-items:stretch;gap:0;font-size:24pt;line-height:1.12}
.treasureEntryPrint{flex:0 1 auto;min-height:0;overflow-wrap:anywhere;padding:5pt 0;text-align:center}
.treasurePricePrint{white-space:nowrap}
.treasureMultiPrint.count-2{font-size:21pt}
.treasureMultiPrint.count-3{font-size:17pt}
.treasureMultiPrint.count-4{font-size:14pt}
.treasureMultiPrint.count-4 .treasureEntryPrint{padding:3pt 0}

.treasureHeaderGeneratedPrint{top:.17in;left:.24in;right:.24in;height:1.33in}
.treasureHeaderArtPrint{width:100%;height:100%;object-fit:contain;display:block}
.treasureProductPrint.treasureMultiPrint{top:1.85in;bottom:.35in;left:.30in;right:.30in;display:grid;grid-template-rows:repeat(1,minmax(0,1fr));align-items:stretch;justify-items:stretch;gap:0;overflow:hidden}
.treasureMultiPrint.count-2{grid-template-rows:repeat(2,minmax(0,1fr));font-size:23pt}
.treasureMultiPrint.count-3{grid-template-rows:repeat(3,minmax(0,1fr));font-size:18pt}
.treasureMultiPrint.count-4{grid-template-rows:repeat(4,minmax(0,1fr));font-size:14pt}
.treasureMultiPrint.count-1{font-size:31pt}
.treasureMultiPrint.count-5{grid-template-rows:repeat(5,minmax(0,1fr));font-size:12pt}
.treasureMultiPrint.count-6{grid-template-rows:repeat(6,minmax(0,1fr));font-size:11pt}
.treasureMultiPrint.count-7{grid-template-rows:repeat(7,minmax(0,1fr));font-size:10pt}
.treasureMultiPrint.count-8{grid-template-rows:repeat(8,minmax(0,1fr));font-size:9pt}
.treasureMultiPrint .treasureEntryPrint{width:100%;height:100%;min-height:0;overflow:hidden;display:grid;place-items:center;text-align:center;padding:2pt 0;line-height:1.13}
.treasureEntryContentPrint{display:block;width:100%;max-width:100%;overflow-wrap:break-word}
.treasurePricePrint{white-space:nowrap}
.treasureSubheaderPrint{position:absolute;top:1.48in;left:.30in;right:.30in;height:.43in;display:flex;align-items:center;justify-content:center;text-align:center;font-family:Georgia,'Times New Roman',serif;font-size:18pt;font-weight:900;text-transform:uppercase;line-height:1.05;overflow:hidden;overflow-wrap:anywhere;color:#2c1d15}
.treasureInner.hasTreasureSubheader .treasureProductPrint.treasureMultiPrint{top:2.08in;bottom:.35in}
.calibrationLabel{position:relative;background:#fff}.calibrationLabel:before{content:'';position:absolute;inset:0;background:linear-gradient(90deg,transparent calc(50% - .25pt),#bbb calc(50% - .25pt),#bbb calc(50% + .25pt),transparent calc(50% + .25pt)),linear-gradient(0deg,transparent calc(50% - .25pt),#bbb calc(50% - .25pt),#bbb calc(50% + .25pt),transparent calc(50% + .25pt));pointer-events:none}.calibrationLabel b{z-index:1}.ruler{position:absolute;left:.1in;bottom:.03in;font-size:6pt;color:#555}
@media screen{body{padding:12px}.sheet{outline:1px solid #ddd;margin:12px auto}.printNotice{display:block}}
@media print{.printNotice{display:none}body{padding:0}.sheet{outline:none;margin:0 auto}}
</style>`;
  }

  function renderTreasureItems(row) {
    const entries = Array.isArray(row.items) && row.items.length
      ? row.items.slice(0, 8).filter(item => item && String(item.product || '').trim())
      : [{ product: row.product || '', price: '' }];
    const count = Math.max(1, entries.length);
    return '<div class="treasureProductPrint treasureMultiPrint count-' + count + '">' +
      entries.map(item => '<div class="treasureEntryPrint"><span class="treasureEntryContentPrint">' +
        escapeHtml(item.product || '').replace(/\n/g, '<br>') +
        (item.price ? ' <span class="treasurePricePrint">' + escapeHtml(item.price) + '</span>' : '') +
        '</span></div>').join('') + '</div>';
  }

  function buildPrintDocument(groups) {
    let pages = '';
    const perPage = { vinyl: addressStock.perPage, cd: 60, comic: 30, instrument: 2, treasure: 4 };
    Object.entries(groups).forEach(([key, items]) => {
      if (!items.length) return;
      const address = key.endsWith('Address');
      const kind = address ? key.slice(0, -7) : key;
      const count = address ? addressStock.perPage : perPage[kind];
      for (let index = 0; index < items.length; index += count) {
        pages += `<section class="sheet ${kind}${address ? ' address30' : ''}">`;
        items.slice(index, index + count).forEach(row => {
          if (kind === 'comic') {
            const title = row.primary ? row.name : (row.printedTitle || row.series);
            const marker = row.showMarker === false ? '' : (row.publishingLine || row.publishingEra || '');
            const authority = row.showAuthority !== false && row.parent ? `<small>${escapeHtml(row.parent)}</small>` : '';
            pages += `<div class="pl comic${row.primary ? ' primary' : ''}${lengthClass(title)}">${row.primary ? `<b>${escapeHtml(row.name)}</b>` : `${authority}<b>${escapeHtml(row.printedTitle || row.series)}</b>${marker ? `<span class="comicEra">${escapeHtml(marker)}</span>` : ''}`}</div>`;
          } else if (kind === 'instrument') {
            pages += `<div class="tag"><div class="orange"><span>${escapeHtml(row.price)}</span><img class="brandLogo" src="${instrumentLogoUrl}" alt="2nd & Charles"></div><div class="prod">${escapeHtml(row.product).replace(/\n/g, '<br>')}</div><footer>2ndandcharles.com</footer></div>`;
          } else if (kind === 'treasure') {
            pages += `<div class="treasureTagPrint"><div class="treasureInner${String(row.subheader || '').trim() ? ' hasTreasureSubheader' : ''}"><div class="treasureHeaderGeneratedPrint" aria-label="2nd & Charles Treasures"><img class="treasureHeaderArtPrint" src="${treasureHeaderUrl}" alt="2nd & Charles Treasures"></div>${String(row.subheader || '').trim() ? '<div class="treasureSubheaderPrint">' + escapeHtml(String(row.subheader).trim()) + '</div>' : ''}${renderTreasureItems(row)}</div></div>`;
          } else {
            const genre = row.showGenre !== false ? String(row.genre || '') : '';
            const subgenres = row.showSubgenres !== false ? subgenreLine(row) : '';
            pages += `<div class="pl ${kind}${lengthClass(row.name)}${kind === 'vinyl' && !genre && !subgenres ? ' artistOnly' : ''}${row.dividerSymbol ? ' characterDivider' : ''}${row.dividerTemplate ? ' dividerTemplate' : ''}">${genre ? '<div class="musicGenre">' + escapeHtml(genre) + '</div>' : ''}<b>${escapeHtml(row.name)}</b>${subgenres ? '<div class="musicSubgenres">' + escapeHtml(subgenres) + '</div>' : ''}</div>`;
          }
        });
        pages += '</section>';
      }
    });
    return `<!doctype html><html><head><meta charset="utf-8"><title>2NC Labels</title>${printStyles()}</head><body><div class="printNotice"><strong>Print setting:</strong> choose Actual Size / 100%. Do not use Fit to Page or Scale to Fit.</div>${pages}</body></html>`;
  }

  function buildCalibrationDocument(mode, printStock) {
    const address = usesAddressStock({ mode, printStock });
    const config = address ? { count: addressStock.perPage, label: `AVERY 5260 / ${mode.toUpperCase()} 2.625 × 1 IN` } : {
      vinyl: { count: 30, label: 'AVERY 5260 / VINYL 2.625 × 1 IN' },
      cd: { count: 60, label: 'CD 2.00 × 0.675 IN' },
      comic: { count: 30, label: 'COMIC 3.50 × 0.667 IN' },
      instrument: { count: 2, label: 'INSTRUMENT TAG 6.00 × 4.00 IN' },
      treasure: { count: 4, label: 'TREASURES TAG 3.50 × 5.00 IN' }
    }[mode] || { count: 30, label: 'AVERY 5260 / VINYL 2.625 × 1 IN' };
    let labels = '';
    for (let i = 0; i < config.count; i += 1) {
      labels += mode === 'instrument'
        ? `<div class="tag calibrationLabel"><div class="prod">${config.label}</div><div class="ruler">Measure the dashed edge after printing</div></div>`
        : mode === 'treasure'
        ? `<div class="treasureTagPrint calibrationLabel"><div class="treasureInner"><div class="treasureProductPrint">${config.label}</div><div class="ruler">Measure the dashed edge after printing</div></div></div>`
        :
        `<div class="pl ${mode} calibrationLabel"><b>${config.label}</b><span class="ruler">Actual size</span></div>`;
    }
    return `<!doctype html><html><head><meta charset="utf-8"><title>2NC Calibration</title>${printStyles()}</head><body><div class="printNotice"><strong>Calibration:</strong> print at Actual Size / 100%, then measure one dashed box.</div><section class="sheet ${mode}${address ? ' address30' : ''}">${labels}</section></body></html>`;
  }

  function fitTreasurePrintEntries(doc) {
    doc.querySelectorAll('.treasureSubheaderPrint').forEach(content => {
      let size = parseFloat(doc.defaultView.getComputedStyle(content).fontSize);
      while (size > 9 && (content.scrollWidth > content.clientWidth + 1 || content.scrollHeight > content.clientHeight + 1)) {
        size -= .5;
        content.style.fontSize = size + 'px';
      }
    });
    doc.querySelectorAll('.treasureEntryPrint').forEach(slot => {
      const content = slot.querySelector('.treasureEntryContentPrint');
      if (!content) return;
      let size = parseFloat(doc.defaultView.getComputedStyle(content).fontSize);
      while (size > 7 && (content.scrollHeight > slot.clientHeight - 3 || content.scrollWidth > slot.clientWidth + 2)) {
        size -= .75;
        content.style.fontSize = size + 'px';
      }
    });
  }

  function fitMusicPrintEntries(doc) {
    doc.querySelectorAll('.pl.vinyl:not(.calibrationLabel), .pl.cd:not(.calibrationLabel), .address30 .pl.comic:not(.calibrationLabel)').forEach(label => {
      const artist = label.querySelector('b');
      if (!artist) return;
      const win = doc.defaultView;
      let size = parseFloat(win.getComputedStyle(artist).fontSize);
      const freeHeight = label.clientHeight - Array.from(label.children)
        .filter(child => child !== artist)
        .reduce((total, child) => total + child.offsetHeight, 0) - 17;
      const usableWidth = label.clientWidth - (label.closest('.address30') ? 18 : 16);
      while (size > 9 && (artist.scrollHeight > freeHeight || artist.scrollWidth > usableWidth)) {
        size -= .5;
        artist.style.setProperty('font-size', size + 'px', label.closest('.address30') ? 'important' : '');
      }
    });
  }

  function openPrintWindow(html, targetWindow) {
    const popup = targetWindow || window.open('', '_blank');
    if (!popup) throw new Error('Pop-ups are blocked. Allow pop-ups for this site so the print sheet can open.');
    popup.document.open();
    popup.document.write(html);
    popup.document.close();
    popup.focus();
    Promise.all([popup.document.fonts?.ready || Promise.resolve(), ...Array.from(popup.document.images).map(img => img.decode ? img.decode().catch(() => {}) : Promise.resolve())]).then(() => { fitTreasurePrintEntries(popup.document); fitMusicPrintEntries(popup.document); setTimeout(() => popup.print(), 150); });
  }

  function printQueue(queue, targetWindow) {
    if (!queue.length) throw new Error('Add at least one item to the print queue.');
    openPrintWindow(buildPrintDocument(stockGroups(queue)), targetWindow);
  }

  function printCalibration(mode, printStock) { openPrintWindow(buildCalibrationDocument(mode, printStock)); }
  window.LabelEngine = { printQueue, printCalibration, buildPrintDocument, buildCalibrationDocument, subgenreLine, addressStock, supportsAddressStock, stockGroups };
})();
