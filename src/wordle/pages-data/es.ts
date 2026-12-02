import type { RouteKey } from '../types';
import type { WordlePageDefinition } from './types';

const ES_DISCLAIMER =
  'Proyecto independiente de ZixTool desarrollado con código propio, diccionario español normalizado y escala de dificultad algorítmica. Sin afiliación con The New York Times.';

export const ES_WORDLE_PAGES: Partial<Record<RouteKey, WordlePageDefinition>> = {
  home: {
    lang: 'es',
    routeKey: 'home',
    type: 'website',
    widgetMode: 'game-home',
    focusKeyword: 'wordle español',
    title: 'Wordle Español Gratis — Juego Diario de 5 Letras',
    description:
      'Juega gratis a Wordle español en ZixTool. Reto diario a medianoche UTC, modo ilimitado, teclado táctil, pistas graduales y solucionador de palabras.',
    h1: 'Wordle Español — Juega Gratis al Reto Diario de 5 Letras',
    intro:
      'Adivina la palabra oculta en Wordle español en seis intentos. Disfruta del desafío diario sincronizado a las 00:00 UTC o entrena sin pausas en el modo ilimitado.',
    breadcrumbCurrent: 'Wordle Español',
    disclaimer: ES_DISCLAIMER,
    languageLabel: 'Idioma',
    showDiagram: true,
    diagramCaption:
      'Significado de los colores en Wordle: verde acierta posición, amarillo marca presencia en otra casilla y gris descarta la letra.',
    sections: [
      {
        heading: 'Diseñado Específicamente para Jugadores Hispanohablantes',
        html: `
          <p>Nuestra edición de <strong>Wordle español</strong> utiliza un vocabulario curado de cinco letras pensado para resolver de forma natural sin palabras artificiales ni anglicismos forzados. Cada jornada a las 00:00 UTC publica el desafío <strong>#{{PUZZLE_NUM}} ({{TODAY_DATE}})</strong> con validación segura en servidor para mantener tus rachas limpias.</p>
          <p>Cuando completes la palabra del día, cambia al instante al modo <strong>Ilimitado</strong> o consulta nuestras <a href="/wordle/es/pista/" class="text-emerald-700 font-semibold underline">pistas progresivas de hoy</a> si necesitas un empujón sin spoilers.</p>
        `,
      },
      {
        heading: 'Claves Iniciales del Vocabulario de Cinco Letras',
        html: `
          <p>En español destacan combinaciones vocálicas limpias como <code>A</code>, <code>E</code> y <code>O</code> unidas a consonantes muy productivas (<code>S</code>, <code>R</code>, <code>N</code>, <code>L</code>, <code>T</code>, <code>C</code>). Arrancar con palabras sin letras repetidas como <code>SOLAR</code>, <code>CANTO</code>, <code>SERIO</code> o <code>PERLA</code> acelera el descarte en dos turnos. Si te quedan pocas opciones, filtra tu tablero en segundos con nuestro <a href="/wordle/es/solucionador/" class="text-emerald-700 font-semibold underline">solucionador en español</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: '¿Cómo trata el juego las tildes (á, é, í, ó, ú) en español?',
        answer:
          'Si escribes una vocal con tilde desde tu teclado físico, el tablero la normaliza automáticamente a su letra base (A, E, I, O, U) para encajar con la matriz estándar de 5 casillas.',
      },
      {
        question: '¿Se puede jugar más de un Wordle en español al día?',
        answer:
          'Sí. Usa el interruptor Ilimitado sobre el tablero para generar partidas continuas cuando quieras practicar sin esperar a medianoche UTC.',
      },
      {
        question: '¿Se comparten las estadísticas con la versión en inglés?',
        answer:
          'Cada idioma mantiene sus propios contadores de racha y distribución de intentos dentro del almacenamiento local de tu navegador.',
      },
    ],
    relatedLinks: [
      { label: 'Palabra Wordle de hoy', href: '/wordle/es/hoy/', note: 'Tablero del {{TODAY_DATE}} (#{{PUZZLE_NUM}})' },
      { label: 'Pistas de hoy (ES)', href: '/wordle/es/pista/', note: '5 niveles de ayuda sin destripar' },
      { label: 'Respuesta de hoy', href: '/wordle/es/respuesta/', note: 'Solución oculta, definición y ejemplo' },
      { label: 'Solucionador Wordle ES', href: '/wordle/es/solucionador/', note: 'Filtra palabras por verdes y amarillas' },
      { label: 'Wordle en inglés', href: '/wordle/', note: 'Cambiar a la versión original en inglés' },
    ],
  },

  today: {
    lang: 'es',
    routeKey: 'today',
    type: 'article',
    widgetMode: 'game-today',
    focusKeyword: 'wordle hoy',
    title: 'Wordle Hoy Español — Jugar Reto Diario #{{PUZZLE_NUM}}',
    description:
      'Resuelve el Wordle hoy en español (#{{PUZZLE_NUM}} del {{TODAY_DATE}}). Tablero interactivo gratuito, dificultad real y consejos para 6 filas.',
    h1: 'Wordle Hoy Español — Reto Diario #{{PUZZLE_NUM}} ({{TODAY_DATE}})',
    intro:
      'Juega al Wordle hoy en español correspondiente al {{TODAY_DATE}} (categoría: {{TODAY_CATEGORY}}). Completa los seis intentos directamente o consulta pistas más abajo.',
    breadcrumbCurrent: 'Palabra de hoy',
    disclaimer: ES_DISCLAIMER,
    languageLabel: 'Idioma',
    sections: [
      {
        heading: 'Detalles de la Edición Diaria #{{PUZZLE_NUM}}',
        html: `
          <p>El desafío correspondiente al <strong>{{TODAY_DATE}}</strong> presenta un índice de dificultad <strong>{{TODAY_DIFFICULTY}}</strong> según nuestra fórmula transparente (letras repetidas, escasez de vocales y consonantes poco frecuentes). Cada intento se comprueba en dos pasos para asignar primero los aciertos verdes exactos y evitar falsas pistas con letras duplicadas.</p>
          <p>Si llegas al quinto turno dudando entre dos vocales o terminaciones en <code>-AR</code> / <code>-ER</code>, abre una ayuda controlada en <a href="/wordle/es/pista/" class="text-emerald-700 font-semibold underline">Pistas de Wordle Hoy</a> antes de revelar la <a href="/wordle/es/respuesta/" class="text-emerald-700 font-semibold underline">respuesta final</a>.</p>
        `,
      },
      {
        heading: 'Patrones Frecuentes del Español en Cinco Casillas',
        html: `
          <ul class="list-disc pl-5 space-y-2 text-slate-700">
            <li><strong>Finales en vocal átona:</strong> Gran parte de los sustantivos y adjetivos españoles terminan en <code>-A</code>, <code>-E</code> u <code>-O</code>, lo que convierte la quinta casilla en un buen punto de anclaje.</li>
            <li><strong>Dígrafos y líquidas:</strong> Grupos internos como <code>CH</code>, <code>PR</code>, <code>TR</code> o <code>PL</code> aparecen con asiduidad cuando escasean las vocales.</li>
            <li><strong>Repasa días anteriores:</strong> Consulta los patrones recientes dentro del <a href="/wordle/es/archivo/" class="text-emerald-700 font-semibold underline">archivo histórico en español</a>.</li>
          </ul>
        `,
      },
    ],
    faqs: [
      {
        question: '¿A qué hora sale la nueva palabra en España y Latinoamérica?',
        answer:
          'El cambio ocurre a las 00:00 UTC todos los días: 01:00 en Madrid en horario de invierno (02:00 en verano) y 18:00 en Ciudad de México.',
      },
      {
        question: '¿Puedo copiar mi resultado para WhatsApp sin spoilers?',
        answer:
          'Sí. Al acabar la partida pulsa Compartir para copiar únicamente los cuadros verdes, amarillos y grises de tus intentos.',
      },
      {
        question: '¿Por qué no aparece mañana en el calendario?',
        answer:
          'Todas las fechas posteriores a hoy en UTC permanecen bloqueadas en servidor para proteger la equidad del reto.',
      },
    ],
    relatedLinks: [
      { label: 'Pistas de hoy', href: '/wordle/es/pista/', note: 'Desbloquea pistas una a una' },
      { label: 'Respuesta completa', href: '/wordle/es/respuesta/', note: 'Palabra oculta, significado y ejemplo' },
      { label: 'Solucionador 5 letras', href: '/wordle/es/solucionador/', note: 'Buscar candidatos válidos' },
      { label: 'Cómo jugar', href: '/wordle/es/como-jugar/', note: 'Reglas de letras repetidas' },
      { label: 'Contador de palabras', href: '/word-counter/', note: 'Herramienta gratuita de texto' },
    ],
  },

  hint: {
    lang: 'es',
    routeKey: 'hint',
    type: 'article',
    widgetMode: 'hints',
    focusKeyword: 'pista wordle',
    title: 'Pista Wordle Hoy Español — 5 Ayudas (#{{PUZZLE_NUM}})',
    description:
      '¿Necesitas una pista Wordle para el reto en español #{{PUZZLE_NUM}} ({{TODAY_DATE}})? Descubre 5 pistas graduales sin arruinar tu racha diaria.',
    h1: 'Pista Wordle Hoy — 5 Ayudas Progresivas (#{{PUZZLE_NUM}})',
    intro:
      'Destapa cada pista Wordle de forma progresiva para la palabra del {{TODAY_DATE}}. Las pistas permanecen cerradas por niveles para proteger tu última fila.',
    breadcrumbCurrent: 'Pistas',
    disclaimer: ES_DISCLAIMER,
    languageLabel: 'Idioma',
    sections: [
      {
        heading: 'Escalera de Cinco Pistas Sin Spoilers',
        html: `
          <p>En lugar de mostrar la solución directa, dividimos cada pista Wordle para la palabra <strong>#{{PUZZLE_NUM}}</strong> ({{TODAY_CATEGORY}}) en cinco pasos independientes:</p>
          <ol class="list-decimal pl-5 space-y-2 text-slate-700">
            <li><strong>Pista 1 — Contexto general:</strong> Describe una idea cotidiana relacionada con la palabra.</li>
            <li><strong>Pista 2 — Campo temático:</strong> Precisa el ámbito de uso y sentido principal.</li>
            <li><strong>Pista 3 — Letra inicial:</strong> Confirma exactamente con qué letra comienza la casilla 1.</li>
            <li><strong>Pista 4 — Estructura vocálica:</strong> Indica cuántas vocales usa y si existe alguna letra repetida.</li>
            <li><strong>Pista 5 — Pista final directa:</strong> Ofrece el último empujón antes del botón de solución.</li>
          </ol>
        `,
      },
      {
        heading: 'Aprovechar Cada Pista en el Tablero',
        html: `
          <p>Si tras descubrir la inicial en la Pista 3 aún dudas entre varias palabras posibles, introduce tus letras grises y amarillas en el <a href="/wordle/es/solucionador/" class="text-emerald-700 font-semibold underline">solucionador Wordle español</a> para localizar al instante las combinaciones reales y volver al <a href="/wordle/es/hoy/" class="text-emerald-700 font-semibold underline">tablero diario</a> con seguridad.</p>
        `,
      },
    ],
    faqs: [
      {
        question: '¿Se ve la respuesta nada más abrir la página de pistas?',
        answer:
          'No. Solo la Pista 1 aparece al inicio; las demás y el botón de respuesta requieren un clic explícito del usuario.',
      },
      {
        question: '¿Cómo ayuda saber si hay letras repetidas?',
        answer:
          'Confirmar si existen duplicados evita descartar por error palabras con doble consonante o doble vocal tras probar una sola vez.',
      },
      {
        question: '¿Tenéis pistas también en inglés y francés?',
        answer:
          'Sí, puedes cambiar en la barra superior de idiomas hacia Wordle Hint (EN) o Indice Wordle (FR) cuando quieras.',
      },
    ],
    relatedLinks: [
      { label: 'Jugar Wordle Hoy', href: '/wordle/es/hoy/', note: 'Probar tus intentos en la cuadrícula' },
      { label: 'Ver respuesta de hoy', href: '/wordle/es/respuesta/', note: 'Solución verificada bajo botón' },
      { label: 'Solucionador ES', href: '/wordle/es/solucionador/', note: 'Filtrar palabras por letras conocidas' },
      { label: 'Archivo histórico', href: '/wordle/es/archivo/', note: 'Consultar soluciones de días pasados' },
      { label: 'Wordle Hint (EN)', href: '/wordle/hint/', note: 'Pistas del reto en inglés' },
    ],
  },

  answer: {
    lang: 'es',
    routeKey: 'answer',
    type: 'article',
    widgetMode: 'answer',
    focusKeyword: 'respuesta wordle',
    title: 'Respuesta Wordle Hoy Español — Reto #{{PUZZLE_NUM}}',
    description:
      'Consulta la respuesta Wordle del {{TODAY_DATE}} (#{{PUZZLE_NUM}}) protegida con botón anti-spoiler, significado completo en español, ejemplo y dificultad.',
    h1: 'Respuesta Wordle Hoy Español — Solución #{{PUZZLE_NUM}}',
    intro:
      'Comprueba la respuesta Wordle ganadora del {{TODAY_DATE}} cuando hayas agotado tus intentos. La solución permanece cubierta por defecto junto a su definición.',
    breadcrumbCurrent: 'Respuesta',
    disclaimer: ES_DISCLAIMER,
    languageLabel: 'Idioma',
    sections: [
      {
        heading: 'Cálculo Transparente de Dificultad ({{TODAY_DIFFICULTY}})',
        html: `
          <p>En ZixTool evaluamos cada palabra española mediante criterios lingüísticos objetivos en una escala de 1,0 a 5,0: letras repetidas (+1,0), baja densidad vocálica (+0,8) y consonantes menos frecuentes en cinco letras como <code>J</code>, <code>K</code>, <code>Q</code>, <code>W</code>, <code>X</code> o <code>Z</code> (+0,5 cada una).</p>
          <p>La edición <strong>#{{PUZZLE_NUM}}</strong> de la categoría <strong>{{TODAY_CATEGORY}}</strong> alcanza hoy una dificultad <strong>{{TODAY_DIFFICULTY}}</strong>. Si prefieres no ver la respuesta todavía, vuelve un paso atrás a nuestras <a href="/wordle/es/pista/" class="text-emerald-700 font-semibold underline">pistas por niveles</a>.</p>
        `,
      },
      {
        heading: 'Aprende de Cada Partida Completa',
        html: `
          <p>Al consultar la respuesta Wordle y revisar palabras que rompen rachas —como términos con una sola vocal o consonantes dobles— mejora tu intuición diaria. Explora ediciones anteriores en el <a href="/wordle/es/archivo/" class="text-emerald-700 font-semibold underline">archivo español</a> o entrena sin límite en la <a href="/wordle/es/" class="text-emerald-700 font-semibold underline">página principal de Wordle</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: '¿Por qué la respuesta está oculta al cargar la página?',
        answer:
          'Protege a quienes solo buscan comprobar el nivel de dificultad o abrir una pista antes de rendirse en su sexto turno.',
      },
      {
        question: '¿Se incluyen plurales o conjugaciones raras como respuesta?',
        answer:
          'Priorizamos vocabulario común en singular, infinitivo o adjetivo reconocible para garantizar partidas justas y entretenidas.',
      },
      {
        question: '¿Dónde veo la respuesta de ayer?',
        answer:
          'Todas las fechas ya completadas aparecen ordenadas dentro de la sección Archivo Wordle Español.',
      },
    ],
    relatedLinks: [
      { label: '5 Pistas sin spoiler', href: '/wordle/es/pista/', note: 'Ayudas escalonadas antes de rendirte' },
      { label: 'Archivo Wordle ES', href: '/wordle/es/archivo/', note: 'Palabras pasadas y definiciones' },
      { label: 'Jugar modo Ilimitado', href: '/wordle/es/', note: 'Seguir practicando con más palabras' },
      { label: 'Solucionador Wordle', href: '/wordle/es/solucionador/', note: 'Buscador inteligente de 5 letras' },
      { label: 'Wordle Answer (EN)', href: '/wordle/answer/', note: 'Solución diaria en inglés' },
    ],
  },

  solver: {
    lang: 'es',
    routeKey: 'solver',
    type: 'website',
    widgetMode: 'solver',
    focusKeyword: 'solucionador wordle',
    title: 'Solucionador Wordle Español — Buscar 5 Letras',
    description:
      'Solucionador Wordle gratis en español. Introduce letras verdes, amarillas con columnas excluidas y grises para filtrar palabras de 5 letras y mejores sondas.',
    h1: 'Solucionador Wordle Español — Filtro de Palabras de 5 Letras',
    intro:
      'Usa nuestro solucionador Wordle para encontrar qué palabras en español cumplen tus pistas verdes, amarillas y grises en segundos, ordenadas por frecuencia.',
    breadcrumbCurrent: 'Solucionador',
    disclaimer: ES_DISCLAIMER,
    languageLabel: 'Idioma',
    sections: [
      {
        heading: 'Cómo Ordena las Sugerencias Nuestro Buscador',
        html: `
          <p>En lugar de listar palabras al azar, nuestro solucionador Wordle calcula una puntuación para cada coincidencia según la frecuencia de letras en el idioma seleccionado y premia palabras con cinco caracteres distintos cuando quedan muchas opciones abiertas.</p>
          <p>Al marcar posiciones excluidas (<code>1–5</code>) bajo las letras amarillas descartas inmediatamente terminaciones imposibles y visualizas palabras de descarte (<strong>sondas</strong>) capaces de distinguir entre cuatro o cinco candidatos parecidos en un solo turno.</p>
        `,
      },
      {
        heading: 'Compatible con 7 Idiomas Desde el Mismo Panel',
        html: `
          <p>Todo el filtrado se ejecuta localmente en tu navegador tras cargar el diccionario seleccionado. Puedes alternar entre español, inglés, francés, alemán, portugués, italiano o neerlandés sin salir de la herramienta ni recargar la página.</p>
        `,
      },
    ],
    faqs: [
      {
        question: '¿Cómo introduzco palabras con tilde o diéresis?',
        answer:
          'Escribe únicamente las letras base sin acento gráfico (A, E, I, O, U); el diccionario interno agrupa las equivalencias normalizadas.',
      },
      {
        question: '¿Para qué sirven las Palabras Sonda Recomendadas?',
        answer:
          'Cuando quedan muchas palabras parecidas (como MENTE, GENTE, LENTE, TENTE), una palabra sonda combina las letras iniciales distintas en una sola jugada decisiva.',
      },
      {
        question: '¿Puedo filtrar por comodines o mínimo de vocales?',
        answer:
          'Sí, utiliza el campo de patrón con signos ? (ejemplo: ?A?TO) y el selector de vocales mínimas para afinar resultados avanzados.',
      },
    ],
    relatedLinks: [
      { label: 'Jugar Wordle Español', href: '/wordle/es/', note: 'Aplicar sugerencias en modo Ilimitado' },
      { label: 'Pistas de hoy', href: '/wordle/es/pista/', note: 'Ayuda guiada para el reto diario' },
      { label: 'Cómo jugar a Wordle', href: '/wordle/es/como-jugar/', note: 'Repasar reglas de fichas y colores' },
      { label: 'Wordle Solver (EN)', href: '/wordle/solver/', note: 'Buscador para diccionario inglés' },
      { label: 'Solveur Wordle (FR)', href: '/wordle/fr/solveur/', note: 'Herramienta equivalente en francés' },
    ],
  },

  archive: {
    lang: 'es',
    routeKey: 'archive',
    type: 'website',
    widgetMode: 'archive',
    focusKeyword: 'archivo wordle',
    title: 'Archivo Wordle Español — Historial de Palabras',
    description:
      'Consulta el archivo Wordle en español en ZixTool. Filtra respuestas pasadas por fecha, número de reto, categoría o dificultad sin destripar spoilers.',
    h1: 'Archivo Wordle Español — Historial de Retos Completados',
    intro:
      'Explora en nuestro archivo Wordle todas las ediciones pasadas en español cerradas hasta el {{YESTERDAY_DATE}}, con búsqueda instantánea y botones anti-spoiler.',
    breadcrumbCurrent: 'Archivo',
    disclaimer: ES_DISCLAIMER,
    languageLabel: 'Idioma',
    sections: [
      {
        heading: 'Analiza Tendencias y Dificultad Histórica',
        html: `
          <p>Explorar el archivo Wordle anterior te permite detectar qué estructuras (como dobles vocales o consonantes repetidas) elevan la complejidad media. Pulsa <strong>Mostrar</strong> en cualquier fila para consultar la palabra junto a su definición y vuelve cuando quieras al <a href="/wordle/es/" class="text-emerald-700 font-semibold underline">tablero principal en español</a>.</p>
        `,
      },
    ],
    faqs: [
      {
        question: '¿Aparecen fechas futuras en el archivo?',
        answer:
          'Nunca. Tanto en generación estática como en consultas al servidor se bloquea estrictamente cualquier día posterior a la fecha UTC vigente.',
      },
      {
        question: '¿Cómo busco una fecha o categoría concreta?',
        answer:
          'Escribe el número de reto, la fecha en formato YYYY-MM-DD o cualquier término de la definición en el buscador superior.',
      },
      {
        question: '¿Cada idioma tiene su propio archivo?',
        answer:
          'Sí, los listados de español, francés e inglés mantienen sus propias secuencias independientes de palabras.',
      },
    ],
    relatedLinks: [
      { label: 'Wordle Hoy Español', href: '/wordle/es/hoy/', note: 'Jugar la edición de hoy #{{PUZZLE_NUM}}' },
      { label: 'Respuesta de hoy', href: '/wordle/es/respuesta/', note: 'Solución actual bajo anti-spoiler' },
      { label: 'Solucionador 5 letras', href: '/wordle/es/solucionador/', note: 'Probar filtros de letras' },
      { label: 'Wordle Archive (EN)', href: '/wordle/archive/', note: 'Historial en inglés' },
      { label: 'Contador de caracteres', href: '/character-counter/', note: 'Utilidad gratuita ZixTool' },
    ],
  },

  howToPlay: {
    lang: 'es',
    routeKey: 'howToPlay',
    type: 'article',
    widgetMode: 'guide-play',
    focusKeyword: 'cómo jugar a wordle',
    title: 'Cómo Jugar a Wordle — Reglas y Trucos en Español',
    description:
      'Aprende cómo jugar a Wordle en español paso a paso: código de colores verde, amarillo y gris, regla clave de letras repetidas y trucos para ganar antes.',
    h1: 'Cómo Jugar a Wordle en Español — Reglas Completas y Ejemplos',
    intro:
      'Descubre cómo jugar a Wordle en dos minutos: entiende cómo actúan los colores en letras duplicadas y mejora tu porcentaje de victorias desde hoy.',
    breadcrumbCurrent: 'Cómo jugar',
    disclaimer: ES_DISCLAIMER,
    languageLabel: 'Idioma',
    showDiagram: true,
    diagramCaption:
      'Flujo visual de evaluación: primero se fijan las letras verdes exactas y después se asignan las amarillas disponibles.',
    sections: [
      {
        heading: 'Tres Pasos Básicos de Cada Partida',
        html: `
          <ol class="list-decimal pl-5 space-y-2 text-slate-700">
            <li><strong>Escribe una palabra real de 5 letras:</strong> Usa el teclado físico o en pantalla y pulsa Intro para validar el intento.</li>
            <li><strong>Interpreta el feedback inmediato:</strong> Verde indica letra correcta en su lugar; amarillo marca letra incluida en otra posición; gris señala letra descartada.</li>
            <li><strong>Deduce la solución antes de la fila 6:</strong> Cruza los colores obtenidos en cada fila para aislar vocales y consonantes válidas.</li>
          </ol>
        `,
      },
      {
        heading: 'Cómo Funcionan las Letras Repetidas Sin Confusión',
        html: `
          <p>Este detalle resuelve muchas dudas iniciales: si la palabra oculta es <code>CAMPO</code> (una sola <code>A</code>) y tú introduces <code>BARCA</code>, la primera <code>A</code> en posición 2 se ilumina en <strong>verde</strong> mientras la última <code>A</code> queda en <strong>gris</strong>, nunca en amarillo, indicándote claramente que no hay una segunda <code>A</code> en el objetivo.</p>
          <p>Cuando quieras ponerlo en práctica, abre la <a href="/wordle/es/" class="text-emerald-700 font-semibold underline">cuadrícula principal</a> o ayúdate de nuestro <a href="/wordle/es/solucionador/" class="text-emerald-700 font-semibold underline">solucionador interactivo</a> para explorar variantes.</p>
        `,
      },
    ],
    faqs: [
      {
        question: '¿Qué aporta activar el Modo Difícil en ajustes?',
        answer:
          'Te obliga a mantener las letras verdes en su casilla y reutilizar cualquier letra amarilla descubierta en todas las jugadas siguientes.',
      },
      {
        question: '¿Pierdo un turno si escribo una palabra no reconocida?',
        answer:
          'No. La fila tiembla suavemente avisando que no consta en el diccionario y puedes corregirla sin gastar intento.',
      },
      {
        question: '¿Qué primeras palabras recomiendan en español?',
        answer:
          'Combinaciones sin letras repetidas ricas en vocales abiertas como SOLAR, CANTO, SERIO o AUDIO ofrecen la mejor información en el turno uno.',
      },
    ],
    relatedLinks: [
      { label: 'Jugar Wordle Gratis', href: '/wordle/es/', note: 'Iniciar partida diaria o ilimitada' },
      { label: 'Pistas de hoy', href: '/wordle/es/pista/', note: 'Ayuda progresiva si te atascas' },
      { label: 'Solucionador ES', href: '/wordle/es/solucionador/', note: 'Comprobar palabras válidas' },
      { label: 'How to Play (EN)', href: '/wordle/how-to-play/', note: 'Versión en inglés' },
      { label: 'Règles Wordle (FR)', href: '/wordle/fr/comment-jouer/', note: 'Guía en francés' },
    ],
  },
};
