// Interface de la galerie, en HTML par-dessus la toile :
//   #2       compteur « 03 / 07 » et progression, en verre liquide
//   #6       au survol de l'écran éclairé, le curseur devient « Voir le projet »
//   #19      clic : l'écran vient en grand, panneau d'infos (lien « Voir le site ↗ », Réserver)
//   #20      pastilles de navigation + flèches ← →
//   #21      indication « Défiler » à l'entrée, qui disparaît au premier défilement
//   #24      le bouton « Réserver » de la fin apparaît quand les carrés de l'écran final l'ont formé
import gsap from 'gsap';
import { cartel, ecransGalerie, nomAccessible } from '../data/sites.js';
import { reglages } from '../config/reglages.js';
import { etat } from '../etat.js';
import { pointeur } from '../lib/pointeur.js';
import { pointeurFin } from '../lib/ecran.js';
import './galerie-ui.css';

const lisse = (a, b, v) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const deux = (n) => String(n).padStart(2, '0');

function el(tag, classe, html = '') {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  e.innerHTML = html;
  return e;
}

export function initGalerieUI({ galerie, defilement }) {
  const N = ecransGalerie.length;
  const racine = document.documentElement;

  // --- Compteur en verre liquide (#2) ---------------------------------------------------------------
  const compteur = el(
    'div',
    'compteur verre',
    `<span class="compteur__num"><b>01</b><span>/ ${deux(N)}</span></span><span class="compteur__piste"><i></i></span>`,
  );
  compteur.setAttribute('aria-hidden', 'true');

  // --- Pastilles (#20) ------------------------------------------------------------------------------
  const pastilles = el('nav', 'pastilles verre');
  pastilles.setAttribute('aria-label', 'Réalisations');
  const points = ecransGalerie.map((site, i) => {
    const b = el('button', 'pastille', `<span class="sr-only">${nomAccessible(site, i)}</span>`);
    b.type = 'button';
    b.addEventListener('click', () => aller(i));
    pastilles.append(b);
    return b;
  });

  // --- Indication « Défiler » (#21) --------------------------------------------------------------------
  const indication = el('div', 'indication verre', 'Défiler <i class="indication__trait" aria-hidden="true"></i>');

  // --- Étiquette du curseur (#6) ---------------------------------------------------------------------
  const etiquette = el('div', 'etiquette-curseur verre', '');
  etiquette.setAttribute('aria-hidden', 'true');

  // --- Panneau de détail (#19) -----------------------------------------------------------------------
  const detail = el(
    'dialog',
    'detail',
    `<div class="detail__panneau verre verre--sombre">
      <button class="detail__fermer" type="button" aria-label="Fermer"><svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>
      <p class="detail__numero"></p>
      <h2 class="detail__titre" id="detail-titre"></h2>
      <p class="detail__ligne"></p>
      <ul class="detail__prestations"></ul>
      <div class="detail__actions">
        <a class="bouton bouton--clair detail__site" target="_blank" rel="noopener"></a>
        <button class="bouton bouton--verre detail__reserver" type="button">Réserver un appel</button>
      </div>
    </div>`,
  );
  detail.setAttribute('aria-labelledby', 'detail-titre');
  detail.setAttribute('data-lenis-prevent', '');

  // --- Barre de miniatures (après le passage : « miniature ») ---------------------------------------
  // Chaque site passé file s'y ranger ; un clic y ramène.
  const miniatures = el('nav', 'miniatures');
  miniatures.setAttribute('aria-label', 'Réalisations vues');
  const cases = ecransGalerie
    .map((site, i) => ({ site, i }))
    .filter(({ site }) => !site.final)
    .map(({ site, i }) => {
      const b = el('button', 'miniature', `<span class="sr-only">${nomAccessible(site, i)}</span>`);
      b.type = 'button';
      b.dataset.i = i;
      if (site.pagePleine || site.image) b.style.setProperty('--image', `url(${site.pagePleine ?? site.image})`);
      b.addEventListener('click', () => aller(i));
      miniatures.append(b);
      return b;
    });

  // --- Ruban de la fin (comme lusion.co) : un seul trait épais aux bouts ronds, bleu → violet, qui se
  // dessine au fil du défilement. Il part de la plaque dorée d'un tableau, fait une grande boucle
  // derrière la phrase de fin et vient se poser contre le bouton Réserver.
  const NS = 'http://www.w3.org/2000/svg';
  const ruban = document.createElementNS(NS, 'svg');
  ruban.classList.add('ruban');
  ruban.setAttribute('aria-hidden', 'true');
  ruban.innerHTML =
    '<defs><linearGradient id="degrade-ruban" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#3B5BFF"/><stop offset="1" stop-color="#8B5CF6"/></linearGradient></defs><path class="ruban__trait"/>';
  const trait = ruban.querySelector('path');
  const degrade = ruban.querySelector('linearGradient');
  const vueGalerie = document.querySelector('.galerie__vue');
  const finSection = document.querySelector('.fin');
  const finTitre = document.querySelector('.fin__titre');
  let depart = null; // position de la plaque (dans la vue épinglée), relevée une fois

  document.body.append(compteur, pastilles, indication, etiquette, detail, miniatures, ruban);

  /** Spline de Catmull-Rom (en courbes de Bézier) passant par les points. */
  function spline(pts) {
    let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
      const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
      d += `C${c1.x.toFixed(1)} ${c1.y.toFixed(1)} ${c2.x.toFixed(1)} ${c2.y.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d;
  }

  function dessinerRuban() {
    const g = etat.galerie;
    const r = reglages.ruban;
    if (g.F <= 0 || !boutonFin) {
      ruban.style.opacity = '0';
      if (g.F <= 0) depart = null;
      return;
    }
    const W = window.innerWidth;
    const H = window.innerHeight;
    const epaisseur = W < 768 ? r.epaisseurMobile : r.epaisseur;
    // Départ : la plaque du tableau le plus à gauche (relevée tant qu'elle est visible), sinon le bord gauche.
    if (!depart) {
      const plaques = galerie.plaques?.() ?? [];
      const p = plaques.filter((a) => a.x > -50 && a.x < W + 50).sort((a, b) => a.x - b.x)[0];
      depart = p ? { x: p.x, y: p.y + 6 } : { x: -epaisseur, y: H * 0.45 };
    }
    const haut = Math.min(0, vueGalerie?.getBoundingClientRect().top ?? 0);
    const f = finSection.getBoundingClientRect();
    const t = finTitre.getBoundingClientRect();
    const b = boutonFin.getBoundingClientRect();
    const pts = [
      { x: depart.x, y: depart.y + haut },
      { x: W * 0.05, y: f.top - H * 0.12 },
      { x: W * 0.4, y: t.top - H * 0.06 },
      { x: W * 0.93, y: t.top + t.height * 0.55 },
      { x: W * 0.62, y: b.bottom + Math.min(90, H * 0.1) },
      { x: b.left - epaisseur * 1.2, y: b.top + b.height / 2 + 14 },
      { x: b.left - epaisseur * 0.35, y: b.top + b.height / 2 },
    ];
    trait.setAttribute('d', spline(pts));
    trait.setAttribute('stroke-width', epaisseur);
    degrade.setAttribute('x1', pts[0].x);
    degrade.setAttribute('y1', pts[0].y);
    degrade.setAttribute('x2', pts[pts.length - 1].x);
    degrade.setAttribute('y2', pts[pts.length - 1].y);
    const L = trait.getTotalLength();
    const avance = Math.min(1, g.F / r.fin);
    const e = 1 - (1 - avance) ** 1.6;
    trait.style.strokeDasharray = `${L} ${L}`;
    trait.style.strokeDashoffset = `${(L * (1 - e)).toFixed(1)}`;
    ruban.style.opacity = '1';
  }

  // Liste accessible de la galerie : chaque entrée ouvre le projet (visible au clavier).
  document.querySelectorAll('.galerie__liste li').forEach((li, i) => {
    const b = el('button', 'acces-projet', `${li.textContent} — voir le projet`);
    b.type = 'button';
    b.addEventListener('click', () => aller(i, () => ouvrir(i)));
    li.replaceChildren(b);
  });

  // --- Contenus ---------------------------------------------------------------------------------------
  function remplirDetail(i) {
    const site = ecransGalerie[i];
    const c = cartel(site);
    const numero = detail.querySelector('.detail__numero');
    numero.textContent = `${deux(i + 1)} / ${deux(N)}`;
    if (c.exemple) numero.append(el('span', 'pastille-exemple', 'Exemple'));
    detail.querySelector('.detail__titre').textContent = c.titre;
    detail.querySelector('.detail__ligne').textContent = c.ligne ?? '';
    detail.querySelector('.detail__prestations').replaceChildren(...c.prestations.map((t) => el('li', '', t)));
    const lien = detail.querySelector('.detail__site');
    lien.hidden = !c.url && c.exemple; // exemple temporaire : pas de lien vers un site qui n'est pas le nôtre
    if (c.url) {
      lien.href = c.url;
      lien.textContent = 'Voir le site ↗';
      lien.removeAttribute('aria-disabled');
      lien.classList.remove('bouton--inactif');
    } else {
      lien.removeAttribute('href');
      lien.textContent = '[À COMPLÉTER : adresse du site]';
      lien.setAttribute('aria-disabled', 'true');
      lien.classList.add('bouton--inactif');
    }
  }

  // --- Navigation (#20) ---------------------------------------------------------------------------------
  function aller(i, ensuite) {
    const cible = Math.max(0, Math.min(N - 1, i));
    const y = galerie.defilementPour(cible);
    if (defilement.lenis) defilement.lenis.scrollTo(y, { duration: 1.2, onComplete: ensuite });
    else {
      window.scrollTo({ top: y, behavior: 'smooth' });
      if (ensuite) setTimeout(ensuite, 900);
    }
  }

  window.addEventListener('keydown', (e) => {
    if (!dansGalerie || etat.galerie.zoom.index >= 0 || document.querySelector('dialog[open]')) return;
    if (e.target.closest?.('input, textarea, select')) return;
    if (e.key === 'ArrowRight') aller(etat.galerie.actuel + 1);
    else if (e.key === 'ArrowLeft') aller(etat.galerie.actuel - 1);
    else return;
    e.preventDefault();
  });

  // --- Ouverture en grand (#19) ---------------------------------------------------------------------------
  let declencheur = null;
  function ouvrir(i) {
    if (ecransGalerie[i].final) {
      document.querySelector('.entete [data-reserver]')?.click();
      return;
    }
    declencheur = document.activeElement;
    remplirDetail(i);
    etat.galerie.zoom.index = i;
    defilement.bloquer();
    detail.showModal();
    gsap.to(etat.galerie.zoom, { t: 1, duration: reglages.interaction.zoomDuree, ease: 'power3.inOut', overwrite: true });
  }

  detail.addEventListener('close', () => {
    gsap.to(etat.galerie.zoom, {
      t: 0,
      duration: reglages.interaction.zoomDuree * 0.85,
      ease: 'power3.inOut',
      overwrite: true,
      onComplete: () => (etat.galerie.zoom.index = -1),
    });
    defilement.liberer();
    declencheur?.focus?.({ preventScroll: true });
  });
  detail.addEventListener('click', (e) => {
    if (e.target === detail) detail.close();
  });
  detail.querySelector('.detail__fermer').addEventListener('click', () => detail.close());
  detail.querySelector('.detail__reserver').addEventListener('click', () => {
    detail.close();
    setTimeout(() => document.querySelector('.entete [data-reserver]')?.click(), 50);
  });

  // Clic (ou toucher) sur l'écran éclairé
  window.addEventListener('click', (e) => {
    if (!dansGalerie || etat.galerie.zoom.index >= 0) return;
    if (e.target.closest?.('a, button, input, dialog, .pastilles, .compteur')) return;
    const v = galerie.viser(e.clientX, e.clientY);
    if (v.index >= 0) ouvrir(v.index);
  });

  // --- À chaque image ---------------------------------------------------------------------------------------
  let dansGalerie = false;
  let indicationVue = false;
  const boutonFin = document.querySelector('.fin .bouton--grand');

  function visible(e, oui) {
    e.classList.toggle('est-visible', oui);
    e.inert = !oui;
  }

  gsap.ticker.add(() => {
    const g = etat.galerie;
    const zoom = g.zoom.index >= 0;
    dansGalerie = etat.fond.lumieres > 0.6 && g.sortie < 0.35;

    // Compteur, pastilles, indication
    if (g.S > 0.03) indicationVue = true;
    visible(indication, dansGalerie && !indicationVue && !zoom);
    visible(compteur, dansGalerie && indicationVue && !zoom);
    visible(pastilles, dansGalerie && !zoom);
    compteur.querySelector('b').textContent = deux(g.actuel + 1);
    compteur.querySelector('.compteur__piste i').style.transform = `scaleX(${g.S.toFixed(4)})`;
    points.forEach((p, i) => {
      const actif = i === g.actuel;
      p.classList.toggle('est-actuelle', actif);
      if (actif) p.setAttribute('aria-current', 'true');
      else p.removeAttribute('aria-current');
    });

    // Barre de miniatures : seulement en mode « miniature » ; chaque case se remplit quand son site y arrive
    const modeMini = reglages.galerie.apresPassage === 'miniature';
    visible(miniatures, modeMini && dansGalerie && !zoom);
    if (modeMini) cases.forEach((c) => c.classList.toggle('est-arrivee', !!g.arrivees?.[+c.dataset.i]));

    // Étiquette du curseur
    const survol = g.survol >= 0 && pointeurFin() && dansGalerie && !zoom;
    racine.classList.toggle('survol-ecran', survol);
    etiquette.classList.toggle('est-visible', survol);
    if (survol) {
      etiquette.textContent = ecransGalerie[g.survol].final ? 'Réserver un appel' : 'Voir le projet';
      etiquette.style.transform = `translate3d(${pointeur.x + 18}px, ${pointeur.y + 18}px, 0)`;
    }

    dessinerRuban();

    // Bouton de fin : il apparaît quand les carrés de l'écran final l'ont formé (#24)
    if (boutonFin) boutonFin.style.setProperty('--apparition', lisse(0.88, 1, g.F).toFixed(3));
  });
  racine.classList.add('galerie-3d');
}
