import { pool } from '@/lib/db';
import { FALLBACK_MATERIALS } from '@/constants/materials.data';

export const GET_MATERIALS_SQL = `
  SELECT
    m.id,
    m.slug,
    m.name,
    m.paper_type,
    m.suitable_for,
    COALESCE(
      json_agg(
        json_build_object(
          'id', c.slug,
          'name', c.name,
          'hex', c.hex,
          'price', c.price,
          'image', c.image
        )
        ORDER BY c.sort_order ASC, c.id ASC
      ) FILTER (WHERE c.id IS NOT NULL),
      '[]'::json
    ) AS colors
  FROM materials m
  LEFT JOIN material_colors c ON c.material_id = m.id
  WHERE m.is_active = TRUE
    AND ($1::text IS NULL OR m.paper_type = $1)
    AND ($2::text IS NULL OR $2 = ANY(m.suitable_for))
  GROUP BY m.id, m.slug, m.name, m.paper_type, m.suitable_for
  ORDER BY m.sort_order ASC, m.id ASC;
`;

function getMockMaterialsStore() {
  if (!globalThis.__mockMaterials) {
    globalThis.__mockMaterials = structuredClone(FALLBACK_MATERIALS);
  }
  return globalThis.__mockMaterials;
}

function filterMaterials(list, paperType, product) {
  return list.filter((item) => {
    if (paperType && item.paperType !== paperType) return false;
    if (product && (!Array.isArray(item.suitableFor) || !item.suitableFor.includes(product))) return false;
    return true;
  });
}

function cloneMaterials(list) {
  return structuredClone(list);
}

export async function loadMaterials({ paperType = null, product = null } = {}) {
  if (!process.env.DATABASE_URL) {
    return {
      materials: cloneMaterials(filterMaterials(getMockMaterialsStore(), paperType, product)),
      source: 'fallback',
    };
  }

  try {
    const { rows } = await pool.query(GET_MATERIALS_SQL, [paperType, product]);
    if (!rows || rows.length === 0) {
      return {
        materials: cloneMaterials(filterMaterials(getMockMaterialsStore(), paperType, product)),
        source: 'fallback',
      };
    }

    const materials = rows.map((row) => ({
      id: row.slug || String(row.id),
      paperType: row.paper_type,
      name: row.name,
      suitableFor: Array.isArray(row.suitable_for) ? row.suitable_for : [],
      colors: Array.isArray(row.colors)
        ? row.colors.map((color) => ({
            ...color,
            price: color.price === null || color.price === undefined ? 0 : Number(color.price),
          }))
        : [],
    }));

    return { materials, source: 'db' };
  } catch (error) {
    if (error?.code === '42P01') {
      console.warn('[Silk Print] Таблица materials ещё не создана — используются локальные данные.');
    } else {
      console.error('Ошибка при получении материалов:', error);
    }
    return {
      materials: cloneMaterials(filterMaterials(getMockMaterialsStore(), paperType, product)),
      source: 'fallback',
    };
  }
}

export async function updateMaterialColorPrices(updates) {
  if (!process.env.DATABASE_URL) {
    const store = getMockMaterialsStore();
    let updatedCount = 0;

    for (const item of updates) {
      const material = store.find((entry) => entry.id === item.materialSlug);
      if (!material || !Array.isArray(material.colors)) continue;
      const color = material.colors.find((entry) => entry.id === item.colorSlug);
      if (!color) continue;
      color.price = item.price;
      updatedCount += 1;
    }

    return { updatedCount, source: 'fallback' };
  }

  const client = await pool.connect();
  const updateSql = `
    UPDATE material_colors mc
    SET price = $1
    FROM materials m
    WHERE mc.material_id = m.id
      AND m.slug = $2
      AND mc.slug = $3
    RETURNING mc.id;
  `;

  try {
    await client.query('BEGIN');

    let updatedCount = 0;
    for (const item of updates) {
      const res = await client.query(updateSql, [item.price, item.materialSlug, item.colorSlug]);
      updatedCount += res.rowCount;
    }

    await client.query('COMMIT');
    return { updatedCount, source: 'db' };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
