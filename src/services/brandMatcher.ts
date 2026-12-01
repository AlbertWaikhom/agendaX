import Fuse from 'fuse.js';
import { BRAND_REGISTRY } from '../data/brandRegistry';
import { BrandCatalogEntry } from '../types/finance';

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

const SEARCH_ITEMS = BRAND_REGISTRY.map((entry) => ({
  entry,
  normalizedName: normalizeText(entry.name),
  normalizedCompact: normalizeText(entry.name).replace(/\s+/g, ''),
  normalizedAliases: entry.aliases.map((a) => normalizeText(a)),
  keywordsText: entry.keywords.join(' '),
}));

const fuse = new Fuse(SEARCH_ITEMS, {
  keys: [
    { name: 'entry.name', weight: 0.5 },
    { name: 'normalizedAliases', weight: 0.35 },
    { name: 'keywordsText', weight: 0.15 },
  ],
  threshold: 0.36,
  includeScore: true,
  ignoreLocation: true,
});

const MATCH_CACHE = new Map<string, BrandMatchResult>();

export interface BrandMatchResult {
  exactMatch: BrandCatalogEntry | null;
  suggestions: BrandCatalogEntry[];
  isAmbiguous: boolean;
}

export function matchBrandQuery(rawQuery: string): BrandMatchResult {
  const q = normalizeText(rawQuery);
  if (!q) {
    return { exactMatch: null, suggestions: [], isAmbiguous: false };
  }

  const cached = MATCH_CACHE.get(q);
  if (cached) return cached;

  const qCompact = q.replace(/\s+/g, '');

  // 1. Exact name or alias check
  const exactHits: BrandCatalogEntry[] = [];
  for (const item of SEARCH_ITEMS) {
    if (
      item.normalizedName === q ||
      item.normalizedCompact === qCompact ||
      item.normalizedAliases.includes(q)
    ) {
      exactHits.push(item.entry);
    }
  }

  // 2. Prefix matches (e.g. "net" -> Netflix, "spot" -> Spotify, "chat" -> ChatGPT)
  const prefixHits: BrandCatalogEntry[] = [];
  for (const item of SEARCH_ITEMS) {
    const matchesPrefix =
      item.normalizedName.startsWith(q) ||
      item.normalizedCompact.startsWith(qCompact) ||
      item.normalizedAliases.some((a) => a.startsWith(q)) ||
      item.normalizedName.split(' ').some((word) => word.startsWith(q));
    if (matchesPrefix && !exactHits.some((e) => e.id === item.entry.id)) {
      prefixHits.push(item.entry);
    }
  }

  // 3. Fuse fuzzy matches
  const fuzzyHits: BrandCatalogEntry[] = [];
  if (q.length >= 2) {
    const results = fuse.search(q, { limit: 6 });
    for (const res of results) {
      const candidate = res.item.entry;
      if (
        !exactHits.some((e) => e.id === candidate.id) &&
        !prefixHits.some((e) => e.id === candidate.id)
      ) {
        fuzzyHits.push(candidate);
      }
    }
  }

  const combined = [...exactHits, ...prefixHits, ...fuzzyHits].slice(0, 6);

  let exactMatch: BrandCatalogEntry | null = null;
  let isAmbiguous = false;

  if (exactHits.length === 1 && prefixHits.length === 0) {
    exactMatch = exactHits[0];
  } else if (exactHits.length === 1 && q.length >= 4) {
    // Strong exact hit even if longer variants exist (e.g. "YouTube" vs "YouTube Music")
    exactMatch = exactHits[0];
    isAmbiguous = prefixHits.length > 0;
  } else if (prefixHits.length === 1 && q.length >= 3 && exactHits.length === 0) {
    // High-confidence single prefix match like "net", "spot", "chat"
    exactMatch = prefixHits[0];
  } else if (combined.length > 1) {
    isAmbiguous = true;
  } else if (combined.length === 1 && q.length >= 3) {
    exactMatch = combined[0];
  }

  const result: BrandMatchResult = {
    exactMatch,
    suggestions: combined,
    isAmbiguous,
  };

  if (MATCH_CACHE.size > 120) {
    MATCH_CACHE.clear();
  }
  MATCH_CACHE.set(q, result);

  return result;
}

export function getMonogramData(name: string): { initials: string; color: string } {
  const clean = (name || 'S').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : clean.slice(0, 2).toUpperCase();

  const palette = ['#635BDB', '#4379DE', '#27BF91', '#9B6BE8', '#F5B942', '#EF6575', '#0EA5E9'];
  let hash = 0;
  for (let i = 0; i < clean.length; i++) {
    hash = (hash * 31 + clean.charCodeAt(i)) >>> 0;
  }
  return {
    initials,
    color: palette[hash % palette.length],
  };
}
