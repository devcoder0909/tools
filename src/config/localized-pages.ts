import { toolAlternates, type AlternateEntry } from './i18n-alternates';

export interface LocalizedPageConfig {
  lang: 'de' | 'es' | 'fr' | 'pl' | 'it';
  slug: string;
  baseToolSlug: 'tip-calculator' | 'heic-to-jpg' | 'percentage-calculator' | 'age-calculator';
  title: string;
  description: string;
  h1: string;
  badge: string;
  focusKeyword: string;
  contentHtml: string;
  alternates: AlternateEntry[];
}

export const localizedPages: LocalizedPageConfig[] = [
  // 1. German Tip Calculator
  {
    lang: 'de',
    slug: 'trinkgeld-rechner',
    baseToolSlug: 'tip-calculator',
    title: 'Trinkgeld Rechner – Trinkgeld berechnen & Rechnung teilen',
    description: 'Kostenloser Trinkgeld Rechner für Restaurant und Bar. Berechnen Sie Trinkgeld in Deutschland und Österreich und teilen Sie die Rechnung auf den Cent.',
    h1: 'Trinkgeld Rechner & Rechnungs-Teiler',
    badge: 'Rechner',
    focusKeyword: 'trinkgeld rechner',
    alternates: toolAlternates['tip-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Trinkgeld schnell und einfach berechnen mit dem Trinkgeld Rechner</h2>
        <p>Mit unserem kostenlosen <strong>Trinkgeld Rechner</strong> ermitteln Sie im Handumdrehen den angemessenen Trinkgeldbetrag für Bewirtungen im Restaurant, Café oder an der Bar. In Deutschland, Österreich und der Schweiz ist das Bedienungsgeld gesetzlich bereits in den Endpreisen der Speisekarte inkludiert. Dennoch gilt ein freiwilliges Trinkgeld als geschätztes Zeichen der Anerkennung für freundlichen und kompetenten Service.</p>
        
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Trinkgeld-Knigge für Deutschland, Österreich und die Schweiz (DACH)</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>5% bis 10% (Standard im Restaurant):</strong> Üblich bei gutem bis aufmerksamem Service in herkömmlichen Gaststätten und Restaurants. Bei kleineren Rechnungsbeträgen rundet man üblicherweise auf den nächsten vollen Euro-Betrag auf.</li>
          <li><strong>10% bis 15% (Hervorragender Service):</strong> Angemessen bei exzellentem Essen, schneller Bedienung und besonderer Zuvorkommenheit in gehobenen gastronomischen Betrieben.</li>
          <li><strong>Cafés und Kneipen:</strong> Bei Beträgen unter 10 Euro wird meist auf den nächsten vollen Euro aufgerundet (z.B. von 3,60 € auf 4,00 €).</li>
          <li><strong>Kartenzahlung:</strong> Nennen Sie der Bedienung den Gesamtbetrag inklusive Trinkgeld vor dem Einstecken oder Vorhalten der EC- oder Kreditkarte.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Rechnung fair aufteilen – auf den Cent genau</h2>
        <p>Häufig speisen Gruppen von Freunden oder Arbeitskollegen gemeinsam und möchten die Gesamtrechnung gleichmäßig unter allen Teilnehmern aufteilen. Unser Trinkgeld Rechner berechnet nicht nur das Trinkgeld, sondern teilt auch die Gesamtsumme präzise auf die gewählte Personenanzahl auf. Wenn Beträge nicht glatt durch Cent teilbar sind, zeigt das Tool an, wer einen Cent mehr übernimmt, damit die Rechnung exakt beglichen wird.</p>
        <p>Probieren Sie auch unsere weiteren Werkzeuge: <a href="/tip-calculator/" class="text-emerald-700 underline font-medium">Tip Calculator</a>, <a href="/canadian-tip-calculator/" class="text-emerald-700 underline font-medium">Canadian Tip Calculator</a> und den <a href="/percentage-calculator/" class="text-emerald-700 underline font-medium">Percentage Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Internationale Versionen dieses Rechners</h2>
        <p>Dieser Trinkgeldrechner steht in weiteren europäischen Sprachen zur Verfügung:</p>
        <ul class="list-disc pl-6 space-y-1">
          <li>Spanisch: <a href="/es/calculadora-de-propinas/" class="text-emerald-700 underline">Calculadora de Propinas</a></li>
          <li>Französisch: <a href="/fr/calculateur-de-pourboire/" class="text-emerald-700 underline">Calculateur de Pourboire</a></li>
          <li>Polnisch: <a href="/pl/kalkulator-napiwkow/" class="text-emerald-700 underline">Kalkulator Napiwków</a></li>
          <li>Italienisch: <a href="/it/calcolo-mance/" class="text-emerald-700 underline">Calcolo Mance</a></li>
          <li>Hauptübersicht: <a href="/calculators/" class="text-emerald-700 underline">Online Calculators</a></li>
        </ul>
      </section>
    `,
  },

  // 2. Spanish Tip Calculator
  {
    lang: 'es',
    slug: 'calculadora-de-propinas',
    baseToolSlug: 'tip-calculator',
    title: 'Calculadora de Propinas – Dividir la Cuenta del Restaurante',
    description: 'Calculadora de propinas online gratis. Calcule el porcentaje de propina en restaurantes y divida el total de la cuenta entre varios comensales al céntimo.',
    h1: 'Calculadora de Propinas para Restaurantes',
    badge: 'Calculadora',
    focusKeyword: 'calculadora de propinas',
    alternates: toolAlternates['tip-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Calcular la propina y dividir la cuenta con la calculadora de propinas</h2>
        <p>Nuestra <strong>calculadora de propinas</strong> gratuita le ayuda a determinar con rapidez y precisión el importe adecuado de propina en cualquier restaurante, cafetería o bar. En España y en la mayoría de los países hispanohablantes, el servicio está incluido por ley en los precios de la carta; sin embargo, dejar propina es una costumbre extendida para premiar la amabilidad, la rapidez y la dedicación del camarero.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Costumbres y porcentajes de propina en España y América Latina</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>España:</strong> La propina no es de carácter obligatorio. En comidas informales o menús del día es habitual dejar el cambio sobrante (monedas) o redondear el total. En cenas a la carta con atención destacada, se suele gratificar con entre un 5% y un 10% del total.</li>
          <li><strong>México y Latinoamérica:</strong> En México la propina esperada suele situarse entre el 10% y el 15%, subiendo hasta un 18% o 20% en restaurantes de alta cocina.</li>
          <li><strong>Estados Unidos y Canadá:</strong> En viajes a Norteamérica, la costumbre exige dejar entre el 15% y el 20% antes de impuestos.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Dividir la cuenta al céntimo exacto entre varios amigos</h2>
        <p>Al compartir mesa en grupo, surge a menudo la duda de cuánto debe aportar exactamente cada persona. Introduzca el importe del subtotal, escoja el porcentaje deseado (por ejemplo 10% o 15%) y defina el número de invitados. Nuestra herramienta distribuye los céntimos de manera justa y equitativa para evitar cualquier redondeo injusto.</p>
        <p>Consulte también nuestras utilidades internacionales: <a href="/tip-calculator/" class="text-emerald-700 underline font-medium">Tip Calculator</a>, <a href="/restaurant-tip-calculator/" class="text-emerald-700 underline font-medium">Restaurant Tip Calculator</a> y <a href="/percentage-calculator/" class="text-emerald-700 underline font-medium">Percentage Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Otras versiones en idiomas europeos</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Alemán: <a href="/de/trinkgeld-rechner/" class="text-emerald-700 underline">Trinkgeld Rechner</a></li>
          <li>Francés: <a href="/fr/calculateur-de-pourboire/" class="text-emerald-700 underline">Calculateur de Pourboire</a></li>
          <li>Polaco: <a href="/pl/kalkulator-napiwkow/" class="text-emerald-700 underline">Kalkulator Napiwków</a></li>
          <li>Italiano: <a href="/it/calcolo-mance/" class="text-emerald-700 underline">Calcolo Mance</a></li>
          <li>Catálogo de herramientas: <a href="/tools/" class="text-emerald-700 underline">All Tools & Converters</a></li>
        </ul>
      </section>
    `,
  },

  // 3. French Tip Calculator
  {
    lang: 'fr',
    slug: 'calculateur-de-pourboire',
    baseToolSlug: 'tip-calculator',
    title: "Calculateur de Pourboire – Partager l'Addition en Ligne",
    description: "Calculateur de pourboire gratuit pour restaurant et bar. Calculez le montant du pourboire et divisez l'addition équitablement par personne au centime près.",
    h1: "Calculateur de Pourboire et Partage d'Addition",
    badge: 'Calculateur',
    focusKeyword: 'calculateur de pourboire',
    alternates: toolAlternates['tip-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Calculer le pourboire au restaurant avec notre calculateur de pourboire</h2>
        <p>Grâce à notre <strong>calculateur de pourboire</strong> en ligne, simplifiez l'évaluation du pourboire et le partage de la note entre convives. En France, la législation impose que les prix affichés au menu comprennent déjà le service (mention « service compris » à hauteur de 15%). Laisser un pourboire supplémentaire reste toutefois un geste chaleureux très apprécié lorsque le repas et l'accueil ont été particulièrement réussis.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Règles et coutumes du pourboire en France, Belgique et Suisse</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Cafés et Brasseries :</strong> L'usage le plus répandu consiste à arrondir l'addition à l'euro supérieur ou à laisser entre 1 € et 2 € sur la table.</li>
          <li><strong>Restaurants gastronomiques :</strong> Si l'expérience culinaire et les conseils du sommelier sont remarquables, il est de bon ton d'ajouter 5% à 10% du montant total de l'addition.</li>
          <li><strong>Paiement par carte bancaire :</strong> De plus en plus de terminaux de paiement modernes proposent une option d'arrondi ou de pourboire directement sur l'écran avant de composer le code PIN.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Partager équitablement l'addition au centime près</h2>
        <p>Finies les prises de tête en fin de dîner pour savoir qui doit combien. Indiquez simplement le total de la commande, le pourcentage ou le montant libre de pourboire, puis le nombre de participants. Le calculateur fournit immédiatement la part exacte due par chaque invité, avec une gestion précise des centimes indivisibles.</p>
        <p>Découvrez également nos solutions associées : <a href="/tip-calculator/" class="text-emerald-700 underline font-medium">Tip Calculator</a>, <a href="/canadian-tip-calculator/" class="text-emerald-700 underline font-medium">Canadian Tip Calculator</a> et <a href="/percentage-calculator/" class="text-emerald-700 underline font-medium">Percentage Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Versions disponibles dans d'autres langues européennes</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Allemand : <a href="/de/trinkgeld-rechner/" class="text-emerald-700 underline">Trinkgeld Rechner</a></li>
          <li>Espagnol : <a href="/es/calculadora-de-propinas/" class="text-emerald-700 underline">Calculadora de Propinas</a></li>
          <li>Polonais : <a href="/pl/kalkulator-napiwkow/" class="text-emerald-700 underline">Kalkulator Napiwków</a></li>
          <li>Italien : <a href="/it/calcolo-mance/" class="text-emerald-700 underline">Calcolo Mance</a></li>
          <li>Index global des outils : <a href="/calculators/" class="text-emerald-700 underline">Online Calculators</a></li>
        </ul>
      </section>
    `,
  },

  // 4. Polish Tip Calculator
  {
    lang: 'pl',
    slug: 'kalkulator-napiwkow',
    baseToolSlug: 'tip-calculator',
    title: 'Kalkulator Napiwków – Oblicz Napiwek i Podziel Rachunek',
    description: 'Darmowy kalkulator napiwków w restauracji. Oblicz standardowy napiwek w Polsce i Europie oraz podziel rachunek sprawiedliwie na każdą osobę co do grosza.',
    h1: 'Kalkulator Napiwków i Dzielenia Rachunku',
    badge: 'Kalkulator',
    focusKeyword: 'kalkulator napiwków',
    alternates: toolAlternates['tip-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Szybkie obliczanie napiwku przez internetowy kalkulator napiwków</h2>
        <p>Nasz <strong>kalkulator napiwków</strong> to wygodne narzędzie online pozwalające błyskawicznie obliczyć optymalną kwotę napiwku oraz podzielić wspólny rachunek w restauracji, kawiarni czy pizzerii. W Polsce dawanie napiwków nie jest prawnym obowiązkiem, lecz powszechnie przyjętym obyczajem będącym wyrazem uznania dla kelnera za profesjonalną obsługę i miłą atmosferę.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Zwyczaje i standardowe stawki napiwków w Polsce</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>10% (Złoty standard w restauracji):</strong> Najczęściej spotykana stawka w polskich lokalach gastronomicznych za satysfakcjonującą i sprawną obsługę.</li>
          <li><strong>15% do 20% (Wybitna obsługa):</strong> Stosowane w eleganckich lokalach typu fine dining przy doradztwie sommeliera lub wyjątkowo profesjonalnym podejściu do gości.</li>
          <li><strong>Opłata serwisowa (Serwis):</strong> W przypadku większych grup (powyżej 5–6 osób) restauracje nierzadko doliczają opłatę serwisową w wysokości 10% bezpośrednio do paragonu. Warto to sprawdzić przed dodaniem napiwku.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Sprawiedliwy podział rachunku co do grosza</h2>
        <p>Wspólne wyjście ze znajomymi nie musi kończyć się kłopotliwym liczeniem reszty. Wpisz sumę rachunku, wskaż procent napiwku i liczbę osób. Kalkulator w ułamku sekundy poda dokładną kwotę przypadającą na każdego uczestnika spotkania, gwarantując idealną zgodność grosz do grosza.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Jak zostawić napiwek przy płatności kartą lub BLIK-iem</h2>
        <p>W dobie transakcji bezgotówkowych w Polsce większość nowoczesnych terminali płatniczych umożliwia bezpośrednie wprowadzenie kwoty napiwku przed autoryzacją płatności kartą zbliżeniową lub kodem BLIK. Wystarczy poinformować kelnera o kwocie, którą chcesz dodać do rachunku, lub wpisać wyliczoną w naszym kalkulatorze wartość na ekranie terminala. Wciąż popularną i mile widzianą praktyką jest również uregulowanie rachunku za jedzenie kartą i pozostawienie drobnych monet w gotówce na stoliku.</p>
        <p>Wypróbuj także powiązane kalkulatory w języku angielskim: <a href="/tip-calculator/" class="text-emerald-700 underline font-medium">Tip Calculator</a>, <a href="/discount-calculator/" class="text-emerald-700 underline font-medium">Discount Calculator</a> oraz <a href="/percentage-calculator/" class="text-emerald-700 underline font-medium">Percentage Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Wersje w innych językach europejskich</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Niemiecki: <a href="/de/trinkgeld-rechner/" class="text-emerald-700 underline">Trinkgeld Rechner</a></li>
          <li>Hiszpański: <a href="/es/calculadora-de-propinas/" class="text-emerald-700 underline">Calculadora de Propinas</a></li>
          <li>Francuski: <a href="/fr/calculateur-de-pourboire/" class="text-emerald-700 underline">Calculateur de Pourboire</a></li>
          <li>Włoski: <a href="/it/calcolo-mance/" class="text-emerald-700 underline">Calcolo Mance</a></li>
          <li>Pełny katalog: <a href="/calculators/" class="text-emerald-700 underline">Online Calculators</a></li>
        </ul>
      </section>
    `,
  },

  // 5. Italian Tip Calculator
  {
    lang: 'it',
    slug: 'calcolo-mance',
    baseToolSlug: 'tip-calculator',
    title: 'Calcolo Mance Ristorante – Calcola Mancia e Dividi Conto',
    description: 'Calcolo mance per ristoranti e bar online gratis. Calcola la percentuale di mancia ideale e dividi il conto tra i commensali con precisione al centesimo.',
    h1: 'Calcolo Mance per Ristorante e Bar',
    badge: 'Calcolatore',
    focusKeyword: 'calcolo mance',
    alternates: toolAlternates['tip-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Gestire il calcolo mance al ristorante con il nostro strumento gratuito</h2>
        <p>Il nostro servizio online per il <strong>calcolo mance</strong> permette di stabilire con esattezza l'importo della mancia da lasciare al personale di sala e di suddividere la spesa complessiva tra tutti gli amici presenti al tavolo. In Italia la mancia non è formalmente obbligatoria, poiché il costo del servizio è compreso nei prezzi di listino e nella maggior parte dei ristoranti si applica la voce tradizionale del «coperto».</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Come funziona la mancia in Italia nei ristoranti e pizzerie</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Arrotondamento della spesa:</strong> È consuetudine diffusa lasciare qualche moneta di resto sul piattino del conto o arrotondare il totale all'euro superiore più vicino.</li>
          <li><strong>Mancia del 5% al 10%:</strong> In ristoranti eleganti o trattorie tipiche, lasciare una mancia compresa tra il 5% e il 10% del totale è un graditissimo segno di apprezzamento per la simpatia e la cura mostrata dal personale.</li>
          <li><strong>Mance all'estero:</strong> Se viaggiate nel Regno Unito, negli Stati Uniti o in Canada, ricordate che la mancia è una componente fondamentale della retribuzione dei camerieri e sale di regola al 15% o 20%.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Dividere il conto alla romana in modo trasparente</h2>
        <p>Digitando l'ammontare dello scontrino, la percentuale di gratifica scelta e il numero esatto di commensali, il nostro calcolatore mostra immediatamente l'importo preciso da versare per ciascuna quota, azzerando qualsiasi discussione sul resto a fine serata.</p>
        <p>Scoprite anche gli altri calcolatori della nostra suite: <a href="/tip-calculator/" class="text-emerald-700 underline font-medium">Tip Calculator</a>, <a href="/restaurant-tip-calculator/" class="text-emerald-700 underline font-medium">Restaurant Tip Calculator</a> e <a href="/percentage-calculator/" class="text-emerald-700 underline font-medium">Percentage Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Versioni in altre lingue europee</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Tedesco: <a href="/de/trinkgeld-rechner/" class="text-emerald-700 underline">Trinkgeld Rechner</a></li>
          <li>Spagnolo: <a href="/es/calculadora-de-propinas/" class="text-emerald-700 underline">Calculadora de Propinas</a></li>
          <li>Francese: <a href="/fr/calculateur-de-pourboire/" class="text-emerald-700 underline">Calculateur de Pourboire</a></li>
          <li>Polacco: <a href="/pl/kalkulator-napiwkow/" class="text-emerald-700 underline">Kalkulator Napiwków</a></li>
          <li>Elenco calcolatori: <a href="/calculators/" class="text-emerald-700 underline">Online Calculators</a></li>
        </ul>
      </section>
    `,
  },

  // 6. German HEIC to JPG
  {
    lang: 'de',
    slug: 'heic-in-jpg-umwandeln',
    baseToolSlug: 'heic-to-jpg',
    title: 'HEIC in JPG umwandeln – iPhone Fotos kostenlos konvertieren',
    description: 'Kostenlos HEIC in JPG umwandeln direkt im Browser. Konvertieren Sie iPhone Fotos ohne Upload, 100% datensicher, schnell und in bester Bildqualität.',
    h1: 'HEIC in JPG umwandeln für iPhone & Mac',
    badge: 'Konverter',
    focusKeyword: 'heic in jpg umwandeln',
    alternates: toolAlternates['heic-to-jpg'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Apple iPhone Fotos: HEIC in JPG umwandeln ohne Qualitätsverlust</h2>
        <p>Möchten Sie Ihre iPhone Fotos von <strong>HEIC in JPG umwandeln</strong>? Mit unserem kostenlosen Online-Konverter transformieren Sie High Efficiency Image Format (HEIC) Aufnahmen von Apple-Geräten direkt im Browser in universelles JPEG-Format. Seit der Einführung von iOS 11 verwendet Apple das moderne HEIC-Format, um Speicherplatz einzusparen. Allerdings können viele Windows-Programme, ältere Smart-TVs und deutsche Behördenportale dieses Format nicht öffnen.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Warum sich die Konvertierung in universelles JPG lohnt</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Universelle Kompatibilität:</strong> JPG wird von 100% aller Computer, Smartphones, Browser und Bildbearbeitungsprogramme weltweit ohne zusätzliche Codecs unterstützt.</li>
          <li><strong>Behörden und Bewerbungsportale:</strong> Fast alle offiziellen Upload-Formulare für Reisepässe, Visa oder Lebensläufe verlangen explizit Bilddateien im JPG- oder PNG-Format.</li>
          <li><strong>Einfaches Weiterleiten:</strong> Versenden Sie Ihre Aufnahmen an Freunde und Familienmitglieder auf Windows-PCs oder Android-Smartphones, ohne dass diese Kompatibilitätsprobleme haben.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">100% Privatsphäre und Schutz vertraulicher Fotos</h2>
        <p>Im Unterschied zu herkömmlichen Cloud-Konvertern werden bei ZixTool niemals Bilddaten auf externe Server übertragen. Der gesamte Decodierungs- und Encodierungsprozess findet mittels hochperformantem WebAssembly ausschließlich im lokalen Arbeitsspeicher (RAM) Ihres Geräts statt. Ihre persönlichen Familienfotos, Passbilder oder Dokumente bleiben absolut vertraulich.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Wie Sie das HEIC-Format auf dem iPhone dauerhaft deaktivieren</h2>
        <p>Falls Sie Ihre künftigen Fotos direkt im universellen JPEG-Format aufnehmen möchten, können Sie das Standard-Speicherformat auf Ihrem Apple iPhone dauerhaft anpassen. Öffnen Sie dazu die <em>Einstellungen</em> auf Ihrem Smartphone, scrollen Sie zum Menüpunkt <em>Kamera</em> und tippen Sie auf <em>Formate</em>. Wählen Sie dort die Option <strong>„Maximale Kompatibilität“</strong> anstelle von „High Efficiency“. Neue Fotos werden fortan als JPG gespeichert. Für alle bereits in Ihrer Fotomediathek vorhandenen Bilder ist unser browserbasierter Konverter die schnellste und sicherste Lösung.</p>
        <p>Entdecken Sie auch unsere englischen Schwesterwerkzeuge: <a href="/heic-to-jpg/" class="text-emerald-700 underline font-medium">HEIC to JPG Converter</a>, <a href="/png-to-jpg/" class="text-emerald-700 underline font-medium">PNG to JPG</a> und <a href="/image-compressor/" class="text-emerald-700 underline font-medium">Image Compressor</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Weitere Sprachversionen dieses Bildkonverters</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Spanisch: <a href="/es/convertir-heic-a-jpg/" class="text-emerald-700 underline">Convertir HEIC a JPG</a></li>
          <li>Französisch: <a href="/fr/convertir-heic-en-jpg/" class="text-emerald-700 underline">Convertir HEIC en JPG</a></li>
          <li>Polnisch: <a href="/pl/heic-na-jpg/" class="text-emerald-700 underline">HEIC na JPG</a></li>
          <li>Italienisch: <a href="/it/convertire-heic-in-jpg/" class="text-emerald-700 underline">Convertire HEIC in JPG</a></li>
          <li>Gesamtverzeichnis: <a href="/tools/" class="text-emerald-700 underline">Alle Bild- und Dateikonverter</a></li>
        </ul>
      </section>
    `,
  },

  // 7. Spanish HEIC to JPG
  {
    lang: 'es',
    slug: 'convertir-heic-a-jpg',
    baseToolSlug: 'heic-to-jpg',
    title: 'Convertir HEIC a JPG – Fotos de iPhone a JPEG Gratis',
    description: 'Herramienta para convertir HEIC a JPG online gratis. Convierta fotos de iPhone a JPEG en su navegador con máxima calidad y sin subir archivos a servidores.',
    h1: 'Convertir HEIC a JPG Online para iPhone y Mac',
    badge: 'Convertidor',
    focusKeyword: 'convertir heic a jpg',
    alternates: toolAlternates['heic-to-jpg'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Cómo convertir HEIC a JPG en el navegador de manera segura</h2>
        <p>¿Necesita <strong>convertir HEIC a JPG</strong> para subir sus fotos a un portal de empleo, trámite administrativo o compartirlas con usuarios de Windows? Nuestro convertidor online gratuito procesa fotografías tomadas con iPhone o iPad al instante y las transforma en imágenes JPEG estándar con máxima fidelidad de color y nitidez óptica, sin requerir la instalación de ningún programa.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">¿Por qué los dispositivos Apple utilizan el formato HEIC?</h2>
        <p>Apple adoptó el contenedor HEIC (High Efficiency Image Container) para permitir que los usuarios almacenen miles de fotos ocupando la mitad de espacio en disco que el tradicional JPEG. Sin embargo, este formato plantea frecuentes problemas de incompatibilidad al intentar abrirlo en computadoras con Windows, reproductores multimedia o enviarlo por correo electrónico a empresas.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Ventajas de convertir sus fotos con ZixTool</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Privacidad incondicional:</strong> Sus archivos personales nunca viajan a servidores remotos. Toda la conversión se efectúa en la memoria local de su navegador.</li>
          <li><strong>Procesamiento por lotes ilimitado:</strong> Puede arrastrar múltiples imágenes al mismo tiempo y descargarlas en pocos segundos en formato JPG listo para su uso.</li>
          <li><strong>Gratuito y sin marcas de agua:</strong> Sin costes ocultos, sin registrar su dirección de correo y sin límites diarios de tamaño.</li>
        </ul>
        <p>Explore también nuestras herramientas principales: <a href="/heic-to-jpg/" class="text-emerald-700 underline font-medium">HEIC to JPG Converter</a>, <a href="/png-to-jpg/" class="text-emerald-700 underline font-medium">PNG to JPG</a> y <a href="/passport-photo-resizer/" class="text-emerald-700 underline font-medium">Passport Photo Resizer</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Otras versiones en idiomas de Europa</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Alemán: <a href="/de/heic-in-jpg-umwandeln/" class="text-emerald-700 underline">HEIC in JPG umwandeln</a></li>
          <li>Francés: <a href="/fr/convertir-heic-en-jpg/" class="text-emerald-700 underline">Convertir HEIC en JPG</a></li>
          <li>Polaco: <a href="/pl/heic-na-jpg/" class="text-emerald-700 underline">HEIC na JPG</a></li>
          <li>Italiano: <a href="/it/convertire-heic-in-jpg/" class="text-emerald-700 underline">Convertire HEIC in JPG</a></li>
          <li>Directorio general: <a href="/tools/" class="text-emerald-700 underline">Todos los conversores</a></li>
        </ul>
      </section>
    `,
  },

  // 8. French HEIC to JPG
  {
    lang: 'fr',
    slug: 'convertir-heic-en-jpg',
    baseToolSlug: 'heic-to-jpg',
    title: 'Convertir HEIC en JPG – Photos iPhone en JPEG Gratuit',
    description: 'Outil pour convertir HEIC en JPG en ligne gratuit. Convertissez les photos iPhone en JPEG dans votre navigateur sans upload et avec 100% de confidentialité.',
    h1: 'Convertir HEIC en JPG Gratuit en Ligne pour iPhone',
    badge: 'Convertisseur',
    focusKeyword: 'convertir heic en jpg',
    alternates: toolAlternates['heic-to-jpg'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Comment convertir HEIC en JPG en ligne rapidement et sans logiciel</h2>
        <p>Notre utilitaire gratuit pour <strong>convertir HEIC en JPG</strong> vous permet de transformer instantanément vos clichés pris avec un iPhone ou un iPad en fichiers JPEG universels. Depuis la mise à jour iOS 11, Apple privilégie le format HEIC afin de préserver l'espace de stockage de vos appareils. Toutefois, les ordinateurs PC Windows, les démarches administratives en ligne et de nombreux sites exigent impérativement des images au format JPG.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Pourquoi privilégier le format universel JPEG ?</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Ouverture universelle garantie :</strong> Les fichiers JPG s'ouvrent sans aucun message d'erreur sur l'ensemble des téléviseurs connectés, tablettes et ordinateurs personnels.</li>
          <li><strong>Dépôt de pièces justificatives :</strong> Que ce soit pour un passeport, une carte d'identité ou un dossier universitaire, le format JPEG est le standard universel requis.</li>
          <li><strong>Impression photo simplifiée :</strong> Les bornes de tirage photo en magasin et les imprimeurs reconnaissent immédiatement le format JPEG.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Confidentialité totale : zéro transfert sur des serveurs</h2>
        <p>À l'inverse des convertisseurs classiques sur Internet qui envoient vos photographies privées sur des serveurs distants, notre technologie WebAssembly opère en circuit fermé dans la mémoire vive de votre navigateur. Vos données et images restent sous votre contrôle exclusif.</p>
        <p>Découvrez nos outils en anglais : <a href="/heic-to-jpg/" class="text-emerald-700 underline font-medium">HEIC to JPG Converter</a>, <a href="/webp-to-jpg/" class="text-emerald-700 underline font-medium">WebP to JPG</a> et <a href="/compress-image-to-200kb/" class="text-emerald-700 underline font-medium">Compress Image to 200KB</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Versions disponibles dans d'autres langues</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Allemand : <a href="/de/heic-in-jpg-umwandeln/" class="text-emerald-700 underline">HEIC in JPG umwandeln</a></li>
          <li>Espagnol : <a href="/es/convertir-heic-a-jpg/" class="text-emerald-700 underline">Convertir HEIC a JPG</a></li>
          <li>Polonais : <a href="/pl/heic-na-jpg/" class="text-emerald-700 underline">HEIC na JPG</a></li>
          <li>Italien : <a href="/it/convertire-heic-in-jpg/" class="text-emerald-700 underline">Convertire HEIC in JPG</a></li>
          <li>Catalogue complet : <a href="/tools/" class="text-emerald-700 underline">Tous les outils en ligne</a></li>
        </ul>
      </section>
    `,
  },

  // 9. Polish HEIC to JPG
  {
    lang: 'pl',
    slug: 'heic-na-jpg',
    baseToolSlug: 'heic-to-jpg',
    title: 'Konwerter HEIC na JPG – Zdjęcia iPhone do JPEG za Darmo',
    description: 'Szybka konwersja HEIC na JPG online za darmo. Konwertuj zdjęcia z telefonu iPhone do formatu JPEG w przeglądarce bez wysyłania plików na zewnętrzny serwer.',
    h1: 'Konwersja Plików HEIC na JPG z Telefonu iPhone',
    badge: 'Konwerter',
    focusKeyword: 'heic na jpg',
    alternates: toolAlternates['heic-to-jpg'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Bezpłatna i bezpieczna zamiana plików HEIC na JPG online</h2>
        <p>Szukasz narzędzia do szybkiej konwersji <strong>HEIC na JPG</strong>? Nasz darmowy konwerter przeglądarkowy pozwala przekształcić zdjęcia zrobione smartfonem iPhone lub tabletem iPad w uniwersalny format JPEG. Apple domyślnie zapisuje fotografie w formacie HEIC w celu oszczędzania pamięci urządzenia, lecz format ten sprawia trudności podczas przesyłania do polskich urzędów, banków i serwisów rekrutacyjnych.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Dlaczego warto przekonwertować HEIC na standardowy format JPG?</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Zgodność z systemami Windows i Android:</strong> Przeglądaj swoje wspomnienia na dowolnym komputerze stacjonarnym lub laptopie bez konieczności pobierania płatnych kodeków ze sklepu Microsoft Store.</li>
          <li><strong>Formularze rekrutacyjne i urzędowe:</strong> Prawie wszystkie portale aplikacyjne wymagają załączania zdjęć i dokumentów w powszechnym formacie JPG lub PNG.</li>
          <li><strong>Druk i fotoksiążki:</strong> Maszyny w punktach fotograficznych bezbłędnie radzą sobie z odczytem plików JPEG.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Prywatność i bezpieczeństwo w pamięci lokalnej RAM</h2>
        <p>W przeciwieństwie do tradycyjnych stron konwertujących, ZixTool nie przesyła Twoich zdjęć na żadne serwery w chmurze. Zaawansowany moduł WebAssembly przetwarza grafikę wyłącznie w pamięci podręcznej Twojego urządzenia, co gwarantuje pełne bezpieczeństwo danych osobowych i wizerunku.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Jak wyłączyć zapisywanie w formacie HEIC na telefonie iPhone?</h2>
        <p>Jeśli chcesz, aby każde nowe zdjęcie wykonywane Twoim smartfonem Apple było od razu zapisywane jako plik JPG, możesz w prosty sposób zmienić ustawienia systemowe iOS. Otwórz <em>Ustawienia</em> w telefonie iPhone, przejdź do zakładki <em>Aparat</em>, wybierz sekcję <em>Formaty</em> i zaznacz opcję <strong>„Najbardziej zgodne”</strong> zamiast „High Efficiency”. Dzięki temu telefon będzie tworzył standardowe pliki JPEG. Dla wszystkich dotychczas zapisanych zdjęć nasz darmowy konwerter online pozostaje niezawodnym i szybkim rozwiązaniem.</p>
        <p>Poznaj również nasze główne narzędzia anglojęzyczne: <a href="/heic-to-jpg/" class="text-emerald-700 underline font-medium">HEIC to JPG Converter</a>, <a href="/png-to-jpg/" class="text-emerald-700 underline font-medium">PNG to JPG</a> oraz <a href="/image-compressor/" class="text-emerald-700 underline font-medium">Image Compressor</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Inne wersje językowe konwertera</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Niemiecki: <a href="/de/heic-in-jpg-umwandeln/" class="text-emerald-700 underline">HEIC in JPG umwandeln</a></li>
          <li>Hiszpański: <a href="/es/convertir-heic-a-jpg/" class="text-emerald-700 underline">Convertir HEIC a JPG</a></li>
          <li>Francuski: <a href="/fr/convertir-heic-en-jpg/" class="text-emerald-700 underline">Convertir HEIC en JPG</a></li>
          <li>Włoski: <a href="/it/convertire-heic-in-jpg/" class="text-emerald-700 underline">Convertire HEIC in JPG</a></li>
          <li>Katalog narzędzi: <a href="/tools/" class="text-emerald-700 underline">Wszystkie narzędzia</a></li>
        </ul>
      </section>
    `,
  },

  // 10. Italian HEIC to JPG
  {
    lang: 'it',
    slug: 'convertire-heic-in-jpg',
    baseToolSlug: 'heic-to-jpg',
    title: 'Convertire HEIC in JPG – Foto iPhone in JPEG Gratis Online',
    description: 'Strumento per convertire HEIC in JPG online gratis. Converti foto iPhone in formato JPEG direttamente nel browser con massima privacy e qualità intatta.',
    h1: 'Convertire HEIC in JPG per iPhone e Mac Online',
    badge: 'Convertitore',
    focusKeyword: 'convertire heic in jpg',
    alternates: toolAlternates['heic-to-jpg'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Come convertire HEIC in JPG direttamente nel browser</h2>
        <p>Avete bisogno di <strong>convertire HEIC in JPG</strong> per visualizzare i vostri scatti fotografici su PC Windows o allegarli a una domanda di concorso pubblico? Il nostro convertitore gratuito consente di elaborare le fotografie scattate con fotocamera Apple iPhone in formato universale JPEG, preservando la risoluzione originale, il contrasto e la naturalezza dei colori.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Perché Apple impiega lo standard HEIC?</h2>
        <p>A partire dalla release iOS 11, Apple ha introdotto lo standard HEIC per ridurre del 50% il peso in megabyte delle fotografie mantenendo una qualità eccellente. Ciò nonostante, molti sistemi operativi desktop e servizi web di terze parti rifiutano i file con estensione .heic restituendo errori di formato non supportato.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Elaborazione locale immediata con totale rispetto della privacy</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Sicurezza assoluta:</strong> Le vostre foto personali non lasciano mai il vostro dispositivo. La conversione avviene in memoria RAM tramite WebAssembly.</li>
          <li><strong>Conversione simultanea di più file:</strong> Trascinate un intero set di scatti per convertirli tutti insieme in pochi secondi.</li>
          <li><strong>Nessun costo o registrazione:</strong> Servizio libero al 100%, privo di abbonamenti o filigrane sulle immagini salvate.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Come disattivare il formato HEIC su iPhone nelle impostazioni</h2>
        <p>Se preferite che il vostro iPhone salvi ogni nuovo scatto direttamente in formato JPEG standard, potete modificare la configurazione di fabbrica di iOS in pochi secondi. Aprite le <em>Impostazioni</em> di sistema su iPhone, individuate la voce <em>Fotocamera</em>, selezionate il sottomenu <em>Formati</em> e spuntate l'opzione <strong>«Più compatibile»</strong> al posto di «Alta efficienza». Le fotografie future verranno salvate in formato JPG nativo. Per tutte le immagini già presenti nella galleria, il nostro convertitore nel browser resta la soluzione più immediata.</p>
        <p>Esplora anche gli strumenti in inglese correlati: <a href="/heic-to-jpg/" class="text-emerald-700 underline font-medium">HEIC to JPG Converter</a>, <a href="/webp-to-jpg/" class="text-emerald-700 underline font-medium">WebP to JPG</a> e <a href="/image-compressor/" class="text-emerald-700 underline font-medium">Image Compressor</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Versioni in altre lingue europee</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Tedesco: <a href="/de/heic-in-jpg-umwandeln/" class="text-emerald-700 underline">HEIC in JPG umwandeln</a></li>
          <li>Spagnolo: <a href="/es/convertir-heic-a-jpg/" class="text-emerald-700 underline">Convertir HEIC a JPG</a></li>
          <li>Francese: <a href="/fr/convertir-heic-en-jpg/" class="text-emerald-700 underline">Convertir HEIC en JPG</a></li>
          <li>Polacco: <a href="/pl/heic-na-jpg/" class="text-emerald-700 underline">HEIC na JPG</a></li>
          <li>Indice strumenti: <a href="/tools/" class="text-emerald-700 underline">Tutti gli strumenti online</a></li>
        </ul>
      </section>
    `,
  },

  // 11. German Percentage Calculator
  {
    lang: 'de',
    slug: 'prozentrechner',
    baseToolSlug: 'percentage-calculator',
    title: 'Prozentrechner Online – Prozent & Rabatt berechnen',
    description: 'Kostenloser Prozentrechner online. Berechnen Sie Prozentsätze, prozentuale Zunahme, Abnahme, Mehrwertsteuer und Rabatte schnell und präzise im Browser.',
    h1: 'Prozentrechner: Prozent & Veränderung berechnen',
    badge: 'Rechner',
    focusKeyword: 'prozentrechner',
    alternates: toolAlternates['percentage-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Prozentsätze und Anteile schnell ermitteln mit dem Prozentrechner</h2>
        <p>Mit unserem kostenlosen <strong>Prozentrechner</strong> lösen Sie alle gängigen Prozentaufgaben im Handumdrehen. Ob Sie den prozentualen Anteil an einem Gesamtwert ermitteln, einen Preisnachlass im Schlussverkauf berechnen oder eine Gehaltserhöhung kalkulieren möchten: Unser Rechenmodul liefert sekundenschnelle und exakte Ergebnisse direkt im Browser ohne Server-Uploads.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Die wichtigsten mathematischen Formeln der Prozentrechnung</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Prozentwert berechnen (Wie viel sind X% von Y?):</strong> Multiplizieren Sie den Grundwert mit dem Prozentsatz und teilen Sie das Ergebnis durch 100: <code>W = (G × p) / 100</code>. Beispiel: 15% von 250 € ergeben 37,50 €.</li>
          <li><strong>Prozentsatz berechnen (Wie viel Prozent sind X von Y?):</strong> Teilen Sie den Prozentwert durch den Grundwert und multiplizieren Sie mit 100: <code>p = (W / G) × 100</code>.</li>
          <li><strong>Prozentuale Veränderung (Zunahme / Abnahme):</strong> Ziehen Sie den alten Wert vom neuen Wert ab, teilen Sie durch den alten Wert und multiplizieren Sie mit 100: <code>((Neu - Alt) / Alt) × 100</code>.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Mehrwertsteuer (MwSt) und Rabatte in Deutschland und Österreich</h2>
        <p>In Deutschland gelten die regulären Mehrwertsteuersätze von 19% (Standard) und 7% (ermäßigt für Lebensmittel und Bücher). In Österreich beträgt der Normalsatz 20% und der ermäßigte Satz 10%. Wenn Sie den Bruttobetrag aus einem Nettowert berechnen möchten, multiplizieren Sie den Nettobetrag mit 1,19. Um die Mehrwertsteuer aus einem Bruttobetrag herauszurechnen (MwSt herausrechnen), teilen Sie den Betrag durch 1,19.</p>

        <table class="w-full text-left border-collapse border border-slate-200 text-sm my-4">
          <thead class="bg-slate-50">
            <tr>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Berechnungsart</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Formel</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Praxisbeispiel</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-200 p-2.5">Anteil in Prozent</td>
              <td class="border border-slate-200 p-2.5">W = G × (p / 100)</td>
              <td class="border border-slate-200 p-2.5">20% von 80 € = 16 €</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="border border-slate-200 p-2.5">Preiserhöhung</td>
              <td class="border border-slate-200 p-2.5">Endwert = G × (1 + p/100)</td>
              <td class="border border-slate-200 p-2.5">50 € + 10% = 55 €</td>
            </tr>
            <tr>
              <td class="border border-slate-200 p-2.5">Rabattabzug</td>
              <td class="border border-slate-200 p-2.5">Endwert = G × (1 - p/100)</td>
              <td class="border border-slate-200 p-2.5">100 € - 30% = 70 €</td>
            </tr>
          </tbody>
        </table>

        <p>Entdecken Sie auch unsere englischen Finanzwerkzeuge: <a href="/percentage-calculator/" class="text-emerald-700 underline font-medium">Percentage Calculator</a>, <a href="/percentage-increase-calculator/" class="text-emerald-700 underline font-medium">Percentage Increase Calculator</a> und <a href="/discount-calculator/" class="text-emerald-700 underline font-medium">Discount Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Versionen in anderen Sprachen</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Spanisch: <a href="/es/calculadora-de-porcentajes/" class="text-emerald-700 underline">Calculadora de Porcentajes</a></li>
          <li>Französisch: <a href="/fr/calculateur-de-pourcentage/" class="text-emerald-700 underline">Calculateur de Pourcentage</a></li>
          <li>Polnisch: <a href="/pl/kalkulator-procentowy/" class="text-emerald-700 underline">Kalkulator Procentowy</a></li>
          <li>Italienisch: <a href="/it/calcolo-percentuale/" class="text-emerald-700 underline">Calcolo Percentuale</a></li>
          <li>Alle Rechner: <a href="/calculators/" class="text-emerald-700 underline">Online Calculators</a></li>
        </ul>
      </section>
    `,
  },

  // 12. Spanish Percentage Calculator
  {
    lang: 'es',
    slug: 'calculadora-de-porcentajes',
    baseToolSlug: 'percentage-calculator',
    title: 'Calculadora de Porcentajes – Calcular Porcentaje Online',
    description: 'Calculadora de porcentajes online gratis. Calcule aumentos, descuentos, diferencias porcentuales e IVA de forma instantánea y privada en su navegador.',
    h1: 'Calculadora de Porcentajes: Calcular Porcentaje Online',
    badge: 'Calculadora',
    focusKeyword: 'calculadora de porcentajes',
    alternates: toolAlternates['percentage-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Calcular porcentajes y variaciones con la calculadora de porcentajes</h2>
        <p>Nuestra <strong>calculadora de porcentajes</strong> online le permite resolver al instante cualquier cálculo comercial, financiero o académico. Tanto si necesita averiguar cuánto dinero le descuentan en una oferta, calcular la subida de un alquiler según el IPC o determinar el importe exacto del IVA, nuestra aplicación web ejecuta las operaciones en su propio navegador sin almacenar sus datos.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Operaciones frecuentes de tanto por ciento</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Calcular el porcentaje de una cantidad:</strong> Para saber cuánto es el X% de una cifra Y, multiplique ambas y divida por cien: <code>Resultado = (X × Y) / 100</code>. Por ejemplo, el 21% de 150 € son 31,50 €.</li>
          <li><strong>Calcular qué porcentaje representa un número sobre otro:</strong> Divida la parte entre el total y multiplique por 100: <code>(Parte / Total) × 100</code>.</li>
          <li><strong>Variación porcentual entre dos valores:</strong> Calcule el incremento o rebaja relativa restando el valor inicial al valor final y dividiendo por el inicial: <code>((Final - Inicial) / Inicial) × 100</code>.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Cálculo del IVA y descuentos comerciales en España y Latinoamérica</h2>
        <p>En España, el tipo general de IVA es del 21%, existiendo tipos reducidos del 10% y superreducidos del 4%. Para añadir el 21% de IVA a una base imponible neta, basta con multiplicar la cantidad por 1,21. Por el contrario, para desglosar el IVA de una factura con precio final (desglosar IVA), divida el importe total entre 1,21.</p>

        <table class="w-full text-left border-collapse border border-slate-200 text-sm my-4">
          <thead class="bg-slate-50">
            <tr>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Tipo de Cálculo</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Fórmula</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Ejemplo Práctico</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-200 p-2.5">Porcentaje directo</td>
              <td class="border border-slate-200 p-2.5">Total × (Tasa / 100)</td>
              <td class="border border-slate-200 p-2.5">15% de 200 € = 30 €</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="border border-slate-200 p-2.5">Incremento / Subida</td>
              <td class="border border-slate-200 p-2.5">Total × (1 + Tasa/100)</td>
              <td class="border border-slate-200 p-2.5">100 € + 21% IVA = 121 €</td>
            </tr>
            <tr>
              <td class="border border-slate-200 p-2.5">Rebaja / Descuento</td>
              <td class="border border-slate-200 p-2.5">Total × (1 - Tasa/100)</td>
              <td class="border border-slate-200 p-2.5">80 € - 25% rebaja = 60 €</td>
            </tr>
          </tbody>
        </table>

        <p>Consulte también nuestras utilidades complementarias en inglés: <a href="/percentage-calculator/" class="text-emerald-700 underline font-medium">Percentage Calculator</a>, <a href="/percentage-difference-calculator/" class="text-emerald-700 underline font-medium">Percentage Difference Calculator</a> y <a href="/discount-calculator/" class="text-emerald-700 underline font-medium">Discount Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Versiones en otras lenguas europeas</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Alemán: <a href="/de/prozentrechner/" class="text-emerald-700 underline">Prozentrechner</a></li>
          <li>Francés: <a href="/fr/calculateur-de-pourcentage/" class="text-emerald-700 underline">Calculateur de Pourcentage</a></li>
          <li>Polaco: <a href="/pl/kalkulator-procentowy/" class="text-emerald-700 underline">Kalkulator Procentowy</a></li>
          <li>Italiano: <a href="/it/calcolo-percentuale/" class="text-emerald-700 underline">Calcolo Percentuale</a></li>
          <li>Índice general: <a href="/calculators/" class="text-emerald-700 underline">Calculadoras Online</a></li>
        </ul>
      </section>
    `,
  },

  // 13. French Percentage Calculator
  {
    lang: 'fr',
    slug: 'calculateur-de-pourcentage',
    baseToolSlug: 'percentage-calculator',
    title: 'Calculateur de Pourcentage – Calculer un Pourcentage',
    description: 'Calculateur de pourcentage gratuit en ligne. Calculez les pourcentages, augmentations, remises et TVA instantanément dans votre navigateur sans inscription.',
    h1: 'Calculateur de Pourcentage: Calculer Pourcentages en Ligne',
    badge: 'Calculateur',
    focusKeyword: 'calculateur de pourcentage',
    alternates: toolAlternates['percentage-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Calculer des pourcentages facilement grâce à notre calculateur de pourcentage</h2>
        <p>Le <strong>calculateur de pourcentage</strong> développé par ZixTool vous permet d'effectuer toutes vos opérations mathématiques et financières quotidiennes en quelques clics. Que vous deviez calculer le montant d'une solde en magasin, estimer l'évolution d'un chiffre d'affaires ou vérifier le taux de TVA sur une facture professionnelle, notre outil en ligne garantit des résultats rigoureux et instantanés.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Les formules élémentaires du calcul de pourcentage</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Calculer la valeur d'un pourcentage :</strong> Multipliez la somme totale par le taux en pourcentage et divisez par 100 : <code>Valeur = (Total × Taux) / 100</code>. Exemple : 20% de 180 € équivalent à 36 €.</li>
          <li><strong>Déterminer la proportion d'un montant :</strong> Divisez la partie observée par la valeur globale et multipliez par 100 : <code>(Partie / Total) × 100</code>.</li>
          <li><strong>Calculer une hausse ou une baisse en pourcentage :</strong> Soustrayez la valeur initiale de la valeur finale, divisez par la valeur de départ et multipliez par 100 : <code>((Valeur finale - Valeur initiale) / Valeur initiale) × 100</code>.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Taux de TVA et gestion des soldes en France et en Belgique</h2>
        <p>En France, le taux standard de taxe sur la valeur ajoutée (TVA) est de 20%, avec des taux spécifiques de 10% (restauration, transports) et 5,5% (alimentation de première nécessité). Pour convertir un montant hors taxe (HT) en toutes taxes comprises (TTC), multipliez le prix HT par 1,20. Pour extraire la TVA d'un prix TTC, divisez le montant TTC par 1,20.</p>

        <table class="w-full text-left border-collapse border border-slate-200 text-sm my-4">
          <thead class="bg-slate-50">
            <tr>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Type d'opération</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Formule appliquée</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Exemple concret</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-200 p-2.5">Fraction de valeur</td>
              <td class="border border-slate-200 p-2.5">Montant × (Taux / 100)</td>
              <td class="border border-slate-200 p-2.5">10% de 90 € = 9 €</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="border border-slate-200 p-2.5">Application TVA</td>
              <td class="border border-slate-200 p-2.5">Montant HT × (1 + Taux/100)</td>
              <td class="border border-slate-200 p-2.5">50 € HT + 20% TVA = 60 € TTC</td>
            </tr>
            <tr>
              <td class="border border-slate-200 p-2.5">Remise en solde</td>
              <td class="border border-slate-200 p-2.5">Prix initial × (1 - Remise/100)</td>
              <td class="border border-slate-200 p-2.5">120 € avec -40% = 72 €</td>
            </tr>
          </tbody>
        </table>

        <p>Découvrez nos calculateurs complémentaires en anglais : <a href="/percentage-calculator/" class="text-emerald-700 underline font-medium">Percentage Calculator</a>, <a href="/percentage-increase-calculator/" class="text-emerald-700 underline font-medium">Percentage Increase Calculator</a> et <a href="/tip-calculator/" class="text-emerald-700 underline font-medium">Tip Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Autres éditions européennes</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Allemand : <a href="/de/prozentrechner/" class="text-emerald-700 underline">Prozentrechner</a></li>
          <li>Espagnol : <a href="/es/calculadora-de-porcentajes/" class="text-emerald-700 underline">Calculadora de Porcentajes</a></li>
          <li>Polonais : <a href="/pl/kalkulator-procentowy/" class="text-emerald-700 underline">Kalkulator Procentowy</a></li>
          <li>Italien : <a href="/it/calcolo-percentuale/" class="text-emerald-700 underline">Calcolo Percentuale</a></li>
          <li>Catalogue complet : <a href="/calculators/" class="text-emerald-700 underline">Calculateurs en ligne</a></li>
        </ul>
      </section>
    `,
  },

  // 14. Polish Percentage Calculator
  {
    lang: 'pl',
    slug: 'kalkulator-procentowy',
    baseToolSlug: 'percentage-calculator',
    title: 'Kalkulator Procentowy Online – Obliczanie Procentów',
    description: 'Darmowy kalkulator procentowy online. Oblicz procent z liczby, zmianę procentową, podatek VAT oraz rabaty handlowe bez wysyłania danych na zewnętrzny serwer.',
    h1: 'Kalkulator Procentowy: Obliczanie Procentu z Liczby',
    badge: 'Kalkulator',
    focusKeyword: 'kalkulator procentowy',
    alternates: toolAlternates['percentage-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Precyzyjne obliczanie wartości z internetowym kalkulatorem procentowym</h2>
        <p>Nasz bezpłatny <strong>kalkulator procentowy</strong> to niezawodne narzędzie online dedykowane studentom, księgowym, przedsiębiorcom oraz wszystkim osobom poszukującym szybkiego sposobu na wyliczenie procentów. Niezależnie od tego, czy planujesz zakupy na wyprzedaży, analizujesz stopę zwrotu z inwestycji czy wyliczasz podatek od towarów i usług, kalkulator gwarantuje bezbłędny wynik w ułamku sekundy.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Kluczowe formuły obliczania procentów w praktyce</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Obliczanie procentu z danej liczby:</strong> Pomnóż liczbę bazową przez wartość procentową i podziel wynik przez sto: <code>Wartość = (Liczba × Procent) / 100</code>. Przykładowo: 23% z kwoty 200 zł to dokładnie 46 zł.</li>
          <li><strong>Jaki procent jednej liczby stanowi druga:</strong> Podziel część przez całość i pomnóż przez 100: <code>(Część / Całość) × 100</code>.</li>
          <li><strong>Zmiana procentowa (Wzrost lub spadek):</strong> Odejmij wartość początkową od wartości końcowej, podziel przez wartość początkową i pomnóż przez 100: <code>((Nowa - Stara) / Stara) × 100</code>.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Stawki podatku VAT oraz promocje handlowe w Polsce</h2>
        <p>W polskim systemie podatkowym podstawowa stawka VAT wynosi 23%, obok stawek obniżonych 8% oraz 5%. Aby obliczyć kwotę brutto z kwoty netto przy stawce 23%, wystarczy pomnożyć cenę netto przez 1,23. W celu wyliczenia kwoty netto z ceny brutto (tzw. ściągnięcie podatku VAT), należy podzielić cenę brutto przez 1,23.</p>

        <table class="w-full text-left border-collapse border border-slate-200 text-sm my-4">
          <thead class="bg-slate-50">
            <tr>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Rodzaj obliczenia</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Zastosowany wzór</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Przykład liczbowy</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-200 p-2.5">Wartość ułamkowa</td>
              <td class="border border-slate-200 p-2.5">Kwota × (Procent / 100)</td>
              <td class="border border-slate-200 p-2.5">15% ze 100 zł = 15 zł</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="border border-slate-200 p-2.5">Doliczenie VAT 23%</td>
              <td class="border border-slate-200 p-2.5">Cena netto × 1,23</td>
              <td class="border border-slate-200 p-2.5">100 zł netto = 123 zł brutto</td>
            </tr>
            <tr>
              <td class="border border-slate-200 p-2.5">Rabat promocyjny</td>
              <td class="border border-slate-200 p-2.5">Cena bazowa × (1 - Rabat/100)</td>
              <td class="border border-slate-200 p-2.5">200 zł rabat 30% = 140 zł</td>
            </tr>
          </tbody>
        </table>

        <p>Poznaj powiązane narzędzia finansowe w języku angielskim: <a href="/percentage-calculator/" class="text-emerald-700 underline font-medium">Percentage Calculator</a>, <a href="/percentage-difference-calculator/" class="text-emerald-700 underline font-medium">Percentage Difference Calculator</a> oraz <a href="/discount-calculator/" class="text-emerald-700 underline font-medium">Discount Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Wersje w pozostałych językach</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Niemiecki: <a href="/de/prozentrechner/" class="text-emerald-700 underline">Prozentrechner</a></li>
          <li>Hiszpański: <a href="/es/calculadora-de-porcentajes/" class="text-emerald-700 underline">Calculadora de Porcentajes</a></li>
          <li>Francuski: <a href="/fr/calculateur-de-pourcentage/" class="text-emerald-700 underline">Calculateur de Pourcentage</a></li>
          <li>Włoski: <a href="/it/calcolo-percentuale/" class="text-emerald-700 underline">Calcolo Percentuale</a></li>
          <li>Pełny katalog: <a href="/calculators/" class="text-emerald-700 underline">Kalkulatory Online</a></li>
        </ul>
      </section>
    `,
  },

  // 15. Italian Percentage Calculator
  {
    lang: 'it',
    slug: 'calcolo-percentuale',
    baseToolSlug: 'percentage-calculator',
    title: 'Calcolo Percentuale Online – Calcola Percentuale e Sconti',
    description: 'Strumento gratuito per il calcolo percentuale online. Calcola percentuali, incremento, decremento, sconti e scorporo IVA direttamente nel tuo browser.',
    h1: 'Calcolo Percentuale: Calcolare Percentuali e Sconti Online',
    badge: 'Calcolatore',
    focusKeyword: 'calcolo percentuale',
    alternates: toolAlternates['percentage-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Gestire ogni operazione con lo strumento di calcolo percentuale online</h2>
        <p>Il nostro servizio dedicato al <strong>calcolo percentuale</strong> è la soluzione digitale perfetta per risolvere qualunque problema di proporzione, sconto o variazione d'imposta. Che stiate calcolando il costo finale di un capo d'abbigliamento durante i saldi stagionali, valutando l'incremento di una fattura o eseguendo lo scorporo dell'IVA per la contabilità, il calcolatore garantisce calcoli esatti e immediati nel browser.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Le principali formule per calcolare le percentuali</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Calcolo della percentuale di una somma:</strong> Moltiplicate l'importo per il tasso percentuale e dividete per cento: <code>Quota = (Totale × Percentuale) / 100</code>. Ad esempio, il 22% di 250 € equivale a 55 €.</li>
          <li><strong>Trovare quale percentuale rappresenta un numero su un totale:</strong> Dividete il valore parziale per il totale e moltiplicate per 100: <code>(Parte / Totale) × 100</code>.</li>
          <li><strong>Variazione percentuale tra due cifre:</strong> Sottraete la cifra iniziale dalla cifra finale, dividete per la cifra iniziale e moltiplicate per 100: <code>((Finale - Iniziale) / Iniziale) × 100</code>.</li>
        </ul>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Scorporo IVA e calcolo sconti in Italia</h2>
        <p>In Italia l'aliquota ordinaria dell'imposta sul valore aggiunto (IVA) è pari al 22%, con aliquote ridotte al 10%, 5% e 4%. Per aggiungere l'IVA del 22% a un prezzo imponibile netto, è sufficiente moltiplicare il valore per 1,22. Per effettuare lo scorporo dell'IVA da un totale lordo già ivato, dividete la somma per 1,22: la differenza tra lordo e netto costituirà l'IVA versata.</p>

        <table class="w-full text-left border-collapse border border-slate-200 text-sm my-4">
          <thead class="bg-slate-50">
            <tr>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Tipologia di Operazione</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Formula Matematica</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Esempio Reale</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-200 p-2.5">Percentuale pura</td>
              <td class="border border-slate-200 p-2.5">Valore × (Percentuale / 100)</td>
              <td class="border border-slate-200 p-2.5">20% su 150 € = 30 €</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="border border-slate-200 p-2.5">Aggiunta IVA 22%</td>
              <td class="border border-slate-200 p-2.5">Netto × 1,22</td>
              <td class="border border-slate-200 p-2.5">100 € netto = 122 € lordo</td>
            </tr>
            <tr>
              <td class="border border-slate-200 p-2.5">Sconto nei saldi</td>
              <td class="border border-slate-200 p-2.5">Listino × (1 - Sconto/100)</td>
              <td class="border border-slate-200 p-2.5">80 € con 30% sconto = 56 €</td>
            </tr>
          </tbody>
        </table>

        <p>Esplorate anche gli strumenti di finanza personale in inglese: <a href="/percentage-calculator/" class="text-emerald-700 underline font-medium">Percentage Calculator</a>, <a href="/percentage-difference-calculator/" class="text-emerald-700 underline font-medium">Percentage Difference Calculator</a> e <a href="/tip-calculator/" class="text-emerald-700 underline font-medium">Tip Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Versioni disponibili in Europa</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Tedesco: <a href="/de/prozentrechner/" class="text-emerald-700 underline">Prozentrechner</a></li>
          <li>Spagnolo: <a href="/es/calculadora-de-porcentajes/" class="text-emerald-700 underline">Calculadora de Porcentajes</a></li>
          <li>Francese: <a href="/fr/calculateur-de-pourcentage/" class="text-emerald-700 underline">Calculateur de Pourcentage</a></li>
          <li>Polacco: <a href="/pl/kalkulator-procentowy/" class="text-emerald-700 underline">Kalkulator Procentowy</a></li>
          <li>Elenco calcolatori: <a href="/calculators/" class="text-emerald-700 underline">Tutti i Calcolatori Online</a></li>
        </ul>
      </section>
    `,
  },

  // 16. German Age Calculator
  {
    lang: 'de',
    slug: 'altersrechner',
    baseToolSlug: 'age-calculator',
    title: 'Altersrechner Online – Genaues Alter & Lebenstage berechnen',
    description: 'Kostenloser Altersrechner online. Berechnen Sie Ihr genaues Alter in Jahren, Monaten, Tagen und Stunden nach Geburtsdatum – 100% datensicher im Browser.',
    h1: 'Altersrechner: Exaktes Alter nach Geburtsdatum berechnen',
    badge: 'Rechner',
    focusKeyword: 'altersrechner',
    alternates: toolAlternates['age-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Präzise Altersbestimmung nach Geburtsdatum mit dem Altersrechner</h2>
        <p>Mithilfe von unserem kostenlosen <strong>Altersrechner</strong> ermitteln Sie Ihr exaktes Lebensalter auf den Tag, die Stunde und die Minute genau. Sie müssen lediglich Ihr Geburtsdatum in den Kalender eintragen: Unser System berechnet sofort die verstrichene Lebenszeit in vollendeten Jahren, verbleibenden Monaten, Tagen sowie die Gesamtzahl aller bisher gelebten Tage unter exakter Berücksichtigung aller Schaltjahre.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Wie der Altersrechner Kalenderjahre und Schaltjahre berechnet</h2>
        <p>Die menschliche Altersberechnung basiert auf dem gregorianischen Kalendersystem. Da ein Sonnenjahr circa 365,2425 Tage umfasst, fügt der Kalender alle vier Jahre einen Schalttag (29. Februar) ein – ausgenommen Jahrhunderte, die nicht durch 400 teilbar sind. Unser <strong>Altersrechner</strong> analysiert jeden Kalendermonat mit seiner tatsächlichen Tagesanzahl (28, 29, 30 oder 31 Tage), sodass Sie stets ein mathematisch fehlerfreies Ergebnis erhalten.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Rechtliche Altersstufen und Meilensteine in Deutschland und Österreich</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Vollendung des 14. Lebensjahres:</strong> Beginn der Religionsmündigkeit und beschränkten Strafmündigkeit nach deutschem Recht.</li>
          <li><strong>Vollendung des 16. Lebensjahres:</strong> Erwerb des Führerscheins der Klasse A1, passive Wahlberechtigung bei bestimmten Kommunal- und Europawahlen sowie begleiteter Alkoholkonsum (Bier/Wein).</li>
          <li><strong>Vollendung des 18. Lebensjahres (Volljährigkeit):</strong> Volle Geschäftsfähigkeit, unbegrenzte Wahlberechtigung und Erwerb der Fahrerlaubnis Klasse B.</li>
          <li><strong>Regelaltersgrenze zur Rente (67 Jahre):</strong> Gesetzlicher Übergang in den Ruhestand für alle Geburtsjahrgänge ab 1964 in der Bundesrepublik Deutschland.</li>
        </ul>

        <table class="w-full text-left border-collapse border border-slate-200 text-sm my-4">
          <thead class="bg-slate-50">
            <tr>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Lebensabschnitt</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Alter in Jahren</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Typische Lebenstage</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-200 p-2.5">Volljährigkeit</td>
              <td class="border border-slate-200 p-2.5">18 Jahre</td>
              <td class="border border-slate-200 p-2.5">ca. 6.574 Tage</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="border border-slate-200 p-2.5">Runder Geburtstag</td>
              <td class="border border-slate-200 p-2.5">30 Jahre</td>
              <td class="border border-slate-200 p-2.5">ca. 10.957 Tage</td>
            </tr>
            <tr>
              <td class="border border-slate-200 p-2.5">Halbes Jahrhundert</td>
              <td class="border border-slate-200 p-2.5">50 Jahre</td>
              <td class="border border-slate-200 p-2.5">ca. 18.262 Tage</td>
            </tr>
          </tbody>
        </table>

        <p>Entdecken Sie auch verwandte Rechner in englischer Sprache: <a href="/age-calculator/" class="text-emerald-700 underline font-medium">Age Calculator</a>, <a href="/chronological-age-calculator/" class="text-emerald-700 underline font-medium">Chronological Age Calculator</a> und <a href="/date-difference-calculator/" class="text-emerald-700 underline font-medium">Date Difference Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Sprachversionen des Altersrechners</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Spanisch: <a href="/es/calculadora-de-edad/" class="text-emerald-700 underline">Calculadora de Edad</a></li>
          <li>Französisch: <a href="/fr/calculateur-d-age/" class="text-emerald-700 underline">Calculateur d'Âge</a></li>
          <li>Polnisch: <a href="/pl/kalkulator-wieku/" class="text-emerald-700 underline">Kalkulator Wieku</a></li>
          <li>Italienisch: <a href="/it/calcolo-eta/" class="text-emerald-700 underline">Calcolo Età</a></li>
          <li>Übersicht: <a href="/calculators/" class="text-emerald-700 underline">Alle Online-Rechner</a></li>
        </ul>
      </section>
    `,
  },

  // 17. Spanish Age Calculator
  {
    lang: 'es',
    slug: 'calculadora-de-edad',
    baseToolSlug: 'age-calculator',
    title: 'Calculadora de Edad – Calcular Años y Días por Fecha',
    description: 'Calculadora de edad online gratis. Calcule su edad exacta en años, meses, días y minutos según su fecha de nacimiento con total privacidad en su navegador.',
    h1: 'Calculadora de Edad: Calcular Años por Fecha de Nacimiento',
    badge: 'Calculadora',
    focusKeyword: 'calculadora de edad',
    alternates: toolAlternates['age-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Calcular su edad cronológica exacta con la calculadora de edad</h2>
        <p>Nuestra <strong>calculadora de edad</strong> online le permite descubrir con total exactitud cuántos años, meses, semanas, días y horas han transcurrido desde el momento de su nacimiento. Basta con seleccionar el día, mes y año en el selector de fecha para recibir al instante un desglose pormenorizado del tiempo vivido, calculado de forma confidencial y directa en la memoria de su navegador.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Cómo funciona el cómputo de años bisiestos y meses de diferente duración</h2>
        <p>A diferencia de los cálculos simplistas que asumen que todos los meses tienen 30 días o que un año dura 365 días fijos, nuestra <strong>calculadora de edad</strong> tiene en cuenta la duración real de cada mes del calendario gregoriano (incluyendo los febreros de 28 o 29 días en años bisiestos). De este modo, si nació en un año bisiesto o a finales de mes, el cálculo de su edad legal y biológica resulta matemáticamente impecable.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Hitos legales por edad en España y países hispanohablantes</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>16 años:</strong> Edad legal para contraer matrimonio con dispensa judicial en varios países, edad de consentimiento laboral tutelado y obtención del carnet de conducir A1 en España.</li>
          <li><strong>18 años (Mayoría de edad):</strong> Plena capacidad de obrar en el ordenamiento civil y penal, derecho al sufragio activo y pasivo en elecciones y obtención del permiso de conducir B.</li>
          <li><strong>65 a 67 años (Edad ordinaria de jubilación):</strong> Umbral para acceder a la pensión pública contributiva de jubilación en el sistema de Seguridad Social español.</li>
        </ul>

        <table class="w-full text-left border-collapse border border-slate-200 text-sm my-4">
          <thead class="bg-slate-50">
            <tr>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Etapa de la Vida</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Edad en Años</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Días Vividos Promedio</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-200 p-2.5">Mayoría de Edad</td>
              <td class="border border-slate-200 p-2.5">18 años</td>
              <td class="border border-slate-200 p-2.5">Aprox. 6.574 días</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="border border-slate-200 p-2.5">Tercera Década</td>
              <td class="border border-slate-200 p-2.5">30 años</td>
              <td class="border border-slate-200 p-2.5">Aprox. 10.957 días</td>
            </tr>
            <tr>
              <td class="border border-slate-200 p-2.5">Medio Siglo</td>
              <td class="border border-slate-200 p-2.5">50 años</td>
              <td class="border border-slate-200 p-2.5">Aprox. 18.262 días</td>
            </tr>
          </tbody>
        </table>

        <p>Explore también nuestras calculadoras en inglés: <a href="/age-calculator/" class="text-emerald-700 underline font-medium">Age Calculator</a>, <a href="/chronological-age-calculator/" class="text-emerald-700 underline font-medium">Chronological Age Calculator</a> y <a href="/date-difference-calculator/" class="text-emerald-700 underline font-medium">Date Difference Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Versiones en otras lenguas europeas</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Alemán: <a href="/de/altersrechner/" class="text-emerald-700 underline">Altersrechner</a></li>
          <li>Francés: <a href="/fr/calculateur-d-age/" class="text-emerald-700 underline">Calculateur d'Âge</a></li>
          <li>Polaco: <a href="/pl/kalkulator-wieku/" class="text-emerald-700 underline">Kalkulator Wieku</a></li>
          <li>Italiano: <a href="/it/calcolo-eta/" class="text-emerald-700 underline">Calcolo Età</a></li>
          <li>Directorio general: <a href="/calculators/" class="text-emerald-700 underline">Todas las Calculadoras</a></li>
        </ul>
      </section>
    `,
  },

  // 18. French Age Calculator
  {
    lang: 'fr',
    slug: 'calculateur-d-age',
    baseToolSlug: 'age-calculator',
    title: "Calculateur d'Âge – Calculer l'Âge par Date de Naissance",
    description: "Calculateur d'âge gratuit en ligne. Calculez votre âge exact en années, mois et jours d'après votre date de naissance avec une confidentialité totale.",
    h1: "Calculateur d'Âge: Calculer l'Âge Exact d'Après Naissance",
    badge: 'Calculateur',
    focusKeyword: "calculateur d'âge",
    alternates: toolAlternates['age-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Évaluer son âge chronologique avec notre calculateur d'âge en ligne</h2>
        <p>Grâce à notre <strong>calculateur d'âge</strong> en ligne gratuit, obtenez immédiatement votre âge exact exprimé en années révolues, mois, jours, heures et même en nombre total de jours vécus. Il vous suffit de renseigner votre date de naissance pour visualiser le décompte précis de votre temps écoulé et le compte à rebours avant votre prochain anniversaire.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Une prise en compte rigoureuse des années bissextiles</h2>
        <p>Le calcul du temps universel obéit aux règles du calendrier grégorien. Parce que les mois ne comportent pas le même nombre de jours ouvrés et civils (de 28 jours en février ordinaire jusqu'à 31 jours), notre <strong>calculateur d'âge</strong> ajuste dynamiquement le décompte en intégrant les années bissextiles. Vous obtenez ainsi une précision irréprochable sans aucune approximation hasardeuse.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Repères juridiques et étapes de vie en France et en Europe</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>16 ans :</strong> Début de l'émancipation légale possible sur décision du juge des tutelles, conduite accompagnée (AAC) et inscription au recensement citoyen obligatoire.</li>
          <li><strong>18 ans (Majorité civile) :</strong> Droit de vote aux scrutins électoraux, passage de l'épreuve pratique du permis de conduire catégorie B et pleine autonomie juridique.</li>
          <li><strong>64 ans (Âge légal de départ à la retraite) :</strong> Âge légal minimum pour faire valoir ses droits à la pension de retraite dans le système de sécurité sociale français.</li>
        </ul>

        <table class="w-full text-left border-collapse border border-slate-200 text-sm my-4">
          <thead class="bg-slate-50">
            <tr>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Étape Biologique</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Âge en Années</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Jours Écoulés Estimés</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-200 p-2.5">Majorité Légale</td>
              <td class="border border-slate-200 p-2.5">18 ans</td>
              <td class="border border-slate-200 p-2.5">Environ 6 574 jours</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="border border-slate-200 p-2.5">Trentaine</td>
              <td class="border border-slate-200 p-2.5">30 ans</td>
              <td class="border border-slate-200 p-2.5">Environ 10 957 jours</td>
            </tr>
            <tr>
              <td class="border border-slate-200 p-2.5">Cinquante Ans</td>
              <td class="border border-slate-200 p-2.5">50 ans</td>
              <td class="border border-slate-200 p-2.5">Environ 18 262 jours</td>
            </tr>
          </tbody>
        </table>

        <p>Découvrez nos outils équivalents en anglais : <a href="/age-calculator/" class="text-emerald-700 underline font-medium">Age Calculator</a>, <a href="/chronological-age-calculator/" class="text-emerald-700 underline font-medium">Chronological Age Calculator</a> et <a href="/date-difference-calculator/" class="text-emerald-700 underline font-medium">Date Difference Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Versions disponibles dans les autres pays</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Allemand : <a href="/de/altersrechner/" class="text-emerald-700 underline">Altersrechner</a></li>
          <li>Espagnol : <a href="/es/calculadora-de-edad/" class="text-emerald-700 underline">Calculadora de Edad</a></li>
          <li>Polonais : <a href="/pl/kalkulator-wieku/" class="text-emerald-700 underline">Kalkulator Wieku</a></li>
          <li>Italien : <a href="/it/calcolo-eta/" class="text-emerald-700 underline">Calcolo Età</a></li>
          <li>Index des utilitaires : <a href="/calculators/" class="text-emerald-700 underline">Calculateurs en ligne</a></li>
        </ul>
      </section>
    `,
  },

  // 19. Polish Age Calculator
  {
    lang: 'pl',
    slug: 'kalkulator-wieku',
    baseToolSlug: 'age-calculator',
    title: 'Kalkulator Wieku Online – Dokładny Wiek po Dacie Urodzenia',
    description: 'Darmowy kalkulator wieku po dacie urodzenia. Oblicz swój dokładny wiek w latach, miesiącach, dniach i godzinach bez przesyłania danych poza urządzenie.',
    h1: 'Kalkulator Wieku: Dokładne Obliczanie Wieku po Dacie',
    badge: 'Kalkulator',
    focusKeyword: 'kalkulator wieku',
    alternates: toolAlternates['age-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Szybkie ustalenie wieku z wykorzystaniem kalkulatora wieku online</h2>
        <p>Internetowy <strong>kalkulator wieku</strong> to proste i bezpłatne narzędzie, które pozwala błyskawicznie sprawdzić dokładny wiek metrykalny na podstawie podanej daty urodzenia. Aplikacja natychmiast oblicza liczbę ukończonych lat, miesięcy, tygodni, dni, a także podaje łączną liczbę przeżytych dób oraz czas pozostały do najbliższych urodzin.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Prawidłowe uwzględnianie lat przestępnych w kalendarzu</h2>
        <p>Standardowy rok kalendarzowy liczy 365 dni, lecz co cztery lata w kalendarzu gregoriańskim występuje rok przestępny z 366 dniami. Zwykłe odejmowanie roku urodzenia od bieżącego roku jest obarczone błędem, jeśli w danym roku nie obchodziło się jeszcze urodzin. Nasz <strong>kalkulator wieku</strong> precyzyjnie weryfikuje dzień i miesiąc urodzenia, eliminując jakiekolwiek pomyłki w dokumentach urzędowych.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Ważne progi wiekowe w polskim prawie</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>Ukończenie 13 lat:</strong> Uzyskanie ograniczonej zdolności do czynności prawnych (możliwość zawierania drobnych umów życia codziennego i dysponowania własnym zarobkiem).</li>
          <li><strong>Ukończenie 18 lat (Pełnoletniość):</strong> Nabycie pełnej zdolności do czynności prawnych, czynne i bierne prawo wyborcze oraz możliwość zdawania egzaminu na prawo jazdy kat. B.</li>
          <li><strong>Wiek emerytalny (60 lat dla kobiet, 65 lat dla mężczyzn):</strong> Ustawowy wiek uprawniający do przejścia na emeryturę z Zakładu Ubezpieczeń Społecznych (ZUS).</li>
        </ul>

        <table class="w-full text-left border-collapse border border-slate-200 text-sm my-4">
          <thead class="bg-slate-50">
            <tr>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Etap Życia</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Wiek w Latach</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Szacowana Liczba Dni</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-200 p-2.5">Osiągnięcie Pełnoletności</td>
              <td class="border border-slate-200 p-2.5">18 lat</td>
              <td class="border border-slate-200 p-2.5">Ok. 6 574 dni</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="border border-slate-200 p-2.5">Trzydzieste Urodziny</td>
              <td class="border border-slate-200 p-2.5">30 lat</td>
              <td class="border border-slate-200 p-2.5">Ok. 10 957 dni</td>
            </tr>
            <tr>
              <td class="border border-slate-200 p-2.5">Jubileusz Pięćdziesięciolecia</td>
              <td class="border border-slate-200 p-2.5">50 lat</td>
              <td class="border border-slate-200 p-2.5">Ok. 18 262 dni</td>
            </tr>
          </tbody>
        </table>

        <p>Wypróbuj również nasze kalkulatory w języku angielskim: <a href="/age-calculator/" class="text-emerald-700 underline font-medium">Age Calculator</a>, <a href="/chronological-age-calculator/" class="text-emerald-700 underline font-medium">Chronological Age Calculator</a> oraz <a href="/date-difference-calculator/" class="text-emerald-700 underline font-medium">Date Difference Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Wersje językowe dla innych krajów</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Niemiecki: <a href="/de/altersrechner/" class="text-emerald-700 underline">Altersrechner</a></li>
          <li>Hiszpański: <a href="/es/calculadora-de-edad/" class="text-emerald-700 underline">Calculadora de Edad</a></li>
          <li>Francuski: <a href="/fr/calculateur-d-age/" class="text-emerald-700 underline">Calculateur d'Âge</a></li>
          <li>Włoski: <a href="/it/calcolo-eta/" class="text-emerald-700 underline">Calcolo Età</a></li>
          <li>Spis kalkulatorów: <a href="/calculators/" class="text-emerald-700 underline">Wszystkie Kalkulatory</a></li>
        </ul>
      </section>
    `,
  },

  // 20. Italian Age Calculator
  {
    lang: 'it',
    slug: 'calcolo-eta',
    baseToolSlug: 'age-calculator',
    title: 'Calcolo Età Online – Calcola Età per Data di Nascita',
    description: 'Strumento gratuito per il calcolo età online. Calcola la tua età esatta in anni, mesi, giorni e ore dalla data di nascita con totale rispetto della privacy.',
    h1: 'Calcolo Età: Calcolare l\'Età Esatta dalla Data di Nascita',
    badge: 'Calcolatore',
    focusKeyword: 'calcolo età',
    alternates: toolAlternates['age-calculator'],
    contentHtml: `
      <section class="prose max-w-none text-slate-700 space-y-6">
        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Scoprire l'età cronologica esatta con lo strumento di calcolo età online</h2>
        <p>Il nostro servizio online gratuito per il <strong>calcolo età</strong> vi offre la possibilità di calcolare con accuratezza assoluta quanti anni, mesi, settimane e giorni sono trascorsi dalla vostra data di nascita. Inserendo il giorno, mese e anno natio, il sistema restituisce istantaneamente una panoramica dettagliata della vostra vita trascorsa ed evidenzia i giorni mancanti al vostro prossimo compleanno.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Gestione accurata di anni bisestili e mesi di diversa ampiezza</h2>
        <p>Nel calendario civile gregoriano, la durata dei mesi varia costantemente tra 28, 30 e 31 giorni, con l'aggiunta del 29 febbraio ogni quattro anni. Molti calcolatori approssimativi dividono semplicemente per 365 giorni, commettendo errori su chi è nato vicino a un anno bisestile. Il nostro algoritmo per il <strong>calcolo età</strong> analizza la sequenza esatta dei mesi di calendario garantendo un responso ineccepibile.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Perché conoscere con precisione i giorni e le ore vissute</h2>
        <p>Sapere l'età anagrafica al millesimo di secondo non è soltanto una curiosità personale: è un dato essenziale per calcolare i contributi pensionistici, verificare i termini di iscrizione a concorsi pubblici o determinare la decorrenza di polizze vita e assicurazioni sanitarie private. Tutta l'elaborazione avviene al 100% nel vostro browser in locale.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Soglie di età legali e diritti nell'ordinamento italiano</h2>
        <ul class="list-disc pl-6 space-y-2">
          <li><strong>14 anni:</strong> Conseguimento dell'imputabilità penale attenuata e possibilità di conseguire la patente AM per ciclomotori e minicar.</li>
          <li><strong>18 anni (Maggiore età):</strong> Acquisizione della capacità di agire, diritto di voto per Camera e Senato e possibilità di conseguire la patente B.</li>
          <li><strong>67 anni (Età pensionabile ordinaria):</strong> Requisito anagrafico generale per l'accesso alla pensione di vecchiaia nell'ordinamento previdenziale INPS.</li>
        </ul>

        <table class="w-full text-left border-collapse border border-slate-200 text-sm my-4">
          <thead class="bg-slate-50">
            <tr>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Traguardo Anagrafico</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Età Compiuta</th>
              <th class="border border-slate-200 p-2.5 font-semibold text-slate-900">Giorni Vissuti Approssimativi</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="border border-slate-200 p-2.5">Maggiore Età</td>
              <td class="border border-slate-200 p-2.5">18 anni</td>
              <td class="border border-slate-200 p-2.5">Circa 6.574 giorni</td>
            </tr>
            <tr class="bg-slate-50/50">
              <td class="border border-slate-200 p-2.5">Trent'Anni</td>
              <td class="border border-slate-200 p-2.5">30 anni</td>
              <td class="border border-slate-200 p-2.5">Circa 10.957 giorni</td>
            </tr>
            <tr>
              <td class="border border-slate-200 p-2.5">Mezzo Secolo</td>
              <td class="border border-slate-200 p-2.5">50 anni</td>
              <td class="border border-slate-200 p-2.5">Circa 18.262 giorni</td>
            </tr>
          </tbody>
        </table>

        <p>Consultate anche gli strumenti corrispondenti in lingua inglese: <a href="/age-calculator/" class="text-emerald-700 underline font-medium">Age Calculator</a>, <a href="/chronological-age-calculator/" class="text-emerald-700 underline font-medium">Chronological Age Calculator</a> e <a href="/date-difference-calculator/" class="text-emerald-700 underline font-medium">Date Difference Calculator</a>.</p>

        <h2 class="text-xl sm:text-2xl font-bold text-slate-900">Edizioni disponibili nelle altre lingue d'Europa</h2>
        <ul class="list-disc pl-6 space-y-1">
          <li>Tedesco: <a href="/de/altersrechner/" class="text-emerald-700 underline">Altersrechner</a></li>
          <li>Spagnolo: <a href="/es/calculadora-de-edad/" class="text-emerald-700 underline">Calculadora de Edad</a></li>
          <li>Francese: <a href="/fr/calculateur-d-age/" class="text-emerald-700 underline">Calculateur d'Âge</a></li>
          <li>Polacco: <a href="/pl/kalkulator-wieku/" class="text-emerald-700 underline">Kalkulator Wieku</a></li>
          <li>Catalogo generale: <a href="/calculators/" class="text-emerald-700 underline">Tutti i Calcolatori Online</a></li>
        </ul>
      </section>
    `,
  },

];
