import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

const NOVA_POSHTA_ENDPOINT = 'https://api.novaposhta.ua/v2.0/json/';
const REF_PATTERN = /^[a-f0-9-]{8,64}$/i;

async function callNovaPoshta(payload) {
  const apiKey = process.env.NOVAPOSHTA_API_KEY || '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);

  try {
    const response = await fetch(NOVA_POSHTA_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey,
        ...payload,
      }),
      signal: controller.signal,
      cache: 'no-store',
    });

    if (!response.ok) {
      throw new Error(`Nova Poshta HTTP ${response.status}`);
    }

    const data = await response.json();
    if (!data?.success || !Array.isArray(data?.data)) {
      return { ok: false, items: [], errors: Array.isArray(data?.errors) ? data.errors : ['Empty response'] };
    }

    return { ok: true, items: data.data };
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request) {
  const action = request.nextUrl.searchParams.get('action') || '';
  const rawQuery = (request.nextUrl.searchParams.get('q') || '').trim().slice(0, 80);

  try {
    if (action === 'cities') {
      if (rawQuery.length < 2) {
        return NextResponse.json({ ok: true, items: [] }, { status: 200 });
      }

      const result = await callNovaPoshta({
        modelName: 'Address',
        calledMethod: 'getCities',
        methodProperties: {
          FindByString: rawQuery,
          Limit: '20',
          Page: '1',
        },
      });

      if (!result.ok) {
        return NextResponse.json({ ok: false, fallback: true, items: [] }, { status: 200 });
      }

      const items = result.items.map((city) => ({
        ref: String(city.Ref || ''),
        name: String(city.Description || ''),
        nameRu: String(city.DescriptionRu || city.Description || ''),
        area: String(city.AreaDescription || ''),
        areaRu: String(city.AreaDescriptionRu || city.AreaDescription || ''),
      }));

      return NextResponse.json({ ok: true, items }, { status: 200 });
    }

    if (action === 'warehouses') {
      const cityRef = (request.nextUrl.searchParams.get('cityRef') || '').trim();
      if (!REF_PATTERN.test(cityRef)) {
        return NextResponse.json({ ok: false, error: 'Invalid cityRef', items: [] }, { status: 400 });
      }

      const result = await callNovaPoshta({
        modelName: 'Address',
        calledMethod: 'getWarehouses',
        methodProperties: {
          CityRef: cityRef,
          FindByString: rawQuery,
          Limit: '50',
          Page: '1',
        },
      });

      if (!result.ok) {
        return NextResponse.json({ ok: false, fallback: true, items: [] }, { status: 200 });
      }

      const items = result.items.map((wh) => ({
        ref: String(wh.Ref || ''),
        number: String(wh.Number || ''),
        name: String(wh.Description || ''),
        nameRu: String(wh.DescriptionRu || wh.Description || ''),
        shortAddress: String(wh.ShortAddress || ''),
        shortAddressRu: String(wh.ShortAddressRu || wh.ShortAddress || ''),
        category: String(wh.CategoryOfWarehouse || ''),
      }));

      return NextResponse.json({ ok: true, items }, { status: 200 });
    }

    return NextResponse.json({ ok: false, error: 'Unsupported action', items: [] }, { status: 400 });
  } catch (error) {
    console.warn('[Nova Poshta API] запрос не выполнен:', error?.message || error);
    return NextResponse.json({ ok: false, fallback: true, items: [] }, { status: 200 });
  }
}
