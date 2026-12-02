import type { RouteKey } from '../types';
import type { WordlePageDefinition } from './types';

const FR_DISCLAIMER =
  'Projet indépendant ZixTool conçu avec notre propre lexique français, nos règles de notation et notre logique de jeu. Sans affiliation avec le New York Times.';

export const FR_WORDLE_PAGES: Partial<Record<RouteKey, WordlePageDefinition>> = {
  home: {
    lang: 'fr',
    routeKey: 'home',
    type: 'website',
    widgetMode: 'game-home',
    focusKeyword: 'wordle français',
    title: 'Wordle Français Gratuit — Jeu de Mot 5 Lettres',
    description:
      'Jouez au Wordle français gratuit sur ZixTool. Défi quotidien à minuit UTC, mode illimité, clavier AZERTY ou QWERTY, indices graduels et solveur intégré.',
    h1: 'Wordle Français — Jouez au Défi Quotidien de 5 Lettres',
    intro:
      'Trouvez le mot français du jour en 6 essais maximum ou lancez des parties en mode illimité. Clavier AZERTY natif, gestion automatique des accents et sauvegarde locale de votre série.',
    breadcrumbCurrent: 'Wordle Français',
    disclaimer: FR_DISCLAIMER,
    languageLabel: 'Langue',
    showDiagram: true,
    diagramCaption:
      'Logique des tuiles Wordle : vert pour une lettre bien placée, jaune pour une présence ailleurs et gris pour une lettre absente.',
    sections: [
      {
        heading: 'Un Jeu Wordle Pensé pour la Langue Française',
        html: `
          <p>Jouer à <strong>Wordle en français</strong> demande une ergonomie adaptée : notre plateau propose d’emblée un clavier <strong>AZERTY</strong> commutable en QWERTY en un clic, tout en normalisant les accents (<code>É</code>, <code>È</code>, <code>À</code>, <code>Ç</code>) pour valider chaque mot de cinq lettres sans friction. L’édition quotidienne <strong>#{{PUZZLE_NUM}} ({{TODAY_DATE}})</strong> se renouvelle exactement à 00h00 UTC afin que tous les joueurs francophones partagent la même grille.</p>
          <p>Vous préférez vous entraîner librement sur plusieurs manches ? Activez le mode <strong>Illimité</strong> au-dessus du plateau pour enchaîner les mots tirés de notre dictionnaire français vérifié, ou basculez vers la version originale <a href="/wordle/" class="text-emerald-700 font-semibold underline">Wordle English</a> depuis le sélecteur de langue.</p>
        `,
      },
      {
        heading: 'Stratégies de Départ Efficaces en Français',
        html: `
          <p>Contrairement à l’anglais, le français utilise massivement les voyelles <code>E</code>, <code>A</code>, <code>I</code>, <code>O</code> ainsi que les consonnes <code>S</code>, <code>R</code>, <code>T</code>, <code>N</code> et <code>L</code>. Des mots d’ouverture comme <code>TARIE</code>, <code>SAUTE</code>, <code>ORAGE</code> ou <code>AIMER</code> testent immédiatement cinq lettres fréquentes sans répétition. Pour comparer vos pistes ou débloquer une ligne délicate, utilisez les <a href="/wordle/fr/indice/" class="text-emerald-700 font-semibold underline">indices du jour</a> ou filtrez vos lettres dans notre <a href="/wordle/fr/solveur/" class="text-emerald-700 font-semibold underline">solveur français</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Comment fonctionnent les accents dans le Wordle français ZixTool ?',
        answer:
          'Toutes les lettres accentuées saisies au clavier physique (É, È, Ê, À, Ù, Ç) sont automatiquement converties vers leur base majuscule A-Z pour correspondre aux cases de la grille.',
      },
      {
        question: 'Puis-je jouer à Wordle français sans limite de parties ?',
        answer:
          'Oui. Cliquez sur le mode Illimité en haut de la grille pour générer immédiatement une nouvelle énigme française après chaque victoire ou défaite.',
      },
      {
        question: 'Quelle est la différence entre Wordle français et Wordle English ?',
        answer:
          'Chaque version possède son propre dictionnaire quotidien et des mots distincts : le défi français #{{PUZZLE_NUM}} est totalement indépendant de la grille anglaise.',
      },
    ],
    relatedLinks: [
      { label: 'Mot Wordle du jour', href: '/wordle/fr/aujourdhui/', note: 'Édition du {{TODAY_DATE}} (#{{PUZZLE_NUM}})' },
      { label: 'Indices progressifs', href: '/wordle/fr/indice/', note: '5 paliers d’aide sans spoiler brutal' },
      { label: 'Réponse Wordle français', href: '/wordle/fr/reponse/', note: 'Définition, exemple et difficulté' },
      { label: 'Solveur 5 lettres FR', href: '/wordle/fr/solveur/', note: 'Trouvez les mots compatibles rapidement' },
      { label: 'Wordle English', href: '/wordle/', note: 'Passer à la grille quotidienne anglaise' },
    ],
  },

  today: {
    lang: 'fr',
    routeKey: 'today',
    type: 'article',
    widgetMode: 'game-today',
    focusKeyword: 'le mot wordle',
    title: "Le Mot Wordle Aujourd'hui — Grille #{{PUZZLE_NUM}}",
    description:
      "Trouvez le mot Wordle d'aujourd'hui (#{{PUZZLE_NUM}} du {{TODAY_DATE}}). Grille interactive gratuite, clavier AZERTY, difficulté détaillée et astuces.",
    h1: "Le Mot Wordle d'Aujourd'hui — Édition Française #{{PUZZLE_NUM}}",
    intro:
      'Tentez de trouver le mot Wordle du {{TODAY_DATE}} (catégorie : {{TODAY_CATEGORY}}). Saisissez vos essais en direct avant d’ouvrir les indices si nécessaire.',
    breadcrumbCurrent: "Mot d'aujourd'hui",
    disclaimer: FR_DISCLAIMER,
    languageLabel: 'Langue',
    sections: [
      {
        heading: 'Fiche Technique de la Grille du {{TODAY_DATE}}',
        html: `
          <p>Le mot secret du jour porte le numéro <strong>#{{PUZZLE_NUM}}</strong> et affiche un niveau de difficulté <strong>{{TODAY_DIFFICULTY}}</strong> selon notre algorithme transparent (diversité des lettres, rareté des consonnes et présence de doublons). Aucune réponse n’est exposée dans le code client : chaque essai est vérifié tour par tour selon la règle exacte des deux passages pour éviter toute confusion sur les lettres doubles.</p>
          <p>Besoin d’un coup de pouce discret à l’essai 4 ? Consultez d’abord l’<a href="/wordle/fr/indice/" class="text-emerald-700 font-semibold underline">indice palier par palier</a> avant de dévoiler la <a href="/wordle/fr/reponse/" class="text-emerald-700 font-semibold underline">réponse complète</a>.</p>
        `,
      },
      {
        heading: 'Réflexes Utiles sur les Terminaisons Françaises',
        html: `
          <ul class="list-disc pl-5 space-y-2 text-slate-700">
            <li><strong>Verbes et infinitifs :</strong> Les finales en <code>-ER</code> et <code>-IR</code> concentrent beaucoup de candidats courants ; vérifiez vite les consonnes d’attaque (<code>P</code>, <code>L</code>, <code>M</code>, <code>C</code>).</li>
            <li><strong>Voyelles muettes ou doubles :</strong> Le <code>E</code> final et les digrammes comme <code>OU</code>, <code>AI</code> ou <code>AU</code> forment le cœur des mots de cinq lettres français.</li>
            <li><strong>Historique récent :</strong> Comparez la grille actuelle avec les précédents tirages dans les <a href="/wordle/fr/archives/" class="text-emerald-700 font-semibold underline">archives Wordle</a>.</li>
          </ul>
        `,
      },
    ],
    faqs: [
      {
        question: 'À quelle heure change le mot Wordle en France et au Québec ?',
        answer:
          'Le renouvellement s’effectue à 00h00 UTC, soit 01h00 à Paris en hiver (02h00 en été) et 19h00/20h00 au Québec selon le changement d’heure.',
      },
      {
        question: 'Comment partager mon score sans dévoiler le mot ?',
        answer:
          'Dès la partie terminée, cliquez sur Copier le résultat pour obtenir uniquement la mosaïque de carrés verts, jaunes et gris accompagnée du numéro d’édition.',
      },
      {
        question: 'Que faire si je bloque à la cinquième ligne ?',
        answer:
          'Utilisez un mot sonde sacrifiant un tour pour tester quatre consonnes restantes d’un coup, ou appuyez-vous sur notre solveur en ligne.',
      },
    ],
    relatedLinks: [
      { label: 'Indices du jour FR', href: '/wordle/fr/indice/', note: 'Révélez 1 à 5 indices progressifs' },
      { label: 'Réponse complète', href: '/wordle/fr/reponse/', note: 'Définition et explication du mot' },
      { label: 'Solveur français', href: '/wordle/fr/solveur/', note: 'Trier les mots compatibles' },
      { label: 'Règles du jeu', href: '/wordle/fr/comment-jouer/', note: 'Comprendre les lettres doubles' },
      { label: 'Compteur de mots', href: '/word-counter/', note: 'Analyser vos textes en ligne' },
    ],
  },

  hint: {
    lang: 'fr',
    routeKey: 'hint',
    type: 'article',
    widgetMode: 'hints',
    focusKeyword: 'indice wordle',
    title: 'Indice Wordle du Jour — 5 Aides (#{{PUZZLE_NUM}})',
    description:
      'Besoin d’un indice Wordle pour le tirage français #{{PUZZLE_NUM}} ({{TODAY_DATE}}) ? Débloquez 5 pistes graduelles : thème, initiale et voyelles sans spoiler.',
    h1: 'Indice Wordle Français — Aide Progressive #{{PUZZLE_NUM}}',
    intro:
      'Dévoilez chaque indice Wordle étape par étape pour la grille du {{TODAY_DATE}} sans gâcher votre partie. Chaque clic n’ouvre qu’une piste supplémentaire.',
    breadcrumbCurrent: 'Indices',
    disclaimer: FR_DISCLAIMER,
    languageLabel: 'Langue',
    sections: [
      {
        heading: 'Cinq Paliers de Révélation Maîtrisée',
        html: `
          <p>Pour préserver votre série tout en respectant l’esprit du jeu, nos indices suivent une progression logique du plus général au plus précis pour le thème <strong>{{TODAY_CATEGORY}}</strong> :</p>
          <ol class="list-decimal pl-5 space-y-2 text-slate-700">
            <li><strong>Indice 1 :</strong> Définition large ou contexte d’usage courant.</li>
            <li><strong>Indice 2 :</strong> Famille sémantique ou nature grammaticale.</li>
            <li><strong>Indice 3 :</strong> Initiale exacte du mot de cinq lettres.</li>
            <li><strong>Indice 4 :</strong> Nombre de voyelles et présence éventuelle de doublons.</li>
            <li><strong>Indice 5 :</strong> Piste décisive avant le bouton optionnel de solution.</li>
          </ol>
        `,
      },
      {
        heading: 'Combiner Indices et Filtre Positionnel',
        html: `
          <p>Dès que chaque indice Wordle vous donne l’initiale au palier 3 et la répartition des voyelles au palier 4, reportez ces contraintes dans le <a href="/wordle/fr/solveur/" class="text-emerald-700 font-semibold underline">solveur Wordle français</a> afin d’identifier les deux ou trois mots réalistes restants avant votre dernier essai sur la <a href="/wordle/fr/aujourdhui/" class="text-emerald-700 font-semibold underline">grille du jour</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Le mot du jour s’affiche-t-il automatiquement sur cette page ?',
        answer:
          'Jamais. Seul le premier indice général est affiché d’entrée ; la solution reste verrouillée derrière un bouton explicite tout en bas.',
      },
      {
        question: 'Les indices tiennent-ils compte des lettres doubles ?',
        answer:
          'Oui, l’indice 4 précise systématiquement si une lettre revient deux fois dans le mot secret.',
      },
      {
        question: 'Puis-je retrouver les indices des jours précédents ?',
        answer:
          'Les réponses et définitions passées sont archivées sur la page Archives Wordle Français avec masquage individuel par ligne.',
      },
    ],
    relatedLinks: [
      { label: 'Jouer la grille du jour', href: '/wordle/fr/aujourdhui/', note: 'Retourner au plateau #{{PUZZLE_NUM}}' },
      { label: 'Voir la réponse du jour', href: '/wordle/fr/reponse/', note: 'Solution masquée + explication' },
      { label: 'Solveur Wordle FR', href: '/wordle/fr/solveur/', note: 'Filtrer par lettres vertes et jaunes' },
      { label: 'Archives françaises', href: '/wordle/fr/archives/', note: 'Historique des anciens mots' },
      { label: 'Wordle Hint (EN)', href: '/wordle/hint/', note: 'Indices du jour en anglais' },
    ],
  },

  answer: {
    lang: 'fr',
    routeKey: 'answer',
    type: 'article',
    widgetMode: 'answer',
    focusKeyword: 'réponse wordle',
    title: 'Réponse Wordle Français Aujourd’hui — #{{PUZZLE_NUM}}',
    description:
      'Consultez la réponse Wordle du {{TODAY_DATE}} (#{{PUZZLE_NUM}}) sous bouton anti-spoiler, avec définition complète en français, exemple et difficulté.',
    h1: 'Réponse Wordle Français du {{TODAY_DATE}} — Édition #{{PUZZLE_NUM}}',
    intro:
      'Vérifiez la réponse Wordle exacte de la grille #{{PUZZLE_NUM}} ({{TODAY_DATE}}). Le mot de 5 lettres reste masqué jusqu’au clic afin d’éviter toute lecture involontaire.',
    breadcrumbCurrent: 'Réponse',
    disclaimer: FR_DISCLAIMER,
    languageLabel: 'Langue',
    sections: [
      {
        heading: 'Méthodologie de Notre Indice de Difficulté',
        html: `
          <p>Chaque énigme française reçoit une note de difficulté objective entre 1,0 et 5,0 calculée par notre moteur : présence de lettres répétées (+1,0), faible densité de voyelles (+0,8) et lettres rares en français comme <code>K</code>, <code>W</code>, <code>X</code>, <code>Y</code> ou <code>Z</code> (+0,5 par lettre).</p>
          <p>Pour ce tirage du <strong>{{TODAY_DATE}}</strong> (domaine : <strong>{{TODAY_CATEGORY}}</strong>), l’évaluation globale ressort à <strong>{{TODAY_DIFFICULTY}}</strong>. Si vous préférez d’abord un indice sans voir la solution brute, ouvrez la page <a href="/wordle/fr/indice/" class="text-emerald-700 font-semibold underline">Indices du jour</a>.</p>
        `,
      },
      {
        heading: 'Progresser Grâce aux Anciennes Grilles',
        html: `
          <p>Analyser pourquoi un mot vous a échappé améliore nettement votre moyenne en 4 coups. Consultez l’historique récent dans les <a href="/wordle/fr/archives/" class="text-emerald-700 font-semibold underline">archives françaises</a> ou exercez-vous immédiatement sur une série illimitée depuis l’<a href="/wordle/fr/" class="text-emerald-700 font-semibold underline">accueil Wordle</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Pourquoi masquer le mot dans une carte cliquable ?',
        answer:
          'De nombreux joueurs viennent vérifier la difficulté ou relire les indices avant d’abandonner leur dernière ligne ; le masquage évite tout spoiler accidentel.',
      },
      {
        question: 'Les mots de la réponse incluent-ils des noms propres ?',
        answer:
          'Non, nos sélections quotidiennes privilégient uniquement des noms communs, adjectifs ou verbes usuels de cinq lettres du vocabulaire français.',
      },
      {
        question: 'Où trouver la réponse anglaise du jour ?',
        answer:
          'Utilisez le sélecteur EN en haut de page ou rendez-vous directement sur Wordle Answer Today.',
      },
    ],
    relatedLinks: [
      { label: '5 Indices progressifs', href: '/wordle/fr/indice/', note: 'Obtenir un indice ciblé avant révélation' },
      { label: 'Archives des réponses', href: '/wordle/fr/archives/', note: 'Consulter les tirages passés' },
      { label: 'Jouer en Illimité', href: '/wordle/fr/', note: 'Enchaîner de nouvelles parties FR' },
      { label: 'Solveur 5 lettres', href: '/wordle/fr/solveur/', note: 'Explorer les combinaisons possibles' },
      { label: 'Wordle Answer (EN)', href: '/wordle/answer/', note: 'Solution quotidienne en anglais' },
    ],
  },

  solver: {
    lang: 'fr',
    routeKey: 'solver',
    type: 'website',
    widgetMode: 'solver',
    focusKeyword: 'solveur wordle',
    title: 'Solveur Wordle Français — Mots de 5 Lettres',
    description:
      'Solveur Wordle gratuit en français. Saisissez vos lettres vertes, jaunes avec positions exclues et lettres grises pour trouver le mot exact parmi notre lexique.',
    h1: 'Solveur Wordle Français — Chercheur Intelligent de Mots 5 Lettres',
    intro:
      'Notre solveur Wordle filtre instantanément les mots français de cinq lettres compatibles avec vos indices verts, jaunes et gris, classés par fréquence d’information.',
    breadcrumbCurrent: 'Solveur',
    disclaimer: FR_DISCLAIMER,
    languageLabel: 'Langue',
    sections: [
      {
        heading: 'Exploiter les Exclusions de Colonnes Jaunes',
        html: `
          <p>En français, des lettres comme <code>E</code> ou <code>R</code> changent totalement la liste des candidats selon la colonne où elles sont refusées. Sur notre solveur, cliquez sur les numéros <code>1 à 5</code> sous chaque lettre jaune pour écarter toutes les solutions plaçant cette lettre au mauvais endroit.</p>
          <p>Lorsqu’il reste au moins cinq candidats proches (comme <code>PARIE</code>, <code>TARIE</code>, <code>MARIE</code>, <code>VARIE</code>), le panneau de droite calcule automatiquement les meilleurs <strong>mots sondes</strong> pour trancher en un seul coup au lieu de tenter votre chance.</p>
        `,
      },
      {
        heading: 'Dictionnaire Multilingue Intégré',
        html: `
          <p>Le solveur charge le lexique français complet côté navigateur sans aucune requête lente. Vous jouez aussi sur les grilles espagnoles ou anglaises ? Changez simplement la langue du dictionnaire dans le menu supérieur ou basculez vers le <a href="/wordle/solver/" class="text-emerald-700 font-semibold underline">Wordle Solver anglais</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Comment gérer les mots français avec É ou Ç dans le solveur ?',
        answer:
          'Saisissez simplement les lettres sans accent (E, A, C) : le dictionnaire normalisé les associe automatiquement à leur forme de jeu sur 5 cases.',
      },
      {
        question: 'À quoi sert la section Mots Sondes Recommandés ?',
        answer:
          'Elle met en avant des mots contenant un maximum de lettres non encore testées parmi vos candidats restants afin d’éviter les impasses sur les rimes.',
      },
      {
        question: 'Le solveur fonctionne-t-il aussi sur mobile ?',
        answer:
          'Oui, toutes les cases vertes, touches d’exclusion et listes de suggestions sont conçues pour un usage tactile fluide.',
      },
    ],
    relatedLinks: [
      { label: 'Jouer à Wordle FR', href: '/wordle/fr/', note: 'Tester vos pistes sur la grille' },
      { label: 'Indices du jour', href: '/wordle/fr/indice/', note: 'Comparer avec les indices quotidiens' },
      { label: 'Règles Wordle FR', href: '/wordle/fr/comment-jouer/', note: 'Comprendre la priorité des lettres vertes' },
      { label: 'Wordle Solver (EN)', href: '/wordle/solver/', note: 'Version anglaise du solveur' },
      { label: 'Solucionador (ES)', href: '/wordle/es/solucionador/', note: 'Solveur espagnol de 5 lettres' },
    ],
  },

  archive: {
    lang: 'fr',
    routeKey: 'archive',
    type: 'website',
    widgetMode: 'archive',
    focusKeyword: 'archives wordle',
    title: 'Archives Wordle Français — Historique 5 Lettres',
    description:
      'Parcourez les archives Wordle en français par date, numéro de grille, thème ou difficulté. Chaque mot passé reste masqué tant que vous ne cliquez pas.',
    h1: 'Archives Wordle Français — Historique Complet des Mots Passés',
    intro:
      'Retrouvez dans nos archives Wordle l’ensemble des défis français terminés jusqu’au {{YESTERDAY_DATE}}, triés par date et niveau de difficulté, sans grilles futures.',
    breadcrumbCurrent: 'Archives',
    disclaimer: FR_DISCLAIMER,
    languageLabel: 'Langue',
    sections: [
      {
        heading: 'Explorer le Vocabulaire Français de 5 Lettres',
        html: `
          <p>Consulter les archives Wordle permet d’observer la variété des champs lexicaux retenus (nature, cuisine, musique, verbes du premier groupe) et d’anticiper les structures à consonnes répétées qui font grimper le score de difficulté.</p>
          <p>Cliquez sur <strong>Afficher</strong> sur la ligne souhaitée pour dévoiler le mot et sa définition. Pour rejouer un tirage libre tout de suite, lancez l’<a href="/wordle/fr/" class="text-emerald-700 font-semibold underline">interface de jeu principale</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Puis-je voir la réponse de demain dans les archives ?',
        answer:
          'Non. Le serveur et la génération statique bloquent strictement toute date supérieure à la journée UTC en cours.',
      },
      {
        question: 'Comment filtrer uniquement les mots difficiles ?',
        answer:
          'Utilisez le sélecteur de difficulté au-dessus du tableau pour isoler les grilles notées Difficile ou Expert.',
      },
      {
        question: 'Les définitions sont-elles rédigées en français ?',
        answer:
          'Oui, chaque mot archivé comporte une définition claire et un exemple rédigés directement en français.',
      },
    ],
    relatedLinks: [
      { label: 'Mot du jour FR', href: '/wordle/fr/aujourdhui/', note: 'Grille actuelle #{{PUZZLE_NUM}}' },
      { label: 'Réponse d’aujourd’hui', href: '/wordle/fr/reponse/', note: 'Définition de la grille du jour' },
      { label: 'Solveur Wordle FR', href: '/wordle/fr/solveur/', note: 'Rechercher parmi les mots français' },
      { label: 'Wordle Archive (EN)', href: '/wordle/archive/', note: 'Archives anglaises complètes' },
      { label: 'Compteur de caractères', href: '/character-counter/', note: 'Outil texte ZixTool gratuit' },
    ],
  },

  howToPlay: {
    lang: 'fr',
    routeKey: 'howToPlay',
    type: 'article',
    widgetMode: 'guide-play',
    focusKeyword: 'comment jouer à wordle',
    title: 'Comment Jouer à Wordle — Règles & Astuces FR',
    description:
      'Apprenez comment jouer à Wordle en français : signification des couleurs verte, jaune et grise, règle des lettres doubles et prise en main du clavier AZERTY.',
    h1: 'Comment Jouer à Wordle Français — Guide Complet des Règles',
    intro:
      'Découvrez comment jouer à Wordle en moins de deux minutes : signification des couleurs, lettres répétées, clavier AZERTY et mode Difficile expliqués avec des exemples.',
    breadcrumbCurrent: 'Règles',
    disclaimer: FR_DISCLAIMER,
    languageLabel: 'Langue',
    showDiagram: true,
    diagramCaption:
      'Schéma d’évaluation d’une ligne : priorité aux correspondances exactes puis attribution des lettres présentes.',
    sections: [
      {
        heading: 'Déroulement d’une Manche en 3 Étapes',
        html: `
          <ol class="list-decimal pl-5 space-y-2 text-slate-700">
            <li><strong>Saisissez un mot valide de 5 lettres :</strong> Tapez au clavier physique ou sur l’écran puis validez avec Entrée.</li>
            <li><strong>Analysez le code couleur :</strong> Vert signifie bonne lettre au bon endroit ; jaune indique une lettre présente ailleurs ; gris élimine la lettre du reste du mot.</li>
            <li><strong>Affinez en 6 coups :</strong> Réutilisez vos lettres placées tout en testant de nouvelles consonnes sur les lignes suivantes.</li>
          </ol>
        `,
      },
      {
        heading: 'Piège Classique : La Règle des Lettres Répétées',
        html: `
          <p>Prenons un exemple clair : si le mot secret est <code>BRUME</code> (un seul <code>E</code>) et que vous proposez <code>ETUDE</code>, le deuxième <code>E</code> (en position 5) passe au <strong>vert</strong> tandis que le premier <code>E</code> reste <strong>gris</strong>—jamais jaune—car l’unique exemplaire présent dans <code>BRUME</code> est déjà verrouillé.</p>
          <p>À l’inverse, si le mot secret contient deux fois la lettre proposée (comme <code>PASSE</code> avec <code>S</code>), deux occurrences peuvent devenir vertes ou jaunes simultanément.</p>
        `,
      },
    ],
    faqs: [
      {
        question: 'Le mode Difficile est-il obligatoire sur ZixTool ?',
        answer:
          'Non, il s’active ou se désactive librement via l’icône Paramètres si vous souhaitez vous imposer la réutilisation stricte de chaque indice trouvé.',
      },
      {
        question: 'Un mot refusé consomme-t-il un essai ?',
        answer:
          'Jamais. La ligne vibre brièvement pour signaler un mot absent du lexique et vous pouvez effacer ou modifier votre proposition sans pénalité.',
      },
      {
        question: 'Quels sont les meilleurs premiers mots français ?',
        answer:
          'Privilégiez 5 lettres différentes riches en voyelles fréquentes comme TARIE, SAUTE, AIMER ou ORAGE.',
      },
    ],
    relatedLinks: [
      { label: 'Jouer maintenant FR', href: '/wordle/fr/', note: 'Démarrer votre partie sur la grille' },
      { label: 'Solveur 5 lettres', href: '/wordle/fr/solveur/', note: 'Tester vos combinaisons d’indices' },
      { label: 'Indices du jour', href: '/wordle/fr/indice/', note: 'Aide progressive sur l’énigme actuelle' },
      { label: 'How to Play (EN)', href: '/wordle/how-to-play/', note: 'Guide des règles en anglais' },
      { label: 'Cómo jugar (ES)', href: '/wordle/es/como-jugar/', note: 'Reglas de Wordle en español' },
    ],
  },
};
