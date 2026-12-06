const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => { const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--allow-file-access-from-files'] });
  for (const v of [{ n: 'desktop 1248x624', o: { viewport: { width: 1248, height: 624 } } }, { n: 'phone 844x390 dpr3', o: { viewport: { width: 844, height: 390 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true } }]) {
    const pg = await (await br.newContext(v.o)).newPage(); await pg.goto('file:///tmp/ctl/ctl.html'); await pg.waitForFunction(() => window.ready);
    await pg.evaluate(() => { b.style.visibility = 'hidden'; }); const A = await pg.locator('#a').screenshot();
    await pg.evaluate(() => { b.style.visibility = 'visible'; a.style.visibility = 'hidden'; }); const B = await pg.locator('#b').screenshot();
    require('fs').writeFileSync('/tmp/ctl/a.png', A); require('fs').writeFileSync('/tmp/ctl/b.png', B);
    const r = require('child_process').execSync("python3 -c \"from PIL import Image, ImageChops; a=Image.open('/tmp/ctl/a.png').convert('RGB'); b=Image.open('/tmp/ctl/b.png').convert('RGB'); d=ImageChops.difference(a,b); px=d.load(); n=sum(1 for x in range(a.size[0]) for y in range(a.size[1]) if px[x,y]!=(0,0,0)); print(a.size, n, d.getextrema())\"").toString().trim();
    console.log(v.n, '2D vs WebGL canvas, same pixels, screenshot diff:', r); await pg.context().close(); }
  await br.close(); })();
