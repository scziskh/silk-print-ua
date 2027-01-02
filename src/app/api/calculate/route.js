import { NextResponse } from 'next/server';
import { isAllowedCenterLayerMaterial } from '@/constants/materials.data';
import { getFirstOfMonthEurRate } from '@/lib/currency';
import { loadMaterials } from '@/lib/materials';
import { calculateBusinessCardsOrderPrice, getKyivShippingPriceUah, getPricingConfig } from '@/lib/pricing';

export const dynamic = 'force-dynamic';

const ALLOWED_FORMATS = new Set(['85x55', '90x50']);
const ALLOWED_LAYERING = new Set(['none', '2_layers', '3_layers']);
const ALLOWED_SIDES = new Set(['none', '1_side', '2_sides']);
const ALLOWED_DIE_CUTTING = new Set(['none', 'rounded', 'custom']);
const ALLOWED_EDGE_PAINTING = new Set(['none', 'painted']);
const STAMPING_LIMITS = {
  '90x50': { maxWidth: 9, maxHeight: 5 },
  '85x55': { maxWidth: 9, maxHeight: 6 },
};
const WHITE_COLOR_RE = /(?:^|[^a-zа-яёіїєґ])(white|bianco|біл|бел)/i;

function isWhiteColor(color) {
  if (!color) return false;
  return WHITE_COLOR_RE.test(color.id || '') || WHITE_COLOR_RE.test(color.name || '');
}

function clampInt(value, min, max, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function normalizeString(value, maxLen = 120) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function loadAuthoritativeMaterials() {
  return loadMaterials({ product: 'business-cards' });
}

function resolveAuthoritativeLayers(rawLayers, layerCount, allMaterials) {
  const inputLayers = Array.isArray(rawLayers) ? rawLayers : [];
  const resolved = [];

  for (let i = 0; i < layerCount; i += 1) {
    const raw = inputLayers[i] && typeof inputLayers[i] === 'object' ? inputLayers[i] : {};
    const requestedType = normalizeString(raw.paperType, 40) || 'soft_touch';
    const isCenterOfThree = layerCount === 3 && i === 1;
    const safeType = layerCount > 1 && requestedType === 'plastic' ? 'soft_touch' : requestedType;

    const filtered = isCenterOfThree ? allMaterials.filter(isAllowedCenterLayerMaterial) : allMaterials.filter((m) => m.paperType === safeType);
    const poolForLayer = filtered.length > 0 ? filtered : allMaterials;
    const requestedMaterialId = normalizeString(raw.materialId, 120);
    const requestedColorId = normalizeString(raw.colorId, 120);

    const material = poolForLayer.find((m) => m.id === requestedMaterialId) || poolForLayer[0] || null;
    const colors = Array.isArray(material?.colors) ? material.colors : [];
    const color = colors.find((c) => c.id === requestedColorId) || colors[0] || null;

    resolved.push({
      paperType: material?.paperType || safeType,
      material: material ? { id: material.id, name: material.name, paperType: material.paperType } : null,
      color: color ? { id: color.id, name: color.name, hex: color.hex, price: color.price } : null,
    });
  }

  return resolved;
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return NextResponse.json({ error: 'INVALID_PAYLOAD' }, { status: 400 });
  }

  const format = ALLOWED_FORMATS.has(body.format) ? body.format : '90x50';
  const layering = ALLOWED_LAYERING.has(body.layering) ? body.layering : 'none';
  const layerCount = layering === '3_layers' ? 3 : layering === '2_layers' ? 2 : 1;
  const limits = STAMPING_LIMITS[format] || STAMPING_LIMITS['90x50'];

  const [{ materials, source: materialsSource }, pricingConfig, eurResult, shippingResult] = await Promise.all([
    loadAuthoritativeMaterials(),
    getPricingConfig('business-cards'),
    getFirstOfMonthEurRate(),
    getKyivShippingPriceUah(),
  ]);

  const resolvedLayers = resolveAuthoritativeLayers(body.layers, layerCount, materials);
  const hasPlastic = resolvedLayers.some((l) => l.paperType === 'plastic');
  const hasVelvet = resolvedLayers.some((l) => l.paperType === 'velvet');
  const outerLayers = layerCount === 3 ? [resolvedLayers[0], resolvedLayers[2]] : resolvedLayers;
  const softTouchOuterCount = outerLayers.filter((l) => l.paperType === 'soft_touch').length;
  const isUvAllowed = !hasPlastic && softTouchOuterCount > 0;
  const isUvTwoSidesAllowed = !hasPlastic && (layerCount === 1 ? softTouchOuterCount === 1 : softTouchOuterCount === 2);
  const isEdgePaintingAllowed = layerCount === 1 && !hasPlastic && isWhiteColor(resolvedLayers[0]?.color);

  const requestedUv = ALLOWED_SIDES.has(body.uvVarnish) ? body.uvVarnish : 'none';
  const uvVarnish = !isUvAllowed ? 'none' : requestedUv === '2_sides' && !isUvTwoSidesAllowed ? '1_side' : requestedUv;

  const requestedSilk1 = clampInt(body.silkSide1, 0, 4, 0);
  const requestedSilk2 = clampInt(body.silkSide2, 0, 4, 0);
  const rawQuantity = clampInt(body.quantity, 100, 10000, 100);
  const quantity = Math.max(100, Math.min(10000, Math.round(rawQuantity / 100) * 100));

  const normalizedForm = {
    format,
    layering,
    silkSide1: hasVelvet ? 0 : requestedSilk1,
    silkSide2: requestedSilk2,
    uvVarnish,
    foilStamping: !hasPlastic && ALLOWED_SIDES.has(body.foilStamping) ? body.foilStamping : 'none',
    foilWidth: clampInt(body.foilWidth, 1, limits.maxWidth, 1),
    foilHeight: clampInt(body.foilHeight, 1, limits.maxHeight, 1),
    embossing: !hasPlastic && !hasVelvet && ALLOWED_SIDES.has(body.embossing) ? body.embossing : 'none',
    embossingWidth: clampInt(body.embossingWidth, 1, limits.maxWidth, 1),
    embossingHeight: clampInt(body.embossingHeight, 1, limits.maxHeight, 1),
    debossing: !hasPlastic && !hasVelvet && ALLOWED_SIDES.has(body.debossing) ? body.debossing : 'none',
    debossingWidth: clampInt(body.debossingWidth, 1, limits.maxWidth, 1),
    debossingHeight: clampInt(body.debossingHeight, 1, limits.maxHeight, 1),
    dieCutting: ALLOWED_DIE_CUTTING.has(body.dieCutting) ? body.dieCutting : 'none',
    edgePainting: isEdgePaintingAllowed && ALLOWED_EDGE_PAINTING.has(body.edgePainting) ? body.edgePainting : 'none',
    quantity,
  };

  const result = calculateBusinessCardsOrderPrice({
    form: normalizedForm,
    resolvedLayers,
    pricingConfig,
    eurRate: eurResult.rate,
    shippingUah: shippingResult.shippingUah,
    shippingIsFallback: shippingResult.isFallback,
  });

  return NextResponse.json(
    {
      ...result,
      eurDate: eurResult.date,
      eurIsFallback: eurResult.isFallback,
      materialsSource,
    },
    { status: 200 },
  );
}
