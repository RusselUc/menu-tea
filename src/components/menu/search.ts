/**
 * Búsqueda "inteligente" local del menú. Sin servicios externos: el menú es
 * chico (~25 bebidas), así que se resuelve en el navegador al instante.
 *
 * - Ignora acentos y mayúsculas ("tiramisu" → Tiramisú)
 * - Tolera errores de dedo ("capuchno" → Capuchino)
 * - Busca en nombre, categoría y descripción
 * - Entiende ideas ("café", "chocolate", "algo frutal", "refrescante")
 *   mediante un mapa de conceptos → palabras relacionadas
 */
import type { Flavor } from "@/data/menu";

export interface SearchDoc {
  flavor: Flavor;
  categoryId: string;
  categoryName: string;
  description: string;
}

export interface SearchResult extends SearchDoc {
  score: number;
}

export const normalize = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

const words = (s: string) => normalize(s).split(/[^a-z0-9ñ]+/).filter(Boolean);

const STOPWORDS = new Set([
  "algo", "de", "del", "con", "un", "una", "unos", "unas", "el", "la", "los", "las",
  "que", "para", "me", "quiero", "y", "o", "a", "en", "mas", "muy", "bebida", "bebidas",
  "sabor", "sabores", "tipo", "como", "rico", "rica",
]);

// Conceptos: lo que la gente escribe → palabras que aparecen en nombres,
// descripciones o categorías. Ampliar aquí si salen búsquedas nuevas.
const CONCEPTS: Record<string, string[]> = {
  cafe: ["cafe", "expreso", "espresso", "capuchino", "moca", "macchiato", "tiramisu"],
  chocolate: ["chocolate", "choco", "cacao", "moca", "oreo", "cookies", "forest", "velvet", "chocoreta", "chocho"],
  fruta: ["fresa", "mango", "maracuya", "kiwi", "lichi", "mora", "durazno", "manzana", "sandia", "pina", "coco", "frutal", "frutos", "fruta", "berry", "frutas"],
  tropical: ["mango", "maracuya", "pina", "kiwi", "lichi", "coco", "tropical"],
  rojo: ["fresa", "mora", "frutos", "berry", "velvet", "cereza"],
  refrescante: ["soda", "te frutal", "frutal", "fresco", "refrescante", "limon"],
  soda: ["soda", "italiana", "burbujas"],
  te: ["te", "tea", "te frutal", "milk tea"],
  cremoso: ["frappe", "cremoso", "crema", "leche", "milk", "cold foam", "foam"],
  frio: ["frappe", "frio", "helado", "hielo", "granizado"],
  dulce: ["cookies", "caramel", "caramelo", "vainilla", "velvet", "tiramisu", "chocoreta", "forest", "galleta", "postre", "lotus"],
  galleta: ["cookies", "galleta", "oreo", "lotus"],
  caramelo: ["caramel", "caramelo", "macchiato"],
  especial: ["especiales", "especial", "premium"],
};

// Formas en que la gente escribe cada concepto
const CONCEPT_ALIASES: Record<string, string[]> = {
  cafe: ["cafe", "cafes", "coffee", "cafecito", "expreso", "espresso", "cafeina"],
  chocolate: ["chocolate", "choco", "chocolatoso", "cacao"],
  fruta: ["fruta", "frutas", "frutal", "frutales", "frutos", "fruity"],
  tropical: ["tropical", "tropicales"],
  rojo: ["rojo", "rojos", "roja", "berry", "berries"],
  refrescante: ["refrescante", "fresco", "fresca", "refresco", "ligero", "ligera"],
  soda: ["soda", "sodas", "burbujas", "gas", "gasificada", "mineral"],
  te: ["te", "tes", "tea", "infusion"],
  cremoso: ["cremoso", "cremosa", "leche", "lechoso", "milk", "crema"],
  frio: ["frio", "fria", "helado", "helada", "hielo", "frappe", "frappes", "granizado"],
  dulce: ["dulce", "dulces", "postre", "postres", "goloso"],
  galleta: ["galleta", "galletas", "cookie", "cookies", "oreo"],
  caramelo: ["caramelo", "caramel"],
  especial: ["especial", "especiales", "premium", "diferente"],
};

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return prev[b.length];
}

/** 3 = exacta, 2 = prefijo (mientras escribe), 1 = parecida (error de dedo), 0 = no */
function wordMatch(token: string, word: string): number {
  if (token === word) return 3;
  if (token.length >= 2 && word.startsWith(token)) return 2;
  if (token.length >= 4) {
    const max = token.length >= 7 ? 2 : 1;
    // comparar también contra el inicio de la palabra, para "capuch" vs "capuchino"
    const d = Math.min(levenshtein(token, word), levenshtein(token, word.slice(0, token.length)));
    if (d <= max) return 1;
  }
  return 0;
}

const bestMatch = (token: string, list: string[]) =>
  list.reduce((m, w) => Math.max(m, wordMatch(token, w)), 0);

function conceptsFor(token: string): string[] {
  return Object.entries(CONCEPT_ALIASES)
    .filter(([, aliases]) => aliases.some((a) => wordMatch(token, a) >= (token.length < 4 ? 2 : 1)))
    .map(([concept]) => concept);
}

/** El término aparece como palabra (o inicio de palabra), no como pedazo: "te" no está en "chocolate". */
function termHit(term: string, ws: string[]): boolean {
  if (term.includes(" ")) return (" " + ws.join(" ") + " ").includes(" " + term + " ");
  return ws.some((w) => (term.length < 3 ? w === term : w.startsWith(term)));
}

interface Prepared { name: string[]; cat: string[]; desc: string[]; all: string[] }

function scoreToken(token: string, doc: Prepared, useConcepts: boolean): number {
  let score = 0;
  const n = bestMatch(token, doc.name);
  if (n) score += [0, 7, 9, 12][n];
  const c = bestMatch(token, doc.cat);
  if (c) score += [0, 3, 4, 5][c];
  const d = bestMatch(token, doc.desc);
  if (d) score += [0, 2, 3, 3][d];

  // Conceptos: "café" encuentra Capuchino aunque su descripción no diga "café"
  if (useConcepts) {
    for (const concept of conceptsFor(token)) {
      const terms = CONCEPTS[concept];
      if (terms.some((t) => termHit(t, doc.name))) { score += 6; break; }
      if (terms.some((t) => termHit(t, doc.all))) { score += 3; break; }
    }
  }
  return score;
}

export function searchMenu(query: string, docs: SearchDoc[]): SearchResult[] {
  const raw = words(query);
  const tokens = raw.filter((t) => !STOPWORDS.has(t));
  const qTokens = tokens.length ? tokens : raw;
  if (!qTokens.length) return [];

  const prepared = docs.map((doc) => {
    const name = words(doc.flavor.name);
    const cat = words(doc.categoryName);
    const desc = words(doc.description);
    return { doc, name, cat, desc, all: [...name, ...cat, ...desc] };
  });

  // Si la palabra es el nombre exacto de una bebida ("fresa"), se busca esa
  // bebida y no ideas parecidas ("fresa" ≈ "fresca" → refrescante).
  const isExactName = (t: string) => prepared.some((p) => p.name.includes(t));

  const scored = prepared.map((p) => {
    const perToken = qTokens.map((t) => scoreToken(t, p, !isExactName(t)));
    return {
      ...p.doc,
      score: perToken.reduce((a, b) => a + b, 0),
      matchedAll: perToken.every((s) => s > 0),
    };
  });

  // Primero resultados que cumplen todas las palabras; si no hay, los que cumplen alguna
  const all = scored.filter((r) => r.matchedAll);
  const pool = all.length ? all : scored.filter((r) => r.score > 0);
  return pool
    .sort((a, b) => b.score - a.score || a.flavor.name.localeCompare(b.flavor.name))
    .map(({ matchedAll: _m, ...r }) => r); // eslint-disable-line @typescript-eslint/no-unused-vars
}
