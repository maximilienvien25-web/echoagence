// Ce que montre chaque étape (captures fixes, vidéos, planches comparées aux références).
const REF = '/Users/maximilien/Desktop/motion-rs-montre/prompts/echo-v3/references';

const lisse = (t) => t * t * (3 - 2 * t);
/** Valeur interpolée (en douceur) dans une suite d'images clés [temps, valeur]. */
export function cles(liste, t) {
  if (t <= liste[0][0]) return liste[0][1];
  for (let i = 1; i < liste.length; i++) {
    const [t1, v1] = liste[i];
    const [t0, v0] = liste[i - 1];
    if (t <= t1) return v0 + (v1 - v0) * lisse((t - t0) / (t1 - t0));
  }
  return liste[liste.length - 1][1];
}

const arrivee = async (o) => {
  await o.defiler(0);
  await o.avancer(90, 1 / 60); // fondu d'apparition + flottement installé
};

export const PLANS = {
  1: [
    {
      vues: [
        ['01-accueil', async (o) => o.defiler(0)],
        ['02-assombrissement-40', async (o) => (await o.defiler((await o.vh()) * (0.2 + 0.6 * 0.4)), o.attendreTransitions())],
        ['03-assombrissement-60', async (o) => (await o.defiler((await o.vh()) * (0.2 + 0.6 * 0.6)), o.attendreTransitions())],
        ['05-fin', async (o) => (await o.defiler(null), o.attendreTransitions())],
        ['06-reserver', async (o) => {
          await o.defiler(0);
          await o.attendreTransitions();
          await o.page.click('.entete [data-reserver]');
          await o.attendreTransitions();
        }],
      ],
    },
  ],
  2: [{ vues: [['01-accueil', arrivee]] }],
  3: [
    {
      ecrans: ['desktop'],
      vues: [
        ['01-attraction', async (o) => {
          await arrivee(o);
          await o.souris(150, 640);
          await o.avancer(60, 1 / 60);
        }],
      ],
    },
  ],
};

PLANS[4] = [
  {
    vues: [
      ['01-suspension', async (o) => {
        await arrivee(o);
        await o.defiler((await o.vh()) * 0.17);
        await o.avancer(20, 1 / 60);
      }],
      ['02-chute-0.35s', async (o) => {
        await o.defiler((await o.vh()) * 0.26);
        await o.avancer(21, 1 / 60);
      }],
      ['03-chute-0.8s', async (o) => o.avancer(27, 1 / 60)],
      ['04-chute-terminee', async (o) => (await o.avancer(90, 1 / 60), o.attendreTransitions())],
      ['05-retour-0.5s', async (o) => {
        await o.defiler(0);
        await o.avancer(30, 1 / 60);
        await o.attendreTransitions();
      }],
      ['06-retour-pose', async (o) => o.avancer(150, 1 / 60)],
    ],
  },
];

/** Défile jusqu'au temps t de l'horloge de la galerie (t = S·3,5 pour 6 sites). */
export async function galerieT(o, t) {
  await o.page.evaluate(async (t) => {
    const el = document.getElementById('realisations');
    const cases = el.offsetHeight / window.innerHeight - 1;
    const y = el.offsetTop + (t / cases) * (el.offsetHeight - window.innerHeight);
    window.scrollTo(0, Math.round(y));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, t);
}

const figer = (t) => async (o) => {
  await galerieT(o, t);
  await o.avancer(90, 1 / 60); // les projecteurs ont rejoint leur cible
  await o.attendreTransitions();
};

PLANS[5] = [
  {
    vues: [
      ['01-galerie-p020', figer(1.2)],
      ['02-galerie-p050', figer(1.5)],
      ['03-galerie-p080', figer(1.8)],
      ['00-lumieres-allumees', async (o) => {
        await o.defiler((await o.vh()) * 0.85);
        await o.avancer(60, 1 / 60);
        await o.attendreTransitions();
      }],
    ],
  },
];

PLANS[7] = [
  {
    vues: [
      ['01-desagregation-k020', figer(1.84)],
      ['02-desagregation-k050', figer(1.9)],
      ['03-desagregation-k080', figer(1.96)],
    ],
  },
];

const vuesRepli = [
  ['01-accueil', async (o) => (await o.defiler(0), o.attendreTransitions())],
  ['02-suspension', async (o) => (await o.defiler((await o.vh()) * 0.17), o.attendreTransitions())],
  ['03-seuil-fondu', async (o) => (await o.defiler((await o.vh()) * 0.3), o.attendreTransitions())],
  ['04-galerie-liste', async (o) => {
    const y = await o.page.evaluate(() => document.getElementById('realisations').offsetTop + window.innerHeight * 0.1);
    await o.defiler(y);
    await o.attendreTransitions();
  }],
  ['05-galerie-liste-suite', async (o) => {
    const y = await o.page.evaluate(() => document.getElementById('realisations').offsetTop + window.innerHeight * 1.2);
    await o.defiler(y);
    await o.attendreTransitions();
  }],
];

PLANS[8] = [
  { requete: '&reduit', vues: vuesRepli.map(([n, f]) => [`reduit-${n}`, f]) },
  { requete: '&sansgl', ecrans: ['desktop'], vues: vuesRepli.slice(0, 1).concat(vuesRepli.slice(3, 4)).map(([n, f]) => [`sansgl-${n}`, f]) },
  { requete: '&disposition=murs', ecrans: ['mobile'], vues: [['mobile-murs-p050', figer(1.5)], ['mobile-murs-p020', figer(1.2)]] },
  { ecrans: ['mobile'], vues: [['mobile-centre-p050', figer(1.5)], ['mobile-centre-p020', figer(1.2)], ['mobile-desagregation', figer(1.9)]] },
];

// Révision du 9 octobre : formes plus vivantes, attraction de loin (la pile s'étire),
// chute au contact de la zone noire, projecteurs qui suivent le site actuel.
PLANS[9] = [
  {
    ecrans: ['desktop'],
    vues: [
      ['01-etirement-curseur-milieu', async (o) => {
        await arrivee(o);
        await o.souris(560, 520);
        await o.avancer(90, 1 / 60);
      }],
      ['02-etirement-curseur-bas', async (o) => {
        await o.souris(420, 760);
        await o.avancer(90, 1 / 60);
      }],
    ],
  },
  {
    vues: [
      ['03-zone-noire-12', async (o) => {
        await arrivee(o);
        await o.defiler((await o.vh()) * 0.12);
        await o.avancer(40, 1 / 60);
        await o.attendreTransitions();
      }],
      ['04-zone-noire-30', async (o) => {
        await o.defiler((await o.vh()) * 0.3);
        await o.avancer(40, 1 / 60);
        await o.attendreTransitions();
      }],
      ['05-galerie-p050', figer(1.5)],
      ['06-galerie-p075', figer(1.75)],
    ],
  },
];

// Révision 2 : la pile reste collée aux bords, des formes font des allers-retours vers le curseur ;
// la pile va de nouveau jusqu'en bas de l'écran.
PLANS[10] = [
  {
    vues: [
      ['01-accueil-bas-de-l-ecran', async (o) => {
        await arrivee(o);
        await o.avancer(300, 1 / 60);
      }],
    ],
  },
  {
    ecrans: ['desktop'],
    vues: [
      ['02-allers-retours-milieu', async (o) => {
        await o.souris(640, 520);
        await o.avancer(75, 1 / 60);
      }],
      ['03-allers-retours-bas', async (o) => {
        await o.souris(420, 760);
        await o.avancer(75, 1 / 60);
      }],
    ],
  },
];

/** Défile jusqu'à un avancement F de la formation du bouton « Réserver » par l'écran final. */
async function formation(o, F) {
  await o.page.evaluate(async (F) => {
    const g = document.getElementById('realisations');
    const fin = document.querySelector('.fin');
    const n = g.querySelectorAll('.galerie__liste li').length;
    const cases = (n - 1) * 0.5 + 1;
    const debut = g.offsetTop + (((n - 1) * 0.5 + 0.8) / cases) * (g.offsetHeight - innerHeight);
    const finY = fin.offsetTop - innerHeight * 0.15;
    window.scrollTo(0, Math.round(debut + F * (finY - debut)));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, F);
  await o.avancer(60, 1 / 60);
  await o.attendreTransitions();
}

// Galerie enrichie : cartel, compteur, pastilles, survol, zoom, écran final et bouton formé.
PLANS[11] = [
  {
    ecrans: ['desktop'],
    vues: [
      ['01-entree-logo-indication', async (o) => {
        await o.defiler((await o.vh()) * 0.92);
        await o.avancer(90, 1 / 60);
        await o.attendreTransitions();
      }],
      ['02-cartel-compteur', figer(1.5)],
      ['03-survol', async (o) => {
        await o.souris(430, 450);
        await o.avancer(40, 1 / 60);
        await o.attendreTransitions();
      }],
      ['04-ouvert-en-grand', async (o) => {
        await o.page.mouse.click(430, 450);
        await pause(1100);
        await o.avancer(30, 1 / 60);
      }],
      ['05-referme', async (o) => {
        await o.page.keyboard.press('Escape');
        await pause(1100);
        await o.souris(720, 120);
        await o.avancer(30, 1 / 60);
        await o.attendreTransitions();
      }],
      ['06-ecran-final', figer(3.5)],
      ['07-formation-40', async (o) => formation(o, 0.4)],
      ['08-formation-80', async (o) => formation(o, 0.8)],
      ['09-bouton-forme', async (o) => formation(o, 1.05)],
    ],
  },
  {
    ecrans: ['mobile'],
    vues: [
      ['10-mobile-cartel', figer(1.5)],
      ['11-mobile-ouvert', async (o) => {
        const h = await o.vh();
        await o.page.mouse.click(195, h * 0.42);
        await pause(1100);
        await o.avancer(30, 1 / 60);
      }],
      ['12-mobile-formation', async (o) => {
        await o.page.keyboard.press('Escape');
        await pause(1000);
        await formation(o, 0.7);
      }],
    ],
  },
];

const pause = (ms) => new Promise((r) => setTimeout(r, ms));

/** Position de défilement (px) pour un temps t de l'horloge de la galerie (peut dépasser [0, 3,5]). */
async function yGalerie(o, t) {
  return o.page.evaluate((t) => {
    const el = document.getElementById('realisations');
    const cases = el.offsetHeight / window.innerHeight - 1;
    return el.offsetTop + (t / cases) * (el.offsetHeight - window.innerHeight);
  }, t);
}

export const VIDEOS = {
  11: [
    {
      nom: 'galerie-enrichie',
      duree: 30,
      preparer: async (o) => {
        await o.defiler((await o.vh()) * 0.6);
        await o.avancer(30, 1 / 60);
      },
      image: async (o, t) => {
        // De l'allumage des projecteurs jusqu'au bouton « Réserver » formé par l'écran final.
        const y = await o.page.evaluate((t) => {
          const g = document.getElementById('realisations');
          const fin = document.querySelector('.fin');
          const debut = window.innerHeight * 0.6;
          const finY = fin.offsetTop - window.innerHeight * 0.05;
          const lisse = (u) => u * u * (3 - 2 * u);
          return debut + (finY - debut) * lisse(Math.min(1, Math.max(0, (t - 1) / 28)));
        }, t);
        await o.defiler(Math.round(y));
      },
    },
    {
      nom: 'survol-et-ouverture',
      duree: 12,
      curseur: 1,
      preparer: async (o) => {
        await galerieT(o, 1.5);
        await o.avancer(90, 1 / 60);
        await o.souris(1000, 300);
      },
      image: async (o, t, f) => {
        const x = cles([[0, 1000], [2, 430], [3.2, 330], [4, 470]], t);
        const y = cles([[0, 300], [2, 450], [3.2, 360], [4, 520]], t);
        if (t < 4.5) await o.souris(x, y);
        if (f === Math.round(4.6 * 30)) await o.page.mouse.click(470, 520);
        if (f === Math.round(9.6 * 30)) await o.page.keyboard.press('Escape');
      },
    },
    {
      nom: 'galerie-enrichie-mobile',
      ecran: 'mobile',
      duree: 24,
      preparer: async (o) => {
        await o.defiler((await o.vh()) * 0.6);
        await o.avancer(30, 1 / 60);
      },
      image: async (o, t) => {
        const y = await o.page.evaluate((t) => {
          const fin = document.querySelector('.fin');
          const debut = window.innerHeight * 0.6;
          const finY = fin.offsetTop - window.innerHeight * 0.05;
          const lisse = (u) => u * u * (3 - 2 * u);
          return debut + (finY - debut) * lisse(Math.min(1, Math.max(0, (t - 1) / 22)));
        }, t);
        await o.defiler(Math.round(y));
      },
    },
  ],
  10: [
    {
      nom: 'allers-retours-curseur',
      duree: 16,
      curseur: 1,
      preparer: arrivee,
      image: async (o, t) => {
        const x = cles([[0, 720], [2.5, 520], [5, 380], [7.5, 720], [10, 1060], [12.5, 900], [14, 720], [16, 720]], t);
        const y = cles([[0, 300], [2.5, 520], [5, 700], [7.5, 640], [10, 600], [12.5, 420], [14, 330], [16, 330]], t);
        await o.souris(x, y);
      },
    },
    {
      nom: 'allers-retours-zoom-x2',
      duree: 10,
      curseur: 1,
      zoom: { x: 0, y: 450, width: 720, height: 450 },
      preparer: arrivee,
      image: async (o, t) => {
        const x = cles([[0, 560], [3, 360], [6, 220], [9, 480], [10, 480]], t);
        const y = cles([[0, 600], [3, 680], [6, 600], [9, 760], [10, 760]], t);
        await o.souris(x, y);
      },
    },
    {
      nom: 'allers-retours-doigt-mobile',
      ecran: 'mobile',
      duree: 10,
      curseur: 1,
      preparer: arrivee,
      image: async (o, t, f) => {
        const x = cles([[0, 200], [3, 120], [6, 280], [9, 200]], t);
        const y = cles([[0, 600], [3, 700], [6, 640], [9, 560]], t);
        // Chrome émulé (densité 2) lit les coordonnées tactiles de puppeteer en pixels physiques.
        if (f === 0) o.doigt = await o.page.touchscreen.touchStart(x * 2, y * 2);
        else if (t < 9.5) await o.doigt?.move(x * 2, y * 2);
        else if (o.doigt) {
          await o.doigt.end();
          o.doigt = null;
        }
      },
    },
  ],
  9: [
    {
      nom: 'accueil-vivant',
      duree: 8,
      preparer: arrivee,
      image: async () => {},
    },
    {
      nom: 'etirement-curseur',
      duree: 15,
      curseur: 403,
      preparer: arrivee,
      image: async (o, t) => {
        // Le curseur reste dans la moitié centrale de l'écran : les piles s'étirent vers lui.
        const x = cles([[0, 720], [2.5, 520], [5, 380], [7.5, 720], [10, 1060], [12.5, 900], [14, 720]], t);
        const y = cles([[0, 300], [2.5, 520], [5, 700], [7.5, 640], [10, 600], [12.5, 420], [14, 330]], t);
        await o.souris(x, y);
      },
    },
    {
      nom: 'zone-noire',
      duree: 18,
      preparer: arrivee,
      image: async (o, t) => {
        const vh = await o.vh();
        // La zone noire monte doucement et prend les formes qu'elle touche ; arrêt à mi-course
        // (celles du dessus restent) ; on repart ; puis on remonte : elles reviennent se poser.
        const y = cles([[0, 0], [1, 0], [5, 0.16 * vh], [7.5, 0.16 * vh], [10.5, 0.62 * vh], [11.5, 0.62 * vh], [15, 0], [18, 0]], t);
        await o.defiler(Math.round(y));
      },
    },
    {
      nom: 'zone-noire-mobile',
      ecran: 'mobile',
      duree: 14,
      preparer: arrivee,
      image: async (o, t) => {
        const vh = await o.vh();
        const y = cles([[0, 0], [1, 0], [4, 0.16 * vh], [6, 0.16 * vh], [8.5, 0.62 * vh], [9.5, 0.62 * vh], [12, 0], [14, 0]], t);
        await o.defiler(Math.round(y));
      },
    },
    {
      nom: 'lumieres-site-actuel',
      duree: 16,
      preparer: async (o) => {
        await o.defiler(Math.round(await yGalerie(o, 0.1)));
        await o.avancer(60, 1 / 60);
      },
      image: async (o, t) => {
        const tg = cles([[0, 0.1], [15, 2.9], [16, 2.9]], t);
        await o.defiler(Math.round(await yGalerie(o, tg)));
      },
    },
  ],
  2: [
    {
      nom: 'flottement',
      duree: 10,
      preparer: arrivee,
      image: async () => {},
    },
    {
      nom: 'flottement-zoom-x2',
      ecran: 'desktop',
      duree: 10,
      requete: '',
      zoom: { x: 0, y: 450, width: 720, height: 450 },
      preparer: arrivee,
      image: async () => {},
    },
  ],
  3: [
    {
      nom: 'attraction-souris',
      duree: 16,
      curseur: 140,
      preparer: arrivee,
      image: async (o, t) => {
        // Le curseur longe la pile de gauche, traverse le bas, remonte à droite, puis sort de la fenêtre.
        const x = cles([[0, 720], [1.5, 260], [4, 120], [6, 200], [9, 720], [11.5, 1280], [13, 1330], [14, 1500]], t);
        const y = cles([[0, 450], [1.5, 520], [4, 700], [6, 840], [9, 850], [11.5, 760], [13, 520], [14, 520]], t);
        await o.souris(Math.min(x, 1439), y);
        if (t > 13.9) await o.page.mouse.move(1439, 520).then(() => o.page.evaluate(() => document.documentElement.dispatchEvent(new PointerEvent('pointerleave'))));
      },
    },
    {
      nom: 'attraction-souris-zoom-x2',
      duree: 12,
      curseur: 140,
      zoom: { x: 0, y: 450, width: 720, height: 450 },
      preparer: arrivee,
      image: async (o, t) => {
        // Détail du coin bas-gauche : le curseur entre dans la pile, s'y promène, puis s'éloigne.
        const x = cles([[0, 600], [2, 220], [4.5, 90], [6.5, 260], [8.5, 420], [10, 640]], t);
        const y = cles([[0, 560], [2, 650], [4.5, 760], [6.5, 840], [8.5, 820], [10, 560]], t);
        await o.souris(x, y);
      },
    },
    {
      nom: 'attraction-doigt-mobile',
      ecran: 'mobile',
      curseur: 140,
      duree: 10,
      preparer: arrivee,
      image: async (o, t, f) => {
        // Le doigt glisse le long de la pile du bas (sans défilement), puis se lève.
        const x = cles([[0, 30], [4, 200], [8, 360]], t);
        const y = cles([[0, 780], [4, 800], [8, 760]], t);
        // Chrome émulé (densité 2) lit les coordonnées tactiles de puppeteer en pixels physiques.
        if (f === 0) o.doigt = await o.page.touchscreen.touchStart(x * 2, y * 2);
        else if (t < 8.5) await o.doigt?.move(x * 2, y * 2);
        else if (o.doigt) {
          await o.doigt.end();
          o.doigt = null;
        }
      },
    },
  ],
  6: [
    {
      nom: 'galerie-parcours',
      duree: 22,
      preparer: async (o) => {
        await o.defiler((await o.vh()) * 0.5);
        await o.avancer(30, 1 / 60);
      },
      image: async (o, t) => {
        // De la fin de l'assombrissement jusqu'à la fin de page, à vitesse de lecture régulière.
        const tg = cles([[0, -1.1], [1.5, -0.6], [20.5, 3.65], [22, 3.9]], t);
        await o.defiler(Math.round(await yGalerie(o, tg)));
      },
    },
    {
      nom: 'galerie-parcours-mobile',
      ecran: 'mobile',
      duree: 20,
      preparer: async (o) => {
        await o.defiler((await o.vh()) * 0.5);
        await o.avancer(30, 1 / 60);
      },
      image: async (o, t) => {
        const tg = cles([[0, -1], [1.5, -0.5], [19, 3.6], [20, 3.8]], t);
        await o.defiler(Math.round(await yGalerie(o, tg)));
      },
    },
  ],
  7: [
    {
      nom: 'desagregation-aller-retour',
      duree: 14,
      preparer: async (o) => {
        await o.defiler(Math.round(await yGalerie(o, 1.55)));
        await o.avancer(90, 1 / 60);
      },
      image: async (o, t) => {
        // L'écran de gauche se désagrège (p 0,6 → 1,05), on s'arrête, puis on remonte : il se reconstitue.
        const tg = cles([[0, 1.6], [5.5, 2.05], [7, 2.05], [12.5, 1.6], [14, 1.6]], t);
        await o.defiler(Math.round(await yGalerie(o, tg)));
      },
    },
  ],
  4: [
    {
      nom: 'sequence-aller-retour',
      duree: 20,
      preparer: arrivee,
      image: async (o, t) => {
        const vh = await o.vh();
        // Arrivée → défilement lent → seuil (chute) → arrêt pendant la chute → assombrissement → remontée → retour.
        const y = cles(
          [[0, 0], [1.2, 0], [3.2, 0.24 * vh], [5, 0.24 * vh], [7, 0.9 * vh], [9, 0.9 * vh], [12, 0], [20, 0]],
          t,
        );
        await o.defiler(Math.round(y));
      },
    },
  ],
};

export const PLANCHES = {
  1: [],
  10: [
    [
      'bas-de-l-ecran.png',
      [[`${REF}/01-accueil.png`, 'Référence 01-accueil.png'], ['01-accueil-bas-de-l-ecran-desktop.png', 'Après correction : la pile va jusqu’en bas']],
      'Accueil, au repos depuis 5 s',
    ],
    [
      'allers-retours.png',
      [['02-allers-retours-milieu-desktop.png', 'Curseur au milieu (640, 520)'], ['03-allers-retours-bas-desktop.png', 'Curseur en bas (420, 760)']],
      'La pile reste collée aux bords ; des formes font l’aller-retour vers le curseur',
    ],
  ],
  9: [
    [
      'etirement.png',
      [['01-etirement-curseur-milieu-desktop.png', 'Curseur au milieu-gauche (560, 520)'], ['02-etirement-curseur-bas-desktop.png', 'Curseur en bas (420, 760)']],
      'Attraction de loin : la pile s’étire vers le curseur',
    ],
    [
      'zone-noire.png',
      [['03-zone-noire-12-desktop.png', 'Zone noire à 12 % : le bas de la pile est tombé'], ['04-zone-noire-30-desktop.png', 'À 30 % : le reste attend d’être touché']],
      'Chaque forme tombe dès que la zone noire la touche',
    ],
    [
      'lumieres.png',
      [['05-galerie-p050-desktop.png', 'Site actuel à gauche (p = 0,5)'], ['06-galerie-p075-desktop.png', 'Passage au site suivant (droite)']],
      'Les 4 projecteurs suivent le site actuel',
    ],
  ],
  8: [
    [
      'mobile-murs-ou-centre.png',
      [['mobile-murs-p050-mobile.png', 'Murs (brief §8 : 52°, fov 70) — p = 0,5'], ['mobile-murs-p020-mobile.png', 'Murs — p = 0,2 / 0,7'], ['mobile-centre-p050-mobile.png', 'Centre (retenu) — p = 0,5']],
      'Galerie sur mobile : deux murs, ou un écran centré',
    ],
    [
      'repli-desktop.png',
      [['reduit-01-accueil-desktop.png', 'Accueil (image fixe de la pile)'], ['reduit-03-seuil-fondu-desktop.png', 'Au seuil : fondu au lieu de la chute'], ['reduit-04-galerie-liste-desktop.png', 'Galerie en liste, lumière fixe']],
      'Mouvement réduit (identique sans WebGL)',
    ],
    [
      'repli-mobile.png',
      [['reduit-01-accueil-mobile.png', 'Accueil'], ['reduit-03-seuil-fondu-mobile.png', 'Au seuil'], ['reduit-04-galerie-liste-mobile.png', 'Galerie en liste']],
      'Mouvement réduit — mobile',
    ],
  ],
  7: [
    [
      'desagregation.png',
      [['01-desagregation-k020-desktop.png', 'k = 0,2 (p = 0,84)'], ['02-desagregation-k050-desktop.png', 'k = 0,5 (p = 0,90)'], ['03-desagregation-k080-desktop.png', 'k = 0,8 (p = 0,96)']],
      'Désagrégation de l’écran de gauche (le front part du côté proche)',
    ],
    [
      'comparaison-desagregation.png',
      [[`${REF}/04b-galerie-50.png`, 'Référence 04b (écran de droite)'], ['02-desagregation-k050-desktop.png', 'Étape 7 — k = 0,5']],
      'Désagrégation',
    ],
  ],
  5: [
    [
      'comparaison-galerie-p020.png',
      [[`${REF}/04a-galerie-20.png`, 'Référence 04a (gauche p = 0,2 ; droite p = 0,7)'], ['01-galerie-p020-desktop.png', 'Étape 5 — même instant']],
      'Galerie figée',
    ],
    [
      'comparaison-galerie-p050.png',
      [[`${REF}/04b-galerie-50.png`, 'Référence 04b (gauche p = 0,5 ; droite p = 1 puis 0)'], ['02-galerie-p050-desktop.png', 'Étape 5 — même instant']],
      'Galerie figée',
    ],
    [
      'comparaison-galerie-p080.png',
      [[`${REF}/04c-galerie-80.png`, 'Référence 04c (gauche p = 0,8 ; droite p = 0,3)'], ['03-galerie-p080-desktop.png', 'Étape 5 — même instant']],
      'Galerie figée',
    ],
    [
      'galerie-mobile.png',
      [['01-galerie-p020-mobile.png', 'Mobile p = 0,2'], ['02-galerie-p050-mobile.png', 'Mobile p = 0,5'], ['03-galerie-p080-mobile.png', 'Mobile p = 0,8']],
      'Galerie — mobile 390 × 844',
    ],
  ],
  4: [
    [
      'comparaison-suspension.png',
      [[`${REF}/02-suspension.png`, 'Référence 02-suspension.png'], ['01-suspension-desktop.png', 'Étape 4 — défilement à 17 vh']],
      'Suspension : la page monte, les formes restent',
    ],
    [
      'comparaison-chute.png',
      [[`${REF}/03-chute.png`, 'Référence 03-chute.png'], ['02-chute-0.35s-desktop.png', 'Étape 4 — 0,35 s après le seuil']],
      'La chute',
    ],
  ],
  2: [
    [
      'comparaison-accueil.png',
      [[`${REF}/01-accueil.png`, 'Référence 01-accueil.png'], ['01-accueil-desktop.png', 'Étape 2 — 1440 × 900']],
      'Arrivée : la pile de formes',
    ],
  ],
};

// Révision 2 : on revérifie aussi la zone noire après la correction du bas d'écran.
VIDEOS[10].push(VIDEOS[9].find((v) => v.nom === 'zone-noire'));
