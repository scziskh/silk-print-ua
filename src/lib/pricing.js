import { pool } from '@/lib/db';
import { PAPER_PRICE_MULTIPLIER } from '@/constants/materials.data';

export { PAPER_PRICE_MULTIPLIER };

export const GET_PRICING_SQL = `
  WITH
  tiered_options AS (
      SELECT
          product_id,
          operation_id,
          quantity,
          json_object_agg(option_key, value ORDER BY id) AS options_json
      FROM product_prices
      WHERE quantity IS NOT NULL
      GROUP BY product_id, operation_id, quantity
  ),
  tiered_operations AS (
      SELECT
          product_id,
          operation_id,
          json_object_agg(quantity::text, options_json ORDER BY quantity) AS op_json
      FROM tiered_options
      GROUP BY product_id, operation_id
  ),
  flat_operations AS (
      SELECT
          product_id,
          operation_id,
          json_object_agg(option_key, value ORDER BY id) AS op_json
      FROM product_prices
      WHERE quantity IS NULL
      GROUP BY product_id, operation_id
  ),
  all_operations AS (
      SELECT product_id, operation_id, op_json FROM tiered_operations
      UNION ALL
      SELECT product_id, operation_id, op_json FROM flat_operations
  ),
  product_trees AS (
      SELECT
          p.slug AS product_slug,
          json_object_agg(o.slug, ao.op_json ORDER BY o.id) AS product_json
      FROM all_operations ao
      JOIN products p ON p.id = ao.product_id
      JOIN operations o ON o.id = ao.operation_id
      WHERE ($1::text IS NULL OR p.slug = $1)
      GROUP BY p.slug
  )
  SELECT COALESCE(json_object_agg(product_slug, product_json), '{}'::json) AS pricing_config
  FROM product_trees;
`;

export const SERVICE_PRICE_MULTIPLIER = 1.36;
export const UV_VARNISH_PRICE_MULTIPLIER = 1.59;
export const EDGE_PAINTING_PRICE_MULTIPLIER = 1.59;
export const TRIMMING_PRICE_MULTIPLIER = 1;
export const KYIV_CITY_REF = '8d5a980d-391c-11dd-90d9-001a92567626';
export const DEFAULT_CLICHE_SHIPPING_UAH = 80;
const NOVA_POSHTA_ENDPOINT = 'https://api.novaposhta.ua/v2.0/json/';

export async function getPricingConfig(productSlug = null) {
  const { rows } = await pool.query(GET_PRICING_SQL, [productSlug]);
  return rows[0]?.pricing_config ?? {};
}

export function formatUahPrice(eurValue, eurRate, multiplier = SERVICE_PRICE_MULTIPLIER) {
  const numeric = Number(eurValue);
  if (!Number.isFinite(numeric) || !Number.isFinite(eurRate) || eurRate <= 0) {
    return null;
  }
  return Math.ceil(numeric * eurRate * multiplier);
}

export function buildTieredPricingRows({
  tierMap,
  eurRate,
  quantities = ['100', '200', '500', '1000'],
  optionKeys = ['1_color', '2_colors', 'next_color'],
  multiplier = SERVICE_PRICE_MULTIPLIER,
  unitLabel = 'шт.',
  currencySuffix = '₴',
}) {
  if (!tierMap || !Number.isFinite(eurRate) || eurRate <= 0) {
    return null;
  }

  const rows = [];
  for (const qty of quantities) {
    const tier = tierMap[String(qty)];
    if (!tier) return null;

    const formattedCells = optionKeys.map((key) => {
      const price = formatUahPrice(tier[key], eurRate, multiplier);
      return price === null ? null : `${price} ${currencySuffix}`;
    });

    if (formattedCells.some((cell) => cell === null)) {
      return null;
    }

    rows.push([`${qty} ${unitLabel}`, ...formattedCells]);
  }

  return rows;
}

export function buildStampingPricingRows({
  embossingTiers,
  debossingTiers,
  eurRate,
  quantities = ['100', '200', '500', '1000'],
  optionKey = '1_side',
  multiplier = SERVICE_PRICE_MULTIPLIER,
  unitLabel = 'шт.',
  currencySuffix = '₴',
}) {
  if (!embossingTiers || !debossingTiers || !Number.isFinite(eurRate) || eurRate <= 0) {
    return null;
  }

  const rows = [];
  for (const qty of quantities) {
    const key = String(qty);
    const embossingPrice = formatUahPrice(embossingTiers?.[key]?.[optionKey], eurRate, multiplier);
    const debossingPrice = formatUahPrice(debossingTiers?.[key]?.[optionKey], eurRate, multiplier);

    if (embossingPrice === null || debossingPrice === null) {
      return null;
    }

    rows.push([`${qty} ${unitLabel}`, `${embossingPrice} ${currencySuffix}`, `${debossingPrice} ${currencySuffix}`]);
  }

  return rows;
}

export function calculateClichePrices(cliche, eurRate, shippingUah = 80) {
  if (!cliche || !Number.isFinite(eurRate) || eurRate <= 0) {
    return null;
  }

  const minRaw = Number(cliche.min);
  const coefficient = Number(cliche.coefficient);
  const priceEur = Number(cliche.price);
  const preparationEur = Number(cliche.preparation ?? 0);

  if (!Number.isFinite(minRaw) || minRaw <= 0 || !Number.isFinite(coefficient) || !Number.isFinite(priceEur) || !Number.isFinite(preparationEur)) {
    return null;
  }

  const minPrice = Math.ceil(minRaw * 1.06);
  const fullPrice = Math.ceil(coefficient * (priceEur * eurRate) * 11 * 7 + preparationEur * eurRate + shippingUah);

  return { minPrice, fullPrice };
}

export function buildLayeringPricingRows({
  tierMap,
  eurRate,
  quantities = ['100', '500', '1000'],
  multiplier = SERVICE_PRICE_MULTIPLIER,
  unitLabel = 'шт.',
  currencySuffix = '₴',
}) {
  if (!tierMap || !Number.isFinite(eurRate) || eurRate <= 0) {
    return null;
  }

  const firstTier = tierMap[String(quantities[0])];
  if (!firstTier) return null;

  let optionKeys = null;
  if (firstTier['2_layers'] !== undefined && firstTier['3_layers'] !== undefined) {
    optionKeys = ['2_layers', '3_layers'];
  } else if (firstTier['1_layer'] !== undefined && firstTier['2_layers'] !== undefined) {
    optionKeys = ['1_layer', '2_layers'];
  } else {
    return null;
  }

  const rows = [];
  for (const qty of quantities) {
    const tier = tierMap[String(qty)];
    if (!tier) return null;

    const formattedCells = optionKeys.map((key) => {
      const price = formatUahPrice(tier[key], eurRate, multiplier);
      return price === null ? null : `${price} ${currencySuffix}`;
    });

    if (formattedCells.some((cell) => cell === null)) {
      return null;
    }

    rows.push([`${qty} ${unitLabel}`, ...formattedCells]);
  }

  return rows;
}

export function buildDieCuttingPricingRows({
  roundedTiers,
  cuttingTiers,
  eurRate,
  quantities = ['100', '200', '500', '1000'],
  optionKey = 'default',
  multiplier = SERVICE_PRICE_MULTIPLIER,
  unitLabel = 'шт.',
  currencySuffix = '₴',
}) {
  if (!roundedTiers || !cuttingTiers || !Number.isFinite(eurRate) || eurRate <= 0) {
    return null;
  }

  const rows = [];
  for (const qty of quantities) {
    const key = String(qty);
    const roundedPrice = formatUahPrice(roundedTiers?.[key]?.[optionKey], eurRate, multiplier);
    const cuttingPrice = formatUahPrice(cuttingTiers?.[key]?.[optionKey], eurRate, multiplier);

    if (roundedPrice === null || cuttingPrice === null) {
      return null;
    }

    rows.push([`${qty} ${unitLabel}`, `${roundedPrice} ${currencySuffix}`, `${cuttingPrice} ${currencySuffix}`]);
  }

  return rows;
}

export async function getKyivShippingPriceUah() {
  const apiKey = process.env.NOVAPOSHTA_API_KEY || '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);

  try {
    const response = await fetch(NOVA_POSHTA_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        apiKey,
        modelName: 'InternetDocument',
        calledMethod: 'getDocumentPrice',
        methodProperties: {
          CitySender: KYIV_CITY_REF,
          CityRecipient: KYIV_CITY_REF,
          Weight: '1',
          ServiceType: 'WarehouseWarehouse',
          Cost: '200',
          CargoType: 'Parcel',
          SeatsAmount: '1',
        },
      }),
      signal: controller.signal,
      next: { revalidate: 86400 },
    });

    if (!response.ok) {
      throw new Error(`Nova Poshta HTTP ${response.status}`);
    }

    const data = await response.json();
    const cost = Number(data?.data?.[0]?.Cost);
    if (!data?.success || !Number.isFinite(cost) || cost <= 0) {
      throw new Error('Invalid Nova Poshta price response');
    }

    return { shippingUah: Math.ceil(cost), isFallback: false };
  } catch (error) {
    console.warn('[Nova Poshta] не удалось получить тариф Киев–Киев до 1 кг:', error?.message || error);
    return { shippingUah: DEFAULT_CLICHE_SHIPPING_UAH, isFallback: true };
  } finally {
    clearTimeout(timer);
  }
}

export function calculateSilkScreenSideEur(tier, colorCount) {
  const count = Number(colorCount) || 0;
  if (count <= 0) return 0;
  if (!tier) return null;

  const oneColor = Number(tier['1_color']);
  const twoColors = Number(tier['2_colors']);
  const nextColor = Number(tier['next_color']);

  if (count === 1) return Number.isFinite(oneColor) ? oneColor : null;
  if (count === 2) return Number.isFinite(twoColors) ? twoColors : null;
  if (!Number.isFinite(twoColors) || !Number.isFinite(nextColor)) return null;
  return twoColors + (count - 2) * nextColor;
}

export function calculateClicheSinglePrice({ cliche, widthCm, heightCm, eurRate, shippingUah, areaMultiplier = 1 }) {
  if (!cliche || !Number.isFinite(eurRate) || eurRate <= 0) {
    return { priceUah: null, missingKeys: ['cliche'] };
  }

  const missingKeys = [];
  const priceEur = Number(cliche.price);
  const coefficient = Number(cliche.coefficient);
  const hasPreparation = cliche.preparation !== undefined && cliche.preparation !== null && cliche.preparation !== '';
  const preparationEur = hasPreparation ? Number(cliche.preparation) : 0;
  const hasMin = cliche.min !== undefined && cliche.min !== null && cliche.min !== '';
  const minPrice = hasMin ? Number(cliche.min) : null;

  if (!Number.isFinite(priceEur)) missingKeys.push('cliche.price');
  if (!Number.isFinite(coefficient)) missingKeys.push('cliche.coefficient');
  if (!hasPreparation || !Number.isFinite(preparationEur)) missingKeys.push('cliche.preparation');
  if (!hasMin || !Number.isFinite(minPrice)) missingKeys.push('cliche.min');

  if (!Number.isFinite(priceEur) || !Number.isFinite(coefficient)) {
    return { priceUah: null, missingKeys };
  }

  const safeW = Math.max(0, Number(widthCm) || 0);
  const safeH = Math.max(0, Number(heightCm) || 0);
  const safePrep = Number.isFinite(preparationEur) ? preparationEur : 0;
  const safeShipping = Number.isFinite(shippingUah) ? shippingUah : DEFAULT_CLICHE_SHIPPING_UAH;

  // (cliche[price] * areaMultiplier * (width + 2) * (height + 2) * coefficient + cliche[preparation]) * eurRate + shippingUah
  const rawUah = (priceEur * areaMultiplier * (safeW + 2) * (safeH + 2) * coefficient + safePrep) * eurRate + safeShipping;
  const calculatedUah = Math.ceil(rawUah);
  const finalPriceUah = Number.isFinite(minPrice) && calculatedUah < minPrice ? Math.ceil(minPrice) : calculatedUah;

  return {
    priceUah: finalPriceUah,
    missingKeys,
  };
}

export function calculateBusinessCardsOrderPrice({ form, resolvedLayers, pricingConfig, eurRate, shippingUah, shippingIsFallback = false }) {
  const bc = pricingConfig?.['business-cards'] || pricingConfig || {};
  const quantity = Math.max(100, Number(form?.quantity) || 100);
  const tierQtyKey = String(quantity > 1000 ? 1000 : quantity);
  const hundreds = quantity / 100;
  const missingPrices = [];
  const breakdown = [];
  const cliches = [];

  const pushMissing = (key) => {
    if (!missingPrices.includes(key)) missingPrices.push(key);
  };

  if (!Number.isFinite(eurRate) || eurRate <= 0) {
    pushMissing('eurRate');
    return {
      manufacturingTotal: null,
      clicheTotal: 0,
      total: null,
      eurRate: null,
      shippingUah,
      shippingIsFallback,
      breakdown,
      cliches,
      missingPrices,
    };
  }

  // 1. Бумага (UAH * 1.1)
  let paperBaseUah = 0;
  let hasMissingPaper = false;
  for (const layer of resolvedLayers || []) {
    const rawPrice = Number(layer?.color?.price);
    if (!Number.isFinite(rawPrice) || rawPrice <= 0) {
      hasMissingPaper = true;
      pushMissing(`paper:${layer?.material?.id || 'unknown'}:${layer?.color?.id || 'unknown'}`);
    } else {
      paperBaseUah += rawPrice;
    }
  }
  const paperUah = paperBaseUah > 0 ? Math.ceil(paperBaseUah * hundreds * PAPER_PRICE_MULTIPLIER) : 0;
  if (paperUah > 0 || !hasMissingPaper) {
    breakdown.push({ key: 'paper', amountUah: paperUah, multiplier: PAPER_PRICE_MULTIPLIER });
  }

  // 2. Порезка (цена за 100 шт. * (quantity / 100) * EUR * eurRate, без коэффициента)
  const trimmingEur = Number(bc?.trimming?.default);
  if (Number.isFinite(trimmingEur) && trimmingEur >= 0) {
    const trimmingUah = Math.ceil(trimmingEur * hundreds * eurRate * TRIMMING_PRICE_MULTIPLIER);
    breakdown.push({ key: 'trimming', amountUah: trimmingUah, multiplier: TRIMMING_PRICE_MULTIPLIER });
  } else {
    pushMissing('trimming.default');
  }

  // 3. Каширование (цена за 100 шт. * (quantity / 100) * eurRate * 1.36)
  if (form?.layering === '2_layers' || form?.layering === '3_layers') {
    const optKey = form.layering;
    const layerTier = bc?.layering?.[tierQtyKey];
    const rawLayerValue = layerTier?.[optKey] ?? layerTier?.[optKey.replace('_', ' ')];
    const hasLayerValue = rawLayerValue !== undefined && rawLayerValue !== null && rawLayerValue !== '';
    const layerEur = hasLayerValue ? Number(rawLayerValue) : NaN;
    if (Number.isFinite(layerEur)) {
      breakdown.push({
        key: 'layering',
        amountUah: Math.ceil(layerEur * hundreds * eurRate * SERVICE_PRICE_MULTIPLIER),
        multiplier: SERVICE_PRICE_MULTIPLIER,
      });
    } else {
      pushMissing(`layering.${tierQtyKey}.${optKey}`);
    }
  }

  // 4. Шелкография (цена за 100 шт., сумма цветов стороны 1 и 2, * (quantity / 100) * 1.36)
  const silkSide1 = Number(form?.silkSide1) || 0;
  const silkSide2 = Number(form?.silkSide2) || 0;
  const totalSilkColors = silkSide1 + silkSide2;
  if (totalSilkColors > 0) {
    const silkTier = bc?.['silk-screen-printing']?.[tierQtyKey];
    const totalSilkEur = calculateSilkScreenSideEur(silkTier, totalSilkColors);
    if (totalSilkEur === null) {
      pushMissing(`silk-screen-printing.${tierQtyKey}`);
    } else {
      const silkUah = Math.ceil(totalSilkEur * hundreds * eurRate * SERVICE_PRICE_MULTIPLIER);
      breakdown.push({ key: 'silkScreen', amountUah: silkUah, multiplier: SERVICE_PRICE_MULTIPLIER });
    }
  }

  // 5. УФ-лак (цена за 100 шт. * (quantity / 100) * 1.59)
  if (form?.uvVarnish === '1_side' || form?.uvVarnish === '2_sides') {
    const uvEur = Number(bc?.UV_varnish?.[tierQtyKey]?.[form.uvVarnish]);
    if (Number.isFinite(uvEur)) {
      breakdown.push({
        key: 'uvVarnish',
        amountUah: Math.ceil(uvEur * hundreds * eurRate * UV_VARNISH_PRICE_MULTIPLIER),
        multiplier: UV_VARNISH_PRICE_MULTIPLIER,
      });
    } else {
      pushMissing(`UV_varnish.${tierQtyKey}.${form.uvVarnish}`);
    }
  }

  // 6. Тиснение фольгой (цена за 100 шт. * (quantity / 100) * 1.36) + клише
  if (form?.foilStamping === '1_side' || form?.foilStamping === '2_sides') {
    const foilEur = Number(bc?.['foil-stamping']?.[tierQtyKey]?.[form.foilStamping]);
    if (Number.isFinite(foilEur)) {
      breakdown.push({
        key: 'foilStamping',
        amountUah: Math.ceil(foilEur * hundreds * eurRate * SERVICE_PRICE_MULTIPLIER),
        multiplier: SERVICE_PRICE_MULTIPLIER,
      });
    } else {
      pushMissing(`foil-stamping.${tierQtyKey}.${form.foilStamping}`);
    }
    const clicheRes = calculateClicheSinglePrice({
      cliche: bc?.cliche,
      widthCm: form.foilWidth,
      heightCm: form.foilHeight,
      eurRate,
      shippingUah,
    });
    clicheRes.missingKeys.forEach(pushMissing);
    if (clicheRes.priceUah !== null) {
      cliches.push({ key: 'foil', widthCm: Number(form.foilWidth) || 0, heightCm: Number(form.foilHeight) || 0, amountUah: clicheRes.priceUah });
    }
  }

  // 7. Конгревное тиснение (цена за 100 шт. * (quantity / 100) * 1.36) + клише
  if (form?.embossing === '1_side' || form?.embossing === '2_sides') {
    const embEur = Number(bc?.embossing?.[tierQtyKey]?.[form.embossing]);
    if (Number.isFinite(embEur)) {
      breakdown.push({
        key: 'embossing',
        amountUah: Math.ceil(embEur * hundreds * eurRate * SERVICE_PRICE_MULTIPLIER),
        multiplier: SERVICE_PRICE_MULTIPLIER,
      });
    } else {
      pushMissing(`embossing.${tierQtyKey}.${form.embossing}`);
    }
    const clicheRes = calculateClicheSinglePrice({
      cliche: bc?.cliche,
      widthCm: form.embossingWidth,
      heightCm: form.embossingHeight,
      eurRate,
      shippingUah,
      areaMultiplier: 2,
    });
    clicheRes.missingKeys.forEach(pushMissing);
    if (clicheRes.priceUah !== null) {
      cliches.push({
        key: 'embossing',
        widthCm: Number(form.embossingWidth) || 0,
        heightCm: Number(form.embossingHeight) || 0,
        amountUah: clicheRes.priceUah,
      });
    }
  }

  // 8. Блинтовое тиснение (цена за 100 шт. * (quantity / 100) * 1.36) + клише
  if (form?.debossing === '1_side' || form?.debossing === '2_sides') {
    const debEur = Number(bc?.debossing?.[tierQtyKey]?.[form.debossing]);
    if (Number.isFinite(debEur)) {
      breakdown.push({
        key: 'debossing',
        amountUah: Math.ceil(debEur * hundreds * eurRate * SERVICE_PRICE_MULTIPLIER),
        multiplier: SERVICE_PRICE_MULTIPLIER,
      });
    } else {
      pushMissing(`debossing.${tierQtyKey}.${form.debossing}`);
    }
    const clicheRes = calculateClicheSinglePrice({
      cliche: bc?.cliche,
      widthCm: form.debossingWidth,
      heightCm: form.debossingHeight,
      eurRate,
      shippingUah,
    });
    clicheRes.missingKeys.forEach(pushMissing);
    if (clicheRes.priceUah !== null) {
      cliches.push({
        key: 'debossing',
        widthCm: Number(form.debossingWidth) || 0,
        heightCm: Number(form.debossingHeight) || 0,
        amountUah: clicheRes.priceUah,
      });
    }
  }

  // 9. Скругление углов / Высечка (цена за 100 шт. * (quantity / 100) * 1.36)
  if (form?.dieCutting === 'rounded') {
    const roundedEur = Number(bc?.edges_rounded?.[tierQtyKey]?.default);
    if (Number.isFinite(roundedEur)) {
      breakdown.push({
        key: 'rounded',
        amountUah: Math.ceil(roundedEur * hundreds * eurRate * SERVICE_PRICE_MULTIPLIER),
        multiplier: SERVICE_PRICE_MULTIPLIER,
      });
    } else {
      pushMissing(`edges_rounded.${tierQtyKey}.default`);
    }
  } else if (form?.dieCutting === 'custom') {
    const cutEur = Number(bc?.cutting?.[tierQtyKey]?.default);
    if (Number.isFinite(cutEur)) {
      breakdown.push({
        key: 'dieCutting',
        amountUah: Math.ceil(cutEur * hundreds * eurRate * SERVICE_PRICE_MULTIPLIER),
        multiplier: SERVICE_PRICE_MULTIPLIER,
      });
    } else {
      pushMissing(`cutting.${tierQtyKey}.default`);
    }
  }

  // 10. Покраска торцов (цена за 100 шт. * (quantity / 100) * 1.59)
  if (form?.edgePainting === 'painted') {
    const edgeEur = Number(bc?.edges_painted?.[tierQtyKey]?.default);
    if (Number.isFinite(edgeEur)) {
      breakdown.push({
        key: 'edgePainting',
        amountUah: Math.ceil(edgeEur * hundreds * eurRate * EDGE_PAINTING_PRICE_MULTIPLIER),
        multiplier: EDGE_PAINTING_PRICE_MULTIPLIER,
      });
    } else {
      pushMissing(`edges_painted.${tierQtyKey}.default`);
    }
  }

  const manufacturingTotal = breakdown.reduce((sum, item) => sum + item.amountUah, 0);
  const clicheTotal = cliches.reduce((sum, item) => sum + item.amountUah, 0);

  return {
    manufacturingTotal,
    clicheTotal,
    total: manufacturingTotal + clicheTotal,
    eurRate,
    shippingUah,
    shippingIsFallback,
    breakdown,
    cliches,
    missingPrices,
  };
}
