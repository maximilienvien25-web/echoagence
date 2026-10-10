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

  // --- Serpents dorés de la fin : des plaques des tableaux jusqu'au bouton Réserver -------------------
  const NS = 'http://www.w3.org/2000/svg';
  const serpents = document.createElementNS(NS, 'svg');
  serpents.classList.add('serpents');
  serpents.setAttribute('aria-hidden', 'true');
  serpents.innerHTML =
    '<defs><linearGradient id="or-serpent" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F1D98E"/><stop offset="0.5" stop-color="#C9A04E"/><stop offset="1" stop-color="#F3E2A8"/></linearGradient></defs>';
  const traces = [];
  const vueGalerie = document.querySelector('.galerie__vue');

  document.body.append(compteur, pastilles, indication, etiquette, detail, miniatures, serpents);

  /** Trait ondulant de A vers B, dessiné jusqu'à t (0 → 1) ; renvoie le chemin et la tête. */
  function serpent(A, B, t, phase, sens) {
    const r = reglages.serpents;
    const n = 64;
    const dx = B.x - A.x;
    const dy = B.y - A.y;
    const longueur = Math.max(1, Math.hypot(dx, dy));
    const nx = -dy / longueur;
    const ny = dx / longueur;
    let d = '';
    let tete = A;
    for (let k = 0; k <= n; k++) {
      const u = (t * k) / n;
      const e = u * u * (3 - 2 * u);
      const onde = sens * r.amplitude * Math.sin(Math.PI * 2 * r.ondes * u - phase) * Math.sin(Math.PI * u);
      const x = A.x + dx * e + nx * onde;
      const y = A.y + dy * u + ny * onde;
      d += `${k ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`;
      tete = { x, y };
    }
    return { d, tete };
  }

  let tempsSerpents = 0;
  function dessinerSerpents(dt) {
    const g = etat.galerie;
    const r = reglages.serpents;
    const ancres = g.F > 0 && g.F < 1 ? galerie.plaques?.() ?? [] : [];
    const opacite = lisse(0, 0.06, g.F) * (1 - lisse(0.92, 1, g.F));
    serpents.style.opacity = ancres.length ? opacite.toFixed(3) : '0';
    if (!ancres.length) return;
    tempsSerpents += dt;
    const bouton = boutonFin?.getBoundingClientRect();
    const B = bouton
      ? { x: bouton.left + bouton.width / 2, y: bouton.top + 2 }
      : { x: window.innerWidth / 2, y: window.innerHeight * 1.1 };
    const t = Math.min(1, g.F / r.fin);
    // Quand la galerie remonte (fin de l'épinglage), les départs remontent avec elle.
    const decalage = Math.min(0, vueGalerie?.getBoundingClientRect().top ?? 0);
    for (const a of ancres) a.y += decalage;
    while (traces.length < ancres.length) {
      const gr = document.createElementNS(NS, 'g');
      gr.innerHTML = '<path class="serpent__lueur"/><path class="serpent__trait"/><circle class="serpent__tete" r="2.4"/>';
      serpents.append(gr);
      traces.push(gr);
    }
    traces.forEach((gr, i) => {
      const a = ancres[i];
      gr.style.display = a ? '' : 'none';
      if (!a) return;
      // Chaque trait part avec un léger décalage : ils n'arrivent pas tous en même temps.
      const ti = Math.min(1, Math.max(0, t * 1.08 - i * 0.025));
      const { d, tete } = serpent(a, B, ti, tempsSerpents * r.vitesse + i * 1.3, i % 2 ? 1 : -1);
      gr.children[0].setAttribute('d', d);
      gr.children[1].setAttribute('d', d);
      gr.children[1].setAttribute('stroke-width', r.epaisseur);
      gr.children[2].setAttribute('cx', tete.x.toFixed(1));
      gr.children[2].setAttribute('cy', tete.y.toFixed(1));
      gr.children[2].style.opacity = ti > 0 && ti < 1 ? '1' : '0';
    });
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

    dessinerSerpents(gsap.ticker.deltaRatio() / 60);

    // Bouton de fin : il apparaît quand les carrés de l'écran final l'ont formé (#24)
    if (boutonFin) boutonFin.style.setProperty('--apparition', lisse(0.88, 1, g.F).toFixed(3));
  });
  racine.classList.add('galerie-3d');
}
