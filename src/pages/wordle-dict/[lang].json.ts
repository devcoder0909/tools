import type { APIRoute } from 'astro';
import { getDictionaryWords } from '../../wordle/dictionaries';
import type { WordleLang } from '../../wordle/types';

export const prerender = true;

const SUPPORTED_LANGS: WordleLang[] = ['en', 'fr', 'es', 'de', 'pt', 'it', 'nl'];

export function getStaticPaths() {
  return SUPPORTED_LANGS.map((lang) => ({ params: { lang } }));
}

export const GET: APIRoute = ({ params }) => {
  const lang = (params.lang || 'en') as WordleLang;
  const words = getDictionaryWords(lang);

  return new Response(JSON.stringify(words), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=86400',
    },
  });
};
