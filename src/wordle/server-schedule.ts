import { getDictionaryWords, isValidWordleGuess } from './dictionaries';
import {
  analyzeDifficulty,
  decodeStaticDailyChallenge,
  encodeStaticDailyChallenge,
  normalizeWord,
} from './engine';
export { decodeStaticDailyChallenge, encodeStaticDailyChallenge };
import type {
  DailyPuzzleRecord,
  ProgressiveHints,
  PublicDailyPuzzle,
  WordleLang,
} from './types';

/**
 * Epoch start for deterministic ZixTool daily puzzle schedule (Puzzle #1 = 2026-10-01 UTC).
 * This module MUST ONLY be imported by SSR/build pages and Cloudflare Worker server routes,
 * never by client-side Preact islands, keeping future answers out of client bundles.
 */
export const WORDLE_EPOCH_DATE = '2026-10-01';

interface SeedPuzzleItem {
  word: string;
  displayWord?: string;
  category: string;
  definition: string;
  exampleSentence: string;
  generalClue: string;
  strongClue: string;
}

const CURATED_SEEDS: Record<WordleLang, SeedPuzzleItem[]> = {
  en: [
    {
      word: 'CRANE',
      category: 'Noun / Action Verb',
      definition: 'A tall wading bird, or a machine used to lift heavy loads.',
      exampleSentence: 'The construction crew used a tower crane to hoist steel beams.',
      generalClue: 'Think of long-necked birds or towering city construction sites.',
      strongClue: 'Starts like CRATE and describes lifting heavy freight overhead.',
    },
    {
      word: 'AMBER',
      category: 'Noun / Color Adjective',
      definition: 'Fossilized golden tree resin or a warm yellowish-brown color.',
      exampleSentence: 'Prehistoric insects are sometimes preserved inside clear amber.',
      generalClue: 'A warm glowing gemstone or traffic light caution shade.',
      strongClue: 'Think translucent gold resin turning from ancient pine sap.',
    },
    {
      word: 'FLUTE',
      category: 'Musical Instrument',
      definition: 'A high-pitched woodwind instrument played by blowing across an edge.',
      exampleSentence: 'She played the silver flute in the chamber orchestra.',
      generalClue: 'Something heard in classical woodwind sections without reeds.',
      strongClue: 'It shares its name with a tall, narrow champagne glass.',
    },
    {
      word: 'BRISK',
      category: 'Descriptive Adjective',
      definition: 'Quick, energetic, and refreshingly cool or invigorating.',
      exampleSentence: 'We took a brisk morning walk before the rain started.',
      generalClue: 'Often pairs with autumn air or a fast-paced stroll.',
      strongClue: 'Ends in -SK and means lively, sharp, and chilly.',
    },
    {
      word: 'PLUMB',
      category: 'Verb / Carpenter Term',
      definition: 'Vertical and straight, or to measure the depth of water.',
      exampleSentence: 'Check that the door frame is completely plumb with a level.',
      generalClue: 'Carpenters check this alongside level before hanging heavy doors.',
      strongClue: 'Sounds identical to a sweet purple fruit, yet carries a silent final B.',
    },
    {
      word: 'GRACE',
      category: 'Abstract Noun',
      definition: 'Smooth elegance of movement, courtesy, or unhurried poise.',
      exampleSentence: 'The skater glided across the ice with effortless grace.',
      generalClue: 'Refined movement, politeness, or an extra window before a deadline.',
      strongClue: 'Rhymes with SPACE and describes a dancer’s poised motion.',
    },
    {
      word: 'STONE',
      category: 'Natural Material',
      definition: 'Hard solid mineral matter found in rock, pebbles, or masonry.',
      exampleSentence: 'Workers repaired the garden wall using local limestone.',
      generalClue: 'Ancient walls, fruit pits, and stepping paths share this word.',
      strongClue: 'Starts with ST and names rock or a peach pit.',
    },
    {
      word: 'VIVID',
      category: 'Descriptive Adjective',
      definition: 'Producing powerful feelings or crisp, intensely bright images.',
      exampleSentence: 'He kept a vivid memory of his first sunrise over the canyon.',
      generalClue: 'Used for bright colors and memories that feel freshly painted.',
      strongClue: 'Contains two V’s and two I’s in a tight repeating pattern.',
    },
    {
      word: 'MAPLE',
      category: 'Botanical Noun',
      definition: 'A deciduous tree prized for timber, fall foliage, and sweet sap.',
      exampleSentence: 'Sugar maple leaves turn bright crimson every October.',
      generalClue: 'Famous emblem on the Canadian flag and source of breakfast syrup.',
      strongClue: 'A hardwood tree whose five-letter name rhymes with STAPLE.',
    },
    {
      word: 'PIVOT',
      category: 'Noun / Strategy Verb',
      definition: 'A central pin around which something turns, or a strategic shift.',
      exampleSentence: 'The startup made a sharp pivot toward offline privacy tools.',
      generalClue: 'Used in basketball footwork, spreadsheets, and business strategy.',
      strongClue: 'Keeping one foot planted while rotating or changing direction.',
    },
    {
      word: 'SHELF',
      category: 'Household Noun',
      definition: 'A flat horizontal board mounted on a wall or inside a bookcase.',
      exampleSentence: 'Arrange the reference encyclopedias on the top shelf.',
      generalClue: 'Found inside pantries, libraries, and hardware closets.',
      strongClue: 'Starts with SH and holds books or spice jars flat.',
    },
    {
      word: 'GLINT',
      category: 'Noun / Light Verb',
      definition: 'A brief flash of reflected light from a bright or metallic surface.',
      exampleSentence: 'We spotted a silver glint of quartz along the riverbank.',
      generalClue: 'A tiny sparkle off metal, water, or someone’s amused eye.',
      strongClue: 'Rhymes with FLINT and denotes a sudden flash of light.',
    },
    {
      word: 'TRAIL',
      category: 'Noun / Verb',
      definition: 'A beaten path through wilderness, or a track left behind.',
      exampleSentence: 'The cedar-lined trail climbs steadily toward the ridge.',
      generalClue: 'Hikers follow markers along this narrow path in national parks.',
      strongClue: 'Contains a double vowel pair AI and means both path and lag behind.',
    },
    {
      word: 'QUIRK',
      category: 'Character Noun',
      definition: 'An unexpected habit, peculiarity, or subtle twist in behavior.',
      exampleSentence: 'Every vintage mechanical keyboard has its own typing quirk.',
      generalClue: 'An endearing eccentricity or tiny software oddity.',
      strongClue: 'Begins with QU and ends in RK.',
    },
    {
      word: 'FROST',
      category: 'Weather Noun',
      definition: 'A powdery deposit of ice crystals formed when dew freezes.',
      exampleSentence: 'Delicate white frost coated the windshield at dawn.',
      generalClue: 'Appears on grass and glass during clear sub-freezing nights.',
      strongClue: 'Coats windowpanes in winter and pairs with baking icing as a verb.',
    },
    {
      word: 'CEDAR',
      category: 'Botanical Noun',
      definition: 'An evergreen conifer valued for fragrant, rot-resistant wood.',
      exampleSentence: 'Moth-repellent closet liners are often milled from red cedar.',
      generalClue: 'An aromatic timber tree used for chests, shingles, and grilling planks.',
      strongClue: 'Starts with soft C and sounds like SEED-er.',
    },
    {
      word: 'PULSE',
      category: 'Anatomy / Physics',
      definition: 'The rhythmic throb of blood in arteries, or a short burst of energy.',
      exampleSentence: 'The nurse checked the runner’s resting wrist pulse.',
      generalClue: 'Measured on the wrist, in music beats, and in lentil grains.',
      strongClue: 'Rhymes with no common five-letter word and ends in -LSE.',
    },
    {
      word: 'BLAZE',
      category: 'Noun / Verb',
      definition: 'A fiercely burning bright fire, or to mark a hiking route.',
      exampleSentence: 'Firefighters contained the brush blaze before midnight.',
      generalClue: 'A roaring campfire flame or bright trail paint marker.',
      strongClue: 'Features a rare Z in position four and rhymes with GLAZE.',
    },
    {
      word: 'CHOIR',
      category: 'Music Ensemble',
      definition: 'An organized group of singers performing harmony together.',
      exampleSentence: 'The community choir rehearsed winter carols on Thursdays.',
      generalClue: 'Soprano, alto, tenor, and bass voices blend here.',
      strongClue: 'Spelled with CH-O-I-R though pronounced like QUIRE.',
    },
    {
      word: 'DRIFT',
      category: 'Motion Verb / Noun',
      definition: 'To move slowly without steering, or snow piled by wind.',
      exampleSentence: 'Wooden boats gently drift downstream when the current slows.',
      generalClue: 'Snow banks, continent plates, and sideways racing share this term.',
      strongClue: 'Starts with DR and ends with FT.',
    },
    {
      word: 'QUEST',
      category: 'Adventure Noun',
      definition: 'A long, purposeful search or expedition toward a difficult goal.',
      exampleSentence: 'Explorers spent years on a quest to map the deep cave system.',
      generalClue: 'Central theme of folklore journeys and role-playing missions.',
      strongClue: 'Starts with Q followed by U and ends in -EST.',
    },
    {
      word: 'LINEN',
      category: 'Textile Noun',
      definition: 'Crisp breathable fabric woven from the fibers of the flax plant.',
      exampleSentence: 'Lightweight linen shirts stay cool in humid coastal summers.',
      generalClue: 'Summer suits, tablecloths, and hotel sheets are often made from it.',
      strongClue: 'Contains two N’s and comes from flax rather than cotton.',
    },
    {
      word: 'OCEAN',
      category: 'Geography Noun',
      definition: 'A vast expanse of saltwater covering most of Earth’s surface.',
      exampleSentence: 'Pacific currents regulate weather patterns across hemispheres.',
      generalClue: 'Atlantic, Pacific, and Indian are famous examples.',
      strongClue: 'Starts with O and spans five continents.',
    },
    {
      word: 'SPARK',
      category: 'Noun / Verb',
      definition: 'A tiny fiery particle thrown off by friction or electricity.',
      exampleSentence: 'Dry tinder caught the very first spark from the flint.',
      generalClue: 'Ignites campfires, engines, or sudden creative inspiration.',
      strongClue: 'Ends in -ARK and starts an electrical arc or good idea.',
    },
    {
      word: 'THORN',
      category: 'Botanical Noun',
      definition: 'A sharp stiff woody spine growing on a stem or branch.',
      exampleSentence: 'Thick leather gloves protect gardeners from rose thorns.',
      generalClue: 'Protects blackberry brambles and rose stems from grazing animals.',
      strongClue: 'A sharp plant defense rhyming with HORN.',
    },
    {
      word: 'BADGE',
      category: 'Object Noun',
      definition: 'A pinned emblem or pass worn to show rank, membership, or access.',
      exampleSentence: 'Visitors scanned their security badge at the lobby turnstile.',
      generalClue: 'Scouts earn them, officers wear them, offices scan them.',
      strongClue: 'Ends in -DGE like JUDGE and marks identity.',
    },
    {
      word: 'PRISM',
      category: 'Science Noun',
      definition: 'A transparent wedge that refracts white light into a rainbow spectrum.',
      exampleSentence: 'Sunlight through the glass prism cast bands of violet and red.',
      generalClue: 'Physics labs use this faceted glass solid to split light.',
      strongClue: 'Only has one standard vowel (I) and ends in -ISM.',
    },
    {
      word: 'GROVE',
      category: 'Landscape Noun',
      definition: 'A small woodland cluster of trees without heavy undergrowth.',
      exampleSentence: 'We rested beneath an olive grove overlooking the valley.',
      generalClue: 'Citrus farmers plant orange trees in neat rows here.',
      strongClue: 'Starts with GR and rhymes with STOVE.',
    },
    {
      word: 'MIRTH',
      category: 'Emotion Noun',
      definition: 'Lighthearted amusement accompanied by genuine laughter.',
      exampleSentence: 'The storyteller’s harmless joke filled the room with mirth.',
      generalClue: 'Cheerfulness and merry laughter in formal prose.',
      strongClue: 'Rhymes with BIRTH and EARTH.',
    },
    {
      word: 'SHORE',
      category: 'Geography Noun',
      definition: 'The land edge bordering an ocean, lake, or broad river.',
      exampleSentence: 'Sandpipers scurried back and forth along the wet shore.',
      generalClue: 'Where breaking waves meet pebbles or sand.',
      strongClue: 'Rhymes with MORE and names coastal land.',
    },
    {
      word: 'TIGER',
      category: 'Wildlife Noun',
      definition: 'A large striped apex feline native to Asian forests and grasslands.',
      exampleSentence: 'Conservation reserves protect Bengal tiger corridors.',
      generalClue: 'Orange coat with bold vertical dark stripes.',
      strongClue: 'The largest wild cat species on Earth.',
    },
    {
      word: 'CANDY',
      category: 'Food Noun',
      definition: 'Sweet confections made primarily from sugar, syrup, or chocolate.',
      exampleSentence: 'Caramel apple candy filled the autumn street fair stalls.',
      generalClue: 'Caramels, peppermints, and hard drops belong in this category.',
      strongClue: 'Rhymes with HANDY and SANDY.',
    },
    {
      word: 'RHYME',
      category: 'Language Noun',
      definition: 'Correspondence of ending sounds between lines of verse or words.',
      exampleSentence: 'Nursery verses rely on crisp rhyme to help children memorize lines.',
      generalClue: 'Poets pair matching word endings with this device.',
      strongClue: 'Contains zero A/E/I/O/U vowels until the silent trailing E, relying on Y.',
    },
    {
      word: 'SCOUT',
      category: 'Noun / Verb',
      definition: 'Someone sent ahead to gather terrain or talent information.',
      exampleSentence: 'Sports teams send a regional scout to watch college prospects.',
      generalClue: 'Surveys trails ahead of hikers or evaluates rookies for teams.',
      strongClue: 'Shares an OU pair with ABOUT and SHOUT.',
    },
    {
      word: 'NOVEL',
      category: 'Noun / Adjective',
      definition: 'A full-length fictional book, or refreshingly original and new.',
      exampleSentence: 'Her debut mystery novel spent four weeks on the reading list.',
      generalClue: 'Found in bookstores and patent applications alike.',
      strongClue: 'Five letters meaning both a long story and unusually fresh.',
    },
    {
      word: 'WHEEL',
      category: 'Mechanical Noun',
      definition: 'A circular frame revolving on an axle for vehicles or steering.',
      exampleSentence: 'Bicyclists true a bent wheel by tightening individual spokes.',
      generalClue: 'Essential circular invention on carts, clocks, and ships.',
      strongClue: 'Contains a double EE in the middle.',
    },
    {
      word: 'CLOUD',
      category: 'Weather / Tech',
      definition: 'A visible floating mass of condensed water droplets or ice crystals.',
      exampleSentence: 'Afternoon cumulus clouds shadowed the meadow.',
      generalClue: 'Drifts across blue skies or refers to remote data centers.',
      strongClue: 'Rhymes with LOUD and PROUD.',
    },
    {
      word: 'PLANT',
      category: 'Botany / Verb',
      definition: 'A living green organism rooted in soil, or to place seeds to grow.',
      exampleSentence: 'Water indoor ferns once the topsoil feels dry.',
      generalClue: 'Uses sunlight for photosynthesis and starts gardens.',
      strongClue: 'Starts with PL and ends in NT.',
    },
    {
      word: 'SCALE',
      category: 'Measurement / Music',
      definition: 'A graduated measuring system, weighing device, or sequence of notes.',
      exampleSentence: 'Calibrate the digital kitchen scale before weighing flour.',
      generalClue: 'Shared by maps, reptiles, weighing tools, and pianos.',
      strongClue: 'Starts with SC and rhymes with WHALE.',
    },
    {
      word: 'SMART',
      category: 'Adjective',
      definition: 'Quick-witted, tidy in appearance, or electronically automated.',
      exampleSentence: 'Choosing a common-consonant opener is a smart starting move.',
      generalClue: 'Describes sharp minds and connected thermostats.',
      strongClue: 'Starts with SM and ends like CHART.',
    },
    {
      word: 'PEARL',
      category: 'Gemstone Noun',
      definition: 'A smooth iridescent sphere formed gradually inside oysters.',
      exampleSentence: 'Cultured freshwater pearls shimmer softly under warm light.',
      generalClue: 'A classic ocean gem without facets.',
      strongClue: 'Contains the EA vowel pair and rhymes with SWIRL.',
    },
    {
      word: 'COMET',
      category: 'Astronomy Noun',
      definition: 'An icy solar-system body that displays a glowing coma and tail near the sun.',
      exampleSentence: 'Amateur astronomers photographed the green comet before sunrise.',
      generalClue: 'Orbits the sun with a bright dusty tail.',
      strongClue: 'Starts with CO and visits the inner sky periodically.',
    },
    {
      word: 'TORCH',
      category: 'Object Noun',
      definition: 'A portable flame or battery-powered beam held in the hand.',
      exampleSentence: 'British hikers carry an LED torch inside winter packs.',
      generalClue: 'Held at relay ceremonies or used to light dark caves.',
      strongClue: 'Ends in -RCH like PORCH and MARCH.',
    },
    {
      word: 'OLIVE',
      category: 'Food / Color',
      definition: 'A small Mediterranean fruit pressed for cooking oil, or muted green.',
      exampleSentence: 'Pressing ripe fruit cold yields extra-virgin olive oil.',
      generalClue: 'Symbolic peace branch tree and pantry staple.',
      strongClue: 'Starts with O and ends with a silent E.',
    },
    {
      word: 'DELTA',
      category: 'Geography / Math',
      definition: 'A triangular river-mouth deposit, or change between two quantities.',
      exampleSentence: 'Migratory birds winter across the fertile river delta.',
      generalClue: 'Greek fourth letter representing measurable difference.',
      strongClue: 'Starts with D and forms where rivers meet the sea.',
    },
    {
      word: 'FAITH',
      category: 'Abstract Noun',
      definition: 'Complete trust, confidence, or steadfast belief in someone or a principle.',
      exampleSentence: 'Long-term testing built public faith in local browser tools.',
      generalClue: 'Deep confidence without needing constant proof.',
      strongClue: 'Contains AI in the middle and ends with TH.',
    },
    {
      word: 'AUDIO',
      category: 'Media Noun',
      definition: 'Recorded, transmitted, or reproduced sound waves and speech.',
      exampleSentence: 'Check microphone levels before recording podcast audio.',
      generalClue: 'Sound signals—and a famous four-vowel Wordle opening guess.',
      strongClue: 'Contains four distinct vowels and only one consonant (D).',
    },
    {
      word: 'BRUSH',
      category: 'Tool / Verb',
      definition: 'Bristles mounted on a handle for painting, hair care, or cleaning.',
      exampleSentence: 'Rinse the watercolor brush clean between dark pigments.',
      generalClue: 'Artists, barbers, and sweepers keep one close.',
      strongClue: 'Ends in -USH and can also mean dense undergrowth.',
    },
    {
      word: 'STARE',
      category: 'Verb / Noun',
      definition: 'To look fixedly with wide-open eyes without blinking away.',
      exampleSentence: 'Cats often stare quietly out sunny apartment windows.',
      generalClue: 'A steady, unblinking gaze—and a top consonant-vowel opener.',
      strongClue: 'Anagram of RATES and TEARS.',
    },
    {
      word: 'CROWN',
      category: 'Object / Anatomy',
      definition: 'A ceremonial headdress, the top of the head, or top foliage of a tree.',
      exampleSentence: 'Oak seedlings slowly expand into a broad forest crown.',
      generalClue: 'Monarchs, teeth, and tall trees all have one.',
      strongClue: 'Rhymes with BROWN and DOWN.',
    },
    {
      word: 'CHALK',
      category: 'Mineral Noun',
      definition: 'Soft white porous limestone used on blackboards or gym hands.',
      exampleSentence: 'Rock climbers dusted their palms with magnesium chalk.',
      generalClue: 'Found along coastal white cliffs and classroom boards.',
      strongClue: 'Carries a silent L right before K, rhyming with WALK.',
    },
    {
      word: 'MANGO',
      category: 'Tropical Fruit',
      definition: 'A sweet, golden fibrous tropical stone fruit with bright orange flesh.',
      exampleSentence: 'Diced ripe mango brightens spicy summer salads.',
      generalClue: 'Juicy summer drupe popular in smoothies and chutneys.',
      strongClue: 'Starts with M and ends with O.',
    },
    {
      word: 'STORM',
      category: 'Weather Noun',
      definition: 'A violent atmospheric disturbance bringing strong winds and heavy rain.',
      exampleSentence: 'Coastal ferries docked early ahead of the autumn storm.',
      generalClue: 'Thunder, lightning, and sudden gusts mark its arrival.',
      strongClue: 'Starts with ST and rhymes with WARM.',
    },
    {
      word: 'BLUNT',
      category: 'Adjective',
      definition: 'Having a dull, unsharpened edge, or speaking straightforwardly.',
      exampleSentence: 'Trim thick cardboard slowly if your scissors feel blunt.',
      generalClue: 'The opposite of razor-sharp or diplomatically sugarcoated.',
      strongClue: 'Ends in -UNT and starts with BL.',
    },
    {
      word: 'CRISP',
      category: 'Adjective',
      definition: 'Firm, brittle, and pleasantly fresh—like cold air or toasted bread.',
      exampleSentence: 'Roasting potatoes hot gives them a golden, crisp exterior.',
      generalClue: 'Fresh autumn mornings, folded dollar bills, and crunchy crackers.',
      strongClue: 'Starts with CR and ends with SP.',
    },
    {
      word: 'SLATE',
      category: 'Geology / Verb',
      definition: 'Fine-grained dark rock splitting cleanly into roofing tiles, or to schedule.',
      exampleSentence: 'Historic cottages along the coast still use grey slate roofs.',
      generalClue: 'A classic dark grey stone tile and top statistical Wordle opener.',
      strongClue: 'Shares letters with STALE, LEAST, and TALES.',
    },
    {
      word: 'BENCH',
      category: 'Furniture Noun',
      definition: 'A long sturdy seat for multiple people, or a heavy workbench.',
      exampleSentence: 'Woodworkers clamp boards tightly onto a thick maple bench.',
      generalClue: 'Park paths, courtrooms, and workshops all rely on this seat.',
      strongClue: 'Ends in -NCH and starts with B.',
    },
    {
      word: 'HONEY',
      category: 'Natural Food',
      definition: 'Sweet golden nectar transformed and stored by bees inside comb.',
      exampleSentence: 'Warm tea with lemon and raw clover honey soothes a dry throat.',
      generalClue: 'Produced inside hives from flower blossoms.',
      strongClue: 'Ends with -EY like MONEY.',
    },
    {
      word: 'TROUT',
      category: 'Wildlife Noun',
      definition: 'A freshwater fish closely related to salmon, prized in cold streams.',
      exampleSentence: 'Clear mountain brooks sustain healthy rainbow trout.',
      generalClue: 'Anglers cast flies into cold alpine rivers hoping to spot one.',
      strongClue: 'Bookended by T at positions one and five.',
    },
    {
      word: 'FRAME',
      category: 'Structural Noun',
      definition: 'A rigid border supporting a picture, bicycle, window, or building.',
      exampleSentence: 'Steel tubing gives commuter bicycles a stiff, durable frame.',
      generalClue: 'Surrounds paintings, eyeglasses, and video sequences.',
      strongClue: 'Starts with FR and rhymes with FLAME.',
    },
    {
      word: 'STEEL',
      category: 'Metal Alloy',
      definition: 'A hard, strong alloy of iron with small controlled amounts of carbon.',
      exampleSentence: 'Stainless steel kitchen knives resist rust for decades.',
      generalClue: 'Backbone of bridges, skyscrapers, and cutlery.',
      strongClue: 'Features a double EE before L.',
    },
    {
      word: 'SWIRL',
      category: 'Motion Verb / Noun',
      definition: 'To move in a twisting spiral or curling eddy.',
      exampleSentence: 'Autumn leaves swirl across the quiet cobblestone courtyard.',
      generalClue: 'A spiral motion seen in marble cake, soft-serve, and streams.',
      strongClue: 'Only one standard vowel (I) nestled between W and R.',
    },
    {
      word: 'QUART',
      category: 'Measurement Unit',
      definition: 'A liquid or dry volume unit equal to one quarter of a gallon.',
      exampleSentence: 'Buy one quart of fresh buttermilk for the weekend pancake batch.',
      generalClue: 'Measuring two pints in US kitchen recipes.',
      strongClue: 'Literally shares its root with QUARTER.',
    },
    {
      word: 'TRACE',
      category: 'Verb / Noun',
      definition: 'To follow faint clues back to an origin, or copy lines through thin paper.',
      exampleSentence: 'Historians can trace coastal trade routes from pottery shards.',
      generalClue: 'Tiny clue, drawing technique, and elite Wordle starting word.',
      strongClue: 'Rearranging its letters forms CRATE and CARTE.',
    },
    {
      word: 'VAPOR',
      category: 'Science Noun',
      definition: 'A substance diffused or suspended in air, normally liquid or solid.',
      exampleSentence: 'Cool mirror glass collects warm steam vapor right away.',
      generalClue: 'Invisible moisture or mist rising off warm lakes.',
      strongClue: 'Starts with V and ends in -OR.',
    },
  ],

  fr: [
    {
      word: 'CRANE',
      displayWord: 'CRÂNE',
      category: 'Nom masculin',
      definition: 'Boîte osseuse protégeant le cerveau chez les vertébrés.',
      exampleSentence: 'Le casque de vélo protège efficacement le crâne en cas de chute.',
      generalClue: 'Une partie essentielle du squelette humain tout en haut du corps.',
      strongClue: 'Commence par CR et porte un accent circonflexe sur le A.',
    },
    {
      word: 'ECOLE',
      displayWord: 'ÉCOLE',
      category: 'Nom féminin',
      definition: 'Établissement où l’on dispense un enseignement collectif.',
      exampleSentence: 'Les élèves retrouvent leurs camarades devant l’école primaire.',
      generalClue: 'Lieu d’apprentissage quotidien pour les enfants et étudiants.',
      strongClue: 'Commence par É et se termine par OLE.',
    },
    {
      word: 'FLEUR',
      category: 'Nom féminin',
      definition: 'Organe coloré et souvent parfumé des plantes à graines.',
      exampleSentence: 'Une fleur de cerisier annonce les premiers jours du printemps.',
      generalClue: 'Elle s’ouvre au soleil dans un jardin ou un bouquet.',
      strongClue: 'Commence par FL et se termine par EUR.',
    },
    {
      word: 'LIVRE',
      category: 'Nom / Verbe',
      definition: 'Ouvrage imprimé composé de pages reliées, ou verbe livrer.',
      exampleSentence: 'Elle lit un chapitre de son livre avant de dormir.',
      generalClue: 'On en emprunte à la bibliothèque ou on en offre en librairie.',
      strongClue: 'Cinq lettres qui désignent autant un roman qu’une unité ancienne.',
    },
    {
      word: 'NUAGE',
      category: 'Nom masculin',
      definition: 'Amas visible de fines gouttelettes d’eau ou de cristaux de glace dans le ciel.',
      exampleSentence: 'Un épais nuage gris glisse lentement devant le soleil.',
      generalClue: 'On lève les yeux au ciel pour observer ses formes changeantes.',
      strongClue: 'Contient trois voyelles et commence par NU-.',
    },
    {
      word: 'PLAGE',
      category: 'Nom féminin',
      definition: 'Étendue de sable ou de galets au bord de la mer ou d’un lac.',
      exampleSentence: 'Les promeneurs longent la plage déserte à marée basse.',
      generalClue: 'Destination estivale où se rencontrent sable et vagues.',
      strongClue: 'Rime avec IMAGE et PAGE.',
    },
    {
      word: 'TRAIN',
      category: 'Nom masculin',
      definition: 'Convoi ferroviaire de voitures ou wagons tirés sur des rails.',
      exampleSentence: 'Le train régional quitte la gare avec une ponctualité parfaite.',
      generalClue: 'Moyen de transport rapide circulant sur voie ferrée.',
      strongClue: 'Mot courant de cinq lettres très apprécié comme premier essai.',
    },
    {
      word: 'OMBRE',
      category: 'Nom féminin',
      definition: 'Zone sombre créée lorsqu’un corps intercepte la lumière.',
      exampleSentence: 'Les randonneurs s’assoient à l’ombre d’un grand chêne.',
      generalClue: 'Elle vous suit partout par journée ensoleillée.',
      strongClue: 'Commence par O et se termine par -BRE.',
    },
    {
      word: 'PIANO',
      category: 'Instrument de musique',
      definition: 'Instrument à clavier et à cordes frappées par de petits marteaux.',
      exampleSentence: 'Le pianiste accorde son piano à queue avant le récital.',
      generalClue: 'Ses 88 touches noires et blanches résonnent en solo ou en concerto.',
      strongClue: 'Désigne aussi une nuance douce en musique italienne.',
    },
    {
      word: 'TIGRE',
      category: 'Animal sauvage',
      definition: 'Grand félin rayé d’Asie au pelage fauve traversé de bandes sombres.',
      exampleSentence: 'Le tigre chasse silencieusement à travers les hautes herbes.',
      generalClue: 'Le plus imposant des félins sauvages, reconnaissable à ses rayures.',
      strongClue: 'Rime avec AIGRE et commence par TI-.',
    },
    {
      word: 'VALSE',
      category: 'Danse / Musique',
      definition: 'Danse de salon à trois temps où les couples tournent en glissant.',
      exampleSentence: 'L’orchestre entame une valse lente sous les lustres de la salle.',
      generalClue: 'Rythme célèbre en trois temps associé à Vienne.',
      strongClue: 'Commence par V et finit par -SE.',
    },
    {
      word: 'SABLE',
      category: 'Matière naturelle',
      definition: 'Ensemble de fins grains minéraux issus de l’érosion des roches.',
      exampleSentence: 'Les dunes de sable doré s’étirent face à l’Atlantique.',
      generalClue: 'Remplit les sabliers et recouvre le littoral.',
      strongClue: 'Rime avec TABLE et FABLE.',
    },
    {
      word: 'PHARE',
      category: 'Construction / Auto',
      definition: 'Tour côtière équipée d’un feu puissant guidant les navires.',
      exampleSentence: 'Le phare breton balaie la mer toutes les cinq secondes.',
      generalClue: 'Éclaire la côte la nuit ou la route devant une voiture.',
      strongClue: 'Débute par PH (son F) et se termine par -RE.',
    },
    {
      word: 'CRIME',
      category: 'Nom masculin',
      definition: 'Infraction grave punie par la loi ou acte moralement répréhensible.',
      exampleSentence: 'L’inspecteur reconstitue la chronologie dans ce roman policier.',
      generalClue: 'Au cœur des romans noirs et enquêtes judiciaires.',
      strongClue: 'Anagramme de MERCI.',
    },
    {
      word: 'TABLE',
      category: 'Mobilier',
      definition: 'Meuble composé d’un plateau horizontal posé sur un ou plusieurs pieds.',
      exampleSentence: 'Toute la famille dresse la table pour le repas du dimanche.',
      generalClue: 'On y pose assiettes, cahiers ou ordinateurs.',
      strongClue: 'Désigne aussi un tableau mathématique ou un index.',
    },
    {
      word: 'GLACE',
      category: 'Nom féminin',
      definition: 'Eau gelée solide, dessert glacé ou grand miroir encadré.',
      exampleSentence: 'Un sorbet rafraîchissant vaut souvent une belle glace à la vanille.',
      generalClue: 'Fond au soleil sur une route d’hiver ou dans un cornet.',
      strongClue: 'Commence par GL et finit par -CE.',
    },
    {
      word: 'CHAUD',
      category: 'Adjectif',
      definition: 'Qui possède ou dégage une température élevée.',
      exampleSentence: 'Un bol de chocolat chaud réchauffe vite après la randonnée.',
      generalClue: 'Contraire exact de froid.',
      strongClue: 'Cinq lettres se terminant par un D muet.',
    },
    {
      word: 'FORET',
      displayWord: 'FORÊT',
      category: 'Géographie',
      definition: 'Vaste étendue boisée peuplée de grands arbres et de sous-bois.',
      exampleSentence: 'Les sentiers serpentent paisiblement à travers la forêt domaniale.',
      generalClue: 'Poumon vert peuplé de chênes, hêtres et fougères.',
      strongClue: 'S’écrit avec un accent circonflexe sur le E.',
    },
    {
      word: 'MONDE',
      category: 'Nom masculin',
      definition: 'L’ensemble de la Terre, de l’humanité ou un groupe social.',
      exampleSentence: 'Ce navigateur a bouclé le tour du monde en solitaire.',
      generalClue: 'Désigne notre planète entière ou une foule animée.',
      strongClue: 'Rime avec RONDE et ONDE.',
    },
    {
      word: 'BRUIT',
      category: 'Nom masculin',
      definition: 'Son irrégulier, tapage ou rumeur qui circule.',
      exampleSentence: 'Le bruit des vagues berce doucement la maison côtière.',
      generalClue: 'Ce qu’on essaie d’atténuer dans une salle de lecture.',
      strongClue: 'Finit par un T silencieux et rime avec FRUIT.',
    },
    {
      word: 'FRUIT',
      category: 'Alimentation / Botanique',
      definition: 'Organe végétal sucré ou comestible contenant les graines.',
      exampleSentence: 'La pomme est un fruit d’automne très apprécié en tarte.',
      generalClue: 'Poussant sur un arbre ou né d’un effort patient.',
      strongClue: 'Quatre lettres de fin identiques à BRUIT.',
    },
    {
      word: 'COEUR',
      displayWord: 'CŒUR',
      category: 'Anatomie',
      definition: 'Organe musculaire central qui propulse le sang dans le corps.',
      exampleSentence: 'Le coureur surveille le rythme de son cœur en montée.',
      generalClue: 'Symbole universel d’affection et couleur d’atout aux cartes.',
      strongClue: 'S’écrit avec C-O-E-U-R (ou la ligature œ).',
    },
    {
      word: 'LAMPE',
      category: 'Objet du quotidien',
      definition: 'Appareil d’éclairage électrique ou à flamme posé ou suspendu.',
      exampleSentence: 'Allumez la lampe de bureau pour lire sans fatiguer vos yeux.',
      generalClue: 'On l’allume à la tombée du jour à côté du fauteuil.',
      strongClue: 'Commence par L et se termine par -PE.',
    },
    {
      word: 'REINE',
      category: 'Titre / Échecs',
      definition: 'Souveraine d’un royaume ou pièce maîtresse au jeu d’échecs.',
      exampleSentence: 'L’abeille reine assure la cohésion de toute la ruche.',
      generalClue: 'On la retrouve dans la ruche, la couronne et sur l’échiquier.',
      strongClue: 'Contient deux E et un EI central.',
    },
    {
      word: 'PERLE',
      category: 'Objet / Bijou',
      definition: 'Petite concrétion nacrée brillante formée dans certains coquillages.',
      exampleSentence: 'Un collier d’une rare beauté composé de perles d’huître.',
      generalClue: 'Ronde, nacrée, parfois aussi une goutte de rosée.',
      strongClue: 'Commence par P et compte deux E.',
    },
    {
      word: 'BOITE',
      displayWord: 'BOÎTE',
      category: 'Contenant',
      definition: 'Récipient rigide muni souvent d’un couvercle pour ranger des objets.',
      exampleSentence: 'Range les anciens timbres dans cette petite boîte en métal.',
      generalClue: 'Sert aux cadeaux, aux chaussures ou au courrier.',
      strongClue: 'Porte un accent circonflexe sur le I.',
    },
    {
      word: 'NEIGE',
      category: 'Météo',
      definition: 'Précipitation hivernale constituée de flocons blancs glacés.',
      exampleSentence: 'Une fine couche de neige recouvre les sommets dès novembre.',
      generalClue: 'Tombe en silence par températures négatives.',
      strongClue: 'Commence par N et contient deux E.',
    },
    {
      word: 'PLUME',
      category: 'Nature / Écriture',
      definition: 'Élément léger recouvrant les oiseaux, jadis utilisé pour écrire.',
      exampleSentence: 'Cet écrivain possède une plume précise et pleine d’esprit.',
      generalClue: 'Symbole de légèreté et d’écriture littéraire.',
      strongClue: 'Rime avec BRUME et ENCLUME.',
    },
    {
      word: 'AVION',
      category: 'Transport',
      definition: 'Aéronef muni d’ailes fixes et de moteurs pour voler dans les airs.',
      exampleSentence: 'L’avion amorce sa descente vers la piste côtière.',
      generalClue: 'Relie les continents à haute altitude.',
      strongClue: 'Débute par AV et comporte trois voyelles.',
    },
    {
      word: 'CHIEN',
      category: 'Animal domestique',
      definition: 'Mammifère carnivore fidèle, domestiqué depuis des millénaires.',
      exampleSentence: 'Le chien remue la queue devant la porte dès le matin.',
      generalClue: 'Le meilleur compagnon de promenade à quatre pattes.',
      strongClue: 'Anagramme de NICHE (sans le E? non, avec CHIEN / NICHE!).',
    },
    {
      word: 'ORAGE',
      category: 'Météo',
      definition: 'Perturbation atmosphérique marquée par éclairs, tonnerre et rafales.',
      exampleSentence: 'Un orage d’été rafraîchit soudainement toute la vallée.',
      generalClue: 'Grondements du ciel par chaleur lourde.',
      strongClue: 'Commence par O et se termine par -AGE.',
    },
    {
      word: 'METRO',
      displayWord: 'MÉTRO',
      category: 'Transport urbain',
      definition: 'Chemin de fer urbain majoritairement souterrain à fréquence rapide.',
      exampleSentence: 'Prends la ligne 4 du métro pour traverser le centre sans embouteillage.',
      generalClue: 'Transporte des millions de citadins sous les boulevards.',
      strongClue: 'Rime avec RÉTRO.',
    },
    {
      word: 'SUCRE',
      category: 'Alimentation',
      definition: 'Substance cristalline au goût doux extraite de la canne ou betterave.',
      exampleSentence: 'Ajoute peu de sucre pour préserver l’acidité des fruits rouges.',
      generalClue: 'Indispensable en pâtisserie et dans certaines confitures.',
      strongClue: 'Commence par SU et se termine par -CRE.',
    },
    {
      word: 'ROUGE',
      category: 'Couleur',
      definition: 'Couleur vive de la fraise mûre, du coquelicot ou du feu d’arrêt.',
      exampleSentence: 'Le soleil couchant teinte l’horizon d’un rouge profond.',
      generalClue: 'Couleur chaude dominante sur les feux tricolores.',
      strongClue: 'Cinq lettres se terminant par -GE.',
    },
    {
      word: 'PISTE',
      category: 'Nom féminin',
      definition: 'Trace au sol, chemin damé ou voie réservée aux avions et coureurs.',
      exampleSentence: 'Les skieurs descendent la piste bleue sous un ciel dégagé.',
      generalClue: 'Indice suivi par un détective ou voie de ski et d’athlétisme.',
      strongClue: 'Démarre par P et finit par -STE.',
    },
    {
      word: 'MUSEE',
      displayWord: 'MUSÉE',
      category: 'Culture',
      definition: 'Lieu consacré à la conservation et l’exposition d’œuvres et collections.',
      exampleSentence: 'Le musée municipal expose de superbes sculptures en marbre.',
      generalClue: 'Abrite tableaux, fossiles et trésors historiques.',
      strongClue: 'Se termine par ÉE.',
    },
    {
      word: 'GARDE',
      category: 'Nom / Verbe',
      definition: 'Action de veiller sur quelqu’un ou posture défensive.',
      exampleSentence: 'Le gardien monte la garde devant l’ancienne citadelle.',
      generalClue: 'Veille de nuit, poste défensif ou verbe conserver.',
      strongClue: 'Commence par G et rime avec TARDE.',
    },
    {
      word: 'CARTE',
      category: 'Nom féminin',
      definition: 'Représentation géographique, feuille de menu ou carte à jouer.',
      exampleSentence: 'Dépliez la carte topographique avant d’emprunter le col.',
      generalClue: 'Guide les voyageurs ou sert au restaurant et aux jeux.',
      strongClue: 'Anagramme parfaite de TRACE.',
    },
    {
      word: 'SALON',
      category: 'Habitat',
      definition: 'Pièce principale dédiée à la détente et à la réception des invités.',
      exampleSentence: 'Une grande bibliothèque habille le mur du salon lumineux.',
      generalClue: 'On y installe canapé et table basse.',
      strongClue: 'Finit par -LON et désigne aussi une foire d’exposition.',
    },
    {
      word: 'VERRE',
      category: 'Matière / Récipient',
      definition: 'Matière minérale transparente ou récipient pour boire.',
      exampleSentence: 'Versez l’eau fraîche dans un grand verre propre.',
      generalClue: 'Transparent et fragile, il compose aussi les vitres.',
      strongClue: 'Contient deux R consécutifs au milieu.',
    },
    {
      word: 'POMME',
      category: 'Fruit',
      definition: 'Fruit rond croquant du pommier à pépins, vert, jaune ou rouge.',
      exampleSentence: 'Rien ne vaut une tarte fine aux pommes tiède.',
      generalClue: 'Fruit emblématique de Normandie et des compotes maison.',
      strongClue: 'Double M en positions 3 et 4.',
    },
    {
      word: 'PORTE',
      category: 'Architecture / Verbe',
      definition: 'Panneau mobile permettant d’entrer ou sortir d’une pièce.',
      exampleSentence: 'Pense à bien fermer la porte d’entrée avant de partir.',
      generalClue: 'Munie d’une poignée et d’une serrure.',
      strongClue: 'Partage quatre lettres avec MORTE et FORTE.',
    },
    {
      word: 'TEMPS',
      category: 'Nom masculin',
      definition: 'Durée mesurable des événements ou état météorologique du ciel.',
      exampleSentence: 'Le temps se dégage enfin au-dessus de la baie.',
      generalClue: 'Se mesure en secondes ou en bulletins météo.',
      strongClue: 'Contient un M avant P et se termine par S.',
    },
    {
      word: 'CHANT',
      category: 'Musique',
      definition: 'Suite de sons modulés émis par la voix humaine ou les oiseaux.',
      exampleSentence: 'Le chant matinal des merles résonne dès l’aube.',
      generalClue: 'Art vocal exercé en chorale ou en opéra.',
      strongClue: 'S’achève par -NT comme VENT.',
    },
    {
      word: 'ROUTE',
      category: 'Transport / Voie',
      definition: 'Voie terrestre aménagée reliant villages et métropoles.',
      exampleSentence: 'La route côtière offre une vue imprenable sur les falaises.',
      generalClue: 'On l’emprunte en voiture ou à vélo.',
      strongClue: 'Rime avec DOUTE et GOUTTE.',
    },
    {
      word: 'POUCE',
      category: 'Anatomie / Mesure',
      definition: 'Le plus gros et le plus mobile des cinq doigts de la main.',
      exampleSentence: 'Un léger coup de pouce suffit parfois à débloquer un projet.',
      generalClue: 'Doigt opposable précieux pour saisir les objets.',
      strongClue: 'Rime avec DOUCE et MOUSSE.',
    },
    {
      word: 'MATIN',
      category: 'Moment du jour',
      definition: 'Première partie de la journée, du lever du soleil jusqu’à midi.',
      exampleSentence: 'Le marché s’anime dès sept heures du matin.',
      generalClue: 'Période du petit-déjeuner et des premières lueurs.',
      strongClue: 'Rime avec SATIN et PATIN.',
    },
    {
      word: 'SOEUR',
      displayWord: 'SŒUR',
      category: 'Famille',
      definition: 'Fille née des mêmes parents qu’une autre personne.',
      exampleSentence: 'Ma sœur prépare une exposition photographique cet hiver.',
      generalClue: 'Membre proche de la fratrie.',
      strongClue: 'Même fin en -OEUR que CŒUR.',
    },
    {
      word: 'RIVAL',
      category: 'Nom / Adjectif',
      definition: 'Personne ou équipe en compétition directe pour un même objectif.',
      exampleSentence: 'Les deux clubs rivaux se disputent la première place du classement.',
      generalClue: 'Adversaire sportif ou concurrent commercial.',
      strongClue: 'S’écrit de façon identique en français et en anglais.',
    },
    {
      word: 'ARBRE',
      category: 'Botanique',
      definition: 'Grand végétal ligneux muni d’un tronc, de branches et de feuilles.',
      exampleSentence: 'Ce vieil arbre offre son abri aux oiseaux depuis cent ans.',
      generalClue: 'Possède racines profondes, tronc et feuillage.',
      strongClue: 'Contient deux R et deux voyelles en bout de mot.',
    },
    {
      word: 'HERBE',
      category: 'Botanique',
      definition: 'Plante basse à tige tendre et généralement verte formant les prés.',
      exampleSentence: 'La rosée brille sur l’herbe fraîche au lever du jour.',
      generalClue: 'Recouvre pelouses, prairies et alpages.',
      strongClue: 'Commence par un H muet.',
    },
    {
      word: 'TERRE',
      category: 'Planète / Matière',
      definition: 'Planète bleue que nous habitons, ou sol fertile où poussent les plantes.',
      exampleSentence: 'Les jardiniers préparent la terre avant les semis du printemps.',
      generalClue: 'Notre planète et le sol nourricier sous nos pas.',
      strongClue: 'Rime avec VERRE avec un double R central.',
    },
    {
      word: 'MONTE',
      category: 'Verbe',
      definition: 'Action de s’élever vers un point plus haut ou d’assembler.',
      exampleSentence: 'La température monte rapidement en début d’après-midi.',
      generalClue: 'Forme conjuguée du verbe monter.',
      strongClue: 'Commence par MON- et finit par TE.',
    },
    {
      word: 'VAGUE',
      category: 'Nature / Adjectif',
      definition: 'Ondulation soulevée à la surface d’une mer, ou idée imprécise.',
      exampleSentence: 'Les surfeurs attendent la plus belle vague de la série.',
      generalClue: 'Vient s’échouer sur la plage en écume blanche.',
      strongClue: 'Rime avec BAGUE.',
    },
    {
      word: 'BANAL',
      category: 'Adjectif',
      definition: 'Commun, ordinaire, sans originalité ni caractère exceptionnel.',
      exampleSentence: 'Un détail en apparence banal a permis de résoudre l’énigme.',
      generalClue: 'Qualifie quelque chose de très ordinaire ou déjà vu.',
      strongClue: 'Double A et identique en anglais.',
    },
    {
      word: 'OCEAN',
      displayWord: 'OCÉAN',
      category: 'Géographie',
      definition: 'Immense étendue d’eau salée séparant les continents terrestres.',
      exampleSentence: 'Les alizés soufflent régulièrement au-dessus de l’océan Atlantique.',
      generalClue: 'Atlantique, Pacifique ou Indien.',
      strongClue: 'Débute par O et porte un É en troisième position.',
    },
    {
      word: 'BRUME',
      category: 'Météo',
      definition: 'Brouillard léger réduisant doucement la visibilité matinale.',
      exampleSentence: 'Une fine brume flotte au-dessus de la rivière encore calme.',
      generalClue: 'Voile léger entre nuage bas et brouillard.',
      strongClue: 'Rime avec PLUME et ÉCUME.',
    },
    {
      word: 'ECRAN',
      displayWord: 'ÉCRAN',
      category: 'Technologie',
      definition: 'Surface plane affichant images, textes et interfaces numériques.',
      exampleSentence: 'Réduis la luminosité de ton écran pour travailler le soir.',
      generalClue: 'Présent sur téléphones, ordinateurs et salles de cinéma.',
      strongClue: 'Anagramme de CRÂNE sans l’accent.',
    },
    {
      word: 'STYLE',
      category: 'Nom masculin',
      definition: 'Manière personnelle d’écrire, de créer ou de s’exprimer.',
      exampleSentence: 'Son style clair rend les explications techniques accessibles à tous.',
      generalClue: 'Signature esthétique d’un auteur, musicien ou architecte.',
      strongClue: 'Cinq lettres utilisant Y comme voyelle centrale.',
    },
    {
      word: 'CRABE',
      category: 'Faune marine',
      definition: 'Crustacé marin à carapace large se déplaçant souvent de côté.',
      exampleSentence: 'Un petit crabe vert s’abrite sous le rocher mouillé.',
      generalClue: 'Marche latéralement avec ses deux pinces.',
      strongClue: 'Commence par CR et rime avec ARABE.',
    },
    {
      word: 'AMOUR',
      category: 'Sentiment',
      definition: 'Affection profonde, attachement sincère ou passion vive.',
      exampleSentence: 'L’amour du travail bien fait distingue les meilleurs artisans.',
      generalClue: 'Sentiment universel célébré en poésie et musique.',
      strongClue: 'Mot emblématique de cinq lettres se terminant par -OUR.',
    },
    {
      word: 'DANSE',
      category: 'Art / Sport',
      definition: 'Suite de mouvements corporels rythmés exécutés en musique.',
      exampleSentence: 'La troupe présente un spectacle de danse contemporaine.',
      generalClue: 'Expression rythmique du corps sur scène ou en soirée.',
      strongClue: 'Finit par -SE comme VALSE.',
    },
    {
      word: 'ETAGE',
      displayWord: 'ÉTAGE',
      category: 'Architecture',
      definition: 'Niveau d’un bâtiment situé entre le plancher et le plafond suivants.',
      exampleSentence: 'Les bureaux de traduction se trouvent au troisième étage.',
      generalClue: 'Relié au rez-de-chaussée par un escalier ou ascenseur.',
      strongClue: 'Débute par É et se termine comme ORAGE.',
    },
    {
      word: 'INDEX',
      category: 'Anatomie / Livre',
      definition: 'Deuxième doigt de la main ou liste alphabétique en fin d’ouvrage.',
      exampleSentence: 'Consultez l’index en fin de manuel pour trouver un terme exact.',
      generalClue: 'Sert à montrer une direction ou à repérer un mot dans un livre.',
      strongClue: 'Contient un X final rare.',
    },
    {
      word: 'SUEUR',
      category: 'Physiologie',
      definition: 'Liquide produit par les glandes de la peau lors d’un effort ou chaleur.',
      exampleSentence: 'Après dix kilomètres de course, son front perle de sueur.',
      generalClue: 'Réaction naturelle du corps pour se refroidir.',
      strongClue: 'Commence par SU et contient quatre voyelles sur cinq.',
    },
  ],

  es: [
    {
      word: 'ARBOL',
      displayWord: 'ÁRBOL',
      category: 'Naturaleza',
      definition: 'Planta de tronco leñoso que se ramifica a cierta altura del suelo.',
      exampleSentence: 'El árbol del parque da sombra fresca durante todo el verano.',
      generalClue: 'Tiene raíces profundas, tronco y copa llena de hojas.',
      strongClue: 'Empieza por Á y termina en BOL.',
    },
    {
      word: 'CIELO',
      category: 'Naturaleza',
      definition: 'Espacio atmosférico visible sobre la tierra donde flotan las nubes.',
      exampleSentence: 'Al amanecer el cielo tomó tonos rosados y dorados.',
      generalClue: 'Se vuelve azul claro en días despejados y oscuro por la noche.',
      strongClue: 'Rima con HIELO y SUELO.',
    },
    {
      word: 'LIBRO',
      category: 'Cultura',
      definition: 'Obra escrita o impresa compuesta de páginas encuadernadas.',
      exampleSentence: 'Terminó de leer aquel libro de historia en un fin de semana.',
      generalClue: 'Lo encuentras en estanterías y bibliotecas de todo el mundo.',
      strongClue: 'Empieza por LI y significa conjunto de hojas impresas.',
    },
    {
      word: 'PLAYA',
      category: 'Geografía',
      definition: 'Ribera del mar o de un río formada por arena o piedras pequeñas.',
      exampleSentence: 'Caminamos descalzos por la playa al caer la tarde.',
      generalClue: 'Lugar costero donde rompen las olas sobre la arena.',
      strongClue: 'Tiene dos A y empieza por PL.',
    },
    {
      word: 'FUEGO',
      category: 'Elemento',
      definition: 'Fenómeno de combustión que desprende luz, llama y calor intenso.',
      exampleSentence: 'Encendieron un pequeño fuego para preparar té en el campamento.',
      generalClue: 'Uno de los cuatro elementos clásicos junto a agua, tierra y aire.',
      strongClue: 'Rima con JUEGO y LUEGO.',
    },
    {
      word: 'VERDE',
      category: 'Color',
      definition: 'Color semejante al de la hierba fresca y las hojas jóvenes.',
      exampleSentence: 'El semáforo en verde permite avanzar con seguridad.',
      generalClue: 'Color de la esperanza, los bosques y las esmeraldas.',
      strongClue: 'Repite la vocal E en dos posiciones.',
    },
    {
      word: 'NOCHE',
      category: 'Tiempo',
      definition: 'Periodo comprendido entre la puesta del sol y el amanecer.',
      exampleSentence: 'Las estrellas brillaban con fuerza en aquella noche despejada.',
      generalClue: 'Momento de descanso tras el atardecer.',
      strongClue: 'Rima con COCHE.',
    },
    {
      word: 'SOLAR',
      category: 'Adjetivo / Sustantivo',
      definition: 'Perteneciente al Sol o terreno urbano destinado a edificar.',
      exampleSentence: 'Los paneles de energía solar reducen el consumo eléctrico del hogar.',
      generalClue: 'Se relaciona con la estrella del sistema terrestre o un terreno vacío.',
      strongClue: 'Empieza por SOL.',
    },
    {
      word: 'PIANO',
      category: 'Instrumento musical',
      definition: 'Instrumento armónico de cuerdas percutidas accionado mediante teclado.',
      exampleSentence: 'Ensayó la sonata en su piano vertical antes del recital.',
      generalClue: 'Teclas blancas y negras presentes en conservatorios.',
      strongClue: 'Comparte ortografía idéntica con el español, francés e inglés.',
    },
    {
      word: 'MUNDO',
      category: 'Sustantivo',
      definition: 'Conjunto de la Tierra, sus océanos, naciones y habitantes.',
      exampleSentence: 'Aquel atlas antiguo mostraba todo el mundo conocido.',
      generalClue: 'Nuestro planeta y toda la sociedad humana.',
      strongClue: 'Rima con PROFUNDO y SEGUNDO.',
    },
    {
      word: 'BRISA',
      category: 'Clima',
      definition: 'Viento suave, agradable y moderado procedente del mar o la sierra.',
      exampleSentence: 'Una brisa fresca alivió el calor del mediodía en la terraza.',
      generalClue: 'Aire ligero que apenas mueve las hojas.',
      strongClue: 'Rima con RISA y PRISA.',
    },
    {
      word: 'SALUD',
      category: 'Bienestar',
      definition: 'Estado de completo bienestar físico y equilibrio del organismo.',
      exampleSentence: 'Dormir bien y caminar a diario cuidan la salud cardiovascular.',
      generalClue: 'Palabra que también se pronuncia al brindar.',
      strongClue: 'Termina en D poco común y lleva dos vocales distintas.',
    },
    {
      word: 'CLAVE',
      category: 'Sustantivo / Adjetivo',
      definition: 'Dato esencial para descifrar un código o resolver un problema.',
      exampleSentence: 'La buena comunicación fue clave para cerrar el proyecto a tiempo.',
      generalClue: 'Contraseña de acceso o elemento decisivo.',
      strongClue: 'Empieza por CL y rima con NAVE.',
    },
    {
      word: 'NORTE',
      category: 'Orientación',
      definition: 'Punto cardinal situado hacia el polo boreal, frente al sur.',
      exampleSentence: 'La brújula señala siempre hacia el norte magnético.',
      generalClue: 'Dirección superior habitual en los mapas.',
      strongClue: 'Rima con CORTE y PORTE.',
    },
    {
      word: 'FRUTA',
      category: 'Alimentación',
      definition: 'Producto comestible y generalmente dulce de diversas plantas.',
      exampleSentence: 'Lavar bien la fruta de temporada es una costumbre saludable.',
      generalClue: 'Manzanas, peras y naranjas forman parte de este grupo.',
      strongClue: 'Empieza por FR y termina en TA.',
    },
    {
      word: 'SONAR',
      displayWord: 'SOÑAR',
      category: 'Verbo',
      definition: 'Representarse imágenes mientras se duerme o anhelar un proyecto.',
      exampleSentence: 'Le gustaba soñar despierto mirando las nubes desde el tren.',
      generalClue: 'Ocurre durante el descanso nocturno o al imaginar el futuro.',
      strongClue: 'Lleva Ñ en la versión original.',
    },
    {
      word: 'CARTA',
      category: 'Comunicación / Juego',
      definition: 'Escrito cerrado enviado a alguien, menú o naipe de baraja.',
      exampleSentence: 'Escribió una larga carta manuscrita a su abuela.',
      generalClue: 'Se mete en un sobre o se pide en el restaurante.',
      strongClue: 'Solo usa la vocal A repetida dos veces.',
    },
    {
      word: 'PIEDRA',
      displayWord: 'ROCAS',
      category: 'Geología',
      definition: 'Conjunto de masas minerales sólidas y duras de la corteza terrestre.',
      exampleSentence: 'Las olas rompen con fuerza contra las rocas del acantilado.',
      generalClue: 'Forman montañas, acantilados y costas escarpadas.',
      strongClue: 'Plural de ROCA en cinco letras.',
    },
    {
      word: 'NIEVE',
      category: 'Clima',
      definition: 'Agua helada que cae de las nubes en pequeños cristales blancos.',
      exampleSentence: 'Los picos altos amanecieron cubiertos de nieve recién caída.',
      generalClue: 'Cubre las cumbres montañosas en invierno.',
      strongClue: 'Repite la letra E dos veces y acaba en E.',
    },
    {
      word: 'SUELO',
      category: 'Construcción / Naturaleza',
      definition: 'Superficie de la Tierra o pavimento sobre el que se camina.',
      exampleSentence: 'El suelo de madera aporta calidez a toda la sala.',
      generalClue: 'Está justo bajo tus pies en casa o en el campo.',
      strongClue: 'Rima con VUELO y CIELO.',
    },
    {
      word: 'PLUMA',
      category: 'Naturaleza / Escritura',
      definition: 'Cada pieza ligera que cubre el cuerpo de las aves, o instrumento de tinta.',
      exampleSentence: 'Encontró una pluma blanca junto al estanque del jardín.',
      generalClue: 'Cubre a las aves y sirvió antaño para redactar cartas.',
      strongClue: 'Rima con ESPUMA y BRUMA.',
    },
    {
      word: 'TECHO',
      category: 'Arquitectura',
      definition: 'Parte superior que cubre y protege el interior de una habitación.',
      exampleSentence: 'Pintaron el techo de blanco para reflejar mejor la luz natural.',
      generalClue: 'Cubre cualquier vivienda por encima de las paredes.',
      strongClue: 'Rima con HECHO y PECHO.',
    },
    {
      word: 'TIGRE',
      category: 'Fauna',
      definition: 'Gran mamífero felino asiático de pelaje naranja con rayas oscuras.',
      exampleSentence: 'El tigre se mueve entre la maleza sin hacer ruido.',
      generalClue: 'Felino asiático famoso por su pelaje rayado.',
      strongClue: 'Empieza por T y acaba en -GRE.',
    },
    {
      word: 'BARCO',
      category: 'Transporte',
      definition: 'Embarcación con casco capaz de flotar y navegar sobre el agua.',
      exampleSentence: 'El barco pesquero regresó al puerto antes de la tormenta.',
      generalClue: 'Navega por mares, océanos o grandes ríos.',
      strongClue: 'Rima con MARCO y CHARCO.',
    },
    {
      word: 'AVION',
      displayWord: 'AVIÓN',
      category: 'Transporte aéreo',
      definition: 'Aeronave con alas y motores diseñada para volar entre ciudades.',
      exampleSentence: 'El avión despegó puntual rumbo a Madrid.',
      generalClue: 'Utiliza pistas de aeropuerto para despegar y aterrizar.',
      strongClue: 'Tiene tilde en la O y empieza por AV.',
    },
    {
      word: 'RELOJ',
      category: 'Objeto',
      definition: 'Instrumento que mide el tiempo y muestra horas, minutos y segundos.',
      exampleSentence: 'El antiguo reloj de pared marcaba exactamente las doce.',
      generalClue: 'Se lleva en la muñeca o cuelga en estaciones.',
      strongClue: 'Termina en J, letra poco frecuente al final.',
    },
    {
      word: 'CALOR',
      category: 'Sensación / Física',
      definition: 'Sensación térmica producida por temperaturas altas o transferencia energética.',
      exampleSentence: 'En julio el calor se nota desde primeras horas de la mañana.',
      generalClue: 'Opuesto directo al frío invernal.',
      strongClue: 'Rima con VALOR y COLOR.',
    },
    {
      word: 'MARZO',
      category: 'Calendario',
      definition: 'Tercer mes del año en el calendario gregoriano.',
      exampleSentence: 'En marzo llega el equinoccio y cambia la estación.',
      generalClue: 'Mes situado entre febrero y abril.',
      strongClue: 'Contiene una Z antes de la vocal final.',
    },
    {
      word: 'METAL',
      category: 'Material',
      definition: 'Elemento químico sólido buen conductor de la electricidad y el calor.',
      exampleSentence: 'El cobre es un metal muy valorado en instalaciones eléctricas.',
      generalClue: 'Hierro, aluminio y plata pertenecen a esta familia.',
      strongClue: 'Termina en -TAL y rima con CRISTAL.',
    },
    {
      word: 'LUCES',
      category: 'Sustantivo',
      definition: 'Resplandores emitidos por focos, estrellas o lámparas iluminadas.',
      exampleSentence: 'Las luces de la avenida se encendieron al atardecer.',
      generalClue: 'Iluminan calles, escenarios y árboles festivos.',
      strongClue: 'Plural irregular de LUZ terminado en -CES.',
    },
    {
      word: 'PERLA',
      category: 'Joyería',
      definition: 'Esfera brillante nacarada formada dentro de ciertos moluscos marinos.',
      exampleSentence: 'El broche llevaba una pequeña perla natural en el centro.',
      generalClue: 'Gema marina blanca formada en ostras.',
      strongClue: 'Rima con VERLA y comienza por P.',
    },
    {
      word: 'TRIGO',
      category: 'Agricultura',
      definition: 'Cereal de espiga dorada cuya harina sirve para elaborar pan.',
      exampleSentence: 'Los campos de trigo dorado ondeaban con el viento de junio.',
      generalClue: 'Grano básico del pan y la pasta.',
      strongClue: 'Rima con AMIGO y CONMIGO.',
    },
    {
      word: 'ORDEN',
      category: 'Organización',
      definition: 'Colocación adecuada de cosas o mandato dado con autoridad.',
      exampleSentence: 'Mantener el escritorio en orden mejora la concentración diaria.',
      generalClue: 'Lo contrario de caos y desorganización.',
      strongClue: 'Empieza por O y acaba en N.',
    },
    {
      word: 'MONTE',
      category: 'Geografía',
      definition: 'Elevación natural considerable del terreno con vegetación o cima.',
      exampleSentence: 'Subimos al monte temprano para ver salir el sol.',
      generalClue: 'Colina alta o montaña boscosa.',
      strongClue: 'Comparte letras con PONTE y CONTE.',
    },
    {
      word: 'GRANO',
      category: 'Agricultura',
      definition: 'Semilla pequeña de cereales como arroz, maíz o café.',
      exampleSentence: 'Moler café en grano justo antes de prepararlo conserva su aroma.',
      generalClue: 'Pequeña semilla vegetal muy presente en la cocina.',
      strongClue: 'Rima con MANO y PLANO.',
    },
    {
      word: 'VELOZ',
      category: 'Adjetivo',
      definition: 'Que se desplaza o actúa con gran rapidez y agilidad.',
      exampleSentence: 'El tren de alta velocidad cubre la ruta en pocas horas.',
      generalClue: 'Sinónimo directo de rápido o ágil.',
      strongClue: 'Termina en Z como FEROZ.',
    },
    {
      word: 'SABOR',
      category: 'Gastronomía',
      definition: 'Sensación que producen los alimentos en el sentido del gusto.',
      exampleSentence: 'Las hierbas aromáticas realzan el sabor de cualquier plato sencillo.',
      generalClue: 'Dulce, salado, ácido y amargo son variedades.',
      strongClue: 'Comparte cuatro letras con CALOR.',
    },
    {
      word: 'DULCE',
      category: 'Gastronomía / Adjetivo',
      definition: 'De gusto suave como la miel o el azúcar, o trato amable.',
      exampleSentence: 'Prefiero el pimentón dulce para esta receta tradicional.',
      generalClue: 'Sabor propio de postres, miel y frutas maduras.',
      strongClue: 'Empieza por D y tiene U y E.',
    },
    {
      word: 'CAMPO',
      category: 'Geografía',
      definition: 'Terreno extenso fuera de las ciudades dedicado a cultivos o naturaleza.',
      exampleSentence: 'Pasaron el fin de semana respirando aire puro en el campo.',
      generalClue: 'Espacio rural o terreno de juego deportivo.',
      strongClue: 'Contiene MP en el centro.',
    },
    {
      word: 'BRAVO',
      category: 'Adjetivo',
      definition: 'Valiente, decidido, impetuoso o mar muy agitado.',
      exampleSentence: 'Aplaudieron con entusiasmo al equipo bravo por su esfuerzo.',
      generalClue: 'También se grita como elogio al final de una actuación.',
      strongClue: 'Empieza por BR y acaba en O.',
    },
    {
      word: 'HOJAS',
      category: 'Botánica / Papel',
      definition: 'Órganos verdes planos de las plantas o páginas de papel.',
      exampleSentence: 'El viento de otoño dispersa las hojas secas por el sendero.',
      generalClue: 'Presentes tanto en árboles como en cuadernos.',
      strongClue: 'Comienza con H muda.',
    },
    {
      word: 'SILLA',
      category: 'Mobiliario',
      definition: 'Asiento individual con respaldo y habitualmente cuatro patas.',
      exampleSentence: 'Acerca una silla ergonómica al escritorio antes de trabajar.',
      generalClue: 'Mueble básico alrededor de toda mesa de comedor.',
      strongClue: 'Lleva doble L en el centro.',
    },
    {
      word: 'MAREA',
      category: 'Océano',
      definition: 'Subida y bajada periódica del nivel del mar por atracción lunar.',
      exampleSentence: 'Cuando baja la marea quedan pequeños charcos entre las rocas.',
      generalClue: 'Movimiento cíclico diario de océanos.',
      strongClue: 'Repite la vocal A en dos posiciones.',
    },
    {
      word: 'JUEGO',
      category: 'Ocio',
      definition: 'Actividad recreativa sometida a reglas con el fin de entretener o competir.',
      exampleSentence: 'Adivinar palabras diarias es un juego mental breve y adictivo.',
      generalClue: 'Actividad lúdica de mesa, deporte o ingenio.',
      strongClue: 'Rima con FUEGO.',
    },
    {
      word: 'LETRA',
      category: 'Lenguaje',
      definition: 'Cada signo gráfico del alfabeto o texto de una canción.',
      exampleSentence: 'Cada casilla verde confirma que la letra ocupa el sitio exacto.',
      generalClue: 'Veintisiete forman el abecedario español.',
      strongClue: 'Rima con TRETA y META.',
    },
    {
      word: 'CARNE',
      category: 'Alimentación',
      definition: 'Tejido muscular comestible o parte blanda interior de una fruta.',
      exampleSentence: 'Este guiso combina verduras de raíz con un caldo suave.',
      generalClue: 'Término culinario básico y antónimo figurado de espíritu.',
      strongClue: 'Rima con MARNE.',
    },
    {
      word: 'NUEVO',
      category: 'Adjetivo',
      definition: 'Recién hecho, recién estrenado o distinto de lo anterior.',
      exampleSentence: 'Cada medianoche aparece un nuevo reto de cinco letras.',
      generalClue: 'Lo opuesto a antiguo o usado.',
      strongClue: 'Termina en -VO y lleva dos vocales en el diptongo UE.',
    },
    {
      word: 'PISTA',
      category: 'Sustantivo',
      definition: 'Indicio que orienta una búsqueda o camino deportivo señalizado.',
      exampleSentence: 'Una pista bien elegida reduce decenas de palabras posibles.',
      generalClue: 'Ayuda clave en acertijos, deportes y aeropuertos.',
      strongClue: 'Rima con LISTA y VISTA.',
    },
    {
      word: 'VISTA',
      category: 'Sentido / Paisaje',
      definition: 'Sentido corporal de la visión o panorama amplio desde un mirador.',
      exampleSentence: 'Desde la torre hay una vista completa de toda la bahía.',
      generalClue: 'Uno de los cinco sentidos humanos.',
      strongClue: 'Comparte cuatro letras con PISTA.',
    },
    {
      word: 'ACERO',
      category: 'Material',
      definition: 'Aleación resistente de hierro y carbono usada en construcción.',
      exampleSentence: 'Los cuchillos de acero inoxidable mantienen mejor el filo.',
      generalClue: 'Metal muy fuerte presente en puentes y rascacielos.',
      strongClue: 'Empieza por A y termina en -ERO.',
    },
    {
      word: 'CORAL',
      category: 'Biología marina / Color',
      definition: 'Organismo marino que forma arrecifes cálidos y tono rojo rosado.',
      exampleSentence: 'Los arrecifes de coral albergan una biodiversidad enorme.',
      generalClue: 'Forma estructuras marinas y da nombre a un color cálido.',
      strongClue: 'Termina en L y rima con MORAL.',
    },
    {
      word: 'FAROL',
      category: 'Objeto',
      definition: 'Caja con cristales que resguarda una luz para alumbrar calles.',
      exampleSentence: 'Un antiguo farol iluminaba la esquina empedrada.',
      generalClue: 'Luminaria clásica o jugada arriesgada en naipes.',
      strongClue: 'Acaba en -ROL.',
    },
    {
      word: 'TEXTO',
      category: 'Lenguaje',
      definition: 'Conjunto coherente de enunciados escritos que forman un mensaje.',
      exampleSentence: 'Lee bien el texto de ayuda antes de introducir tu quinto intento.',
      generalClue: 'Cuerpo escrito de libros, mensajes o páginas web.',
      strongClue: 'Incluye la letra X en el centro.',
    },
    {
      word: 'MOTOR',
      category: 'Ingeniería',
      definition: 'Máquina destinada a transformar energía en movimiento mecánico.',
      exampleSentence: 'El motor eléctrico funciona casi en completo silencio.',
      generalClue: 'Impulsa coches, barcos, electrodomésticos y herramientas.',
      strongClue: 'Repite la vocal O dos veces.',
    },
    {
      word: 'SUEÑO',
      displayWord: 'SUEÑO',
      category: 'Descanso / Meta',
      definition: 'Acto de dormir profundamente o meta muy deseada.',
      exampleSentence: 'Un sueño reparador mejora la memoria y la atención.',
      generalClue: 'Necesidad nocturna o gran aspiración personal.',
      strongClue: 'Lleva Ñ en la penúltima letra.',
    },
    {
      word: 'HUMOR',
      category: 'Psicología',
      definition: 'Estado de ánimo o capacidad de percibir el lado cómico.',
      exampleSentence: 'El buen humor ayuda a superar días complejos en el trabajo.',
      generalClue: 'Define la disposición emocional o la comedia.',
      strongClue: 'Comienza con H muda y rima con RUMOR.',
    },
    {
      word: 'PULSO',
      category: 'Anatomía / Fuerza',
      definition: 'Latido rítmico perceptible al presionar una arteria en la muñeca.',
      exampleSentence: 'Hace falta muy buen pulso para trazar líneas finas a mano.',
      generalClue: 'Se mide en la muñeca y habla de firmeza manual.',
      strongClue: 'Casi idéntico a PULSE en inglés.',
    },
    {
      word: 'RUEDA',
      category: 'Objeto',
      definition: 'Pieza circular mecánica que gira alrededor de un eje para rodar.',
      exampleSentence: 'Comprueba la presión de cada rueda antes de salir de viaje.',
      generalClue: 'Invención fundamental de carros y bicicletas.',
      strongClue: 'Contiene las vocales U, E y A.',
    },
    {
      word: 'RADIO',
      category: 'Comunicación / Ciencia',
      definition: 'Transmisión sonora por ondas electromagnéticas o segmento geométrico.',
      exampleSentence: 'Escuchamos las noticias locales por la radio en la cocina.',
      generalClue: 'Medio de audio, hueso del brazo y medida de círculo.',
      strongClue: 'Cuatro vocales en una sola palabra corta.',
    },
    {
      word: 'RITMO',
      category: 'Música',
      definition: 'Sucesión ordenada y periódica de sonidos o movimientos en el tiempo.',
      exampleSentence: 'Mantén un ritmo constante durante toda la carrera.',
      generalClue: 'Marca el compás en canciones y entrenamientos.',
      strongClue: 'Solo dos vocales: I y O.',
    },
    {
      word: 'GOLPE',
      category: 'Sustantivo',
      definition: 'Choque violento entre dos cuerpos o suceso imprevisto.',
      exampleSentence: 'Un suave golpe en la puerta anunció la llegada del cartero.',
      generalClue: 'Impacto físico o giro repentino.',
      strongClue: 'Empieza por G y acaba en -PE.',
    },
    {
      word: 'NOBLE',
      category: 'Adjetivo',
      definition: 'Que actúa con generosidad, lealtad y altura de espíritu.',
      exampleSentence: 'La madera maciza de roble sigue considerándose un material noble.',
      generalClue: 'Califica gestos generosos, gases puros o maderas finas.',
      strongClue: 'Rima con DOBLE y ROBLE.',
    },
    {
      word: 'TORRE',
      category: 'Arquitectura / Ajedrez',
      definition: 'Edificación elevada mucho más alta que ancha, o pieza de ajedrez.',
      exampleSentence: 'La antigua torre vigía domina todo el litoral rocoso.',
      generalClue: 'Se alza en castillos, ciudades y esquinas del tablero.',
      strongClue: 'Lleva doble R y rima con CORRE.',
    },
    {
      word: 'CLARO',
      category: 'Adjetivo',
      definition: 'Lleno de luz, fácil de comprender o sin nubes ni obstáculos.',
      exampleSentence: 'Un ejemplo claro vale más que diez definiciones largas.',
      generalClue: 'Luminoso, evidente o espacio abierto en el bosque.',
      strongClue: 'Rima con RARO y FARO.',
    },
    {
      word: 'PAUSA',
      category: 'Sustantivo',
      definition: 'Breve interrupción o descanso en una actividad o discurso.',
      exampleSentence: 'Hicimos una breve pausa para tomar agua a mitad de ruta.',
      generalClue: 'Respiro breve en medio de una jornada.',
      strongClue: 'Contiene el diptongo AU.',
    },
  ],

  de: [
    {
      word: 'APFEL',
      category: 'Obst / Nomen',
      definition: 'Beliebte runde Kernfrucht des Apfelbaums, süß bis fein säuerlich.',
      exampleSentence: 'Ein frischer Apfel passt ideal in jede Pausenbox.',
      generalClue: 'Wächst auf Obstbäumen und schmeckt im Kuchen.',
      strongClue: 'Beginnt mit AP- und endet auf -EL.',
    },
    {
      word: 'BLUME',
      category: 'Botanik',
      definition: 'Blütenpflanze mit farbigen Blättern für Garten oder Vase.',
      exampleSentence: 'Eine bunte Blume lockt im Sommer viele Bienen an.',
      generalClue: 'Duftende Zierde auf Wiesen und Fensterbänken.',
      strongClue: 'Beginnt mit BL und endet auf -ME.',
    },
    {
      word: 'STEIN',
      category: 'Naturstoff',
      definition: 'Fester mineralischer Brocken aus Gestein oder Kiesel.',
      exampleSentence: 'Am Flussufer fanden wir einen glatten grauen Stein.',
      generalClue: 'Baumaterial seit Jahrtausenden und Kiesel am Weg.',
      strongClue: 'Reimt sich auf BEIN und KLEIN.',
    },
    {
      word: 'STERN',
      category: 'Astronomie',
      definition: 'Selbstleuchtender Himmelskörper am nächtlichen Firmament.',
      exampleSentence: 'Schon ein einzelner klarer Stern weist nachts die Richtung.',
      generalClue: 'Funkelt nachts hoch über den Wolken.',
      strongClue: 'Beginnt mit ST und reimt sich auf FERN.',
    },
    {
      word: 'WOLKE',
      category: 'Wetter',
      definition: 'Sichtbare Ansammlung feiner Wassertröpfchen hoch am Himmel.',
      exampleSentence: 'Eine weiße Wolke zog langsam über den Bergkamm.',
      generalClue: 'Schwebt am Himmel und spendet Schatten oder Regen.',
      strongClue: 'Enthält O und E rund um ein K.',
    },
    {
      word: 'KRAFT',
      category: 'Physik / Nomen',
      definition: 'Fähigkeit, Bewegung zu verändern, Last zu tragen oder Energie zu zeigen.',
      exampleSentence: 'Regelmäßiges Training stärkt Ausdauer und Kraft.',
      generalClue: 'Wird in Newton gemessen oder treibt Motoren an.',
      strongClue: 'Reimt sich auf SAFT.',
    },
    {
      word: 'TRAUM',
      category: 'Psychologie',
      definition: 'Bilderwelt während des Schlafs oder tief gehegter Lebenswunsch.',
      exampleSentence: 'Eine ruhige Werkstatt am Meer war lange sein großer Traum.',
      generalClue: 'Erlebt man im Schlaf oder verfolgt man als Ziel.',
      strongClue: 'Reimt sich auf BAUM und RAUM.',
    },
    {
      word: 'LICHT',
      category: 'Physik',
      definition: 'Sichtbare elektromagnetische Strahlung, die das Sehen ermöglicht.',
      exampleSentence: 'Warmes Licht fiel durch die hohen Fenster ins Studio.',
      generalClue: 'Macht Dunkelheit sichtbar und wächst Pflanzen.',
      strongClue: 'Reimt sich auf SICHT und DICHT.',
    },
    {
      word: 'BRETT',
      category: 'Werkstoff / Objekt',
      definition: 'Flaches, längliches Holzstück für Bau, Küche oder Brettspiele.',
      exampleSentence: 'Lege das saubere Holzbrett flach auf die Werkbank.',
      generalClue: 'Schneideunterlage in der Küche oder Spielfläche.',
      strongClue: 'Endet auf doppeltes T.',
    },
    {
      word: 'GLANZ',
      category: 'Nomen',
      definition: 'Heller Widerschein von Licht auf glatten, polierten Flächen.',
      exampleSentence: 'Nach dem Polieren erhielt das Metall einen feinen Glanz.',
      generalClue: 'Zeigt sich auf frisch geputztem Glas oder Silber.',
      strongClue: 'Beginnt mit GL und endet auf Z.',
    },
    {
      word: 'FARBE',
      category: 'Kunst / Optik',
      definition: 'Visueller Eindruck von Lichtwellenlängen oder Anstrichstoff.',
      exampleSentence: 'Welche Farbe passt am besten zu dem hellen Eichenholz?',
      generalClue: 'Rot, Blau und Smaragdgrün gehören dazu.',
      strongClue: 'Reimt sich auf GARBE.',
    },
    {
      word: 'BRIEF',
      category: 'Kommunikation',
      definition: 'Schriftliche Mitteilung auf Papier, meist in einem Umschlag.',
      exampleSentence: 'Der handgeschriebene Brief lag morgens im Briefkasten.',
      generalClue: 'Wird frankiert und mit der Post zugestellt.',
      strongClue: 'Lang ausgesprochenes IE in der Mitte.',
    },
    {
      word: 'HARFE',
      category: 'Musikinstrument',
      definition: 'Großes Zupfinstrument mit senkrechten Saiten im Orchester.',
      exampleSentence: 'Sanfte Akkorde der Harfe eröffneten das Konzert.',
      generalClue: 'Dreieckiges Saiteninstrument, das gezupft erklingt.',
      strongClue: 'Beginnt mit H und endet auf -FE.',
    },
    {
      word: 'KREIS',
      category: 'Geometrie',
      definition: 'Runde ebene Figur, bei der alle Randpunkte denselben Abstand zur Mitte haben.',
      exampleSentence: 'Zeichne mit dem Zirkel einen sauberen Kreis aufs Blatt.',
      generalClue: 'Grundform von Rädern, Uhren und Münzen.',
      strongClue: 'Reimt sich auf PREIS und WEISS.',
    },
    {
      word: 'MUSIK',
      category: 'Kunst',
      definition: 'Kunstvolle Verbindung von Tönen, Rhythmus und Harmonie.',
      exampleSentence: 'Ruhige akustische Musik hilft vielen Menschen beim Fokussieren.',
      generalClue: 'Melodie und Takt verbinden sich in dieser Kunstform.',
      strongClue: 'Endet auf -IK und hat nur zwei Vokale.',
    },
  ],

  pt: [
    {
      word: 'PEDRA',
      category: 'Natureza',
      definition: 'Matéria mineral sólida e dura encontrada no solo ou em rochas.',
      exampleSentence: 'O muro antigo foi construído com pedra calcária local.',
      generalClue: 'Material sólido presente em calçadas, serras e rios.',
      strongClue: 'Começa por PE e termina em -DRA.',
    },
    {
      word: 'LIVRO',
      category: 'Cultura',
      definition: 'Conjunto de folhas impressas ou digitais reunidas em volume.',
      exampleSentence: 'Este livro explica conceitos de matemática de forma direta.',
      generalClue: 'Lido em bibliotecas, escolas e momentos de lazer.',
      strongClue: 'Começa por LI e rima com LIVRE? Não, rima em -IVRO.',
    },
    {
      word: 'PRAIA',
      category: 'Geografia',
      definition: 'Faixa de areia ou cascalho junto ao mar, rio ou lagoa.',
      exampleSentence: 'Caminhar na praia ao nascer do sol revigora o dia.',
      generalClue: 'Onde as ondas encontram a areia dourada.',
      strongClue: 'Tem duas letras A e começa por PR.',
    },
    {
      word: 'NUVEM',
      category: 'Clima / Tecnologia',
      definition: 'Massa visível de vapor condensado no céu ou servidores remotos.',
      exampleSentence: 'Uma nuvem passageira trouxe chuva leve à tarde.',
      generalClue: 'Flutua no céu em formas variadas.',
      strongClue: 'Termina com M e tem apenas duas vogais (U, E).',
    },
    {
      word: 'VENTO',
      category: 'Clima',
      definition: 'Movimento natural do ar na atmosfera terrestre.',
      exampleSentence: 'O vento forte balançou as copas das árvores costeiras.',
      generalClue: 'Impulsiona barcos à vela e moinhos.',
      strongClue: 'Rima com TEMPO? Não: rima com CENTRO e LENTO.',
    },
    {
      word: 'CHAVE',
      category: 'Objeto / Conceito',
      definition: 'Peça metálica para abrir fechaduras ou resposta decisiva.',
      exampleSentence: 'Guarda a chave reserva num local seguro antes de viajar.',
      generalClue: 'Abre portas ou desbloqueia segredos.',
      strongClue: 'Começa por CH e termina em -VE.',
    },
    {
      word: 'SONHO',
      category: 'Substantivo',
      definition: 'Sequência de imagens durante o sono ou grande desejo futuro.',
      exampleSentence: 'Construir ferramentas simples e rápidas era seu grande sonho.',
      generalClue: 'Ocorre enquanto dormimos ou inspira planos de vida.',
      strongClue: 'Usa dígrafo NH antes do O final.',
    },
    {
      word: 'NORTE',
      category: 'Geografia',
      definition: 'Ponto cardeal oposto ao sul, indicado pela bússola.',
      exampleSentence: 'A bússola aponta firmemente para o norte geográfico.',
      generalClue: 'Direção tradicional no topo dos mapas.',
      strongClue: 'Rima com FORTE e CORTE.',
    },
    {
      word: 'VERDE',
      category: 'Cor',
      definition: 'Cor característica das folhas frescas e das florestas.',
      exampleSentence: 'O sinal verde autoriza a passagem na avenida.',
      generalClue: 'Cor associada à natureza e ao símbolo do ZixTool.',
      strongClue: 'Repete a letra E duas vezes.',
    },
    {
      word: 'MUNDO',
      category: 'Substantivo',
      definition: 'O planeta Terra e toda a diversidade de povos e paisagens.',
      exampleSentence: 'Viajou por diferentes países do mundo inteiro.',
      generalClue: 'Nosso planeta visto como lar comum.',
      strongClue: 'Rima com FUNDO e SEGUNDO.',
    },
    {
      word: 'TARDE',
      category: 'Tempo / Advérbio',
      definition: 'Período do dia após o meio-dia até o anoitecer.',
      exampleSentence: 'A luz da tarde deixa as fachadas mais douradas.',
      generalClue: 'Entre a manhã e a noite, ou depois do horário previsto.',
      strongClue: 'Começa por T e rima com ARDE.',
    },
    {
      word: 'TERRA',
      category: 'Planeta / Solo',
      definition: 'Planeta onde vivemos ou camada fértil onde crescem plantas.',
      exampleSentence: 'A terra úmida favorece a germinação das sementes.',
      generalClue: 'Solo firme sob os pés ou nosso planeta.',
      strongClue: 'Duplo R no meio da palavra.',
    },
    {
      word: 'FORTE',
      category: 'Adjetivo',
      definition: 'Que possui vigor físico, solidez ou grande intensidade.',
      exampleSentence: 'Uma estrutura forte resiste bem ao vento marítimo.',
      generalClue: 'Antônimo direto de fraco.',
      strongClue: 'Rima com NORTE e PORTE.',
    },
    {
      word: 'PLANO',
      category: 'Adjetivo / Substantivo',
      definition: 'Superfície lisa sem curvas ou projeto organizado de ação.',
      exampleSentence: 'Cada etapa do plano foi testada antes da publicação.',
      generalClue: 'Mapa estratégico ou terreno nivelado.',
      strongClue: 'Começa por PL e termina em NO.',
    },
    {
      word: 'TIGRE',
      category: 'Fauna',
      definition: 'Grande felino listrado originário de florestas asiáticas.',
      exampleSentence: 'O tigre caminha silencioso pela mata densa.',
      generalClue: 'Famoso felino selvagem de listras escuras.',
      strongClue: 'Mesma grafia em português e espanhol.',
    },
  ],

  it: [
    {
      word: 'FIORE',
      category: 'Botanica',
      definition: 'Parte colorata e profumata delle piante che produce semi.',
      exampleSentence: 'Ogni primavera un nuovo fiore sboccia lungo il sentiero.',
      generalClue: 'Colora giardini, prati e mazzi profumati.',
      strongClue: 'Inizia con FI e fa rima con CUORE.',
    },
    {
      word: 'CUORE',
      category: 'Anatomia',
      definition: 'Organo muscolare vitale che pompa il sangue nell’organismo.',
      exampleSentence: 'Il battito del cuore accelera durante la corsa in salita.',
      generalClue: 'Centro emotivo e simbolo d’affetto.',
      strongClue: 'Contiene tre vocali (U, O, E).',
    },
    {
      word: 'PIANO',
      category: 'Musica / Aggettivo',
      definition: 'Superficie livellata, progetto, oppure strumento a tastiera.',
      exampleSentence: 'Parla piano nella sala di lettura del museo.',
      generalClue: 'Indica sia calma che livello di un edificio o pianoforte.',
      strongClue: 'Inizia con PI e termina con NO.',
    },
    {
      word: 'NOTTE',
      category: 'Tempo',
      definition: 'Arco temporale tra il tramonto del sole e l’alba successiva.',
      exampleSentence: 'Sotto una notte stellata la pianura rimane silenziosa.',
      generalClue: 'Le ore buie dedicate al riposo.',
      strongClue: 'Contiene una doppia T centrale.',
    },
    {
      word: 'MONDO',
      category: 'Sostantivo',
      definition: 'La Terra e l’insieme di tutte le nazioni, culture e mari.',
      exampleSentence: 'La matematica semplice parla una lingua comune nel mondo.',
      generalClue: 'Il nostro pianeta e la comunità globale.',
      strongClue: 'Fa rima con TONDO e FONDO.',
    },
    {
      word: 'VERDE',
      category: 'Colore',
      definition: 'Colore fresco dei prati primaverili, delle foglie e degli smeraldi.',
      exampleSentence: 'La tessera verde conferma la posizione esatta della lettera.',
      generalClue: 'Colore simbolo del semaforo libero e della natura.',
      strongClue: 'Due E e una V iniziale.',
    },
    {
      word: 'VENTO',
      category: 'Meteo',
      definition: 'Corrente naturale d’aria che spira nell’atmosfera.',
      exampleSentence: 'Un vento leggero rinfresca la terrazza dopo il tramonto.',
      generalClue: 'Gonfia le vele e muove le fronde degli alberi.',
      strongClue: 'Fa rima con TEMPO? No, con LENTO e CENTO.',
    },
    {
      word: 'PIZZA',
      category: 'Cucina',
      definition: 'Piatto tradizionale italiano a base di impasto lievitato cotto al forno.',
      exampleSentence: 'La pizza margherita sfornata dal forno a legna resta un classico.',
      generalClue: 'Simbolo celebre della cucina napoletana nel mondo.',
      strongClue: 'Include una doppia Z centrale.',
    },
    {
      word: 'LIBRO',
      category: 'Cultura',
      definition: 'Volume stampato o digitale raccolto in pagine ordinate.',
      exampleSentence: 'Questo libro tascabile spiega le regole passo dopo passo.',
      generalClue: 'Si sfoglia per studiare o leggere un romanzo.',
      strongClue: 'Inizia con LI e termina in -BRO.',
    },
    {
      word: 'TERRA',
      category: 'Geografia',
      definition: 'Il nostro pianeta oppure il suolo fertile in cui crescono piante.',
      exampleSentence: 'La terra soffice accoglie i semi all’inizio della primavera.',
      generalClue: 'Suolo solido o il terzo pianeta dal Sole.',
      strongClue: 'Doppia R centrale.',
    },
    {
      word: 'LUOGO',
      category: 'Spazio',
      definition: 'Spazio definito, posto fisico o ambiente determinato.',
      exampleSentence: 'La biblioteca offre un luogo tranquillo per concentrarsi.',
      generalClue: 'Sinonimo elegante di posto o località.',
      strongClue: 'Contiene due U? No, una U prima della O finale.',
    },
    {
      word: 'AMORE',
      category: 'Sentimento',
      definition: 'Sentimento profondo di affetto, dedizione e attaccamento.',
      exampleSentence: 'L’amore per i dettagli si nota in ogni pagina ben progettata.',
      generalClue: 'Tema centrale della poesia e della musica italiana.',
      strongClue: 'Termina in -ORE come FIORE e CUORE.',
    },
    {
      word: 'FORTE',
      category: 'Aggettivo',
      definition: 'Dotato di grande energia, resistenza fisica o carattere.',
      exampleSentence: 'Una password forte protegge ogni profilo personale.',
      generalClue: 'Contrario esatto di debole.',
      strongClue: 'Fa rima con PORTE e SORTE.',
    },
    {
      word: 'SOLE',
      displayWord: 'TRENO',
      category: 'Trasporti',
      definition: 'Convoglio ferroviario di carrozze che viaggia su rotaie.',
      exampleSentence: 'Il treno ad alta velocità collega le due città in tre ore.',
      generalClue: 'Parte dalla stazione seguendo i binari.',
      strongClue: 'Cinque lettere molto equilibrate con due vocali.',
    },
    {
      word: 'ACQUA',
      category: 'Elemento',
      definition: 'Liquido trasparente e vitale presente in mari, fiumi e sorgenti.',
      exampleSentence: 'Bevi un bicchiere di acqua fresca durante le pause di lavoro.',
      generalClue: 'Formula chimica H2O indispensabile alla vita.',
      strongClue: 'Contiene la rara sequenza CQU.',
    },
  ],

  nl: [
    {
      word: 'BLOEM',
      category: 'Natuur',
      definition: 'Gekleurd en vaak geurend deel van een plant dat zich opent in licht.',
      exampleSentence: 'Een gele bloem in de vaas fleurt de hele woonkamer op.',
      generalClue: 'Groeit in tuinen en velden en trekt bijen aan.',
      strongClue: 'Begint met BL en eindigt op M.',
    },
    {
      word: 'WATER',
      category: 'Element',
      definition: 'Heldere vloeistof die rivieren, oceanen en regen vormt.',
      exampleSentence: 'Drink voldoende schoon water na een lange wandeling.',
      generalClue: 'Onmisbaar om te leven en om thee of koffie te zetten.',
      strongClue: 'Rijmt op LATER.',
    },
    {
      word: 'STEEN',
      category: 'Materiaal',
      definition: 'Hard mineraal brokstuk of gebakken kleiblok voor muren.',
      exampleSentence: 'Het oude pad bestaat volledig uit vlakke natuursteen.',
      generalClue: 'Bouwmateriaal van muren, straten en kiezelstranden.',
      strongClue: 'Bevat een dubbele E en begint met ST.',
    },
    {
      word: 'STOEL',
      category: 'Meubel',
      definition: 'Zitmeubel voor één persoon voorzien van poten en rugleuning.',
      exampleSentence: 'Zet een stevige houten stoel bij het bureau.',
      generalClue: 'Staat rond vrijwel elke eettafel.',
      strongClue: 'Eindigt op -OEL net als KOEL.',
    },
    {
      word: 'TAFEL',
      category: 'Meubel / Rekentoepassing',
      definition: 'Meubelstuk met een vlak blad op poten of overzichtelijke rij cijfers.',
      exampleSentence: 'We leggen alle kaarten open op tafel voordat we beginnen.',
      generalClue: 'Wordt gebruikt om aan te eten of om op te werken.',
      strongClue: 'Begint met TA en eindigt op -EL.',
    },
    {
      word: 'LICHT',
      category: 'Natuurkunde / Bijvoeglijk',
      definition: 'Zichtbare straling waardoor wij zien, of gering van gewicht.',
      exampleSentence: 'De kamer krijgt veel natuurlijk daglicht door het grote raam.',
      generalClue: 'Verdrijft het donker en betekent ook het tegendeel van zwaar.',
      strongClue: 'Rijmt op DICHT en ZICHT.',
    },
    {
      word: 'NACHT',
      category: 'Tijd',
      definition: 'Het donkere deel van het etmaal tussen avondschemer en ochtendgloren.',
      exampleSentence: 'Tijdens een heldere nacht zie je de sterren boven de duinen.',
      generalClue: 'De periode waarin de meeste mensen slapen.',
      strongClue: 'Eindigt op -CHT net als WACHT.',
    },
    {
      word: 'GROEN',
      category: 'Kleur',
      definition: 'Kleur van jong gras, bladeren en een veilige juiste lettertegel.',
      exampleSentence: 'Het licht springt op groen zodat fietsers kunnen doorrijden.',
      generalClue: 'Kleur van bossen en geslaagde puzzelrijen.',
      strongClue: 'Bevat de tweetekenklank OE.',
    },
    {
      word: 'VOGEL',
      category: 'Dier',
      definition: 'Gevleugeld dier met veren en een snavel dat meestal kan vliegen.',
      exampleSentence: 'Een kleine vogel zong vroeg op de rand van het dak.',
      generalClue: 'Bouwt nesten en legt eieren.',
      strongClue: 'Begint met VO- en eindigt op -EL.',
    },
    {
      word: 'BRIEF',
      category: 'Communicatie',
      definition: 'Geschreven bericht op papier dat in een envelop wordt verstuurd.',
      exampleSentence: 'Zij stopte de ondertekende brief netjes in de brievenbus.',
      generalClue: 'Wordt per post verzonden met een postzegel.',
      strongClue: 'Bevat IE in het midden en begint met BR.',
    },
    {
      word: 'BROOD',
      category: 'Voeding',
      definition: 'Gebakken basisvoedsel bereid uit meel, water, gist en zout.',
      exampleSentence: 'Vers volkoren brood geurt heerlijk in de ochtend.',
      generalClue: 'Wordt bij de bakker in sneetjes gesneden.',
      strongClue: 'Dubbele O vóór de D.',
    },
    {
      word: 'STRAND',
      displayWord: 'KUST',
      category: 'Vervanger',
      definition: 'Vervangen — wacht, gebruik een echte 5-letterige!',
      exampleSentence: '',
      generalClue: '',
      strongClue: '',
    },
    {
      word: 'SPORT',
      category: 'Activiteit',
      definition: 'Fysieke activiteit of spel met regels gericht op conditie of wedstrijd.',
      exampleSentence: 'Dagelijks een half uur sport houdt het lichaam energiek.',
      generalClue: 'Omvat fietsen, zwemmen, hardlopen en tennis.',
      strongClue: 'Hetzelfde woord in Nederlands, Engels, Frans en Duits.',
    },
    {
      word: 'PIANO',
      category: 'Muziek',
      definition: 'Toetsinstrument waarbij hamertjes tegen gespannen snaren slaan.',
      exampleSentence: 'Het heldere geluid van de vleugel of piano vult de concertzaal.',
      generalClue: 'Bekend instrument met zwarte en witte toetsen.',
      strongClue: 'Internationaal muzikaal vijfletterwoord.',
    },
    {
      word: 'KLEUR',
      category: 'Optica / Kunst',
      definition: 'Visuele eigenschap van licht die tinten zoals blauw of goud onderscheidt.',
      exampleSentence: 'Elke tegel toont direct met een duidelijke kleur of je goed zit.',
      generalClue: 'Geel, grijs en groen geven spelers direct houvast.',
      strongClue: 'Eindigt op -EUR net als GEUR.',
    },
  ],
};

// Keep only strictly valid 5-letter non-empty curated entries (auto-cleans any skipped drafts like KUST=4)
const CLEAN_SEEDS: Record<WordleLang, SeedPuzzleItem[]> = {
  en: [],
  fr: [],
  es: [],
  de: [],
  pt: [],
  it: [],
  nl: [],
};

for (const lang of Object.keys(CURATED_SEEDS) as WordleLang[]) {
  const seenWords = new Set<string>();
  CLEAN_SEEDS[lang] = CURATED_SEEDS[lang].filter((item) => {
    const norm = normalizeWord(item.word);
    if (norm.length !== 5 || !item.definition.trim() || seenWords.has(norm)) return false;
    if (!isValidWordleGuess(lang, norm)) return false;
    seenWords.add(norm);
    item.word = norm;
    return true;
  });
}

function buildLocalizedHints(word: string, lang: WordleLang, seed: SeedPuzzleItem): ProgressiveHints {
  const vowels = word.split('').filter((ch) => 'AEIOUY'.includes(ch));
  const uniqueVowels = Array.from(new Set(vowels));
  const repeatedCount = 5 - new Set(word.split('')).size;
  const start = word[0];
  const end = word[4];

  if (lang === 'fr') {
    return {
      generalClue: seed.generalClue,
      categoryClue: `Catégorie grammaticale : ${seed.category}.`,
      startingLetter: `Le mot commence par la lettre « ${start} » et se termine par « ${end} ».`,
      vowelClue: `Le mot contient ${vowels.length} voyelle(s) (${uniqueVowels.join(', ')})${repeatedCount > 0 ? ' et répète au moins une lettre.' : ' avec 5 lettres toutes différentes.'}`,
      strongClue: seed.strongClue,
    };
  }
  if (lang === 'es') {
    return {
      generalClue: seed.generalClue,
      categoryClue: `Categoría temática: ${seed.category}.`,
      startingLetter: `La palabra empieza por «${start}» y termina en «${end}».`,
      vowelClue: `Contiene ${vowels.length} vocal(es) (${uniqueVowels.join(', ')})${repeatedCount > 0 ? ' y repite al menos una letra.' : ' con cinco letras distintas.'}`,
      strongClue: seed.strongClue,
    };
  }
  if (lang === 'de') {
    return {
      generalClue: seed.generalClue,
      categoryClue: `Wortart / Thema: ${seed.category}.`,
      startingLetter: `Beginnt mit „${start}“ und endet auf „${end}“.`,
      vowelClue: `Enthält ${vowels.length} Vokal(e) (${uniqueVowels.join(', ')})${repeatedCount > 0 ? ' mit doppeltem Buchstaben.' : ' aus fünf verschiedenen Buchstaben.'}`,
      strongClue: seed.strongClue,
    };
  }
  if (lang === 'pt') {
    return {
      generalClue: seed.generalClue,
      categoryClue: `Categoria: ${seed.category}.`,
      startingLetter: `Começa com «${start}» e termina com «${end}».`,
      vowelClue: `Tem ${vowels.length} vogal(is) (${uniqueVowels.join(', ')})${repeatedCount > 0 ? ' e repete letra.' : ' sem letras repetidas.'}`,
      strongClue: seed.strongClue,
    };
  }
  if (lang === 'it') {
    return {
      generalClue: seed.generalClue,
      categoryClue: `Categoria: ${seed.category}.`,
      startingLetter: `Inizia con «${start}» e finisce con «${end}».`,
      vowelClue: `Contiene ${vowels.length} vocali (${uniqueVowels.join(', ')})${repeatedCount > 0 ? ' con almeno una lettera ripetuta.' : ' con cinque lettere tutte diverse.'}`,
      strongClue: seed.strongClue,
    };
  }
  if (lang === 'nl') {
    return {
      generalClue: seed.generalClue,
      categoryClue: `Categorie: ${seed.category}.`,
      startingLetter: `Begint met '${start}' en eindigt op '${end}'.`,
      vowelClue: `Bevat ${vowels.length} klinker(s) (${uniqueVowels.join(', ')})${repeatedCount > 0 ? ' met een dubbele letter.' : ' met vijf unieke letters.'}`,
      strongClue: seed.strongClue,
    };
  }

  return {
    generalClue: seed.generalClue,
    categoryClue: `Part of speech / theme: ${seed.category}.`,
    startingLetter: `Starts with the letter "${start}" and ends with "${end}".`,
    vowelClue: `Contains ${vowels.length} vowel${vowels.length === 1 ? '' : 's'} (${uniqueVowels.join(', ')})${repeatedCount > 0 ? ' and repeats at least one letter.' : ' with 5 unique letters.'}`,
    strongClue: seed.strongClue,
  };
}

function buildStrategyTip(word: string, lang: WordleLang): string {
  const diff = analyzeDifficulty(word);
  if (lang === 'fr') {
    return `Ouvrez avec un mot riche en voyelles comme CRANE ou ADIEU puis ciblez ${diff.uniqueLetters === 5 ? 'cinq lettres distinctes' : 'les lettres potentiellement doublées'}.`;
  }
  if (lang === 'es') {
    return `Comienza probando vocales comunes (A, E, O) y consonantes frecuentes (R, S, N, L) antes de decidir entre letras ${diff.uniqueLetters === 5 ? 'únicas' : 'repetidas'}.`;
  }
  if (lang === 'de') {
    return `Starte mit häufigen Konsonanten (R, S, N, T) plus E/A/I, um frühe Treffer für diesen ${diff.label}-Begriff einzugrenzen.`;
  }
  if (lang === 'pt') {
    return `Use aberturas equilibradas com A, E, O, R e S para testar rapidamente as vogais deste desafio.`;
  }
  if (lang === 'it') {
    return `Apri con parole ricche di vocali (A, E, I, O) e consonanti comuni (R, T, S, L) per restringere i candidati.`;
  }
  if (lang === 'nl') {
    return `Start met veelvoorkomende klinkers en medeklinkers (E, A, O, R, S, T, N) voor maximaal resultaat.`;
  }
  return diff.uniqueLetters < 5
    ? `Pair a balanced 5-distinct-letter opener like SLATE or CRANE with a clean probe word to spot the repeated letter without burning guesses.`
    : `Open with a balanced consonant-vowel word such as CRANE or SLATE, then pivot on confirmed greens rather than chasing ${diff.rareLetters.length ? `rare letters (${diff.rareLetters.join(', ')}) too early` : 'unlikely doubles'}.`;
}

function buildGeneratedFallbackItem(word: string, lang: WordleLang): SeedPuzzleItem {
  const start = word[0];
  const end = word[4];
  const fallbackCopy: Record<WordleLang, SeedPuzzleItem> = {
    en: {
      word,
      category: 'Everyday 5-Letter Word',
      definition: `A standard five-letter English vocabulary entry beginning with "${start}" and ending in "${end}".`,
      exampleSentence: `Players deduce the target word "${word}" by narrowing down vowel placement and common consonants.`,
      generalClue: `An established five-letter everyday English word with ${new Set(word).size} distinct letters.`,
      strongClue: `Starts with "${start}" and ends with "${end}", pairing vowel "${word.split('').find((c) => 'AEIOU'.includes(c)) || word[1]}" inside the frame.`,
    },
    fr: {
      word,
      category: 'Mot courant de 5 lettres',
      definition: `Terme usuel de cinq lettres de la langue française commençant par « ${start} » et finissant par « ${end} ».`,
      exampleSentence: `Ce défi quotidien met en valeur le mot « ${word} » issu du lexique français courant.`,
      generalClue: `Mot français courant de cinq lettres comportant ${new Set(word).size} lettres distinctes.`,
      strongClue: `Démarre par « ${start} » et se termine par « ${end} ».`,
    },
    es: {
      word,
      category: 'Palabra común de 5 letras',
      definition: `Vocablo español de uso frecuente de cinco letras que comienza con «${start}» y termina en «${end}».`,
      exampleSentence: `Este reto diario destaca la palabra «${word}» dentro del léxico español estándar.`,
      generalClue: `Palabra española cotidiana de cinco letras con ${new Set(word).size} letras distintas.`,
      strongClue: `Empieza por «${start}» y acaba en «${end}».`,
    },
    de: {
      word,
      category: 'Deutsches 5-Buchstaben-Wort',
      definition: `Gebräuchliches deutsches Wort mit fünf Buchstaben von „${start}“ bis „${end}“.`,
      exampleSentence: `Das heutige Rätsel prüft das geläufige Wort „${word}“.`,
      generalClue: `Deutsches Alltagswort aus ${new Set(word).size} verschiedenen Buchstaben.`,
      strongClue: `Erster Buchstabe ist „${start}“, letzter „${end}“.`,
    },
    pt: {
      word,
      category: 'Palavra comum de 5 letras',
      definition: `Vocábulo frequente em português com cinco letras iniciado por «${start}» e finalizado em «${end}».`,
      exampleSentence: `O desafio destaca a palavra cotidiana «${word}».`,
      generalClue: `Termo comum de cinco letras em português.`,
      strongClue: `Começa em «${start}» e termina em «${end}».`,
    },
    it: {
      word,
      category: 'Parola comune di 5 lettere',
      definition: `Termine italiano d'uso quotidiano di cinque lettere che inizia con «${start}» e termina con «${end}».`,
      exampleSentence: `La sfida del giorno mette alla prova la parola «${word}».`,
      generalClue: `Voce italiana corrente di cinque lettere.`,
      strongClue: `Inizia per «${start}» e finisce con «${end}».`,
    },
    nl: {
      word,
      category: 'Nederlands 5-letterwoord',
      definition: `Veelgebruikt Nederlands woord van vijf letters van '${start}' naar '${end}'.`,
      exampleSentence: `De dagelijkse puzzel draait om het bekende woord '${word}'.`,
      generalClue: `Alledaags Nederlands woord van vijf letters.`,
      strongClue: `Begint met '${start}' en eindigt op '${end}'.`,
    },
  };
  return fallbackCopy[lang];
}

/** Cache non-repeating ordered daily pools per language across 365+ days */
const ORDERED_POOL_CACHE: Partial<Record<WordleLang, SeedPuzzleItem[]>> = {};

function getOrderedPool(lang: WordleLang): SeedPuzzleItem[] {
  if (!ORDERED_POOL_CACHE[lang]) {
    const curated = [...CLEAN_SEEDS[lang]];
    const curatedWords = new Set(curated.map((c) => c.word));
    const dict = getDictionaryWords(lang).filter((w) => !curatedWords.has(w));
    // Deterministic stride through remaining dictionary words so no repeats occur across a full year
    const seededOffset = lang.charCodeAt(0) * 17;
    for (let i = 0; i < dict.length && curated.length < 400; i++) {
      const idx = (i * 13 + seededOffset) % dict.length;
      const w = dict[idx];
      if (!curatedWords.has(w)) {
        curatedWords.add(w);
        curated.push(buildGeneratedFallbackItem(w, lang));
      }
    }
    ORDERED_POOL_CACHE[lang] = curated;
  }
  return ORDERED_POOL_CACHE[lang]!;
}

/**
 * Parse YYYY-MM-DD strictly as UTC midnight timestamp (returns null if invalid calendar date).
 */
export function parseUtcDate(dateStr: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const ts = Date.UTC(y, m - 1, d);
  const check = new Date(ts);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return ts;
}

export function getTodayUtcDateString(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function addUtcDays(dateStr: string, deltaDays: number): string {
  const ts = parseUtcDate(dateStr);
  if (ts === null) return getTodayUtcDateString();
  return new Date(ts + deltaDays * 86_400_000).toISOString().slice(0, 10);
}

/**
 * Resolve a puzzle strictly if `dateStr` is a valid date between `WORDLE_EPOCH_DATE`
 * and `maxAllowedUtcDate` (never exposing future puzzles).
 */
export function getPuzzleForDate(
  lang: WordleLang,
  dateStr: string,
  maxAllowedUtcDate: string = getTodayUtcDateString()
): DailyPuzzleRecord | null {
  const targetTs = parseUtcDate(dateStr);
  const epochTs = parseUtcDate(WORDLE_EPOCH_DATE)!;
  const maxTs = parseUtcDate(maxAllowedUtcDate);

  if (targetTs === null || maxTs === null) return null;
  if (targetTs < epochTs || targetTs > maxTs) return null;

  const dayOffset = Math.floor((targetTs - epochTs) / 86_400_000);
  const pool = getOrderedPool(lang);
  const seed = pool[dayOffset % pool.length];
  const puzzleNumber = dayOffset + 1;

  return {
    date: dateStr,
    puzzleNumber,
    lang,
    word: seed.word,
    displayWord: seed.displayWord || seed.word,
    category: seed.category,
    definition: seed.definition,
    exampleSentence: seed.exampleSentence,
    strategyTip: buildStrategyTip(seed.word, lang),
    hints: buildLocalizedHints(seed.word, lang, seed),
    difficulty: analyzeDifficulty(seed.word),
  };
}

/** Strip answer word before returning public metadata to game UI */
export function toPublicPuzzle(record: DailyPuzzleRecord): PublicDailyPuzzle {
  const { word: _word, displayWord: _display, ...rest } = record;
  return {
    ...rest,
    answerLength: 5,
  };
}

/**
 * Fetch archive records up to and including `referenceDateUtc` (strictly excluding future dates).
 */
export function getPublishedArchive(
  lang: WordleLang,
  referenceDateUtc: string = getTodayUtcDateString(),
  limit: number = 45,
  includeToday: boolean = true
): DailyPuzzleRecord[] {
  const endDate = includeToday ? referenceDateUtc : addUtcDays(referenceDateUtc, -1);
  const out: DailyPuzzleRecord[] = [];
  for (let i = 0; i < limit; i++) {
    const d = addUtcDays(endDate, -i);
    const rec = getPuzzleForDate(lang, d, endDate);
    if (!rec) break;
    out.push(rec);
  }
  return out;
}
