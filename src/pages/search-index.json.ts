import type { APIRoute } from 'astro';
import { getIndexableTools } from '../registry';
import { topicHubs } from '../content/topic-hubs';
import { searchGuides } from '../content/guides';

export const prerender = true;

export const GET: APIRoute = () => {
  const tools = getIndexableTools().map((t) => ({
    n: t.name,
    u: `/${t.slug}/`,
    c: t.kind,
    d: t.description.slice(0, 96),
    k: t.seo?.primary_kw || '',
  }));

  const hubs = topicHubs.map((h) => ({
    n: h.title,
    u: `/topics/${h.slug}/`,
    c: 'hub',
    d: h.description.slice(0, 96),
    k: '',
  }));

  const guides = searchGuides.map((g) => ({
    n: g.title,
    u: `/guides/${g.slug}/`,
    c: 'guide',
    d: g.description.slice(0, 96),
    k: '',
  }));

  const wordleEntries = [
    { n: 'Wordle Daily Game & Unlimited', u: '/wordle/', c: 'wordle', d: 'Play 5-letter Wordle online free in 7 languages', k: 'wordle today puzzle unlimited' },
    { n: "Today's Wordle Hint", u: '/wordle/hint/', c: 'wordle', d: '5 progressive clues for today without spoiling', k: 'wordle hint today clues' },
    { n: "Today's Wordle Answer", u: '/wordle/answer/', c: 'wordle', d: 'Spoiler-guarded daily answer and difficulty breakdown', k: 'wordle answer today solution' },
    { n: 'Wordle Solver', u: '/wordle/solver/', c: 'wordle', d: 'Filter 5-letter words with green, yellow & gray rules', k: 'wordle solver finder' },
    { n: 'Wordle Français', u: '/wordle/fr/', c: 'wordle', d: 'Jeu de 5 lettres quotidien en français avec AZERTY', k: 'wordle francais solveur indice' },
    { n: 'Wordle en Español', u: '/wordle/es/', c: 'wordle', d: 'Juego diario de 5 letras en español y pistas', k: 'wordle espanol pista solucionador' },
  ];

  return new Response(JSON.stringify([...tools, ...hubs, ...guides, ...wordleEntries]), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
