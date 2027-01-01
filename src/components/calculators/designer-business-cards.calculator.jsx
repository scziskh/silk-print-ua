'use client';

import { useState, useEffect, useMemo, useSyncExternalStore } from 'react';
import styled, { css } from 'styled-components';
import { useTranslations } from 'next-intl';
import { CalendarClock, Minus, Plus, RotateCcw } from 'lucide-react';
import { PAPER_TYPES, PAPER_TYPE_IMAGES } from '@/constants/materials.data';

const makeDefaultLayer = (paperType = 'soft_touch') => ({
  paperType,
  materialId: '',
  colorId: '',
});

const INITIAL_STATE = {
  format: '90x50',
  layering: 'none',
  layers: [makeDefaultLayer('soft_touch'), makeDefaultLayer('soft_touch'), makeDefaultLayer('smooth')],
  silkSide1: 0,
  silkSide2: 0,
  uvVarnish: 'none',
  foilStamping: 'none',
  foilWidth: 5,
  foilHeight: 3,
  embossing: 'none',
  embossingWidth: 4,
  embossingHeight: 3,
  debossing: 'none',
  debossingWidth: 4,
  debossingHeight: 3,
  dieCutting: 'none',
  edgePainting: 'none',
  quantity: 100,
};

const FORMAT_OPTIONS = [
  { value: '85x55', labelKey: '85x55' },
  { value: '90x50', labelKey: '90x50' },
];

const LAYERING_OPTIONS = ['none', '2_layers', '3_layers'];
const SIDE_OPTIONS = ['none', '1_side', '2_sides'];
const INK_COUNTS = [0, 1, 2, 3, 4, 5];
const DIE_CUTTING_OPTIONS = ['none', 'rounded', 'custom'];
const EDGE_PAINTING_OPTIONS = ['none', 'painted'];
const QUANTITY_PRESETS = [100, 200, 500, 1000];

const clampInt = (value, min, max, fallback) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
};

const resolveLayer = (layer, allMaterials) => {
  const filtered = allMaterials.filter((m) => m.paperType === layer.paperType);
  const material = filtered.find((m) => m.id === layer.materialId) || filtered[0] || null;
  const colors = material?.colors || [];
  const color = colors.find((c) => c.id === layer.colorId) || colors[0] || null;
  return { filtered, material, colors, color };
};

const subscribeNoop = () => () => {};

const getTodayKey = () => {
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
};

const getServerTodayKey = () => '';

const addBusinessDays = (baseDate, daysToAdd) => {
  const result = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate());
  let added = 0;
  while (added < daysToAdd) {
    result.setDate(result.getDate() + 1);
    const day = result.getDay();
    if (day !== 0 && day !== 6) {
      added += 1;
    }
  }
  return result;
};

const formatDateDMY = (date) => {
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
};

const calculateProductionDays = (effectiveForm) => {
  let minDays = 3;
  let maxDays = 5;

  if (effectiveForm.layering === '2_layers') {
    minDays += 1;
    maxDays += 1;
  } else if (effectiveForm.layering === '3_layers') {
    minDays += 2;
    maxDays += 2;
  }

  const maxSilkInks = Math.max(effectiveForm.silkSide1, effectiveForm.silkSide2);
  if (maxSilkInks >= 3) {
    minDays += 1;
    maxDays += 1;
  }

  if (effectiveForm.uvVarnish !== 'none') {
    minDays += 1;
    maxDays += 1;
  }

  if (effectiveForm.foilStamping !== 'none') {
    minDays += 1;
    maxDays += 2;
  }

  if (effectiveForm.embossing !== 'none') {
    minDays += 2;
    maxDays += 2;
  }

  if (effectiveForm.debossing !== 'none') {
    minDays += 2;
    maxDays += 2;
  }

  if (effectiveForm.dieCutting === 'rounded') {
    maxDays += 1;
  } else if (effectiveForm.dieCutting === 'custom') {
    minDays += 2;
    maxDays += 2;
  }

  if (effectiveForm.edgePainting === 'painted') {
    minDays += 2;
    maxDays += 2;
  }

  if (effectiveForm.quantity >= 3000) {
    minDays += 2;
    maxDays += 2;
  } else if (effectiveForm.quantity >= 1000) {
    minDays += 1;
    maxDays += 1;
  }

  return { minDays, maxDays };
};

const WHITE_COLOR_RE = /(?:^|[^a-zа-яёіїєґ])(white|bianco|біл|бел)/i;

const isWhiteColor = (color) => {
  if (!color) return false;
  return WHITE_COLOR_RE.test(color.id || '') || WHITE_COLOR_RE.test(color.name || '');
};

const isColorLight = (hex) => {
  if (!hex || typeof hex !== 'string') return false;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 175;
};

const PaperPreview = ({ paperType, material, color, label }) => {
  const explicitImage = color?.image || material?.image || null;
  const textureImage = PAPER_TYPE_IMAGES[paperType] || null;
  const hex = color?.hex || '#2a2d34';
  const isTransparentPlastic = paperType === 'plastic' && color?.id === 'transparent';
  const light = isColorLight(hex);

  return (
    <PreviewCard>
      <PreviewFrame
        $color={hex}
        $paperType={paperType}
        $isTransparent={isTransparentPlastic}
        $isLight={light}
        aria-label={`${label}: ${material?.name || ''} ${color?.name || ''}`}
      >
        {explicitImage ? (
          <PreviewImg src={explicitImage} alt={`${material?.name || ''} ${color?.name || ''}`} referrerPolicy="no-referrer" />
        ) : textureImage ? (
          <>
            <TextureTint style={{ backgroundColor: hex }} />
            <TextureOverlay src={textureImage} alt="" aria-hidden="true" $isLight={light} $paperType={paperType} />
            {paperType === 'metallic' && <MetallicSheen aria-hidden="true" />}
          </>
        ) : (
          <PlasticSurface $color={hex} $isTransparent={isTransparentPlastic} aria-hidden="true" />
        )}
      </PreviewFrame>
      <PreviewCaption>
        <span>{label}</span>
        <strong>{color?.name || '—'}</strong>
      </PreviewCaption>
    </PreviewCard>
  );
};

const StepperControl = ({ id, value, min, max, step = 1, unit, onChange, ariaLabel }) => {
  const handleDecrement = () => onChange(Math.max(min, value - step));
  const handleIncrement = () => onChange(Math.min(max, value + step));
  const handleInput = (event) => {
    const raw = event.target.value;
    if (raw === '') return;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    const snapped = Math.round(parsed / step) * step;
    onChange(Math.max(min, Math.min(max, snapped)));
  };

  return (
    <StepperWrap>
      <StepBtn type="button" onClick={handleDecrement} disabled={value <= min} aria-label={`${ariaLabel} -${step}`}>
        <Minus size={16} aria-hidden="true" />
      </StepBtn>
      <StepInputGroup>
        <input id={id} type="number" min={min} max={max} step={step} value={value} onChange={handleInput} aria-label={ariaLabel} />
        {unit && <span>{unit}</span>}
      </StepInputGroup>
      <StepBtn type="button" onClick={handleIncrement} disabled={value >= max} aria-label={`${ariaLabel} +${step}`}>
        <Plus size={16} aria-hidden="true" />
      </StepBtn>
    </StepperWrap>
  );
};

const SizeSelector = ({ prefix, width, height, onWidthChange, onHeightChange, t }) => (
  <SizeBox>
    <SizeBoxTitle>{t('fields.sizeTitle')}</SizeBoxTitle>
    <SizeGrid>
      <SizeField>
        <label htmlFor={`${prefix}-width`}>{t('fields.widthCm')}</label>
        <StepperControl
          id={`${prefix}-width`}
          value={width}
          min={1}
          max={15}
          step={1}
          unit={t('units.cm')}
          onChange={onWidthChange}
          ariaLabel={t('fields.widthCm')}
        />
      </SizeField>
      <SizeMultiply aria-hidden="true">×</SizeMultiply>
      <SizeField>
        <label htmlFor={`${prefix}-height`}>{t('fields.heightCm')}</label>
        <StepperControl
          id={`${prefix}-height`}
          value={height}
          min={1}
          max={15}
          step={1}
          unit={t('units.cm')}
          onChange={onHeightChange}
          ariaLabel={t('fields.heightCm')}
        />
      </SizeField>
    </SizeGrid>
  </SizeBox>
);

const LayerSelector = ({ index, layerCount, layer, resolved, isLoading, onUpdate, t }) => {
  const { filtered, material, colors, color } = resolved;
  const idPrefix = `calc-layer-${index + 1}`;
  const showLayerHeading = layerCount > 1;
  const isCenterLayerOfThree = layerCount === 3 && index === 1;
  const isPlasticBlocked = layerCount > 1;

  const isPaperTypeDisabled = (paperTypeId) => {
    if (isCenterLayerOfThree && paperTypeId !== 'smooth') return true;
    if (isPlasticBlocked && paperTypeId === 'plastic') return true;
    return false;
  };

  return (
    <LayerBlock>
      {showLayerHeading && <LayerBadge>{t('fields.layerLabel', { num: index + 1 })}</LayerBadge>}

      <LayerLayout>
        <LayerControls>
          <FieldBlock>
            <FieldLabel>{t('fields.paperType')}</FieldLabel>
            <OptionGroup>
              {PAPER_TYPES.map((pt) => {
                const disabled = isPaperTypeDisabled(pt.id);
                return (
                  <ChoiceButton
                    key={`${idPrefix}-${pt.id}`}
                    type="button"
                    disabled={disabled}
                    $active={layer.paperType === pt.id}
                    onClick={() => onUpdate({ paperType: pt.id, materialId: '', colorId: '' })}
                  >
                    {t(`paperTypes.${pt.labelKey}`)}
                  </ChoiceButton>
                );
              })}
            </OptionGroup>
            {isCenterLayerOfThree && <RestrictionHint>{t('hints.centerLayerSmoothOnly')}</RestrictionHint>}
            {!isCenterLayerOfThree && isPlasticBlocked && <RestrictionHint>{t('hints.plasticSingleLayerOnly')}</RestrictionHint>}
          </FieldBlock>

          <TwoColGrid>
            <FieldBlock>
              <FieldLabel htmlFor={`${idPrefix}-material`}>{t('fields.material')}</FieldLabel>
              <SelectField
                id={`${idPrefix}-material`}
                value={material?.id || ''}
                onChange={(e) => onUpdate({ materialId: e.target.value, colorId: '' })}
                disabled={isLoading || filtered.length === 0}
              >
                {isLoading ? (
                  <option value="">{t('states.loading')}</option>
                ) : filtered.length === 0 ? (
                  <option value="">{t('states.emptyMaterials')}</option>
                ) : (
                  filtered.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))
                )}
              </SelectField>
            </FieldBlock>

            <FieldBlock>
              <FieldLabel htmlFor={`${idPrefix}-color`}>{t('fields.color')}</FieldLabel>
              <SelectWithSwatch>
                {color?.hex && <SwatchPreview style={{ backgroundColor: color.hex }} aria-hidden="true" />}
                <SelectField
                  id={`${idPrefix}-color`}
                  value={color?.id || ''}
                  onChange={(e) => onUpdate({ colorId: e.target.value })}
                  disabled={isLoading || colors.length === 0}
                  $hasSwatch={Boolean(color?.hex)}
                >
                  {isLoading ? (
                    <option value="">{t('states.loading')}</option>
                  ) : colors.length === 0 ? (
                    <option value="">{t('states.emptyColors')}</option>
                  ) : (
                    colors.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))
                  )}
                </SelectField>
              </SelectWithSwatch>
            </FieldBlock>
          </TwoColGrid>
        </LayerControls>

        <PaperPreview paperType={layer.paperType} material={material} color={color} label={t('fields.paperPreview')} />
      </LayerLayout>
    </LayerBlock>
  );
};

const DesignerBusinessCardsCalculator = ({ onOrder }) => {
  const t = useTranslations('Calculator');
  const [form, setForm] = useState(INITIAL_STATE);
  const [allMaterials, setAllMaterials] = useState([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(true);
  const [materialsSource, setMaterialsSource] = useState('fallback');

  useEffect(() => {
    let isCancelled = false;

    const loadMaterials = async () => {
      setIsLoadingMaterials(true);
      try {
        const res = await fetch('/api/materials/');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (isCancelled) return;
        setAllMaterials(Array.isArray(data.materials) ? data.materials : []);
        setMaterialsSource(data.source || 'fallback');
      } catch (err) {
        console.error('Failed to fetch materials:', err);
        if (!isCancelled) {
          setAllMaterials([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingMaterials(false);
        }
      }
    };

    loadMaterials();

    return () => {
      isCancelled = true;
    };
  }, []);

  const layerCount = form.layering === '3_layers' ? 3 : form.layering === '2_layers' ? 2 : 1;

  const activeLayers = useMemo(() => form.layers.slice(0, layerCount), [form.layers, layerCount]);

  const resolvedLayers = useMemo(() => activeLayers.map((layer) => resolveLayer(layer, allMaterials)), [activeLayers, allMaterials]);

  const constraints = useMemo(() => {
    const isSingleLayer = layerCount === 1;
    const hasPlastic = activeLayers.some((l) => l.paperType === 'plastic');
    const hasVelvet = activeLayers.some((l) => l.paperType === 'velvet');
    const outerLayers = layerCount === 3 ? [activeLayers[0], activeLayers[2]] : activeLayers;
    const softTouchOuterCount = outerLayers.filter((l) => l.paperType === 'soft_touch').length;
    const isUvAllowed = !hasPlastic && softTouchOuterCount > 0;
    const isUvTwoSidesAllowed = !hasPlastic && (isSingleLayer ? softTouchOuterCount === 1 : softTouchOuterCount === 2);
    const isFoilAllowed = !hasPlastic;
    const isEmbossingAllowed = !hasPlastic && !hasVelvet;
    const isDebossingAllowed = !hasPlastic && !hasVelvet;
    const isSilkSide1Allowed = !hasVelvet;
    const isEdgePaintingAllowed = isSingleLayer && !hasPlastic && isWhiteColor(resolvedLayers[0]?.color);

    return {
      isSingleLayer,
      hasPlastic,
      hasVelvet,
      isUvAllowed,
      isUvTwoSidesAllowed,
      isFoilAllowed,
      isEmbossingAllowed,
      isDebossingAllowed,
      isSilkSide1Allowed,
      isEdgePaintingAllowed,
    };
  }, [layerCount, activeLayers, resolvedLayers]);

  const effectiveForm = useMemo(() => {
    let nextUv = form.uvVarnish;
    if (!constraints.isUvAllowed) {
      nextUv = 'none';
    } else if (nextUv === '2_sides' && !constraints.isUvTwoSidesAllowed) {
      nextUv = '1_side';
    }

    return {
      ...form,
      silkSide1: constraints.isSilkSide1Allowed ? form.silkSide1 : 0,
      uvVarnish: nextUv,
      foilStamping: constraints.isFoilAllowed ? form.foilStamping : 'none',
      embossing: constraints.isEmbossingAllowed ? form.embossing : 'none',
      debossing: constraints.isDebossingAllowed ? form.debossing : 'none',
      edgePainting: constraints.isEdgePaintingAllowed ? form.edgePainting : 'none',
    };
  }, [form, constraints]);

  const handleLayeringChange = (nextLayering) => {
    setForm((prev) => {
      const nextCount = nextLayering === '3_layers' ? 3 : nextLayering === '2_layers' ? 2 : 1;
      const nextLayers = prev.layers.map((layer, idx) => {
        if (nextCount === 3 && idx === 1 && layer.paperType !== 'smooth') {
          return makeDefaultLayer('smooth');
        }
        if (nextCount > 1 && layer.paperType === 'plastic') {
          return makeDefaultLayer('soft_touch');
        }
        return layer;
      });
      return {
        ...prev,
        layering: nextLayering,
        layers: nextLayers,
        edgePainting: nextCount > 1 ? 'none' : prev.edgePainting,
      };
    });
  };

  const updateLayer = (index, patch) => {
    setForm((prev) => {
      const nextCount = prev.layering === '3_layers' ? 3 : prev.layering === '2_layers' ? 2 : 1;
      if (patch.paperType) {
        if (nextCount === 3 && index === 1 && patch.paperType !== 'smooth') {
          return prev;
        }
        if (nextCount > 1 && patch.paperType === 'plastic') {
          return prev;
        }
      }
      const nextLayers = prev.layers.map((layer, idx) => (idx === index ? { ...layer, ...patch } : layer));
      return { ...prev, layers: nextLayers };
    });
  };

  const handleReset = () => {
    setForm(INITIAL_STATE);
  };

  const summaryRows = useMemo(() => {
    const formatSize = (w, h) => `${w} × ${h} ${t('units.cm')}`;

    const materialRows = resolvedLayers.map((resolved, idx) => {
      const layer = effectiveForm.layers[idx];
      const prefix = layerCount > 1 ? t('fields.layerLabel', { num: idx + 1 }) : t('fields.material');
      const paperTypeName = t(`paperTypes.${layer.paperType}`);
      const materialName = resolved.material?.name || t('states.notSelected');
      const colorName = resolved.color?.name ? `, ${resolved.color.name}` : '';
      return {
        label: prefix,
        value: `${paperTypeName} — ${materialName}${colorName}`,
        swatch: resolved.color?.hex || null,
      };
    });

    return [
      { label: t('fields.format'), value: `${t(`options.format.${effectiveForm.format}`)} ${t('units.mm')}` },
      { label: t('fields.layering'), value: t(`options.layering.${effectiveForm.layering}`) },
      ...materialRows,
      { label: `${t('fields.silkScreen')} — ${t('fields.side1')}`, value: t(`options.silkInks.${effectiveForm.silkSide1}`) },
      { label: `${t('fields.silkScreen')} — ${t('fields.side2')}`, value: t(`options.silkInks.${effectiveForm.silkSide2}`) },
      { label: t('fields.uvVarnish'), value: t(`options.uvVarnish.${effectiveForm.uvVarnish}`) },
      {
        label: t('fields.foilStamping'),
        value:
          effectiveForm.foilStamping === 'none'
            ? t('options.stamping.none')
            : `${t(`options.stamping.${effectiveForm.foilStamping}`)} (${formatSize(effectiveForm.foilWidth, effectiveForm.foilHeight)})`,
      },
      {
        label: t('fields.embossing'),
        value:
          effectiveForm.embossing === 'none'
            ? t('options.stamping.none')
            : `${t(`options.stamping.${effectiveForm.embossing}`)} (${formatSize(effectiveForm.embossingWidth, effectiveForm.embossingHeight)})`,
      },
      {
        label: t('fields.debossing'),
        value:
          effectiveForm.debossing === 'none'
            ? t('options.stamping.none')
            : `${t(`options.stamping.${effectiveForm.debossing}`)} (${formatSize(effectiveForm.debossingWidth, effectiveForm.debossingHeight)})`,
      },
      { label: t('fields.dieCutting'), value: t(`options.dieCutting.${effectiveForm.dieCutting}`) },
      { label: t('fields.edgePainting'), value: t(`options.edgePainting.${effectiveForm.edgePainting}`) },
      { label: t('fields.quantity'), value: `${effectiveForm.quantity} ${t('units.pcs')}` },
    ];
  }, [effectiveForm, resolvedLayers, layerCount, t]);

  const todayKey = useSyncExternalStore(subscribeNoop, getTodayKey, getServerTodayKey);

  const readinessRange = useMemo(() => {
    if (!todayKey) return null;
    const [y, m, d] = todayKey.split('-').map(Number);
    const baseDate = new Date(y, m - 1, d);
    const { minDays, maxDays } = calculateProductionDays(effectiveForm);
    return {
      fromDate: formatDateDMY(addBusinessDays(baseDate, minDays)),
      toDate: formatDateDMY(addBusinessDays(baseDate, maxDays)),
      minDays,
      maxDays,
    };
  }, [todayKey, effectiveForm]);

  const handleOrderSubmit = () => {
    const lines = summaryRows.map((row) => `• ${row.label}: ${row.value}`);
    if (readinessRange) {
      lines.push(`• ${t('summary.readinessLabel')}: ${t('summary.readinessValue', { from: readinessRange.fromDate, to: readinessRange.toDate })}`);
    }
    const message = `${t('orderMessageHeader')}\n${lines.join('\n')}`;
    if (onOrder) {
      onOrder(message);
    }
  };

  return (
    <CalculatorShell id="calculator">
      <HeaderRow>
        <div>
          <Eyebrow>{t('eyebrow')}</Eyebrow>
          <h2>{t('title')}</h2>
          <Subtitle>{t('subtitle')}</Subtitle>
        </div>
        <ResetButton type="button" onClick={handleReset}>
          <RotateCcw size={15} aria-hidden="true" />
          <span>{t('resetButton')}</span>
        </ResetButton>
      </HeaderRow>

      <FormSections>
        {/* 1. Формат і каширування */}
        <SectionCard>
          <SectionTitle>{t('groups.base')}</SectionTitle>
          <TwoColGrid>
            <FieldBlock>
              <FieldLabel>{t('fields.format')}</FieldLabel>
              <OptionGroup>
                {FORMAT_OPTIONS.map((opt) => (
                  <ChoiceButton
                    key={opt.value}
                    type="button"
                    $active={form.format === opt.value}
                    onClick={() => setForm((prev) => ({ ...prev, format: opt.value }))}
                  >
                    {t(`options.format.${opt.labelKey}`)} {t('units.mm')}
                  </ChoiceButton>
                ))}
              </OptionGroup>
            </FieldBlock>

            <FieldBlock>
              <FieldLabel>{t('fields.layering')}</FieldLabel>
              <OptionGroup>
                {LAYERING_OPTIONS.map((opt) => (
                  <ChoiceButton key={opt} type="button" $active={form.layering === opt} onClick={() => handleLayeringChange(opt)}>
                    {t(`options.layering.${opt}`)}
                  </ChoiceButton>
                ))}
              </OptionGroup>
            </FieldBlock>
          </TwoColGrid>
        </SectionCard>

        {/* 2. Матеріал(и) з фото-зразком паперу */}
        <SectionCard>
          <SectionTitleRow>
            <SectionTitle>{t('groups.material')}</SectionTitle>
            <SourceTag>{materialsSource === 'db' ? t('states.fromDb') : t('states.dbReady')}</SourceTag>
          </SectionTitleRow>

          {resolvedLayers.map((resolved, idx) => (
            <div key={`layer-wrap-${idx}`}>
              {idx > 0 && <LayerDivider />}
              <LayerSelector
                index={idx}
                layerCount={layerCount}
                layer={form.layers[idx]}
                resolved={resolved}
                isLoading={isLoadingMaterials}
                onUpdate={(patch) => updateLayer(idx, patch)}
                t={t}
              />
            </div>
          ))}
        </SectionCard>

        {/* 3. Шовкотрафаретний друк і УФ-лак */}
        <SectionCard>
          <SectionTitle>{t('groups.printing')}</SectionTitle>
          <TwoColGrid>
            <FieldBlock>
              <FieldLabel>
                {t('fields.silkScreen')} — {t('fields.side1')}
              </FieldLabel>
              <OptionGroup>
                {INK_COUNTS.map((count) => (
                  <ChoiceButton
                    key={`s1-${count}`}
                    type="button"
                    disabled={!constraints.isSilkSide1Allowed && count > 0}
                    $active={effectiveForm.silkSide1 === count}
                    onClick={() => setForm((prev) => ({ ...prev, silkSide1: count }))}
                  >
                    {t(`options.silkInks.${count}`)}
                  </ChoiceButton>
                ))}
              </OptionGroup>
              {!constraints.isSilkSide1Allowed && <RestrictionHint>{t('hints.velvetSide2Only')}</RestrictionHint>}
            </FieldBlock>

            <FieldBlock>
              <FieldLabel>
                {t('fields.silkScreen')} — {t('fields.side2')}
              </FieldLabel>
              <OptionGroup>
                {INK_COUNTS.map((count) => (
                  <ChoiceButton
                    key={`s2-${count}`}
                    type="button"
                    $active={effectiveForm.silkSide2 === count}
                    onClick={() => setForm((prev) => ({ ...prev, silkSide2: count }))}
                  >
                    {t(`options.silkInks.${count}`)}
                  </ChoiceButton>
                ))}
              </OptionGroup>
            </FieldBlock>
          </TwoColGrid>

          <FieldBlock>
            <FieldLabel>{t('fields.uvVarnish')}</FieldLabel>
            <OptionGroup>
              {SIDE_OPTIONS.map((opt) => {
                const disabled = (opt === '1_side' && !constraints.isUvAllowed) || (opt === '2_sides' && !constraints.isUvTwoSidesAllowed);
                return (
                  <ChoiceButton
                    key={`uv-${opt}`}
                    type="button"
                    disabled={disabled}
                    $active={effectiveForm.uvVarnish === opt}
                    onClick={() => setForm((prev) => ({ ...prev, uvVarnish: opt }))}
                  >
                    {t(`options.uvVarnish.${opt}`)}
                  </ChoiceButton>
                );
              })}
            </OptionGroup>
            {constraints.hasPlastic ? (
              <RestrictionHint>{t('hints.plasticNoUv')}</RestrictionHint>
            ) : !constraints.isUvAllowed ? (
              <RestrictionHint>{t('hints.uvSoftTouchOnly')}</RestrictionHint>
            ) : !constraints.isUvTwoSidesAllowed ? (
              <RestrictionHint>{t('hints.uvOneSideSoftTouchOnly')}</RestrictionHint>
            ) : null}
          </FieldBlock>
        </SectionCard>

        {/* 4. Тиснення (фольгою, конгревне, блінтове) */}
        <SectionCard>
          <SectionTitle>{t('groups.stamping')}</SectionTitle>

          <FieldBlock>
            <FieldLabel>{t('fields.foilStamping')}</FieldLabel>
            <OptionGroup>
              {SIDE_OPTIONS.map((opt) => (
                <ChoiceButton
                  key={`foil-${opt}`}
                  type="button"
                  disabled={!constraints.isFoilAllowed && opt !== 'none'}
                  $active={effectiveForm.foilStamping === opt}
                  onClick={() => setForm((prev) => ({ ...prev, foilStamping: opt }))}
                >
                  {t(`options.stamping.${opt}`)}
                </ChoiceButton>
              ))}
            </OptionGroup>
            {!constraints.isFoilAllowed && <RestrictionHint>{t('hints.plasticNoStamping')}</RestrictionHint>}
            {effectiveForm.foilStamping !== 'none' && (
              <SizeSelector
                prefix="foil"
                width={effectiveForm.foilWidth}
                height={effectiveForm.foilHeight}
                onWidthChange={(val) => setForm((prev) => ({ ...prev, foilWidth: clampInt(val, 1, 15, prev.foilWidth) }))}
                onHeightChange={(val) => setForm((prev) => ({ ...prev, foilHeight: clampInt(val, 1, 15, prev.foilHeight) }))}
                t={t}
              />
            )}
          </FieldBlock>

          <Divider />

          <FieldBlock>
            <FieldLabel>{t('fields.embossing')}</FieldLabel>
            <OptionGroup>
              {SIDE_OPTIONS.map((opt) => (
                <ChoiceButton
                  key={`emb-${opt}`}
                  type="button"
                  disabled={!constraints.isEmbossingAllowed && opt !== 'none'}
                  $active={effectiveForm.embossing === opt}
                  onClick={() => setForm((prev) => ({ ...prev, embossing: opt }))}
                >
                  {t(`options.stamping.${opt}`)}
                </ChoiceButton>
              ))}
            </OptionGroup>
            {constraints.hasPlastic ? (
              <RestrictionHint>{t('hints.plasticNoStamping')}</RestrictionHint>
            ) : constraints.hasVelvet ? (
              <RestrictionHint>{t('hints.velvetNoEmbossDeboss')}</RestrictionHint>
            ) : null}
            {effectiveForm.embossing !== 'none' && (
              <SizeSelector
                prefix="embossing"
                width={effectiveForm.embossingWidth}
                height={effectiveForm.embossingHeight}
                onWidthChange={(val) => setForm((prev) => ({ ...prev, embossingWidth: clampInt(val, 1, 15, prev.embossingWidth) }))}
                onHeightChange={(val) => setForm((prev) => ({ ...prev, embossingHeight: clampInt(val, 1, 15, prev.embossingHeight) }))}
                t={t}
              />
            )}
          </FieldBlock>

          <Divider />

          <FieldBlock>
            <FieldLabel>{t('fields.debossing')}</FieldLabel>
            <OptionGroup>
              {SIDE_OPTIONS.map((opt) => (
                <ChoiceButton
                  key={`deb-${opt}`}
                  type="button"
                  disabled={!constraints.isDebossingAllowed && opt !== 'none'}
                  $active={effectiveForm.debossing === opt}
                  onClick={() => setForm((prev) => ({ ...prev, debossing: opt }))}
                >
                  {t(`options.stamping.${opt}`)}
                </ChoiceButton>
              ))}
            </OptionGroup>
            {constraints.hasPlastic ? (
              <RestrictionHint>{t('hints.plasticNoStamping')}</RestrictionHint>
            ) : constraints.hasVelvet ? (
              <RestrictionHint>{t('hints.velvetNoEmbossDeboss')}</RestrictionHint>
            ) : null}
            {effectiveForm.debossing !== 'none' && (
              <SizeSelector
                prefix="debossing"
                width={effectiveForm.debossingWidth}
                height={effectiveForm.debossingHeight}
                onWidthChange={(val) => setForm((prev) => ({ ...prev, debossingWidth: clampInt(val, 1, 15, prev.debossingWidth) }))}
                onHeightChange={(val) => setForm((prev) => ({ ...prev, debossingHeight: clampInt(val, 1, 15, prev.debossingHeight) }))}
                t={t}
              />
            )}
          </FieldBlock>
        </SectionCard>

        {/* 5. Постпрес і тираж */}
        <SectionCard>
          <SectionTitle>{t('groups.finishing')}</SectionTitle>
          <TwoColGrid>
            <FieldBlock>
              <FieldLabel>{t('fields.dieCutting')}</FieldLabel>
              <OptionGroup>
                {DIE_CUTTING_OPTIONS.map((opt) => (
                  <ChoiceButton
                    key={`die-${opt}`}
                    type="button"
                    $active={form.dieCutting === opt}
                    onClick={() => setForm((prev) => ({ ...prev, dieCutting: opt }))}
                  >
                    {t(`options.dieCutting.${opt}`)}
                  </ChoiceButton>
                ))}
              </OptionGroup>
            </FieldBlock>

            <FieldBlock>
              <FieldLabel>{t('fields.edgePainting')}</FieldLabel>
              <OptionGroup>
                {EDGE_PAINTING_OPTIONS.map((opt) => (
                  <ChoiceButton
                    key={`edge-${opt}`}
                    type="button"
                    disabled={!constraints.isEdgePaintingAllowed && opt === 'painted'}
                    $active={effectiveForm.edgePainting === opt}
                    onClick={() => setForm((prev) => ({ ...prev, edgePainting: opt }))}
                  >
                    {t(`options.edgePainting.${opt}`)}
                  </ChoiceButton>
                ))}
              </OptionGroup>
              {!constraints.isEdgePaintingAllowed && <RestrictionHint>{t('hints.edgePaintingWhiteSingleOnly')}</RestrictionHint>}
            </FieldBlock>
          </TwoColGrid>

          <Divider />

          <FieldBlock>
            <FieldLabel htmlFor="calc-quantity">{t('fields.quantity')}</FieldLabel>
            <QuantityRow>
              <StepperControl
                id="calc-quantity"
                value={form.quantity}
                min={100}
                max={10000}
                step={100}
                unit={t('units.pcs')}
                onChange={(val) => setForm((prev) => ({ ...prev, quantity: clampInt(Math.round(val / 100) * 100, 100, 10000, prev.quantity) }))}
                ariaLabel={t('fields.quantity')}
              />
              <OptionGroup $compact>
                {QUANTITY_PRESETS.map((preset) => (
                  <ChoiceButton
                    key={`qty-${preset}`}
                    type="button"
                    $active={form.quantity === preset}
                    onClick={() => setForm((prev) => ({ ...prev, quantity: preset }))}
                  >
                    {preset}
                  </ChoiceButton>
                ))}
              </OptionGroup>
            </QuantityRow>
          </FieldBlock>
        </SectionCard>
      </FormSections>

      {/* Підсумок: параметри замовлення та ціна знизу */}
      <SummaryCard>
        <SummaryHeader>
          <h3>{t('summary.title')}</h3>
        </SummaryHeader>

        <SummaryGrid>
          {summaryRows.map((row) => (
            <SummaryItem key={row.label}>
              <SummaryLabel>{row.label}</SummaryLabel>
              <SummaryValue>
                {row.swatch && <SwatchDot style={{ backgroundColor: row.swatch }} aria-hidden="true" />}
                <span>{row.value}</span>
              </SummaryValue>
            </SummaryItem>
          ))}
        </SummaryGrid>

        <PriceBar>
          <PriceBlock>
            <PriceLabel>{t('summary.priceLabel')}</PriceLabel>
            <PriceAmount>— ₴</PriceAmount>
            <ReadinessRow>
              <CalendarClock size={16} aria-hidden="true" />
              <span>{readinessRange ? t('summary.readinessValue', { from: readinessRange.fromDate, to: readinessRange.toDate }) : '—'}</span>
            </ReadinessRow>
            <PriceNote>{t('summary.pricePlaceholderNote')}</PriceNote>
          </PriceBlock>

          <OrderActionButton type="button" onClick={handleOrderSubmit}>
            <span>{t('summary.orderButton')}</span>
          </OrderActionButton>
        </PriceBar>
      </SummaryCard>
    </CalculatorShell>
  );
};

export default DesignerBusinessCardsCalculator;

const CalculatorShell = styled.div`
  display: flex;
  flex-direction: column;
  gap: 24px;
  scroll-margin-top: 90px;
`;

const HeaderRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 16px;

  h2 {
    margin: 4px 0 8px;
    font-size: 1.9rem;
    color: var(--mainColor);
  }
`;

const Eyebrow = styled.span`
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--secondaryColor);
`;

const Subtitle = styled.p`
  margin: 0;
  max-width: 680px;
  font-size: 0.98rem;
  line-height: 1.5;
  color: var(--mutedColor);
`;

const ResetButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  padding: 10px 16px;
  border-radius: var(--borderRadius);
  border: 1px solid var(--borderSubtle);
  background: var(--surfaceBg);
  color: var(--mutedColor);
  cursor: pointer;
  transition:
    border-color var(--transitionDuration) ease,
    color var(--transitionDuration) ease;

  &:hover {
    border-color: var(--secondaryColor);
    color: var(--mainColor);
  }
`;

const FormSections = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
`;

const SectionCard = styled.div`
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--radius);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 20px;
  box-shadow: var(--darkShadow);

  @media screen and (max-width: 640px) {
    padding: 18px;
  }
`;

const SectionTitleRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
`;

const SectionTitle = styled.h3`
  margin: 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--mainColor);
`;

const SourceTag = styled.span`
  font-size: 0.78rem;
  font-weight: 600;
  color: var(--mutedColor);
  padding: 4px 10px;
  border-radius: 6px;
  background: var(--surfaceElevated);
  border: 1px solid var(--borderSubtle);
`;

const LayerBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
`;

const LayerBadge = styled.span`
  align-self: flex-start;
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--secondaryColor);
`;

const LayerLayout = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 164px;
  gap: 24px;
  align-items: start;

  @media screen and (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 18px;
  }
`;

const LayerControls = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
`;

const LayerDivider = styled.hr`
  border: none;
  border-top: 1px dashed var(--borderSubtle);
  margin: 0 0 20px;
`;

const PreviewCard = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  border-radius: var(--borderRadius);
  background: var(--surfaceElevated);
  border: 1px solid var(--borderSubtle);

  @media screen and (max-width: 768px) {
    flex-direction: row;
    align-items: center;
    gap: 14px;
  }
`;

const PreviewFrame = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 1 / 1;
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--borderSubtle);
  background: ${({ $color }) => $color};
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);

  @media screen and (max-width: 768px) {
    width: 84px;
    height: 84px;
    flex-shrink: 0;
  }
`;

const PreviewImg = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
`;

const TextureTint = styled.div`
  position: absolute;
  inset: 0;
`;

const TextureOverlay = styled.img`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
  mix-blend-mode: ${({ $isLight }) => ($isLight ? 'multiply' : 'soft-light')};
  opacity: ${({ $isLight, $paperType }) => {
    if ($paperType === 'velvet' || $paperType === 'dense' || $paperType === 'textured') {
      return $isLight ? 0.65 : 0.72;
    }
    return $isLight ? 0.48 : 0.55;
  }};
  filter: ${({ $isLight }) => ($isLight ? 'contrast(1.15) brightness(1.06)' : 'contrast(1.35) brightness(1.25)')};
`;

const MetallicSheen = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(125deg, rgba(255, 255, 255, 0.28) 0%, rgba(255, 255, 255, 0.04) 45%, rgba(255, 255, 255, 0.22) 100%);
  pointer-events: none;
`;

const PlasticSurface = styled.div`
  position: absolute;
  inset: 0;
  ${({ $isTransparent, $color }) =>
    $isTransparent
      ? css`
          background:
            linear-gradient(135deg, rgba(255, 255, 255, 0.42) 0%, rgba(220, 228, 236, 0.16) 50%, rgba(255, 255, 255, 0.34) 100%),
            repeating-linear-gradient(45deg, rgba(148, 163, 184, 0.14) 0 8px, transparent 8px 16px);
        `
      : css`
          background: linear-gradient(135deg, rgba(255, 255, 255, 0.22) 0%, transparent 48%, rgba(255, 255, 255, 0.12) 100%), ${$color};
        `}
`;

const PreviewCaption = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: center;

  span {
    font-size: 0.72rem;
    font-weight: 600;
    color: var(--mutedColor);
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  strong {
    font-size: 0.84rem;
    font-weight: 700;
    color: var(--mainColor);
    line-height: 1.25;
  }

  @media screen and (max-width: 768px) {
    text-align: left;
  }
`;

const TwoColGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;

  @media screen and (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const FieldBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const FieldLabel = styled.label`
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--mainColor);
`;

const OptionGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: ${({ $compact }) => ($compact ? '8px' : '10px')};
`;

const ChoiceButton = styled.button`
  appearance: none;
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  padding: ${({ $compact }) => ($compact ? '9px 15px' : '10px 15px')};
  border-radius: var(--borderRadius);
  border: 1px solid ${({ $active }) => ($active ? 'var(--secondaryColor)' : 'var(--borderSubtle)')};
  background: ${({ $active }) => ($active ? 'var(--secondaryGrad)' : 'var(--surfaceElevated)')};
  color: ${({ $active }) => ($active ? '#ffffff' : 'var(--mainColor)')};
  text-shadow: ${({ $active }) => ($active ? 'var(--darkShadow)' : 'none')};
  cursor: pointer;
  transition:
    border-color var(--transitionDuration) ease,
    background var(--transitionDuration) ease,
    color var(--transitionDuration) ease;

  &:hover:not(:disabled) {
    border-color: var(--secondaryColor);
  }

  &:focus-visible {
    outline: 2px solid var(--secondaryColor);
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.42;
    cursor: not-allowed;
  }
`;

const RestrictionHint = styled.p`
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.4;
  color: var(--mutedColor);
`;

const SelectWithSwatch = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`;

const SwatchPreview = styled.span`
  position: absolute;
  left: 14px;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 1px solid var(--borderSubtle);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.25);
  pointer-events: none;
`;

const SelectField = styled.select`
  width: 100%;
  font-family: inherit;
  font-size: 0.96rem;
  font-weight: 500;
  padding: 12px 14px;
  padding-left: ${({ $hasSwatch }) => ($hasSwatch ? '40px' : '14px')};
  color: var(--mainColor);
  background: var(--surfaceElevated);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--borderRadius);
  cursor: pointer;
  transition: border-color var(--transitionDuration) ease;

  &:hover:not(:disabled) {
    border-color: var(--secondaryColor);
  }

  &:focus {
    outline: none;
    border-color: var(--secondaryColor);
  }

  &:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
`;

const Divider = styled.hr`
  border: none;
  border-top: 1px solid var(--borderSubtle);
  margin: 0;
`;

const SizeBox = styled.div`
  margin-top: 6px;
  padding: 14px 16px;
  border-radius: var(--borderRadius);
  background: var(--surfaceElevated);
  border: 1px dashed rgba(212, 175, 55, 0.55);
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const SizeBoxTitle = styled.span`
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--secondaryColor);
`;

const SizeGrid = styled.div`
  display: flex;
  align-items: flex-end;
  flex-wrap: wrap;
  gap: 12px;
`;

const SizeField = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;

  label {
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--mutedColor);
  }
`;

const SizeMultiply = styled.span`
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--mutedColor);
  padding-bottom: 9px;
`;

const StepperWrap = styled.div`
  display: inline-flex;
  align-items: stretch;
  border: 1px solid var(--borderSubtle);
  border-radius: var(--borderRadius);
  overflow: hidden;
  background: var(--surfaceBg);
`;

const StepBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  background: var(--surfaceElevated);
  color: var(--mainColor);
  border: none;
  cursor: pointer;
  transition:
    background var(--transitionDuration) ease,
    color var(--transitionDuration) ease;

  &:hover:not(:disabled) {
    background: var(--secondaryColor);
    color: #ffffff;
  }

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
`;

const StepInputGroup = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 12px;

  input {
    width: 64px;
    padding: 9px 0;
    text-align: center;
    font-family: inherit;
    font-size: 0.96rem;
    font-weight: 700;
    color: var(--mainColor);
    background: transparent;
    border: none;
    -moz-appearance: textfield;

    &:focus {
      outline: none;
    }

    &::-webkit-outer-spin-button,
    &::-webkit-inner-spin-button {
      -webkit-appearance: none;
      margin: 0;
    }
  }

  span {
    font-size: 0.88rem;
    font-weight: 600;
    color: var(--mutedColor);
  }
`;

const QuantityRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
`;

const SummaryCard = styled.div`
  background: var(--contrastGrad);
  border: 1px solid rgba(212, 175, 55, 0.45);
  border-radius: var(--radius);
  padding: 28px;
  box-shadow: var(--darkShadow);
  display: flex;
  flex-direction: column;
  gap: 24px;

  @media screen and (max-width: 640px) {
    padding: 20px;
  }
`;

const SummaryHeader = styled.div`
  h3 {
    margin: 0;
    font-size: 1.35rem;
    color: var(--mainColor);
  }
`;

const SummaryGrid = styled.dl`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px 28px;
  margin: 0;

  @media screen and (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const SummaryItem = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--borderSubtle);
`;

const SummaryLabel = styled.dt`
  font-size: 0.9rem;
  color: var(--mutedColor);
  flex-shrink: 0;
`;

const SummaryValue = styled.dd`
  margin: 0;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  text-align: right;
  font-size: 0.94rem;
  font-weight: 700;
  color: var(--mainColor);
`;

const SwatchDot = styled.span`
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 1px solid var(--borderSubtle);
  flex-shrink: 0;
`;

const PriceBar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 20px;
  padding-top: 8px;
`;

const PriceBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const PriceLabel = styled.span`
  font-size: 0.88rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--mutedColor);
`;

const PriceAmount = styled.div`
  font-size: 2.2rem;
  font-weight: 800;
  line-height: 1.1;
  color: var(--secondaryColor);
`;

const ReadinessRow = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--mainColor);

  svg {
    color: var(--secondaryColor);
    flex-shrink: 0;
  }
`;

const PriceNote = styled.span`
  font-size: 0.86rem;
  color: var(--mutedColor);
`;

const OrderActionButton = styled.button`
  position: relative;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  font-family: inherit;
  font-size: 1rem;
  font-weight: 700;
  padding: 14px 28px;
  background: var(--secondaryGrad);
  color: #ffffff;
  text-shadow: var(--darkShadow);
  border: none;
  border-radius: var(--borderRadius);
  cursor: pointer;
  box-shadow: var(--darkShadow);
  transition:
    transform var(--transitionDuration) ease,
    filter var(--transitionDuration) ease;

  &:hover {
    filter: brightness(1.06);
    transform: translateY(-1px);
  }

  &:active {
    transform: translateY(1px);
  }
`;
