import { NextResponse } from 'next/server';
import { pool } from '@/lib/db';
import { FALLBACK_MATERIALS, PAPER_TYPES } from '@/constants/materials.data';

export const dynamic = 'force-dynamic';

const GET_MATERIALS_SQL = `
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

function getFallbackFiltered(paperType, product) {
  return FALLBACK_MATERIALS.filter((item) => {
    if (paperType && item.paperType !== paperType) return false;
    if (product && (!Array.isArray(item.suitableFor) || !item.suitableFor.includes(product))) return false;
    return true;
  });
}

export async function GET(request) {
  const paperType = request.nextUrl.searchParams.get('paperType') || null;
  const product = request.nextUrl.searchParams.get('product') || null;

  if (!process.env.DATABASE_URL) {
    return NextResponse.json(
      {
        paperTypes: PAPER_TYPES,
        materials: getFallbackFiltered(paperType, product),
        source: 'fallback',
      },
      { status: 200 },
    );
  }

  try {
    const { rows } = await pool.query(GET_MATERIALS_SQL, [paperType, product]);
    if (!rows || rows.length === 0) {
      return NextResponse.json(
        {
          paperTypes: PAPER_TYPES,
          materials: getFallbackFiltered(paperType, product),
          source: 'fallback',
        },
        { status: 200 },
      );
    }

    const materials = rows.map((row) => ({
      id: row.slug || String(row.id),
      paperType: row.paper_type,
      name: row.name,
      suitableFor: Array.isArray(row.suitable_for) ? row.suitable_for : [],
      colors: Array.isArray(row.colors) ? row.colors : [],
    }));

    return NextResponse.json(
      {
        paperTypes: PAPER_TYPES,
        materials,
        source: 'db',
      },
      { status: 200 },
    );
  } catch (error) {
    if (error?.code === '42P01') {
      console.warn('[Silk Print] Таблица materials ещё не создана — используются локальные данные.');
      return NextResponse.json(
        {
          paperTypes: PAPER_TYPES,
          materials: getFallbackFiltered(paperType, product),
          source: 'fallback',
        },
        { status: 200 },
      );
    }
    console.error('Ошибка при получении материалов:', error);
    return NextResponse.json(
      {
        paperTypes: PAPER_TYPES,
        materials: getFallbackFiltered(paperType, product),
        source: 'fallback',
      },
      { status: 200 },
    );
  }
}
