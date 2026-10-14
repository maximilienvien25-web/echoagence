// Captures pleine page des sites montrés dans la galerie (réalisations).
// node scripts/captures-exemples.mjs <dossier> <nom>=<url> ...
// Les bandeaux cookies ne sont ni acceptés ni refusés : ils sont seulement masqués sur la capture.
import puppeteer from 'puppeteer-core';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const [dossier, ...paires] = process.argv.slice(2);
const MASQUE = `
  [id*="cookie" i],[class*="cookie" i],[id*="consent" i],[class*="consent" i],[id*="didomi" i],[class*="didomi" i],
  [id*="onetrust" i],[class*="onetrust" i],[id*="axeptio" i],[class*="axeptio" i],[id*="gdpr" i],[class*="gdpr" i],
  [class*="newsletter-popup" i],[class*="orlinda" i],[id^="om-"],[aria-modal="true"],#CybotCookiebotDialog,.klaviyo-form,[class*="needsclick"] { display:none !important; }
  html,body { overflow: visible !important; }
  /* sites dont le contenu défile dans un bloc plein écran (et non dans la page) : on déplie ce bloc */
  html,body,#root,#app,#__next { height: auto !important; }
  [class*="h-full"][class*="overflow-y-auto"] { height: auto !important; overflow: visible !important; }`;

const nav = await puppeteer.launch({ executablePath: CHROME, headless: true });
for (const paire of paires) {
  const [nom, url] = paire.split('=');
  for (const [suffixe, vue, pages] of [
    ['', { width: 1440, height: 900, deviceScaleFactor: 1 }, 3.2],
    ['-mobile', { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, 3],
  ]) {
    const p = await nav.newPage();
    try {
      await p.setViewport(vue);
      if (vue.isMobile) await p.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1');
      await p.goto(url, { waitUntil: 'networkidle2', timeout: 45000 });
      await p.addStyleTag({ content: MASQUE });
      const H = Math.round(vue.height * pages);
      for (let y = 0; y <= H; y += 400) { await p.evaluate((y) => window.scrollTo(0, y), y); await new Promise((r) => setTimeout(r, 180)); }
      await p.evaluate(() => window.scrollTo(0, 0));
      await new Promise((r) => setTimeout(r, 4000));
      const hauteur = await p.evaluate(() => document.documentElement.scrollHeight);
      await p.screenshot({ path: `${dossier}/${nom}${suffixe}.webp`, type: 'webp', quality: 84,
        clip: { x: 0, y: 0, width: vue.width, height: Math.min(H, hauteur) }, captureBeyondViewport: true });
      console.log('ok', nom + suffixe, Math.min(H, hauteur));
    } catch (e) { console.log('ÉCHEC', nom + suffixe, e.message.slice(0, 80)); }
    await p.close();
  }
}
await nav.close();
