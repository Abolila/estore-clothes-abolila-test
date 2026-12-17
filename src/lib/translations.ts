import { prisma } from './prisma';
import { cache } from 'react';

// In-memory cache for translations
let translationCache: Map<string, Record<string, string>> = new Map();
let cacheTimestamp: number = 0;
const CACHE_TTL = 60 * 1000; // 1 minute

/**
 * Load translations from JSON files (fallback)
 */
async function loadJsonTranslations(locale: string): Promise<Record<string, string>> {
  try {
    const messages = await import(`../../messages/${locale}.json`);
    return flattenObject(messages.default || messages);
  } catch {
    return {};
  }
}

/**
 * Flatten nested object into dot-notation keys
 * e.g., { common: { hello: "Hi" } } => { "common.hello": "Hi" }
 */
function flattenObject(obj: Record<string, any>, prefix = ''): Record<string, string> {
  const result: Record<string, string> = {};
  
  for (const key in obj) {
    const value = obj[key];
    const newKey = prefix ? `${prefix}.${key}` : key;
    
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      Object.assign(result, flattenObject(value, newKey));
    } else {
      result[newKey] = String(value);
    }
  }
  
  return result;
}

/**
 * Unflatten dot-notation keys back to nested object
 */
export function unflattenObject(obj: Record<string, string>): Record<string, any> {
  const result: Record<string, any> = {};
  
  for (const key in obj) {
    const parts = key.split('.');
    let current = result;
    
    for (let i = 0; i < parts.length - 1; i++) {
      if (!(parts[i] in current)) {
        current[parts[i]] = {};
      }
      current = current[parts[i]];
    }
    
    current[parts[parts.length - 1]] = obj[key];
  }
  
  return result;
}

/**
 * Get all translations for a locale (DB + JSON fallback)
 * Uses React cache for request-level caching
 */
export const getTranslations = cache(async (locale: string): Promise<Record<string, string>> => {
  const now = Date.now();
  
  // Check if cache is still valid
  if (translationCache.has(locale) && now - cacheTimestamp < CACHE_TTL) {
    return translationCache.get(locale)!;
  }
  
  // Load from JSON as base
  const jsonTranslations = await loadJsonTranslations(locale);
  
  // Load from DB (overrides JSON)
  try {
    const dbTranslations = await prisma.translation.findMany({
      where: { locale },
    });
    
    const dbMap: Record<string, string> = {};
    for (const t of dbTranslations) {
      dbMap[t.key] = t.value;
    }
    
    // Merge: DB overrides JSON
    const merged = { ...jsonTranslations, ...dbMap };
    
    // Update cache
    translationCache.set(locale, merged);
    cacheTimestamp = now;
    
    return merged;
  } catch (error) {
    // If DB fails, return JSON only
    console.error('Failed to load DB translations:', error);
    return jsonTranslations;
  }
});

/**
 * Get a single translation value
 */
export async function getTranslation(key: string, locale: string): Promise<string> {
  const translations = await getTranslations(locale);
  return translations[key] || key;
}

/**
 * Update a translation in the database
 */
export async function updateTranslation(key: string, locale: string, value: string) {
  const result = await prisma.translation.upsert({
    where: { key_locale: { key, locale } },
    update: { value },
    create: { key, locale, value },
  });
  
  // Invalidate cache
  translationCache.delete(locale);
  
  return result;
}

/**
 * Bulk update translations
 */
export async function bulkUpdateTranslations(
  translations: { key: string; locale: string; value: string }[]
) {
  const results = await Promise.all(
    translations.map(t => 
      prisma.translation.upsert({
        where: { key_locale: { key: t.key, locale: t.locale } },
        update: { value: t.value },
        create: { key: t.key, locale: t.locale, value: t.value },
      })
    )
  );
  
  // Invalidate all caches
  translationCache.clear();
  
  return results;
}

/**
 * Delete a translation from database (falls back to JSON)
 */
export async function deleteTranslation(key: string, locale: string) {
  try {
    await prisma.translation.delete({
      where: { key_locale: { key, locale } },
    });
    translationCache.delete(locale);
  } catch {
    // Translation doesn't exist in DB
  }
}

/**
 * Get all unique translation keys across all locales
 */
export async function getAllTranslationKeys(): Promise<string[]> {
  // Get keys from JSON files
  const locales = ['en', 'ar', 'he'];
  const allKeys = new Set<string>();
  
  for (const locale of locales) {
    const translations = await loadJsonTranslations(locale);
    Object.keys(translations).forEach(key => allKeys.add(key));
  }
  
  // Get keys from DB
  const dbKeys = await prisma.translation.findMany({
    select: { key: true },
    distinct: ['key'],
  });
  
  dbKeys.forEach(t => allKeys.add(t.key));
  
  return Array.from(allKeys).sort();
}

/**
 * Export all translations for a locale as JSON
 */
export async function exportTranslations(locale: string): Promise<Record<string, any>> {
  const flat = await getTranslations(locale);
  return unflattenObject(flat);
}

/**
 * Import translations from JSON object
 */
export async function importTranslations(locale: string, data: Record<string, any>) {
  const flat = flattenObject(data);
  const translations = Object.entries(flat).map(([key, value]) => ({
    key,
    locale,
    value,
  }));
  
  return bulkUpdateTranslations(translations);
}

/**
 * Invalidate the translation cache (call after updates)
 */
export function invalidateTranslationCache(locale?: string) {
  if (locale) {
    translationCache.delete(locale);
  } else {
    translationCache.clear();
  }
  cacheTimestamp = 0;
}
