/* What each project shows when you point at it.

   Moving things come first. A loop of the agent actually playing, or of the
   rank actually falling, says more in two seconds than a chart does, so each
   set is ordered animation first and stills after.

   Most pictures are served from the project's own repository site on this same
   domain rather than copied here, so they stay whatever that project currently
   says. The local ones are the exceptions: tensor-rank-toolkit draws its charts
   in the browser and so publishes no figure file to point at, and the Battleship
   loop is rendered from that project's recorded game data.

   Every animated image carries a `still`, used when the visitor has asked for
   reduced motion.

   `alt` is the name a visitor reads under the pin, so it says what the thing is
   rather than what the picture contains: "a neural network learning to play
   Flappy Bird", not "an agent playing". Someone who reads only the board should
   come away knowing what was built.

   `w` and `h` are the picture's own pixel size, emitted as width and height so
   the browser reserves the right box before the image arrives. Without them a
   masonry column reflows under the reader as each lazy image lands. They are a
   hint, not a crop: the stylesheet keeps height auto, so if a project reissues a
   figure at another shape the real one still wins once it loads.

   `result` is what that thing measured, shown on the board under the name. It is
   optional on purpose: a pin carries one only where there is an honest number,
   so the sorting loop and the correlation matrix have none rather than a
   sentence dressed up as a finding.

   `lead` orders the board. Anything that moves goes first whatever its lead,
   because a two-second loop of the thing running is worth more than any still;
   `lead` then ranks the stills, lowest first, by how much a stranger gets from
   the picture alone. Images without one fall to the end in declaration order.

   Every `caption`, `alt` and `result` is read by a visitor, so each carries a
   value per language rather than a string. The pictures do not: an image is the
   same picture in both. `text` below turns one into the other, and a bare string
   still works, so a set can be added before it is translated. */

const AH = 'https://tewf.github.io/after-hours/';
/* The coursework widgets are framed from that project's own site, which is
   this same origin in production. VITE_UC_BASE lets a local build frame a
   local coursework instead; node imports this file too, where import.meta.env
   does not exist, hence the optional chaining. */
const UC = (import.meta.env?.VITE_UC_BASE) || 'https://tewf.github.io/University-Coursework/';
/* Whether that base was named by the build environment rather than left to
   the production address. The carousel reads it to tell a local preview
   framing its own coursework from a local page still pointing at a
   production address it would be framing on trust. */
export const UC_NAMED = Boolean(import.meta.env?.VITE_UC_BASE);
const IA = 'https://tewf.github.io/IA-Economie-Strategique/';
const RAPPORT = UC + 'Bachelor/L3/S6/ComplementMath2/Projet/rapport/notebooks/';
const TOURNAMENT = UC + 'Bachelor/SecondSemestreLanguage/Prolog/StrategyTournament/';

const DEFAULT_LANGUAGE = 'en';

/** One of the per-language strings above, for the language actually rendering. */
export function text (value, lang = DEFAULT_LANGUAGE) {
  if (typeof value === 'string') return value;
  return value[lang] ?? value[DEFAULT_LANGUAGE];
}

export const SETS = {
  __rest__: {
    caption: {
      en: 'Point at anything below to see what is inside it.',
      fr: "Pointez l'un des éléments ci-dessous pour voir ce qu'il contient.",
    },
    images: [
      { src: AH + 'thumbs/flappy_bird.webp', still: 'still-flappy.webp', w: 640, h: 480,
        alt: { en: 'A Flappy Bird agent playing',
               fr: 'Un agent jouant à Flappy Bird' } },
      { src: 'anim-battleship.webp', still: 'still-battleship.webp', w: 327, h: 327,
        alt: { en: 'A Battleship bot working through a board',
               fr: 'Un bot de bataille navale progressant sur une grille' } },
      { src: AH + 'Blender_Python_Scripts/sorting_algorithms/bubble_sort.webp', still: 'still-sorting.webp', w: 640, h: 360,
        alt: { en: 'Bubble sort animated as moving bars',
               fr: 'Le tri à bulles animé en barres mobiles' } },
      { src: TOURNAMENT + 'results/leaderboard.png', w: 978, h: 647,
        alt: { en: 'Sixteen agents ranked by cumulative score',
               fr: 'Seize agents classés par score cumulé' } },
    ],
  },

  'after-hours': {
    caption: {
      en: 'Flappy Bird from raw pixels · sorting, rendered · 3-SAT over GF(2) · integer programming · the French income tax · matrix algorithms',
      fr: "Flappy Bird à partir des pixels bruts · les tris, rendus · 3-SAT sur GF(2) · la programmation en nombres entiers · l'impôt sur le revenu français · les algorithmes matriciels",
    },
    images: [
      { src: AH + 'thumbs/flappy_bird.webp', still: 'still-flappy.webp', w: 640, h: 480,
        alt: { en: 'A neural network learning to play Flappy Bird from raw pixels',
               fr: 'Un réseau de neurones apprenant à jouer à Flappy Bird à partir des pixels bruts' },
        result: { en: '0.4 to 12.65 pipes, from one colour channel',
                  fr: 'de 0,4 à 12,65 tuyaux, par un seul canal de couleur' } },
      { src: AH + 'Blender_Python_Scripts/sorting_algorithms/bubble_sort.webp', still: 'still-sorting.webp', w: 640, h: 360,
        alt: { en: 'Sorting algorithms rendered in Blender, one swap per frame',
               fr: 'Des algorithmes de tri rendus dans Blender, un échange par image' } },
      { src: AH + 'thumbs/sat_solver.png', lead: 1, w: 640, h: 480,
        alt: { en: 'A SAT solver that turns logic into algebra over GF(2)',
               fr: 'Un solveur SAT qui transforme la logique en algèbre sur GF(2)' },
        result: { en: '500 instances, zero wrong verdicts',
                  fr: '500 instances, aucun verdict erroné' } },
      { src: AH + 'thumbs/income_tax.png', lead: 7, w: 640, h: 480,
        alt: { en: 'What French income tax actually costs, marginal against average',
               fr: "Ce que coûte réellement l'impôt sur le revenu français, taux marginal contre taux moyen" },
        result: { en: 'inflection at €59,800',
                  fr: "point d'inflexion à 59 800 €" } },
      { src: AH + 'thumbs/branch_and_bound.svg', lead: 5, w: 438, h: 452,
        alt: { en: 'Branch and bound solving a knapsack in exact rationals',
               fr: 'Séparation et évaluation résolvant un sac à dos en rationnels exacts' },
        result: { en: '200 programmes, none disagreeing with enumeration',
                  fr: '200 programmes, aucun en désaccord avec l\'énumération' } },
      { src: AH + 'thumbs/matrix_algorithms.png', lead: 8, w: 640, h: 480,
        alt: { en: 'An FFT written from scratch, checked against NumPy',
               fr: 'Une FFT écrite de zéro, vérifiée contre NumPy' },
        result: { en: 'agreeing with NumPy to 1e-13',
                  fr: 'en accord avec NumPy à 1e-13' } },
    ],
  },

  /* The five coursework projects, each with an embed page on that project's
     own site. `embed` is only read by the carousel on the project page itself
     (preview.js): the index choosers and reduced motion show the still. */
  'university-coursework': {
    caption: {
      en: 'The five coursework projects, live in place: TSP tours against the proven optimum · a maze raced two ways · three resolution strategies on one knowledge base · a kriging surrogate asked to predict unseen runs · Grenoble housing prices, measured',
      fr: "Les cinq projets de travaux universitaires, en direct : des tournées TSP contre l'optimum démontré · un labyrinthe parcouru de deux façons · trois stratégies de résolution sur une base de connaissances · un krigeage chargé de prédire des exécutions jamais vues · les prix immobiliers grenoblois, mesurés",
    },
    images: [
      { src: 'still-cw-tsp.webp', w: 800, h: 480, lead: 1, embed: UC + 'embed/tsp/',
        alt: { en: 'Pick an instance and a method; the tour is drawn against the proven optimum',
               fr: "Choisissez une instance et une méthode ; la tournée se dessine contre l'optimum démontré" },
        result: { en: 'median 7.6% above the optimum over 15 TSPLIB instances',
                  fr: "en médiane à 7,6 % au-dessus de l'optimum sur 15 instances TSPLIB" } },
      { src: 'still-cw-maze.webp', w: 800, h: 480, lead: 2, embed: UC + 'embed/maze/',
        alt: { en: 'Pick a maze and race A* against the walk down the tree of divisions',
               fr: "Choisissez un labyrinthe et faites courir A* contre la descente de l'arbre des divisions" },
        result: { en: '1,933 cells to the far corner against 58,031 for Dijkstra',
                  fr: "1 933 cellules jusqu'au coin opposé contre 58 031 pour Dijkstra" } },
      { src: 'still-cw-logic.webp', w: 800, h: 480, board: false, embed: UC + 'embed/logic/',
        alt: { en: 'Watch three resolution strategies race on one knowledge base',
               fr: "Regardez trois stratégies de résolution s'affronter sur une même base de connaissances" },
        result: { en: 'every goal answered within 1,818 resolvents under unit resolution',
                  fr: 'chaque but résolu en au plus 1 818 résolvantes en résolution unitaire' } },
      { src: 'still-cw-kriging.webp', w: 800, h: 480, board: false, embed: UC + 'embed/kriging/',
        alt: { en: 'Choose an output and watch the surrogate predict the runs it never saw',
               fr: "Choisissez une sortie et regardez le métamodèle prédire les exécutions qu'il n'a jamais vues" },
        result: { en: 'R² 0.928 for thermal comfort',
                  fr: 'R² 0,928 pour le confort thermique' } },
      { src: 'still-cw-housing.webp', w: 800, h: 480, board: false, embed: UC + 'embed/housing/',
        alt: { en: 'Switch the measure, R squared or error in euros, and compare the models',
               fr: 'Changez de mesure, R² ou erreur en euros, et comparez les modèles' },
        result: { en: 'random forest cuts error from €265,214 to €58,750',
                  fr: "la forêt aléatoire réduit l'erreur de 265 214 € à 58 750 €" } },
    ],
  },

  'strategic-pricing': {
    caption: {
      en: 'Imitation as a weight update · the agent against a cooperator, a defector and a coin flip · five language models over 220 matches · the tournament the course project entered',
      fr: "L'imitation comme mise à jour de poids · l'agent face à un coopérateur, un défecteur et un tirage à pile ou face · cinq modèles de langue sur 220 parties · le tournoi auquel le projet de cours a participé",
    },
    images: [
      { src: IA + 'llm/results/message_content.png', lead: 2, w: 1039, h: 448,
        alt: { en: 'What the models actually put in the message',
               fr: 'Ce que les modèles mettent réellement dans le message' },
        result: { en: '0.39 of messages name an action, down to 0.00',
                  fr: "de 0,39 à 0,00 des messages nomment une action selon les modèles" } },
      { src: IA + 'mirror_neurons/results/standings.png', lead: 5, w: 860, h: 473,
        alt: { en: 'An imitating agent meeting a cooperator, a defector and a coin flip',
               fr: 'Un agent imitateur face à un coopérateur, un défecteur et un tirage à pile ou face' },
        result: { en: '8th of 8, behind a coin flip',
                  fr: '8e sur 8, derrière un tirage à pile ou face' } },
      { src: IA + 'llm/results/self_play_lock_in.png', lead: 6, w: 796, h: 452,
        alt: { en: 'Two models keeping whatever regime they were handed',
               fr: "Deux modèles conservant le régime qu'on leur a donné" },
        result: { en: '0.21 cooperating out of a defecting opening, 0.47 with a message',
                  fr: "0,21 coopère depuis une ouverture de défection, 0,47 avec un message" } },
      { src: TOURNAMENT + 'results/leaderboard.png', lead: 9, w: 978, h: 647,
        alt: { en: 'Sixteen Prolog strategies played against each other',
               fr: 'Seize stratégies Prolog jouées les unes contre les autres' },
        result: { en: '7th and 8th of 16',
                  fr: '7e et 8e sur 16' } },
      { src: IA + 'mirror_neurons/results/reciprocity_decay.png', lead: 10, w: 761, h: 473,
        alt: { en: 'How an agent that copies what it sees changes its mind',
               fr: "Comment un agent qui copie ce qu'il voit change d'avis" },
        result: { en: 'reciprocity to zero, Tit-for-Tat holds at one',
                  fr: 'la réciprocité tombe à zéro, le donnant-donnant reste à un' } },
    ],
  },

  toolkit: {
    caption: {
      en: 'Both costs of one bilinear algorithm, each settled exactly: the multiplications of a 5x5 product over GF(2), and the nonzero entries of a published rank-23 scheme',
      fr: "Les deux coûts d'un même algorithme bilinéaire, chacun tranché exactement : les multiplications d'un produit 5x5 sur GF(2), et les coefficients non nuls d'un schéma de rang 23 publié",
    },
    images: [
      { src: 'anim-toolkit.svg', still: 'thumb-toolkit.svg', w: 400, h: 264,
        alt: { en: 'A toolkit that decides a bilinear rank instead of proposing one',
               fr: 'Une boîte à outils qui décide un rang bilinéaire au lieu d\'en proposer un' },
        result: { en: 'F2 5x5 settled at 13, and 221 nonzeros to a proved 128',
                  fr: 'F2 5x5 tranché à 13, et 221 non-nuls à 128 démontré' } },
    ],
  },

  bilinear: {
    caption: {
      en: 'Multiplications falling on four bilinear maps over F2 and F3, and the rank of the first since proved to be 13',
      fr: "Les multiplications qui tombent sur quatre applications bilinéaires sur F2 et F3, et le rang de la première depuis démontré égal à 13",
    },
    images: [
      { src: 'anim-bilinear.svg', still: 'thumb-bilinear.svg', w: 400, h: 264,
        alt: { en: 'Cutting the multiplications a polynomial product needs',
               fr: "Réduire les multiplications qu'exige un produit de polynômes" },
        result: { en: '25 multiplications to 14, and the rank proved to be 13',
                  fr: 'de 25 multiplications à 14, et le rang démontré égal à 13' } },
    ],
  },

  // The lab pieces run in the browser; these stills are frames of the built pages.
  'lab-collusion': {
    caption: {
      en: 'Two Q-learning agents after a run has settled: where play sits on the price plane, and what each firm now plays',
      fr: "Deux agents de Q-learning une fois l'apprentissage stabilisé : où se joue la partie sur le plan des prix, et ce que chaque entreprise joue désormais",
    },
    images: [
      { src: 'still-lab-collusion.webp', w: 800, h: 533,
        alt: { en: 'Two pricing algorithms learning against each other',
               fr: "Deux algorithmes de prix qui apprennent l'un contre l'autre" },
        result: { en: 'profit gain 83 % at δ = 0.95, mean of 40 runs',
                  fr: 'gain de profit de 83 % à δ = 0,95, moyenne de 40 exécutions' } },
    ],
  },

  'lab-frank-wolfe': {
    caption: {
      en: 'Pairwise Frank-Wolfe on a polygon, the oracle’s vertex and the best active atom compared at each step',
      fr: 'Frank-Wolfe par paires sur un polygone, le sommet de l’oracle et le meilleur atome actif comparés à chaque pas',
    },
    images: [
      { src: 'still-lab-frank-wolfe.webp', w: 800, h: 528,
        alt: { en: 'Pairwise Frank-Wolfe closing in on the closest point of a polygon',
               fr: 'Frank-Wolfe par paires approchant du point le plus proche d’un polygone' } },
    ],
  },
};

/** Resolve local thumbnails against /site/, and honour reduced motion. */
export function resolveSets (
  calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  lang = DEFAULT_LANGUAGE,
) {
  const abs = s => (s.startsWith('http') ? s : '/site/' + s);
  const out = {};
  for (const [k, v] of Object.entries(SETS)) {
    out[k] = {
      caption: text(v.caption, lang),
      images: v.images.map(i => ({ alt: text(i.alt, lang), src: abs(calm && i.still ? i.still : i.src) })),
    };
  }
  return out;
}
