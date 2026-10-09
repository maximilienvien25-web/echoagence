// Le monde du parcours, en HTML/CSS 3D, filmé par une seule caméra (parcours.js).
//
//   bureau (7400 × 2600)
//     livre ouvert : page gauche (fiche 01) | page droite (fiche 02, sous la page qui tourne)
//       page qui tourne : recto = la rue en pop-up (vitrine 01) ; verso = le site 02 sur ordinateur
//     atelier : croquis, palette, navigateur (site 03), téléphone, étiquette, annotations
//   salon (2400 × 1500, plus bas) : la télé, « Votre site ici »
//
// Unité : 1 px du monde = 1 px d'écran quand une page (1440 × 900) remplit la fenêtre.
import { ligneDe, siteDe } from '../data/sites.js';

export const PAGE = { l: 1440, h: 900 };
export const LIVRE = { x: 600, y: 700 }; // coin haut gauche de la double page
export const ATELIER = { x: 3950, y: 380 };
export const SALON = { x: 0, y: 3000, l: 2400, h: 1500, dx: 480, dy: 300 }; // dx, dy : décor 1440 × 900 centré

const echapper = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const pastille = (site) => (site.exemple ? '<span class="pastille-exemple">Exemple</span>' : '');

/** Écran qui fait défiler une capture pleine page (--defil : 0 → 1). */
const ecranSite = (src, classe, alt = '') =>
  `<div class="ecran-site ${classe}"><img src="${src}" alt="${echapper(alt)}" decoding="async" draggable="false"></div>`;

function fiche(site, numero) {
  return `
    <p class="fiche__surtitre">Réalisation ${numero} ${pastille(site)}</p>
    <h3 class="fiche__titre">${echapper(site.titre)}</h3>
    <p class="fiche__ligne">${echapper(ligneDe(site))}</p>`;
}

function boutique(c) {
  return `
  <div class="pop boutique ${c.classe}" data-pop="${c.ordre}" style="--mur:${c.mur};--volet:${c.volet};--dev:${c.dev};--cadre:${c.cadre};--s1:${c.s1};--s2:${c.s2}">
    <div class="boutique__toit"></div><div class="boutique__corniche"></div>
    <div class="boutique__etage">${'<div class="fen"><i></i></div>'.repeat(c.fenetres)}</div>
    <div class="boutique__devanture">
      <div class="boutique__enseigne">${c.enseigne}</div>
      <div class="boutique__store-ombre"></div><div class="boutique__store"></div>
      <div class="boutique__rdc">${c.vitrine}<div class="porte"><div></div><div></div></div></div>
    </div>
  </div>`;
}

function rue(site) {
  const vitrineVide = '<div class="vitrine vitrine--vide"><i></i><i></i><i></i></div>';
  const emblème = (t) => `<span class="embleme embleme--${t}"></span>`;
  return `
  <div class="rue">
    <div class="pop rue__ciel" data-pop="0"><i class="soleil"></i><i class="nuage n1"></i><i class="nuage n2"></i></div>
    <div class="pop rue__toits" data-pop="1"></div>
    <div class="pop rue__toits2" data-pop="1"></div>
    ${boutique({ classe: 'boutique--a', ordre: 2, fenetres: 2, mur: '#E8B49A', volet: '#7E9C8C', dev: '#8A3B2B', cadre: '#6E2C20', s1: '#F3E7D3', s2: '#B9473A', enseigne: emblème('a'), vitrine: vitrineVide })}
    ${boutique({ classe: 'boutique--p', ordre: 2, fenetres: 3, mur: '#EFE0C9', volet: '#6F9888', dev: '#22463D', cadre: '#173029', s1: '#F4EAD8', s2: '#2F5D50', enseigne: echapper(site.titre), vitrine: `<div class="vitrine vitrine--site">${ecranSite(site.image, 'ecran-vitrine', site.titre)}</div>` })}
    ${boutique({ classe: 'boutique--c', ordre: 2, fenetres: 2, mur: '#B9CBD3', volet: '#E9DCC4', dev: '#2C3E57', cadre: '#1E2C40', s1: '#F3E7D3', s2: '#2C3E57', enseigne: emblème('c'), vitrine: vitrineVide })}
    <div class="rue__trottoir"></div>
    <div class="pop rue__lampadaire" data-pop="3"><i></i></div>
    <div class="pop rue__plante rue__plante--1" data-pop="3"><i></i><b></b></div>
    <div class="pop rue__plante rue__plante--2" data-pop="3"><i></i><b></b></div>
    <div class="pop rue__ardoise" data-pop="3"><b></b></div>
  </div>`;
}

/** Trait de crayon : segments légèrement tremblés (calculés une fois, sans filtre SVG coûteux). */
function trait(points, alea) {
  let d = '';
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / 40));
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const t = k / n;
      const bord = k === 0 || k === n ? 0.4 : 1;
      const x = x0 + (x1 - x0) * t + (alea() - 0.5) * 3.2 * bord;
      const y = y0 + (y1 - y0) * t + (alea() - 0.5) * 3.2 * bord;
      d += `${k === 0 && i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`;
    }
  }
  return d;
}

function croquis() {
  let graine = 7;
  const alea = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
  const rect = (x, y, w, h) => trait([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], alea);
  const ligne = (x0, y0, x1, y1) => trait([[x0, y0], [x1, y1]], alea);
  const chemins = [
    rect(50, 60, 580, 760), ligne(50, 140, 630, 140), ligne(250, 100, 430, 100),
    ligne(90, 100, 140, 100), ligne(470, 100, 510, 100), ligne(540, 100, 590, 100),
    rect(80, 170, 520, 300), ligne(80, 170, 600, 470), ligne(600, 170, 80, 470),
    ligne(200, 520, 480, 518), ligne(250, 556, 430, 556), rect(270, 590, 140, 44),
    rect(80, 670, 160, 120), rect(260, 670, 160, 120), rect(440, 670, 160, 120),
  ];
  return `<svg viewBox="0 0 680 880" fill="none" stroke="#4A4A52" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" opacity=".82" aria-hidden="true">${chemins.map((d) => `<path d="${d}"/>`).join('')}</svg>`;
}

function atelier(site) {
  return `
  <div class="atelier">
    <div class="objet croquis" data-objet="0">${croquis()}</div>
    <i class="scotch" style="left:250px;top:190px;--r:-5deg" data-objet="0"></i>
    <div class="objet palette" data-objet="1"><div></div><div></div><div></div><div></div></div>
    <div class="objet navigateur" data-objet="2">
      <div class="navigateur__barre"><i></i><i></i><i></i><span></span></div>
      ${ecranSite(site.image, 'ecran-navigateur', site.titre)}
    </div>
    <i class="scotch" style="left:770px;top:70px;--r:-36deg" data-objet="2"></i>
    <i class="scotch" style="left:2240px;top:96px;--r:38deg" data-objet="2"></i>
    <div class="objet telephone" data-objet="3">${ecranSite(site.mobile, 'ecran-telephone', site.titre)}</div>
    <div class="objet etiquette" data-objet="4">${fiche(site, '03')}</div>
    <svg class="annotations" viewBox="0 0 3000 1700" fill="none" stroke="#C2412D" stroke-width="7" stroke-linecap="round" aria-hidden="true">
      <path class="trace" pathLength="1" d="M640 330c80-80 120-90 190-70"/><path class="trace" pathLength="1" d="M806 236l30 26-36 14"/>
      <path class="trace" pathLength="1" d="M760 1150c-70-40-110-80-120-150"/><path class="trace" pathLength="1" d="M620 1030l18-34 22 32"/>
      <path class="trace" pathLength="1" d="M2560 1260c-20-40-20-60 0-110"/><path class="trace" pathLength="1" d="M2540 1180l22-32 20 34"/>
    </svg>
    <span class="note" style="left:180px;top:930px;--r:-5deg">1. le croquis</span>
    <span class="note" style="left:470px;top:1060px;--r:-7deg">2. les couleurs</span>
    <span class="note" style="left:2440px;top:1270px;--r:-5deg">3. en ligne</span>
  </div>`;
}

function salon() {
  const graduations = Array.from({ length: 4 }, (_, i) => `<b style="--a:${-60 + i * 40}deg">${i + 1}</b>`).join('');
  return `
  <div class="salon">
    <div class="salon__mur"></div>
    <div class="salon__decor">
      <div class="lampe-halo"></div><div class="lampe-cone"></div><div class="lampe"></div><div class="lampe-pied"></div>
      <div class="antenne antenne--g"></div><div class="antenne antenne--d"></div><div class="antenne-base"></div>
      <div class="poste">
        <div class="poste__cadre"><div class="poste__ecran">
          <div class="poste__image"></div>
          <div class="crt crt--scan"></div><div class="crt crt--vignette"></div><div class="crt crt--reflet"></div>
          <div class="osd">CH 04</div>
        </div></div>
        <div class="poste__panneau">
          <div class="bouton-chaine"><div class="graduations">${graduations}</div><div class="bouton-chaine__molette"></div></div>
          <div class="petit-bouton"></div>
          <div class="haut-parleur"></div>
        </div>
      </div>
      <div class="poste-pieds"><i></i><i></i></div>
    </div>
    <div class="salon__meuble"></div>
    <div class="salon__decor salon__decor--avant">
      <div class="disques"><i></i><i></i><i></i><i></i></div>
      <div class="plante"><i style="--r:-38deg"></i><i style="--r:-14deg;--h:150px"></i><i style="--r:10deg;--h:160px"></i><i style="--r:34deg"></i><b></b></div>
      <div class="telecommande"><i class="r"></i><i></i><i></i><i class="l"></i><i></i><i></i></div>
    </div>
  </div>`;
}

export function construireMonde(vue) {
  const sRue = siteDe('rue');
  const sLivre = siteDe('livre');
  const sAtelier = siteDe('atelier');

  vue.insertAdjacentHTML(
    'beforeend',
    `<div class="monde" aria-hidden="true">
      <div class="bureau">
        <div class="tasse"></div>
        <div class="crayon"></div>
        <div class="livre">
          <div class="livre__couv"></div>
          <div class="livre__tranches"><i></i><i></i><i></i></div>
          <div class="page page--g">
            <div class="fiche">${fiche(sRue, '01')}<p class="fiche__renvoi">la vitrine →</p></div>
            <div class="repere-verso"></div>
            <span class="folio">1</span>
          </div>
          <div class="page page--d">
            <div class="fiche">${fiche(sLivre, '02')}</div>
            <div class="telephone telephone--livre">${ecranSite(sLivre.mobile, 'ecran-telephone', sLivre.titre)}</div>
            <p class="legende legende--tel">Version téléphone</p>
            <span class="folio">3</span>
          </div>
          <div class="ombre-tour"></div>
          <div class="page-tournante">
            <div class="face face--recto">${rue(sRue)}<span class="folio">2</span></div>
            <div class="face face--verso">
              <div class="cadre-imprime">${ecranSite(sLivre.image, 'ecran-livre', sLivre.titre)}</div>
              <p class="legende">Version ordinateur</p>
              <span class="folio folio--g">2</span>
            </div>
          </div>
        </div>
        ${atelier(sAtelier)}
      </div>
      ${salon()}
    </div>
    <canvas class="parcours__neige" width="240" height="150" aria-hidden="true"></canvas>
    <div class="parcours__legende" aria-hidden="true"></div>`,
  );

  const $ = (s) => vue.querySelector(s);
  const $$ = (s) => [...vue.querySelectorAll(s)];
  return {
    monde: $('.monde'),
    neige: $('.parcours__neige'),
    legende: $('.parcours__legende'),
    rue: $('.rue'),
    toits: $('.rue__toits'),
    pops: $$('.pop'),
    boutiqueA: $('.boutique--a'),
    boutiqueP: $('.boutique--p'),
    vitrine: $('.vitrine--site'),
    ecranVitrine: $('.ecran-vitrine'),
    livre: $('.livre'),
    pageG: $('.page--g'),
    pageD: $('.page--d'),
    pageTournante: $('.page-tournante'),
    recto: $('.face--recto'),
    verso: $('.face--verso'),
    ombreTour: $('.ombre-tour'),
    repereVerso: $('.repere-verso'),
    ecranLivre: $('.ecran-livre'),
    telLivre: $('.telephone--livre'),
    ecranTelLivre: $('.telephone--livre .ecran-telephone'),
    atelier: $('.atelier'),
    croquis: $('.croquis'),
    objets: $$('[data-objet]'),
    traces: $$('.trace'),
    notes: $$('.note'),
    palette: $$('.palette div'),
    navigateur: $('.navigateur'),
    ecranNavigateur: $('.ecran-navigateur'),
    ecranTelAtelier: $('.atelier .ecran-telephone'),
    salon: $('.salon'),
    bureau: $('.bureau'),
    salonDecor: $('.salon__decor'),
    ecranTele: $('.poste__ecran'),
    imageTele: $('.poste__image'),
    osd: $('.osd'),
    molette: $('.bouton-chaine__molette'),
  };
}
