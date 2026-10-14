// Galerie au téléphone (< 768 px) : une vitrine verticale, sans 3D (le couloir est fait pour un écran large).
//
//   intro     « Nos projets » en grand et la liste des réalisations (un toucher y mène)
//   projets   chaque réalisation a sa scène épinglée : un iPhone arrive en se redressant, le site (capture en
//             version téléphone) défile dedans avec la page, le nom se dévoile, puis les prestations et
//             « Voir le site ↗ » ; il repart vers le haut pour laisser la place au suivant
//   fin       l'iPhone « Votre site ici » s'éteint, se resserre et devient le bouton « Réserver »,
//             dans une gerbe de confettis (ceux de l'accueil)
//
// Tout est lié au défilement (GSAP ScrollTrigger, scrub) et n'anime que transform, opacity et clip-path :
// fluide sur téléphone. Les scènes ne sont créées qu'en dessous de 768 px (gsap.matchMedia).
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { reglages } from '../config/reglages.js';
import { cartel, ecranFinal, sites } from '../data/sites.js';
import { etat } from '../etat.js';
import './galerie-mobile.css';

gsap.registerPlugin(ScrollTrigger);

const MOBILE = '(max-width: 767px)';
const deux = (n) => String(n).padStart(2, '0');

function el(tag, classe, html = '') {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  e.innerHTML = html;
  return e;
}

const echapper = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Couleur d'accent d'un site : la plus saturée de ses deux couleurs, ou le bleu du « vu » si elles sont neutres. */
function accent(site) {
  const sat = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return max === 0 ? 0 : (max - min) / max;
  };
  const c = [...(site.couleurs ?? [])].sort((a, b) => sat(b) - sat(a))[0];
  return c && sat(c) > 0.2 ? c : reglages.couleurs.vuDe;
}

/** iPhone : cadre, écran (contenu donné), îlot, reflet. */
function telephone(contenu, classe = '') {
  return `<div class="gm-tel ${classe}" aria-hidden="true">
    <div class="gm-tel__ecran">${contenu}</div>
    <span class="gm-tel__ilot"></span>
    <span class="gm-tel__reflet"></span>
  </div>`;
}

function construire(conteneur) {
  const N = sites.length;
  const racine = el('div', 'gm');

  // --- Intro ---------------------------------------------------------------------------------------------
  const intro = el(
    'header',
    'gm-intro',
    `<p class="gm-intro__compte"><span>${deux(N)}</span></p>
     <h2 class="gm-intro__titre"><span class="gm-masque"><span>Nos projets</span></span></h2>
     <ol class="gm-intro__liste">${sites
       .map((s, i) => {
         const c = cartel(s);
         return `<li><a href="#gm-projet-${i}"><span class="gm-intro__num">${deux(i + 1)}</span><span class="gm-intro__nom">${echapper(c.titre)}</span><span class="gm-intro__metier">${echapper(s.metier ?? c.ligne)}</span></a></li>`;
       })
       .join('')}</ol>`,
  );
  racine.append(intro);

  // --- Un projet par scène -----------------------------------------------------------------------------
  sites.forEach((site, i) => {
    const c = cartel(site);
    const ecran = site.pageMobile
      ? `<img src="${site.pageMobile}" alt="" width="780" height="5064" decoding="async">`
      : `<div class="gm-tel__vide">${echapper(c.titre)}</div>`;
    const lien = c.url
      ? `<a class="bouton gm-lien" href="${c.url}" target="_blank" rel="noopener">Voir le site ↗</a>`
      : `<span class="bouton bouton--inactif gm-lien">[À COMPLÉTER&nbsp;: adresse du site]</span>`;
    const projet = el(
      'article',
      'gm-projet',
      `<div class="gm-scene">
        <div class="gm-halo"></div>
        <span class="gm-numero" aria-hidden="true">${deux(i + 1)}</span>
        <div class="gm-texte">
          <p class="gm-compte">${deux(i + 1)} <span>/ ${deux(N)}</span></p>
          <h3 class="gm-titre" id="gm-titre-${i}"><span class="gm-masque"><span>${echapper(c.titre)}</span></span></h3>
          <p class="gm-ligne">${echapper(c.ligne)}</p>
        </div>
        ${telephone(ecran)}
        <div class="gm-bas">
          <ul class="gm-prestations">${c.prestations.map((p) => `<li>${echapper(p)}</li>`).join('')}</ul>
          ${lien}
        </div>
      </div>`,
    );
    projet.id = `gm-projet-${i}`;
    projet.setAttribute('aria-labelledby', `gm-titre-${i}`);
    projet.style.setProperty('--accent', accent(site));
    racine.append(projet);
  });

  // --- Fin : « Votre site ici » devient le bouton Réserver ----------------------------------------------
  const mini = `<div class="gm-mini">
      <div class="gm-mini__barre"><i></i><i></i><i></i><span>votre-site.fr</span></div>
      <div class="gm-mini__menu"><b></b><span></span><span></span></div>
      <p class="gm-mini__titre">${echapper(ecranFinal.titre).replace(/ici$/, '<em>ici</em>')}</p>
      <span class="gm-mini__bouton">Réserver un appel →</span>
      <div class="gm-mini__cartes"><i></i><i></i><i></i></div>
    </div>`;
  const fin = el(
    'section',
    'gm-projet gm-final',
    `<div class="gm-scene">
      <div class="gm-halo"></div>
      <h2 class="gm-final__titre" id="gm-final-titre"><span class="gm-masque"><span>Et si le prochain,</span></span> <span class="gm-masque"><span>c’était le vôtre&#8239;?</span></span></h2>
      ${telephone(mini, 'gm-tel--final')}
      <button class="bouton bouton--grand gm-reserver" type="button" data-reserver aria-haspopup="dialog">Réserver</button>
      <canvas class="gm-confettis" aria-hidden="true"></canvas>
    </div>`,
  );
  fin.setAttribute('aria-labelledby', 'gm-final-titre');
  fin.style.setProperty('--accent', reglages.couleurs.vuA);
  racine.append(fin);

  conteneur.append(racine);
  return { racine, intro, projets: [...racine.querySelectorAll('.gm-projet:not(.gm-final)')], fin };
}

// --- Confettis : une gerbe qui part du bouton (formes et couleurs de l'accueil) ----------------------------
function creerConfettis(toile) {
  const ctx = toile.getContext('2d');
  const palette = reglages.couleurs.palette;
  let morceaux = [];
  let actif = false;
  let dernier = 0;
  let W = 0;
  let H = 0;

  function dimensionner() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = toile.clientWidth;
    H = toile.clientHeight;
    toile.width = Math.round(W * dpr);
    toile.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function image(t) {
    const dt = Math.min(0.033, (t - dernier) / 1000);
    dernier = t;
    ctx.clearRect(0, 0, W, H);
    morceaux = morceaux.filter((m) => m.vie > 0);
    for (const m of morceaux) {
      m.vie -= dt;
      m.vx *= 1 - 1.6 * dt;
      m.vy = m.vy * (1 - 1.6 * dt) + 900 * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.a += m.va * dt;
      ctx.save();
      ctx.globalAlpha = Math.min(1, m.vie / 0.5);
      ctx.translate(m.x, m.y);
      ctx.rotate(m.a);
      ctx.scale(1, Math.cos(m.a * 1.7)); // il tourne sur lui-même
      ctx.fillStyle = ctx.strokeStyle = m.couleur;
      ctx.lineWidth = 1.5;
      if (m.forme === 0) ctx.fillRect(-m.t / 2, -m.t / 2, m.t, m.t);
      else if (m.forme === 1) {
        ctx.beginPath();
        ctx.arc(0, 0, m.t / 2, 0, Math.PI * 2);
        ctx.fill();
      } else if (m.forme === 2) {
        ctx.beginPath();
        ctx.moveTo(0, -m.t / 1.6);
        ctx.lineTo(m.t / 1.8, m.t / 2.4);
        ctx.lineTo(-m.t / 1.8, m.t / 2.4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, m.t / 2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
    if (morceaux.length) requestAnimationFrame(image);
    else actif = false;
  }

  return {
    lancer(x, y) {
      dimensionner();
      for (let i = 0; i < 150; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.5;
        const v = 380 + Math.random() * 780;
        morceaux.push({
          x: x + (Math.random() - 0.5) * 160,
          y: y + (Math.random() - 0.5) * 30,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          a: Math.random() * 6,
          va: (Math.random() - 0.5) * 14,
          t: 5 + Math.random() * 7,
          forme: Math.floor(Math.random() * 4),
          couleur: palette[Math.floor(Math.random() * palette.length)],
          vie: 1.6 + Math.random() * 1.1,
        });
      }
      if (!actif) {
        actif = true;
        dernier = performance.now();
        requestAnimationFrame(image);
      }
    },
  };
}

// --- Animations liées au défilement (téléphone seulement) --------------------------------------------------
function animer({ intro, projets, fin }) {
  const declencheurs = [];
  const scrub = 0.5; // un peu de douceur derrière le doigt

  // Intro : « Nos projets » se dévoile, puis la liste, ligne par ligne.
  const ti = gsap.timeline({ scrollTrigger: { trigger: intro, start: 'top 75%', end: 'top 15%', scrub } });
  ti.from(intro.querySelector('.gm-masque > span'), { yPercent: 110, ease: 'power3.out' }, 0)
    .from(intro.querySelector('.gm-intro__compte'), { opacity: 0, x: 30, ease: 'power2.out' }, 0.1)
    .from(intro.querySelectorAll('.gm-intro__liste li'), { opacity: 0, y: 40, stagger: 0.12, ease: 'power3.out' }, 0.25);
  declencheurs.push(ti.scrollTrigger);

  // Scènes des projets
  const scene = (projet, final) => {
    const q = (s) => projet.querySelector(s);
    const tel = q('.gm-tel');
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: projet, start: 'top top', end: 'bottom bottom', scrub },
    });
    // 0 → 0,22 : l'iPhone arrive d'en bas en se redressant, le halo s'allume
    tl.fromTo(q('.gm-halo'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.22, ease: 'power2.out' }, 0);
    tl.fromTo(
      tel,
      { y: () => window.innerHeight * 0.55, rotationX: 38, rotationZ: -9, scale: 0.78, opacity: 0 },
      { y: 0, rotationX: 0, rotationZ: 0, scale: 1, opacity: 1, duration: 0.22, ease: 'power3.out' },
      0,
    );
    tl.fromTo(q('.gm-tel__reflet'), { xPercent: -130 }, { xPercent: 130, duration: 0.3, ease: 'power1.inOut' }, 0.12);
    return { q, tel, tl };
  };

  projets.forEach((projet, i) => {
    const { q, tel, tl } = scene(projet);
    // la liste de l'intro s'efface quand le premier iPhone arrive
    if (i === 0) tl.to(intro, { opacity: 0, y: -40, duration: 0.1, ease: 'power1.in' }, 0);
    const img = q('.gm-tel__ecran img');
    // le nom, la ligne, le grand numéro
    tl.from(q('.gm-titre .gm-masque > span'), { yPercent: 115, duration: 0.14, ease: 'power3.out' }, 0.06);
    tl.from(q('.gm-compte'), { opacity: 0, y: 12, duration: 0.1 }, 0.08);
    tl.from(q('.gm-ligne'), { opacity: 0, y: 14, duration: 0.12 }, 0.12);
    tl.fromTo(q('.gm-numero'), { opacity: 0, xPercent: 18 }, { opacity: 1, xPercent: -8, duration: 0.9 }, 0);
    // 0,2 → 0,86 : le site défile dans l'iPhone (du haut de la page jusqu'en bas de la capture)
    if (img) {
      tl.fromTo(
        img,
        { y: 0 },
        { y: () => -Math.max(0, img.offsetHeight - img.parentElement.offsetHeight), duration: 0.66, ease: 'power1.inOut' },
        0.2,
      );
    }
    // 0,38 → 0,6 : les prestations arrivent une à une, puis « Voir le site ↗ »
    tl.from(q('.gm-bas'), { autoAlpha: 0, duration: 0.05 }, 0.36);
    tl.from(projet.querySelectorAll('.gm-prestations li'), { opacity: 0, y: 26, scale: 0.9, stagger: 0.03, duration: 0.1, ease: 'back.out(1.6)' }, 0.38);
    tl.from(q('.gm-lien'), { opacity: 0, y: 20, duration: 0.1, ease: 'power3.out' }, 0.52);
    // 0,86 → 1 : tout repart vers le haut, l'iPhone en basculant
    tl.to(tel, { y: () => -window.innerHeight * 0.5, rotationX: -30, scale: 0.86, opacity: 0, duration: 0.14, ease: 'power2.in' }, 0.86);
    tl.to(q('.gm-texte'), { y: -60, opacity: 0, duration: 0.1, ease: 'power2.in' }, 0.86);
    tl.to(q('.gm-bas'), { y: -60, autoAlpha: 0, duration: 0.1, ease: 'power2.in' }, 0.86);
    tl.to(q('.gm-halo'), { opacity: 0, duration: 0.14 }, 0.86);
    tl.to(q('.gm-numero'), { opacity: 0, duration: 0.1 }, 0.9);
    declencheurs.push(tl.scrollTrigger);
  });

  // Fin : l'écran « Votre site ici » s'éteint, l'iPhone se resserre en bouton, les confettis partent.
  {
    const { q, tel, tl } = scene(fin, true);
    const bouton = q('.gm-reserver');
    const confettis = creerConfettis(q('.gm-confettis'));
    // inset du bouton dans le cadre de l'iPhone (px), pour le clip-path
    const cible = () => {
      const lt = tel.offsetWidth;
      const ht = tel.offsetHeight;
      const lb = bouton.offsetWidth;
      const hb = bouton.offsetHeight;
      return { y: (ht - hb) / 2, x: (lt - lb) / 2, r: hb / 2 };
    };
    tl.to(q('.gm-mini').children, { opacity: 0, y: -10, filter: 'blur(6px)', stagger: 0.025, duration: 0.08 }, 0.26);
    tl.to(q('.gm-tel__ecran'), { '--lueur': 1, duration: 0.12 }, 0.3);
    tl.fromTo(
      tel,
      { '--clip-y': 0, '--clip-x': 0, '--clip-r': 0 },
      { '--clip-y': () => cible().y, '--clip-x': () => cible().x, '--clip-r': () => cible().r, duration: 0.26, ease: 'power3.inOut' },
      0.44,
    );
    tl.to(tel, { '--blanc': 1, duration: 0.12, ease: 'power1.in' }, 0.56);
    tl.from(fin.querySelectorAll('.gm-final__titre .gm-masque > span'), { yPercent: 115, stagger: 0.05, duration: 0.14, ease: 'power3.out' }, 0.52);
    tl.fromTo(bouton, { opacity: 0, scale: 0.92 }, { opacity: 1, scale: 1, duration: 0.06, ease: 'power2.out' }, 0.68);
    tl.set(tel, { opacity: 0 }, 0.75);
    tl.to(bouton, { '--lueur': 1, duration: 0.1 }, 0.72);
    tl.to({}, { duration: 0.25 }, 0.75); // le bouton reste à l'écran jusqu'au bout de la scène
    // la gerbe part quand le bouton est formé (en descendant seulement)
    let lance = false;
    tl.eventCallback('onUpdate', () => {
      const p = tl.scrollTrigger.progress;
      if (p > 0.7 && !lance && tl.scrollTrigger.direction > 0) {
        lance = true;
        const r = bouton.getBoundingClientRect();
        const z = q('.gm-confettis').getBoundingClientRect();
        confettis.lancer(r.left - z.left + r.width / 2, r.top - z.top + r.height / 2);
      }
      if (p < 0.6) lance = false;
      bouton.inert = p < 0.68;
    });
    declencheurs.push(tl.scrollTrigger);
  }

  // En-tête : « Nos projets » à la place de « echo » du premier projet jusqu'à la fin (galerie-ui.js lit l'état).
  const dans = ScrollTrigger.create({
    trigger: projets[0],
    start: 'top top',
    endTrigger: fin,
    end: 'top top',
    onToggle: (st) => (etat.galerie.mobileDans = st.isActive),
  });
  declencheurs.push(dans);

  return () => {
    etat.galerie.mobileDans = false;
  };
}

export function initGalerieMobile() {
  const conteneur = document.getElementById('realisations');
  if (!conteneur) return;
  const parties = construire(conteneur);
  document.documentElement.classList.add('gm-actif');
  const mm = gsap.matchMedia();
  mm.add(MOBILE, () => animer(parties));
  // les captures chargées changent la hauteur des images : longueur du défilement dans l'iPhone à recalculer
  parties.racine.querySelectorAll('img').forEach((img) => img.addEventListener('load', () => ScrollTrigger.refresh(), { once: true }));
}

