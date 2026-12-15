const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage();
  await p.goto('file://' + process.argv[2], { waitUntil: 'load' });
  await p.pdf({ path: process.argv[3], format: 'A4', printBackground: true, displayHeaderFooter: true,
    headerTemplate: '<div style="font-size:7.5pt;width:100%;padding:0 17mm;color:#888;font-family:DejaVu Sans,sans-serif;">¿JUGAMOS A-MIGAS?</div>',
    footerTemplate: '<div style="font-size:7.5pt;width:100%;padding:0 17mm;color:#888;font-family:DejaVu Sans,sans-serif;display:flex;justify-content:space-between;"><span>REGLAMENTO / v5.0</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>',
    margin: { top: '18mm', bottom: '20mm', left: '17mm', right: '17mm' } });
  await b.close();
})();
