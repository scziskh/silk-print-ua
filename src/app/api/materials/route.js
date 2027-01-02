import { NextResponse } from 'next/server';
import { PAPER_TYPES } from '@/constants/materials.data';
import { loadMaterials, updateMaterialColorPrices } from '@/lib/materials';

export const dynamic = 'force-dynamic';

const MAX_UPDATES_PER_REQUEST = 500;

function normalizeSlug(value) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, 120);
}

export async function GET(request) {
  const paperType = request.nextUrl.searchParams.get('paperType') || null;
  const product = request.nextUrl.searchParams.get('product') || null;

  const { materials, source } = await loadMaterials({ paperType, product });

  return NextResponse.json(
    {
      paperTypes: PAPER_TYPES,
      materials,
      source,
    },
    { status: 200 },
  );
}

export async function PATCH(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Некорректный формат JSON' }, { status: 400 });
  }

  if (!body || typeof body !== 'object') {
    return NextResponse.json({ error: 'Некорректные данные запроса' }, { status: 400 });
  }

  const rawUpdates = Array.isArray(body.updates) ? body.updates : [body];

  if (rawUpdates.length === 0) {
    return NextResponse.json({ error: 'Список изменений пуст' }, { status: 400 });
  }

  if (rawUpdates.length > MAX_UPDATES_PER_REQUEST) {
    return NextResponse.json({ error: `Слишком много изменений за один запрос (макс. ${MAX_UPDATES_PER_REQUEST})` }, { status: 400 });
  }

  const sanitizedUpdates = [];

  for (const item of rawUpdates) {
    if (!item || typeof item !== 'object') {
      return NextResponse.json({ error: 'Некорректный элемент в списке изменений' }, { status: 400 });
    }

    const materialSlug = normalizeSlug(item.materialSlug);
    const colorSlug = normalizeSlug(item.colorSlug);
    const rawPrice = item.price;
    const numericPrice = Number(rawPrice);

    if (
      !materialSlug ||
      !colorSlug ||
      rawPrice === '' ||
      rawPrice === null ||
      rawPrice === undefined ||
      !Number.isFinite(numericPrice) ||
      numericPrice < 0
    ) {
      return NextResponse.json({ error: `Некорректная цена для ${materialSlug || '?'} -> ${colorSlug || '?'}` }, { status: 400 });
    }

    sanitizedUpdates.push({
      materialSlug,
      colorSlug,
      price: Math.round(numericPrice * 100) / 100,
    });
  }

  try {
    const { updatedCount, source } = await updateMaterialColorPrices(sanitizedUpdates);
    return NextResponse.json({ success: true, updatedCount, source }, { status: 200 });
  } catch (error) {
    console.error('Ошибка при обновлении цен на бумагу:', error);
    return NextResponse.json({ error: 'Не удалось сохранить цены на бумагу' }, { status: 500 });
  }
}
