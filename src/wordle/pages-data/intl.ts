import type { RouteKey, WordleLang } from '../types';
import type { WordlePageDefinition } from './types';

export const INTL_WORDLE_PAGES: Partial<Record<Extract<WordleLang, 'de' | 'pt' | 'it' | 'nl'>, Partial<Record<RouteKey, WordlePageDefinition>>>> = {
  de: {
    home: {
      lang: 'de',
      routeKey: 'home',
      type: 'website',
      widgetMode: 'game-home',
      focusKeyword: 'wordle deutsch',
      title: 'Wordle Deutsch Kostenlos — 5-Buchstaben-Wortspiel',
      description:
        'Spiele Wordle Deutsch kostenlos bei ZixTool. Tägliches 5-Buchstaben-Rätsel ab 00:00 UTC, unbegrenzter Übungsmodus, Hinweise und lokale Statistik.',
      h1: 'Wordle Deutsch — Kostenloses Tägliches Worträtsel Online',
      intro:
        'Errate in unserem Wordle Deutsch das Fünf-Buchstaben-Wort in sechs Versuchen oder wechsle direkt in den Endlos-Modus. Umlaute (Ä, Ö, Ü) werden auf der Eingabetastatur sauber unterstützt.',
      breadcrumbCurrent: 'Wordle Deutsch',
      disclaimer:
        'Unabhängiges Worträtsel-Projekt von ZixTool mit eigenem deutschem Wortschatz und transparenter Schwierigkeitsbewertung. Keine Verbindung zur New York Times.',
      languageLabel: 'Sprache',
      showDiagram: true,
      diagramCaption:
        'Farblogik im deutschen Wordle: Grün trifft Position, Gelb signalisiert eine andere Stelle, Grau schließt den Buchstaben aus.',
      sections: [
        {
          heading: 'Deutsches Tagesrätsel #{{PUZZLE_NUM}} ({{TODAY_DATE}}) & Endlos-Modus',
          html: `
            <p>Unsere Ausgabe von <strong>Wordle Deutsch</strong> startet jeden Tag pünktlich um <strong>00:00 UTC</strong> (01:00 Uhr MEZ / 02:00 Uhr MESZ) mit einem deterministisch gewählten Fünf-Buchstaben-Wort aus dem Bereich <strong>{{TODAY_CATEGORY}}</strong> (Schwierigkeit: <strong>{{TODAY_DIFFICULTY}}</strong>). Deine Rateversuche werden rundenweise geprüft, sodass künftige Lösungen nie vorab im Browser-Code erscheinen.</p>
            <p>Wer mehrere Runden am Stück trainieren möchte, schaltet oben über der Matrix auf den <strong>Endlos-Modus</strong> um oder nutzt bei kniffligen Endungen unseren kostenlosen <a href="/wordle/solver/" class="text-emerald-700 font-semibold underline">Mehrsprachen-Wordle-Solver</a> (mit wählbarem Deutsch-Wörterbuch).</p>
          `,
        },
        {
          heading: 'Die besten Starter-Wörter auf Deutsch',
          html: `
            <p>Im Deutschen dominieren die Buchstaben <code>E</code>, <code>N</code>, <code>I</code>, <code>S</code>, <code>R</code>, <code>A</code> und <code>T</code>. Starke Eröffnungswörter ohne Doppelbuchstaben sind <code>STEIN</code>, <code>RAUTE</code>, <code>SALON</code> oder <code>ADLER</code>. Achte außerdem darauf, dass Umlaute beim Tippen automatisch normalisiert werden (<code>Ä→A</code>, <code>Ö→O</code>, <code>Ü→U</code>), damit fünf saubere Kacheln auf jeder Tastatur funktionieren.</p>
          `,
        },
      ],
      faqs: [
        {
          question: 'Wie werden Umlaute wie Ä, Ö, Ü im deutschen Wordle eingegeben?',
          answer:
            'Umlaute auf deiner physischen Tastatur werden automatisch auf ihren Grundbuchstaben (A, O, U) normalisiert, damit jedes Wort exakt fünf Felder belegt.',
        },
        {
          question: 'Kann ich mehrere deutsche Wordle-Runden hintereinander spielen?',
          answer:
            'Ja. Wähle oberhalb des Spielfelds den Endlos-Modus, um beliebig viele zufällige 5-Buchstaben-Wörter zu lösen.',
        },
        {
          question: 'Gibt es auch einen Solver für deutsche 5-Buchstaben-Wörter?',
          answer:
            'Ja, im ZixTool Wordle Solver kannst du direkt oben das deutsche Wörterbuch (DE) auswählen und bekannte Buchstaben filtern.',
        },
      ],
      relatedLinks: [
        { label: 'Wordle English', href: '/wordle/', note: 'Spiele die englische Tagesaufgabe' },
        { label: 'Wordle Français', href: '/wordle/fr/', note: 'Französische Ausgabe spielen' },
        { label: 'Wordle Español', href: '/wordle/es/', note: 'Spanische Version entdecken' },
        { label: 'Mehrsprachiger Solver', href: '/wordle/solver/', note: 'Wörterbuch Deutsch (DE) im Filter wählen' },
        { label: 'Alle ZixTool Werkzeuge', href: '/tools/', note: 'Über 50 schnelle Browser-Tools' },
      ],
    },
  },

  pt: {
    home: {
      lang: 'pt',
      routeKey: 'home',
      type: 'website',
      widgetMode: 'game-home',
      focusKeyword: 'wordle português',
      title: 'Wordle Português Grátis — Jogo de 5 Letras Online',
      description:
        'Jogue Wordle português grátis no ZixTool. Desafio diário sincronizado em UTC, modo ilimitado, dicas e teclado acessível com acentos normalizados.',
      h1: 'Wordle Português — Jogo Diário de Palavras de 5 Letras',
      intro:
        'Descubra a palavra do Wordle português em até seis tentativas. Jogue o desafio diário #{{PUZZLE_NUM}} ou ative o modo Ilimitado para treinar sem parar.',
      breadcrumbCurrent: 'Wordle Português',
      disclaimer:
        'Projeto independente da ZixTool com vocabulário em português, código original e pontuação algorítmica de dificuldade. Sem vínculo com o New York Times.',
      languageLabel: 'Idioma',
      showDiagram: true,
      diagramCaption:
        'Regras visuais das cores: verde confirma posição exata, amarelo indica presença noutra casa e cinza descarta a letra.',
      sections: [
        {
          heading: 'Como Funciona o Desafio Diário em Português',
          html: `
            <p>No <strong>Wordle português</strong>, todos os dias às <strong>00:00 UTC</strong> uma nova palavra portuguesa de cinco letras (hoje na categoria <strong>{{TODAY_CATEGORY}}</strong>, dificuldade <strong>{{TODAY_DIFFICULTY}}</strong>) entra em jogo na edição <strong>#{{PUZZLE_NUM}} ({{TODAY_DATE}})</strong>. O sistema avalia primeiro todas as letras verdes exatas e só depois atribui os blocos amarelos para não gerar ambiguidade em letras repetidas.</p>
            <p>Quer continuar jogando depois de resolver a palavra do dia? Alterne para o modo <strong>Ilimitado</strong> acima do tabuleiro ou filtre combinações difíceis no <a href="/wordle/solver/" class="text-emerald-700 font-semibold underline">Solucionador Multilíngue</a> selecionando o dicionário <code>Português (PT)</code>.</p>
          `,
        },
        {
          heading: 'Melhores Palavras Iniciais em Português',
          html: `
            <p>A língua portuguesa privilegia vogais abertas e terminações em <code>-A</code>, <code>-O</code>, <code>-E</code>, <code>-AR</code> e <code>-ER</code>. Aberturas sem letras repetidas como <code>TERMO</code>, <code>PEDRA</code>, <code>SALTO</code>, <code>AUDIO</code> ou <code>CHUVA</code> oferecem cobertura imediata nas duas primeiras linhas. Acentos e cedilha digitados no teclado físico (<code>Á</code>, <code>Ã</code>, <code>É</code>, <code>Ç</code>) são normalizados automaticamente para a matriz padrão.</p>
          `,
        },
      ],
      faqs: [
        {
          question: 'Como o tabuleiro lida com acentos e Ç em português?',
          answer:
            'Qualquer letra com acento ou cedilha (Á, Â, Ã, É, Ê, Í, Ó, Ô, Õ, Ú, Ç) é convertida automaticamente para a letra base correspondente no teclado.',
        },
        {
          question: 'Posso jogar o modo ilimitado sem criar conta?',
          answer:
            'Sim. Toda a estatística de vitórias e sequência máxima fica salva localmente no seu navegador sem necessidade de cadastro.',
        },
        {
          question: 'Existe solucionador compatível com palavras em português?',
          answer:
            'Sim, basta abrir o Solver do ZixTool e escolher Português (PT) no seletor de dicionário.',
        },
      ],
      relatedLinks: [
        { label: 'Wordle English', href: '/wordle/', note: 'Jogue também a edição diária em inglês' },
        { label: 'Wordle Español', href: '/wordle/es/', note: 'Experimente o desafio em espanhol' },
        { label: 'Wordle Français', href: '/wordle/fr/', note: 'Versão francesa com teclado AZERTY' },
        { label: 'Solver com Dicionário PT', href: '/wordle/solver/', note: 'Selecione PT no filtro de 5 letras' },
        { label: 'Contador de Palavras', href: '/word-counter/', note: 'Analise letras e textos grátis' },
      ],
    },
  },

  it: {
    home: {
      lang: 'it',
      routeKey: 'home',
      type: 'website',
      widgetMode: 'game-home',
      focusKeyword: 'wordle italiano',
      title: 'Wordle Italiano Gratis — Gioco di 5 Lettere Online',
      description:
        'Gioca a Wordle italiano gratis su ZixTool. Sfida quotidiana delle 00:00 UTC, modalità illimitata, suggerimenti progressivi e statistiche salvate in locale.',
      h1: 'Wordle Italiano — Gioca Gratis alla Sfida Quotidiana da 5 Lettere',
      intro:
        'Indovina la parola del Wordle italiano di cinque lettere in massimo sei tentativi, oppure attiva la modalità Illimitata per allenarti senza attese.',
      breadcrumbCurrent: 'Wordle Italiano',
      disclaimer:
        'Progetto indipendente ZixTool basato su dizionario italiano normalizzato, codice originale e calcolo trasparente della difficoltà. Nessuna affiliazione con il New York Times.',
      languageLabel: 'Lingua',
      showDiagram: true,
      diagramCaption:
        'Schema dei colori: verde posizione esatta, giallo lettera presente altrove, grigio lettera assente.',
      sections: [
        {
          heading: 'Come Funziona l’Edizione Italiana #{{PUZZLE_NUM}}',
          html: `
            <p>Su <strong>Wordle italiano</strong>, ogni giorno alle <strong>00:00 UTC</strong> viene attivata una nuova parola italiana (oggi categoria <strong>{{TODAY_CATEGORY}}</strong>, difficoltà stimata <strong>{{TODAY_DIFFICULTY}}</strong>). Le parole italiane da cinque lettere terminano molto spesso per vocale (<code>-O</code>, <code>-A</code>, <code>-E</code>, <code>-I</code>), rendendo la quinta casella fondamentale fin dal primo tentativo.</p>
            <p>Se vuoi esercitarti oltre la partita giornaliera del <strong>{{TODAY_DATE}}</strong>, seleziona <strong>Illimitata</strong> sopra la griglia oppure filtra le lettere rimanenti nel <a href="/wordle/solver/" class="text-emerald-700 font-semibold underline">Risolutore Multilingue</a> scegliendo il dizionario <code>Italiano (IT)</code>.</p>
          `,
        },
        {
          heading: 'Migliori Parole di Apertura in Italiano',
          html: `
            <p>Aprire con parole prive di doppie come <code>PIANO</code>, <code>SALTO</code>, <code>CUORE</code> o <code>TRENO</code> permette di testare subito due vocali frequenti insieme alle consonanti più comuni in italiano (<code>S</code>, <code>R</code>, <code>T</code>, <code>N</code>, <code>L</code>). Fai particolare attenzione alle doppie consonanti interne (<code>LL</code>, <code>SS</code>, <code>TT</code>, <code>RR</code>), molto frequenti nei verbi e sostantivi italiani.</p>
          `,
        },
      ],
      faqs: [
        {
          question: 'Come vengono gestiti gli accenti italiani (è, à, ò) nel gioco?',
          answer:
            'Le vocali accentate digitate dalla tastiera vengono normalizzate automaticamente nella rispettiva lettera maiuscola senza accento per garantire la compatibilità della griglia.',
        },
        {
          question: 'Posso giocare più partite consecutive in italiano?',
          answer:
            'Sì, attiva la modalità Illimitata in alto per generare istantaneamente nuovi puzzle da 5 lettere dal lessico italiano.',
        },
        {
          question: 'Le statistiche restano salvate senza registrazione?',
          answer:
            'Esatto: percentuale di vittorie, serie attuale e distribuzione dei tentativi vengono memorizzate in locale sul tuo dispositivo.',
        },
      ],
      relatedLinks: [
        { label: 'Wordle English', href: '/wordle/', note: 'Sfida giornaliera originale in inglese' },
        { label: 'Wordle Français', href: '/wordle/fr/', note: 'Gioca nella versione francese' },
        { label: 'Wordle Español', href: '/wordle/es/', note: 'Gioca nella versione spagnola' },
        { label: 'Solver Italiano (IT)', href: '/wordle/solver/', note: 'Filtra parole italiane di 5 lettere' },
        { label: 'Tutti gli Strumenti', href: '/tools/', note: 'Utility gratuite nel browser' },
      ],
    },
  },

  nl: {
    home: {
      lang: 'nl',
      routeKey: 'home',
      type: 'website',
      widgetMode: 'game-home',
      focusKeyword: 'wordle nederlands',
      title: 'Wordle Nederlands Gratis — Dagelijks 5-Letter Woordspel',
      description:
        'Speel Wordle Nederlands gratis op ZixTool. Dagelijkse puzzel om 00:00 UTC, onbeperkt oefenen, contrastmodus en directe feedback in zes beurten.',
      h1: 'Wordle Nederlands — Gratis Dagelijks 5-Letter Woordspel',
      intro:
        'Raad het vijfletterwoord in Wordle Nederlands binnen zes pogingen. Speel puzzel #{{PUZZLE_NUM}} van {{TODAY_DATE}} of schakel over naar Onbeperkt voor directe oefenrondes.',
      breadcrumbCurrent: 'Wordle Nederlands',
      disclaimer:
        'Onafhankelijk woordspelproject van ZixTool met een eigen Nederlandse woordenlijst en algoritmische moeilijkheidsgraad. Geen banden met The New York Times.',
      languageLabel: 'Taal',
      showDiagram: true,
      diagramCaption:
        'Kleurregels bij Wordle Nederlands: groen staat op de juiste plaats, geel zit elders in het woord en grijs komt niet voor.',
      sections: [
        {
          heading: 'Nederlands Dagwoord #{{PUZZLE_NUM}} en Onbeperkt Spelen',
          html: `
            <p>Bij <strong>Wordle Nederlands</strong> verschijnt elke dag om <strong>00:00 UTC</strong> een nieuw vijfletterwoord in onze puzzelreeks (vandaag in categorie <strong>{{TODAY_CATEGORY}}</strong> met score <strong>{{TODAY_DIFFICULTY}}</strong>). Alle gissingen worden per beurt gecontroleerd met strikte twee-staps controle voor dubbele letters.</p>
            <p>In het Nederlands tellen combinaties als <code>IJ</code> op een standaard vijf-vakjesbord als twee losse letters (<code>I</code> + <code>J</code>) wanneer ze voorkomen, waardoor het belangrijk is om klinkerparen zoals <code>OE</code>, <code>AA</code>, <code>EE</code>, <code>UI</code> en <code>IE</code> snel in kaart te brengen.</p>
          `,
        },
        {
          heading: 'Sterke Nederlandse Startwoorden',
          html: `
            <p>Populaire openingen met vijf unieke letters zijn onder meer <code>STORM</code>, <code>BLOEM</code>, <code>WATER</code> en <code>KRANT</code>. Gebruik daarna eventueel onze <a href="/wordle/solver/" class="text-emerald-700 font-semibold underline">meertalige Wordle Solver</a> en kies daar <code>Nederlands (NL)</code> als woordenboek om overgebleven opties overzichtelijk te sorteren.</p>
          `,
        },
      ],
      faqs: [
        {
          question: 'Hoe werkt de Nederlandse IJ op een 5-letter bord?',
          answer:
            'In deze internationale vijf-vakjesindeling wordt elke letter afzonderlijk ingevoerd, dus IJ neemt twee vakjes in (I en J) als de spelling daar vijf letters mee vormt.',
        },
        {
          question: 'Kan ik onbeperkt Nederlandse rondes spelen?',
          answer:
            'Ja. Klik bovenaan op Onbeperkt om direct na afloop een nieuw Nederlands vijfletterwoord te starten.',
        },
        {
          question: 'Worden mijn beurten ergens opgeslagen?',
          answer:
            'Alleen in de lokale opslag van je eigen browser voor jouw reeks en winpercentage; er is geen account nodig.',
        },
      ],
      relatedLinks: [
        { label: 'Wordle English', href: '/wordle/', note: 'Speel het Engelse dagwoord' },
        { label: 'Wordle Deutsch', href: '/wordle/de/', note: 'Probeer de Duitse versie' },
        { label: 'Wordle Français', href: '/wordle/fr/', note: 'Speel in het Frans' },
        { label: 'Wordle Solver (NL)', href: '/wordle/solver/', note: 'Selecteer Nederlands woordenboek in de solver' },
        { label: 'Woordenteller Tool', href: '/word-counter/', note: 'Tel woorden en tekens gratis online' },
      ],
    },
  },
};
