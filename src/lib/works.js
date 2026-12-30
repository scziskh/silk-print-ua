import { pool } from '@/lib/db';
import { categorizedWorks as fallbackCategorizedWorks, works as fallbackWorkSlugs } from '@/configs/works';
import ruMessages from '../../messages/ru.json';
import ukMessages from '../../messages/uk.json';

const VALID_LOCALES = ['uk', 'ru'];
const FALLBACK_MESSAGES = {
  uk: ukMessages?.WorksList ?? {},
  ru: ruMessages?.WorksList ?? {},
};

const GET_WORKS_SQL = `
  SELECT
    w.id,
    w.slug,
    w.image_path,
    w.sort_order,
    w.is_featured,
    COALESCE(t.alt, tf.alt, w.slug) AS alt,
    COALESCE(t.title, tf.title, t.alt, tf.alt, w.slug) AS title,
    COALESCE(t.description, tf.description) AS description
  FROM works w
  LEFT JOIN work_translations t
    ON t.work_id = w.id AND t.locale = $1
  LEFT JOIN work_translations tf
    ON tf.work_id = w.id AND tf.locale = 'uk'
  WHERE w.is_published = TRUE
    AND ($2::boolean = FALSE OR w.is_featured = TRUE)
  ORDER BY w.sort_order ASC, w.id ASC;
`;

const GET_WORK_CATEGORIES_SQL = `
  SELECT
    wc.section_key,
    wc.category_key,
    wc.sort_order,
    w.id,
    w.slug,
    w.image_path,
    COALESCE(t.alt, tf.alt, w.slug) AS alt,
    COALESCE(t.title, tf.title, t.alt, tf.alt, w.slug) AS title,
    COALESCE(t.description, tf.description) AS description
  FROM work_categories wc
  JOIN works w
    ON w.id = wc.work_id
  LEFT JOIN work_translations t
    ON t.work_id = w.id AND t.locale = $1
  LEFT JOIN work_translations tf
    ON tf.work_id = w.id AND tf.locale = 'uk'
  WHERE w.is_published = TRUE
  ORDER BY wc.section_key ASC, wc.category_key ASC, wc.sort_order ASC, w.id ASC;
`;

export function normalizeWorkLocale(locale) {
  return VALID_LOCALES.includes(locale) ? locale : 'uk';
}

function sanitizeImagePath(imagePath, slug) {
  if (typeof imagePath === 'string' && (imagePath.startsWith('/') || imagePath.startsWith('https://') || imagePath.startsWith('http://'))) {
    return imagePath;
  }
  return `/assets/works/${slug}.webp`;
}

function mapWorkRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    imagePath: sanitizeImagePath(row.image_path, row.slug),
    sortOrder: row.sort_order,
    isFeatured: Boolean(row.is_featured),
    alt: row.alt || row.slug,
    title: row.title || row.alt || row.slug,
    description: row.description || null,
  };
}

export function getFallbackWorks({ locale = 'uk', featuredOnly = false } = {}) {
  const safeLocale = normalizeWorkLocale(locale);
  const localized = FALLBACK_MESSAGES[safeLocale];
  const fallback = FALLBACK_MESSAGES.uk;
  const list = featuredOnly ? fallbackWorkSlugs.slice(0, 6) : fallbackWorkSlugs;

  return list.map((slug, idx) => {
    const entry = localized[slug] ?? fallback[slug] ?? {};
    return {
      id: idx + 1,
      slug,
      imagePath: `/assets/works/${slug}.webp`,
      sortOrder: idx + 1,
      isFeatured: idx < 6,
      alt: entry.alt || slug,
      title: entry.title || entry.alt || slug,
      description: null,
    };
  });
}

export function getFallbackCategorizedWorks(locale = 'uk') {
  const safeLocale = normalizeWorkLocale(locale);
  const localized = FALLBACK_MESSAGES[safeLocale];
  const fallback = FALLBACK_MESSAGES.uk;
  const result = {};

  for (const [sectionKey, categories] of Object.entries(fallbackCategorizedWorks)) {
    result[sectionKey] = {};
    for (const [categoryKey, slugs] of Object.entries(categories)) {
      result[sectionKey][categoryKey] = slugs.map((slug, idx) => {
        const entry = localized[slug] ?? fallback[slug] ?? {};
        return {
          id: idx + 1,
          slug,
          imagePath: `/assets/works/${slug}.webp`,
          alt: entry.alt || slug,
          title: entry.title || entry.alt || slug,
          description: null,
        };
      });
    }
  }

  return result;
}

export async function getWorks({ locale = 'uk', featuredOnly = false } = {}) {
  const safeLocale = normalizeWorkLocale(locale);

  if (!process.env.DATABASE_URL) {
    return getFallbackWorks({ locale: safeLocale, featuredOnly });
  }

  try {
    const { rows } = await pool.query(GET_WORKS_SQL, [safeLocale, Boolean(featuredOnly)]);
    return rows.map(mapWorkRow);
  } catch (error) {
    if (error?.code === '42P01') {
      console.warn('[Silk Print] Таблица works ещё не создана — используются локальные данные.');
      return getFallbackWorks({ locale: safeLocale, featuredOnly });
    }
    throw error;
  }
}

export async function getCategorizedWorks(locale = 'uk') {
  const safeLocale = normalizeWorkLocale(locale);

  if (!process.env.DATABASE_URL) {
    return getFallbackCategorizedWorks(safeLocale);
  }

  try {
    const { rows } = await pool.query(GET_WORK_CATEGORIES_SQL, [safeLocale]);
    const grouped = {};

    for (const row of rows) {
      if (!grouped[row.section_key]) {
        grouped[row.section_key] = {};
      }
      if (!grouped[row.section_key][row.category_key]) {
        grouped[row.section_key][row.category_key] = [];
      }
      grouped[row.section_key][row.category_key].push({
        id: row.id,
        slug: row.slug,
        imagePath: sanitizeImagePath(row.image_path, row.slug),
        alt: row.alt || row.slug,
        title: row.title || row.alt || row.slug,
        description: row.description || null,
      });
    }

    return grouped;
  } catch (error) {
    if (error?.code === '42P01') {
      console.warn('[Silk Print] Таблица work_categories ещё не создана — используются локальные данные.');
      return getFallbackCategorizedWorks(safeLocale);
    }
    throw error;
  }
}
