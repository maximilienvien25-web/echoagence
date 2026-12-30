// Le mouvement des cartes de l'accueil, contrôlé image par image : node scripts/carrousel-controle.mjs <url> [l h] [--detail]
//
// Le temps est avancé à la main (toujours les mêmes images, quelle que soit la machine) pendant qu'on joue avec la
// rangée : la manette de la ligne, un lancer, des survols, des fiches ouvertes et refermées. À chaque image :
//   trous    la rangée a un vide à l'écran là où il devrait y avoir une carte ;
//   sauts    une carte change de place d'un coup par rapport à ses voisines (de près d'une demi-place en une image) ;
//   croisées deux cartes se traversent (calculé dans l'espace, avec leur vraie inclinaison).
// Rend une erreur s'il y en a.
import puppeteer from 'puppeteer-core';
import { trouverChrome } from './chrome.mjs';

const args = process.argv.slice(2);
const detail = args.includes('--detail'); // dit, pour chaque croisement, où en sont les deux cartes
const [url, l = 1440, h = 810] = args.filter((a) => a !== '--detail');
const nav = await puppeteer.launch({ executablePath: trouverChrome(), headless: true });
let defauts = 0;
try {
  const p = await nav.newPage();
  p.on('pageerror', (e) => {
    console.log('ERREUR', e.message);
    defauts++;
  });
  // (peu de points : on contrôle des places, pas une image, et sans carte graphique le dessin prend tout le temps)
  await p.setViewport({ width: +l, height: +h, deviceScaleFactor: 0.2 });
  await p.goto(`${url}/?capture${detail ? '&detail' : ''}`, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__echo?.scene.etat().prete, { timeout: 20000 });
  await p.evaluate(() => {
    const r = document.querySelector('.scene').getBoundingClientRect();
    window.scrollTo(0, window.scrollY + r.top + r.height * 0.56 - innerHeight / 2);
  });
  await new Promise((r) => setTimeout(r, 300));
  const resultats = await p.evaluate(() => {
    const { scene } = window.__echo;
    const toile = document.querySelector('.scene');
    scene.arreter();
    const DT = 1 / 60;
    const W = 0.8 * 0.985; // demi-largeur et demi-hauteur d'une carte, à un cheveu près : deux coins qui se frôlent ne comptent pas
    const H = 0.5 * 0.985;

    // --- Deux cartes se traversent-elles ? Un bord de l'une passe à travers le plat de l'autre.
    const point = (m, x, y) => [m[0] * x + m[4] * y + m[12], m[1] * x + m[5] * y + m[13], m[2] * x + m[6] * y + m[14]];
    const moins = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
    const fois = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const coins = (m) => [point(m, -W, -H), point(m, W, -H), point(m, W, H), point(m, -W, H)];
    const perce = (a, b) => {
      const c = coins(a);
      const o = [b[12], b[13], b[14]];
      const [ux, uy, uz] = [0, 4, 8].map((k) => [b[k], b[k + 1], b[k + 2]]);
      return c.some((p0, k) => {
        const p1 = c[(k + 1) % 4];
        const d0 = fois(moins(p0, o), uz);
        const d1 = fois(moins(p1, o), uz);
        if (d0 * d1 >= 0) return false;
        const t = d0 / (d0 - d1);
        const q = moins([0, 1, 2].map((i) => p0[i] + t * (p1[i] - p0[i])), o);
        return Math.abs(fois(q, ux) / fois(ux, ux)) < W && Math.abs(fois(q, uy) / fois(uy, uy)) < H;
      });
    };

    const bilan = {};
    let cours = null;
    let avant = null;
    let elans = [];
    const detaille = (texte) => location.search.includes('detail') && (window.__detail ??= []).push(`${cours.nom} image ${cours.images} : ${texte}`);
    const image = () => {
      scene.avancer(DT);
      const { demiL, pas, cartes } = scene.poses();
      cours.images++;
      const vues = cartes.filter((c) => c.alpha > 0.65 && Math.abs(c.ecran[0]) < 1.2); // (pas une carte déjà presque effacée, ni hors de l'écran)
      for (let a = 0; a < vues.length; a++)
        for (let b = a + 1; b < vues.length; b++)
          if (perce(vues[a].m, vues[b].m) || perce(vues[b].m, vues[a].m)) {
            cours.croisees++;
            cours.qui.add(`${vues[a].i}×${vues[b].i}`);
            detaille(`${[vues[a], vues[b]].map((c) => `${c.i} x${c.m[12].toFixed(2)} z${c.m[14].toFixed(2)} lacet${((Math.atan2(-c.m[2], c.m[0]) * 180) / Math.PI).toFixed(0)} alpha${c.alpha.toFixed(2)}`).join(' | ')}`);
          }
      const { ouverte } = scene.etat();
      if (ouverte < 0 && !cours.libre) {
        // le plus grand intervalle, dans la largeur de l'écran, que ne couvre aucune carte
        let bord = -demiL;
        let vide = 0;
        for (const [de, a] of cartes
          .filter((c) => c.alpha > 0.3)
          .map((c) => [c.m[12], W * Math.abs(c.m[0]) + H * Math.abs(c.m[4])])
          .map(([x, w]) => [x - w, x + w])
          .sort((a, b) => a[0] - b[0])) {
          if (de >= demiL) break;
          vide = Math.max(vide, de - bord);
          bord = Math.max(bord, a);
        }
        vide = Math.max(vide, demiL - bord);
        if (vide > pas) cours.trous++;
        cours.vide = Math.max(cours.vide, vide / pas);
      }
      if (!avant) elans = [];
      else {
        const dx = cartes.map((c, k) => c.m[12] - avant[k].m[12]);
        const milieu = [...dx].sort((a, b) => a - b)[Math.floor(dx.length / 2)];
        cartes.forEach((c, k) => {
          const ici = (q) => q.alpha > 0.3 && Math.abs(q.ecran[0]) < 0.95;
          if (!ici(avant[k]) || c.sortie || avant[k].sortie) {
            if (ici(avant[k]) && Math.abs(dx[k]) > 0.6) cours.sauts++, detaille(`${c.i} téléporté de ${dx[k].toFixed(2)}, x${c.m[12].toFixed(2)}`); // (celle-ci va plus vite que la rangée, mais ne se téléporte pas)
            return void delete elans[k];
          } // (une carte qui s'ouvre va plus vite que la rangée)
          // (son élan par rapport à la rangée, d'une image à la suivante : vite n'est pas brusque)
          const ecartee = dx[k] - milieu;
          const saut = Math.abs(ecartee - (elans[k] ?? ecartee));
          elans[k] = ecartee;
          cours.pire = Math.max(cours.pire, saut);
          if (saut > 0.3) {
            cours.sauts++;
            detaille(`saut ${c.i} de ${dx[k].toFixed(2)} (rangée ${milieu.toFixed(2)}) x${c.m[12].toFixed(2)} survol ${scene.etat().survol} ouverte ${ouverte} sorties ${cartes.filter((q) => q.sortie).map((q) => q.i)}`);
          }
        });
      }
      avant = cartes;
    };
    const attendre = (s) => {
      for (let k = 0; k < s * 60; k++) image();
    };
    const essai = (nom, f, libre = false) => {
      cours = { nom, images: 0, trous: 0, vide: 0, sauts: 0, pire: 0, croisees: 0, qui: new Set(), libre };
      avant = null;
      f();
      const { images, trous, vide, sauts, pire, croisees, qui } = cours;
      bilan[nom] = { images, trous, 'plus grand vide (cartes)': +vide.toFixed(1), sauts, 'pire saut': +pire.toFixed(2), 'croisées': croisees, qui: [...qui].slice(0, 4).join(' ') };
    };
    const souris = (type, x, y) => toile.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', bubbles: true }));
    /** Où est à l'écran (px) la k-ième carte visible, de gauche à droite. */
    const place = (k) => {
      const r = toile.getBoundingClientRect();
      const c = scene.poses().cartes.filter((q) => q.alpha > 0.5 && Math.abs(q.ecran[0]) < 0.85).sort((a, b) => a.ecran[0] - b.ecran[0]);
      const e = c[Math.min(k, c.length - 1)]?.ecran ?? [0, 0];
      return [r.left + ((e[0] + 1) / 2) * r.width, r.top + ((1 - e[1]) / 2) * r.height];
    };
    const partir = () => {
      souris('pointerleave', 5, 5);
    };

    for (let k = 0; k < 240; k++) scene.avancer(DT); // les cartes arrivent
    essai('glisse seule', () => attendre(3));
    const manette = (chemin, s) => {
      scene.tenir?.(true);
      for (let k = 0; k <= s * 60; k++) {
        scene.glisser(chemin(k / (s * 60)));
        image();
      }
      scene.tenir?.(false);
    };
    essai('manette, lente', () => (manette((t) => 0.1 + 0.8 * t, 3), attendre(1.5)));
    essai('manette, vite', () => (manette((t) => 0.9 - 0.85 * t, 0.35), attendre(1.5)));
    essai('manette, va-et-vient', () => (manette((t) => 0.5 + 0.45 * Math.sin(t * 25), 2), attendre(1.5)));
    essai('manette, d’un coup', () => (manette((t) => (t < 0.5 ? 0.05 : 0.93), 0.6), attendre(1.5)));
    essai('clic sur la ligne', () => (scene.glisser(0.1, true), attendre(2)));
    for (const sens of [1, -1])
      essai(`lancer ${sens > 0 ? 'à droite' : 'à gauche'}`, () => {
        for (let k = 0; k < 20; k++) window.dispatchEvent(new WheelEvent('wheel', { deltaX: 200 * sens })), image();
        attendre(3);
      });
    essai('survols', () => {
      for (const k of [1, 3, 5, 6, 2, 4, 0]) {
        souris('pointermove', ...place(k));
        attendre(1.6);
      }
      partir();
      attendre(2);
    });
    essai('survols brefs', () => {
      for (const k of [2, 4, 1, 5, 3]) {
        souris('pointermove', ...place(k));
        attendre(0.45);
        partir();
        attendre(0.5);
      }
      attendre(2);
    });
    const cliquer = (k) => {
      const [x, y] = place(k);
      souris('pointermove', x, y);
      souris('pointerdown', x, y);
      souris('pointerup', x, y);
    };
    essai('fiche, après survol', () => {
      for (const k of [2, 4, 3]) {
        souris('pointermove', ...place(k));
        attendre(1.4);
        scene.ouvrir(scene.etat().survol >= 0 ? scene.etat().survol : 3);
        attendre(1.5);
        partir();
        scene.fermer();
        attendre(2.2);
      }
    }, true);
    essai('fiche, clic direct', () => {
      for (const k of [1, 5, 3, 6]) {
        cliquer(k);
        partir();
        attendre(1.4);
        scene.fermer();
        attendre(2.2);
      }
    }, true);
    essai('fiche refermée aussitôt', () => {
      for (const k of [2, 4]) {
        cliquer(k);
        partir();
        attendre(0.25);
        scene.fermer();
        attendre(2);
      }
    }, true);
    essai('retour sous la souris', () => {
      const [x, y] = place(3);
      souris('pointermove', x, y);
      scene.ouvrir(scene.etat().survol >= 0 ? scene.etat().survol : 5);
      attendre(1.4);
      scene.fermer();
      attendre(2.5);
      partir();
      attendre(1.5);
    }, true);
    essai('fiche en pleine manette', () => {
      for (let k = 0; k < 14; k++) {
        manette((t) => (k % 2 ? 0.95 - 0.9 * t : 0.05 + 0.9 * t), 0.25);
        scene.ouvrir(k); // (de la liste, au clavier : même une carte hors de l'écran)
        attendre(k % 3 ? 1.1 : 0.2);
        scene.fermer();
        attendre(k % 4 ? 1.2 : 0.3);
      }
      attendre(1.5);
    }, true);
    for (const suite of [7, 21, 1234, 777]) essai(`tout à la fois (${suite})`, () => {
      // un visiteur pressé : la manette pendant qu'une carte revient, une carte ouverte en plein lancer, un survol à peine
      // commencé puis un clic (toujours les mêmes gestes, tirés d'une suite fixe)
      let graine = suite;
      const hasard = () => (graine = (graine * 16807) % 2147483647) / 2147483647;
      for (let k = 0; k < 24; k++) {
        const geste = Math.floor(hasard() * 5);
        if (geste === 0) manette((t) => 0.05 + 0.9 * Math.abs(Math.sin(k + 4 * t)), 0.3 + hasard() * 0.6);
        else if (geste === 1) for (let j = 0; j < 8; j++) window.dispatchEvent(new WheelEvent('wheel', { deltaX: 300 * (hasard() - 0.5) })), image();
        else if (geste === 2) souris('pointermove', ...place(Math.floor(hasard() * 7)));
        else {
          cliquer(Math.floor(hasard() * 7));
          attendre(hasard() * 1.2);
          scene.fermer();
        }
        attendre(hasard() * 0.9);
        if (hasard() < 0.4) partir();
      }
      partir();
      attendre(2);
    }, true);
    return bilan;
  });
  if (detail) console.log((await p.evaluate(() => window.__detail ?? [])).join('\n'));
  console.table(resultats);
  for (const r of Object.values(resultats)) defauts += r.trous + r.sauts + r['croisées'];
  console.log(defauts ? `${defauts} défauts` : 'Aucun défaut.');
} finally {
  await nav.close();
}
process.exitCode = defauts ? 1 : 0;
