'use client';

import { useState, useEffect, useMemo, useRef, useCallback, useSyncExternalStore } from 'react';
import styled, { css } from 'styled-components';
import { useTranslations } from 'next-intl';
import { AlertTriangle, CalendarClock, Check, ChevronDown, ChevronUp, Info, Minus, Plus, RotateCcw, Zap, ZoomIn } from 'lucide-react';
import ModalSlider from '@/components/gallery';
import { isAllowedCenterLayerMaterial, PAPER_TYPES, PAPER_TYPE_IMAGES } from '@/constants/materials.data';
import { calculateProductionSchedule } from '@/constants/production-times.config';
import { ORDER_DRAFT_STORAGE_KEY } from '@/constants/order-draft';
import { useRouter } from '@/i18n/routing';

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

const STAMPING_LIMITS = {
  '90x50': { maxWidth: 9, maxHeight: 5 },
  '85x55': { maxWidth: 9, maxHeight: 6 },
};

const LAYERING_OPTIONS = ['none', '2_layers', '3_layers'];
const SIDE_OPTIONS = ['none', '1_side', '2_sides'];
const INK_COUNTS = [0, 1, 2, 3, 4];
const DIE_CUTTING_OPTIONS = ['none', 'rounded', 'custom'];
const EDGE_PAINTING_OPTIONS = ['none', 'painted'];
const QUANTITY_PRESETS = [100, 200, 500, 1000];

const clampInt = (value, min, max, fallback) => {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
};

const resolveLayer = (layer, allMaterials, isCenterLayerOfThree = false) => {
  const filtered = isCenterLayerOfThree
    ? allMaterials.filter(isAllowedCenterLayerMaterial)
    : allMaterials.filter((m) => m.paperType === layer.paperType);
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

const formatUahDisplay = (value) => {
  if (!Number.isFinite(value)) return '— ₴';
  return `${Math.round(value).toLocaleString('uk-UA')} ₴`;
};

const PaperPreview = ({ paperType, material, color, label, onOpenGallery }) => {
  const explicitImage = color?.image || material?.image || null;
  const textureImage = PAPER_TYPE_IMAGES[paperType] || null;
  const hex = color?.hex || '#2a2d34';
  const isTransparentPlastic = paperType === 'plastic' && color?.id === 'transparent';
  const light = isColorLight(hex);
  const canOpen = Boolean(explicitImage && onOpenGallery);

  const frameContent = explicitImage ? (
    <>
      <PreviewImg src={explicitImage} alt={`${material?.name || ''} ${color?.name || ''}`} loading="lazy" />
      {canOpen && (
        <PreviewZoomHint aria-hidden="true">
          <ZoomIn size={15} />
        </PreviewZoomHint>
      )}
    </>
  ) : textureImage ? (
    <>
      <TextureTint style={{ backgroundColor: hex }} />
      <TextureOverlay src={textureImage} alt="" aria-hidden="true" $isLight={light} $paperType={paperType} />
      {paperType === 'metallic' && <MetallicSheen aria-hidden="true" />}
    </>
  ) : (
    <PlasticSurface $color={hex} $isTransparent={isTransparentPlastic} aria-hidden="true" />
  );

  return (
    <PreviewCard>
      {canOpen ? (
        <PreviewFrameButton
          type="button"
          onClick={() => onOpenGallery(material, color)}
          $color={hex}
          $paperType={paperType}
          $isTransparent={isTransparentPlastic}
          $isLight={light}
          $hasImage
          aria-label={`${label}: ${material?.name || ''} ${color?.name || ''}`}
        >
          {frameContent}
        </PreviewFrameButton>
      ) : (
        <PreviewFrame
          $color={hex}
          $paperType={paperType}
          $isTransparent={isTransparentPlastic}
          $isLight={light}
          $hasImage={Boolean(explicitImage)}
          aria-label={`${label}: ${material?.name || ''} ${color?.name || ''}`}
        >
          {frameContent}
        </PreviewFrame>
      )}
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

const InfoTooltip = ({ text, ariaLabel }) => {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKey = (event) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  return (
    <TooltipAnchor ref={wrapRef} onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <InfoTrigger
        type="button"
        aria-label={ariaLabel}
        aria-expanded={open}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((prev) => !prev)}
      >
        <Info size={14} aria-hidden="true" />
      </InfoTrigger>
      {open && <TooltipBubble role="tooltip">{text}</TooltipBubble>}
    </TooltipAnchor>
  );
};

const LabelWithInfo = ({ children, tooltip, ariaLabel, htmlFor }) => (
  <LabelRow>
    <FieldLabel htmlFor={htmlFor}>{children}</FieldLabel>
    {tooltip && <InfoTooltip text={tooltip} ariaLabel={ariaLabel || tooltip} />}
  </LabelRow>
);

const SizeSelector = ({ prefix, width, height, maxWidth, maxHeight, onWidthChange, onHeightChange, t }) => (
  <SizeBox>
    <SizeBoxTitle>{t('fields.sizeTitle', { maxW: maxWidth, maxH: maxHeight })}</SizeBoxTitle>
    <SizeGrid>
      <SizeField>
        <label htmlFor={`${prefix}-width`}>{t('fields.widthCm')}</label>
        <StepperControl
          id={`${prefix}-width`}
          value={width}
          min={1}
          max={maxWidth}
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
          max={maxHeight}
          step={1}
          unit={t('units.cm')}
          onChange={onHeightChange}
          ariaLabel={t('fields.heightCm')}
        />
      </SizeField>
    </SizeGrid>
  </SizeBox>
);

const ColorSelect = ({ id, colors, selectedColor, disabled, isLoading, loadingLabel, emptyLabel, onChange }) => {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const wrapRef = useRef(null);
  const listRef = useRef(null);

  const selectedIdx = Math.max(
    0,
    colors.findIndex((c) => c.id === selectedColor?.id),
  );

  useEffect(() => {
    if (!open) return undefined;
    const handleOutside = (event) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-option-index="${activeIndex}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [open, activeIndex]);

  const handleToggle = () => {
    if (disabled) return;
    setOpen((prev) => {
      const next = !prev;
      if (next) setActiveIndex(selectedIdx);
      return next;
    });
  };

  const handleSelect = (colorId) => {
    onChange(colorId);
    setOpen(false);
  };

  const handleKeyDown = (event) => {
    if (disabled) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIdx);
        setOpen(true);
      } else if (colors.length > 0) {
        setActiveIndex((prev) => (prev + 1) % colors.length);
      }
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIdx);
        setOpen(true);
      } else if (colors.length > 0) {
        setActiveIndex((prev) => (prev - 1 + colors.length) % colors.length);
      }
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        setActiveIndex(selectedIdx);
        setOpen(true);
      } else if (colors[activeIndex]) {
        handleSelect(colors[activeIndex].id);
      }
    }
  };

  const displayLabel = isLoading ? loadingLabel : colors.length === 0 ? emptyLabel : selectedColor?.name || '';

  return (
    <ColorSelectWrap ref={wrapRef}>
      <ColorSelectTrigger
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-listbox`}
        disabled={disabled}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        $open={open}
      >
        <ColorTriggerContent>
          {!isLoading && selectedColor?.hex && <OptionSwatchDot style={{ backgroundColor: selectedColor.hex }} aria-hidden="true" />}
          <ColorTriggerText>{displayLabel}</ColorTriggerText>
        </ColorTriggerContent>
        <ChevronWrap $open={open} aria-hidden="true">
          <ChevronDown size={17} />
        </ChevronWrap>
      </ColorSelectTrigger>

      {open && colors.length > 0 && (
        <ColorDropdown ref={listRef} id={`${id}-listbox`} role="listbox" aria-labelledby={id}>
          {colors.map((c, idx) => {
            const isSelected = c.id === selectedColor?.id;
            const isHighlighted = idx === activeIndex;
            return (
              <ColorOptionItem
                key={c.id}
                type="button"
                role="option"
                data-option-index={idx}
                aria-selected={isSelected}
                $selected={isSelected}
                $active={isHighlighted}
                onMouseEnter={() => setActiveIndex(idx)}
                onClick={() => handleSelect(c.id)}
              >
                <OptionSwatchDot style={{ backgroundColor: c.hex }} aria-hidden="true" />
                <OptionLabel>{c.name}</OptionLabel>
                {isSelected && (
                  <OptionCheck aria-hidden="true">
                    <Check size={15} />
                  </OptionCheck>
                )}
              </ColorOptionItem>
            );
          })}
        </ColorDropdown>
      )}
    </ColorSelectWrap>
  );
};

const LayerSelector = ({ index, layerCount, layer, resolved, isLoading, onUpdate, onOpenGallery, t }) => {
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
          {isCenterLayerOfThree ? (
            <RestrictionHint>{t('hints.centerLayerSmoothOnly')}</RestrictionHint>
          ) : (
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
              {isPlasticBlocked && <RestrictionHint>{t('hints.plasticSingleLayerOnly')}</RestrictionHint>}
            </FieldBlock>
          )}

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
              <ColorSelect
                id={`${idPrefix}-color`}
                colors={colors}
                selectedColor={color}
                disabled={isLoading || colors.length === 0}
                isLoading={isLoading}
                loadingLabel={t('states.loading')}
                emptyLabel={t('states.emptyColors')}
                onChange={(colorId) => onUpdate({ colorId })}
              />
            </FieldBlock>
          </TwoColGrid>

          {material?.id === 'plike-330' && color?.id === 'blue' && (
            <WarningBanner role="alert">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>{t('hints.plikeBlueWhiteWarning')}</span>
            </WarningBanner>
          )}
        </LayerControls>

        <PaperPreview
          paperType={material?.paperType || layer.paperType}
          material={material}
          color={color}
          label={t('fields.paperPreview')}
          onOpenGallery={onOpenGallery}
        />
      </LayerLayout>
    </LayerBlock>
  );
};

const DesignerBusinessCardsCalculator = ({ onOrder }) => {
  const t = useTranslations('Calculator');
  const router = useRouter();
  const [form, setForm] = useState(INITIAL_STATE);
  const [allMaterials, setAllMaterials] = useState([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(true);
  const [materialsSource, setMaterialsSource] = useState('fallback');
  const [rushOpen, setRushOpen] = useState(false);
  const [pricingState, setPricingState] = useState({ key: '', data: null, error: false });
  const [breakdownOpen, setBreakdownOpen] = useState(false);
  const [galleryModal, setGalleryModal] = useState({
    isOpen: false,
    images: [],
    items: [],
    currentIndex: 0,
    categoryTitle: '',
  });

  const handleOpenPaperGallery = useCallback((material, color) => {
    if (!material) return;
    const withImages = (material.colors || [])
      .map((c) => ({ ...c, resolvedImage: c.image || material.image || null }))
      .filter((c) => Boolean(c.resolvedImage));
    if (withImages.length === 0) return;
    const startIdx = Math.max(
      0,
      withImages.findIndex((c) => c.id === color?.id),
    );
    setGalleryModal({
      isOpen: true,
      images: withImages.map((c) => c.resolvedImage),
      items: withImages,
      currentIndex: startIdx,
      categoryTitle: material.name || '',
    });
  }, []);

  const handleClosePaperGallery = useCallback(() => {
    setGalleryModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handlePrevPaperGallery = useCallback(() => {
    setGalleryModal((prev) => ({
      ...prev,
      currentIndex: prev.images.length > 0 ? (prev.currentIndex === 0 ? prev.images.length - 1 : prev.currentIndex - 1) : 0,
    }));
  }, []);

  const handleNextPaperGallery = useCallback(() => {
    setGalleryModal((prev) => ({
      ...prev,
      currentIndex: prev.images.length > 0 ? (prev.currentIndex === prev.images.length - 1 ? 0 : prev.currentIndex + 1) : 0,
    }));
  }, []);

  useEffect(() => {
    let isCancelled = false;

    const loadMaterials = async () => {
      setIsLoadingMaterials(true);
      try {
        const res = await fetch('/api/materials/?product=business-cards');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (isCancelled) return;
        const loaded = Array.isArray(data.materials) ? data.materials : [];
        setAllMaterials(loaded);
        setMaterialsSource(data.source || 'fallback');
        if (typeof window !== 'undefined' && loaded.length > 0) {
          try {
            const params = new URLSearchParams(window.location.search);
            const paramMaterial = params.get('material');
            const paramColor = params.get('color');
            const paramPaperType = params.get('paperType');
            const matchedMaterial = paramMaterial
              ? loaded.find((m) => m.id === paramMaterial)
              : paramPaperType
                ? loaded.find((m) => m.paperType === paramPaperType)
                : null;
            if (matchedMaterial) {
              const matchedColor = (matchedMaterial.colors || []).find((c) => c.id === paramColor) || matchedMaterial.colors?.[0];
              setForm((prev) => ({
                ...prev,
                layers: prev.layers.map((layer, idx) =>
                  idx === 0
                    ? {
                        paperType: matchedMaterial.paperType,
                        materialId: matchedMaterial.id,
                        colorId: matchedColor?.id || '',
                      }
                    : layer,
                ),
              }));
            }
          } catch {
            // Ignore malformed query params
          }
        }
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

  const resolvedLayers = useMemo(
    () => activeLayers.map((layer, idx) => resolveLayer(layer, allMaterials, layerCount === 3 && idx === 1)),
    [activeLayers, allMaterials, layerCount],
  );

  const constraints = useMemo(() => {
    const isSingleLayer = layerCount === 1;
    const effectiveTypes = activeLayers.map((l, idx) => resolvedLayers[idx]?.material?.paperType || l.paperType);
    const hasPlastic = effectiveTypes.some((type) => type === 'plastic');
    const hasVelvet = effectiveTypes.some((type) => type === 'velvet');
    const outerTypes = layerCount === 3 ? [effectiveTypes[0], effectiveTypes[2]] : effectiveTypes;
    const softTouchOuterCount = outerTypes.filter((type) => type === 'soft_touch').length;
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

  const stampingLimits = STAMPING_LIMITS[form.format] || STAMPING_LIMITS['90x50'];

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
      foilWidth: clampInt(form.foilWidth, 1, stampingLimits.maxWidth, form.foilWidth),
      foilHeight: clampInt(form.foilHeight, 1, stampingLimits.maxHeight, form.foilHeight),
      embossing: constraints.isEmbossingAllowed ? form.embossing : 'none',
      embossingWidth: clampInt(form.embossingWidth, 1, stampingLimits.maxWidth, form.embossingWidth),
      embossingHeight: clampInt(form.embossingHeight, 1, stampingLimits.maxHeight, form.embossingHeight),
      debossing: constraints.isDebossingAllowed ? form.debossing : 'none',
      debossingWidth: clampInt(form.debossingWidth, 1, stampingLimits.maxWidth, form.debossingWidth),
      debossingHeight: clampInt(form.debossingHeight, 1, stampingLimits.maxHeight, form.debossingHeight),
      edgePainting: constraints.isEdgePaintingAllowed ? form.edgePainting : 'none',
    };
  }, [form, constraints, stampingLimits]);

  const handleFormatChange = (nextFormat) => {
    const limits = STAMPING_LIMITS[nextFormat] || STAMPING_LIMITS['90x50'];
    setForm((prev) => ({
      ...prev,
      format: nextFormat,
      foilWidth: clampInt(prev.foilWidth, 1, limits.maxWidth, prev.foilWidth),
      foilHeight: clampInt(prev.foilHeight, 1, limits.maxHeight, prev.foilHeight),
      embossingWidth: clampInt(prev.embossingWidth, 1, limits.maxWidth, prev.embossingWidth),
      embossingHeight: clampInt(prev.embossingHeight, 1, limits.maxHeight, prev.embossingHeight),
      debossingWidth: clampInt(prev.debossingWidth, 1, limits.maxWidth, prev.debossingWidth),
      debossingHeight: clampInt(prev.debossingHeight, 1, limits.maxHeight, prev.debossingHeight),
    }));
  };

  const handleLayeringChange = (nextLayering) => {
    setForm((prev) => {
      const nextCount = nextLayering === '3_layers' ? 3 : nextLayering === '2_layers' ? 2 : 1;
      const nextLayers = prev.layers.map((layer, idx) => {
        if (nextCount === 3 && idx === 1) {
          return { paperType: 'smooth', materialId: 'creative-board-270', colorId: '' };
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
        if (nextCount === 3 && index === 1) {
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
      const paperTypeName = t(`paperTypes.${resolved.material?.paperType || layer.paperType}`);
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
    const schedule = calculateProductionSchedule(effectiveForm);
    if (!schedule) return null;
    const [y, m, d] = todayKey.split('-').map(Number);
    const baseDate = new Date(y, m - 1, d);
    return {
      fromDate: formatDateDMY(addBusinessDays(baseDate, schedule.minDays)),
      toDate: formatDateDMY(addBusinessDays(baseDate, schedule.maxDays)),
      minDays: schedule.minDays,
      maxDays: schedule.maxDays,
      canRush: schedule.canRush,
    };
  }, [todayKey, effectiveForm]);

  const hasApplicationMethod = effectiveForm.silkSide1 > 0 || effectiveForm.silkSide2 > 0 || effectiveForm.foilStamping !== 'none';
  const hasStamping = effectiveForm.foilStamping !== 'none' || effectiveForm.embossing !== 'none' || effectiveForm.debossing !== 'none';

  const calcRequestPayload = useMemo(() => {
    if (!hasApplicationMethod || isLoadingMaterials || allMaterials.length === 0) return null;
    return {
      format: effectiveForm.format,
      layering: effectiveForm.layering,
      layers: resolvedLayers.map((resolved, idx) => ({
        paperType: resolved.material?.paperType || effectiveForm.layers[idx]?.paperType || 'soft_touch',
        materialId: resolved.material?.id || '',
        colorId: resolved.color?.id || '',
      })),
      silkSide1: effectiveForm.silkSide1,
      silkSide2: effectiveForm.silkSide2,
      uvVarnish: effectiveForm.uvVarnish,
      foilStamping: effectiveForm.foilStamping,
      foilWidth: effectiveForm.foilWidth,
      foilHeight: effectiveForm.foilHeight,
      embossing: effectiveForm.embossing,
      embossingWidth: effectiveForm.embossingWidth,
      embossingHeight: effectiveForm.embossingHeight,
      debossing: effectiveForm.debossing,
      debossingWidth: effectiveForm.debossingWidth,
      debossingHeight: effectiveForm.debossingHeight,
      dieCutting: effectiveForm.dieCutting,
      edgePainting: effectiveForm.edgePainting,
      quantity: effectiveForm.quantity,
    };
  }, [hasApplicationMethod, isLoadingMaterials, allMaterials.length, effectiveForm, resolvedLayers]);

  const calcPayloadKey = useMemo(() => (calcRequestPayload ? JSON.stringify(calcRequestPayload) : ''), [calcRequestPayload]);

  useEffect(() => {
    if (!calcPayloadKey) return undefined;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/calculate/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: calcPayloadKey,
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!controller.signal.aborted) {
          setPricingState({ key: calcPayloadKey, data, error: false });
        }
      } catch (err) {
        if (err?.name !== 'AbortError' && !controller.signal.aborted) {
          console.error('Failed to calculate order price:', err);
          setPricingState({ key: calcPayloadKey, data: null, error: true });
        }
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [calcPayloadKey]);

  const isPricingCurrent = Boolean(calcPayloadKey) && pricingState.key === calcPayloadKey;
  const pricingResult = isPricingCurrent ? pricingState.data : null;
  const calcError = isPricingCurrent && pricingState.error;
  const isCalculating = Boolean(calcPayloadKey) && !isPricingCurrent;

  const clicheLabelKeyMap = {
    foil: 'clicheFoil',
    embossing: 'clicheEmbossing',
    debossing: 'clicheDebossing',
  };

  const buildOrderMessage = (rushRequested = false) => {
    const lines = summaryRows.map((row) => `• ${row.label}: ${row.value}`);
    if (hasApplicationMethod && pricingResult && Number.isFinite(pricingResult.total)) {
      lines.push(`• ${t('summary.manufacturingCostLabel')}: ${formatUahDisplay(pricingResult.manufacturingTotal)}`);
      if (pricingResult.clicheTotal > 0) {
        lines.push(`• ${t('summary.clicheCostLabel')}: ${formatUahDisplay(pricingResult.clicheTotal)}`);
      }
      lines.push(`• ${t('summary.totalCostLabel')}: ${formatUahDisplay(pricingResult.total)}`);
    }
    if (readinessRange) {
      lines.push(`• ${t('summary.readinessLabel')}: ${t('summary.readinessValue', { from: readinessRange.fromDate, to: readinessRange.toDate })}`);
    }
    if (rushRequested) {
      lines.push(`• ${t('summary.rushOrderLine')}`);
    }
    return `${t('orderMessageHeader')}\n${lines.join('\n')}`;
  };

  const navigateToOrderPage = (rushRequested = false) => {
    const draft = {
      productId: 'designer-business-cards',
      productTitle: t('title'),
      backHref: '/products/designer-business-cards#calculator',
      rows: summaryRows.map((row) => ({
        label: row.label,
        value: row.value,
        swatch: row.swatch || null,
      })),
      manufacturingTotal: hasApplicationMethod && pricingResult ? pricingResult.manufacturingTotal : null,
      clicheTotal: hasApplicationMethod && pricingResult ? pricingResult.clicheTotal : null,
      total: hasApplicationMethod && pricingResult ? pricingResult.total : null,
      readiness: readinessRange ? t('summary.readinessValue', { from: readinessRange.fromDate, to: readinessRange.toDate }) : null,
      rushRequested,
      createdAt: new Date().toISOString(),
    };

    try {
      window.sessionStorage.setItem(ORDER_DRAFT_STORAGE_KEY, JSON.stringify(draft));
      router.push('/order');
    } catch {
      if (onOrder) {
        onOrder(buildOrderMessage(rushRequested));
      }
    }
  };

  const handleOrderSubmit = () => {
    if (!hasApplicationMethod) return;
    navigateToOrderPage(false);
  };

  const handleRushOrderSubmit = () => {
    if (!hasApplicationMethod) return;
    navigateToOrderPage(true);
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
              <LabelWithInfo tooltip={t('tooltips.format')} ariaLabel={t('fields.format')}>
                {t('fields.format')}
              </LabelWithInfo>
              <OptionGroup>
                {FORMAT_OPTIONS.map((opt) => (
                  <ChoiceButton key={opt.value} type="button" $active={form.format === opt.value} onClick={() => handleFormatChange(opt.value)}>
                    {t(`options.format.${opt.labelKey}`)} {t('units.mm')}
                  </ChoiceButton>
                ))}
              </OptionGroup>
            </FieldBlock>

            <FieldBlock>
              <LabelWithInfo tooltip={t('tooltips.layering')} ariaLabel={t('fields.layering')}>
                {t('fields.layering')}
              </LabelWithInfo>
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
                onOpenGallery={handleOpenPaperGallery}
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
              <LabelWithInfo tooltip={t('tooltips.silkScreen')} ariaLabel={t('fields.silkScreen')}>
                {t('fields.silkScreen')} — {t('fields.side1')}
              </LabelWithInfo>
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
              <LabelWithInfo tooltip={t('tooltips.silkScreen')} ariaLabel={t('fields.silkScreen')}>
                {t('fields.silkScreen')} — {t('fields.side2')}
              </LabelWithInfo>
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
            <LabelWithInfo tooltip={t('tooltips.uvVarnish')} ariaLabel={t('fields.uvVarnish')}>
              {t('fields.uvVarnish')}
            </LabelWithInfo>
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
            <LabelWithInfo tooltip={t('tooltips.foilStamping')} ariaLabel={t('fields.foilStamping')}>
              {t('fields.foilStamping')}
            </LabelWithInfo>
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
                maxWidth={stampingLimits.maxWidth}
                maxHeight={stampingLimits.maxHeight}
                onWidthChange={(val) => setForm((prev) => ({ ...prev, foilWidth: clampInt(val, 1, stampingLimits.maxWidth, prev.foilWidth) }))}
                onHeightChange={(val) => setForm((prev) => ({ ...prev, foilHeight: clampInt(val, 1, stampingLimits.maxHeight, prev.foilHeight) }))}
                t={t}
              />
            )}
          </FieldBlock>

          <Divider />

          <FieldBlock>
            <LabelWithInfo tooltip={t('tooltips.embossing')} ariaLabel={t('fields.embossing')}>
              {t('fields.embossing')}
            </LabelWithInfo>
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
                maxWidth={stampingLimits.maxWidth}
                maxHeight={stampingLimits.maxHeight}
                onWidthChange={(val) =>
                  setForm((prev) => ({ ...prev, embossingWidth: clampInt(val, 1, stampingLimits.maxWidth, prev.embossingWidth) }))
                }
                onHeightChange={(val) =>
                  setForm((prev) => ({ ...prev, embossingHeight: clampInt(val, 1, stampingLimits.maxHeight, prev.embossingHeight) }))
                }
                t={t}
              />
            )}
          </FieldBlock>

          <Divider />

          <FieldBlock>
            <LabelWithInfo tooltip={t('tooltips.debossing')} ariaLabel={t('fields.debossing')}>
              {t('fields.debossing')}
            </LabelWithInfo>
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
                maxWidth={stampingLimits.maxWidth}
                maxHeight={stampingLimits.maxHeight}
                onWidthChange={(val) =>
                  setForm((prev) => ({ ...prev, debossingWidth: clampInt(val, 1, stampingLimits.maxWidth, prev.debossingWidth) }))
                }
                onHeightChange={(val) =>
                  setForm((prev) => ({ ...prev, debossingHeight: clampInt(val, 1, stampingLimits.maxHeight, prev.debossingHeight) }))
                }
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

        {!hasApplicationMethod && (
          <WarningBanner role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{t('summary.missingMethodWarning')}</span>
          </WarningBanner>
        )}

        {hasApplicationMethod && pricingResult?.eurIsFallback && (
          <WarningBanner role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{t('summary.eurFallbackWarning')}</span>
          </WarningBanner>
        )}

        {hasApplicationMethod && Array.isArray(pricingResult?.missingPrices) && pricingResult.missingPrices.length > 0 && (
          <WarningBanner role="alert">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{t('summary.missingPricesWarning', { items: pricingResult.missingPrices.join(', ') })}</span>
          </WarningBanner>
        )}

        <PriceBar>
          <PriceBlock>
            {hasApplicationMethod && hasStamping ? (
              <PriceBreakdown>
                <BreakdownRow>
                  <span>{t('summary.manufacturingCostLabel')}</span>
                  <strong>{isCalculating ? '...' : formatUahDisplay(pricingResult?.manufacturingTotal)}</strong>
                </BreakdownRow>
                <BreakdownRow>
                  <span>{t('summary.clicheCostLabel')}</span>
                  <strong>{isCalculating ? '...' : formatUahDisplay(pricingResult?.clicheTotal)}</strong>
                </BreakdownRow>
                <BreakdownTotal>
                  <PriceLabel>{t('summary.totalCostLabel')}</PriceLabel>
                  <PriceAmount $loading={isCalculating}>{isCalculating ? '...' : formatUahDisplay(pricingResult?.total)}</PriceAmount>
                </BreakdownTotal>
              </PriceBreakdown>
            ) : (
              <>
                <PriceLabel>{t('summary.priceLabel')}</PriceLabel>
                <PriceAmount $muted={!hasApplicationMethod} $loading={isCalculating}>
                  {!hasApplicationMethod ? t('summary.priceUnavailable') : isCalculating ? '...' : formatUahDisplay(pricingResult?.total)}
                </PriceAmount>
              </>
            )}

            {hasApplicationMethod && isCalculating && <PriceStatus>{t('summary.calculating')}</PriceStatus>}
            {hasApplicationMethod && calcError && !isCalculating && <PriceError>{t('summary.calcError')}</PriceError>}

            {hasApplicationMethod && pricingResult && !isCalculating && (
              <DetailsWrap>
                <BreakdownToggle type="button" aria-expanded={breakdownOpen} onClick={() => setBreakdownOpen((prev) => !prev)}>
                  <span>{breakdownOpen ? t('summary.hideBreakdown') : t('summary.showBreakdown')}</span>
                  {breakdownOpen ? <ChevronUp size={15} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />}
                </BreakdownToggle>
                {breakdownOpen && (
                  <DetailsList>
                    {(pricingResult.breakdown || []).map((item) => (
                      <DetailsRow key={item.key}>
                        <span>{t(`summary.breakdown.${item.key}`)}</span>
                        <strong>{formatUahDisplay(item.amountUah)}</strong>
                      </DetailsRow>
                    ))}
                    {(pricingResult.cliches || []).map((cliche) => (
                      <DetailsRow key={`cliche-${cliche.key}`}>
                        <span>{t(`summary.breakdown.${clicheLabelKeyMap[cliche.key]}`, { w: cliche.widthCm, h: cliche.heightCm })}</span>
                        <strong>{formatUahDisplay(cliche.amountUah)}</strong>
                      </DetailsRow>
                    ))}
                  </DetailsList>
                )}
              </DetailsWrap>
            )}

            {hasApplicationMethod && (
              <ScheduleWrap>
                <ReadinessRow>
                  <CalendarClock size={16} aria-hidden="true" />
                  <span>{readinessRange ? t('summary.readinessValue', { from: readinessRange.fromDate, to: readinessRange.toDate }) : '—'}</span>
                  {readinessRange && <DaysHint>{t('summary.readinessDays', { min: readinessRange.minDays, max: readinessRange.maxDays })}</DaysHint>}
                  {readinessRange?.canRush && (
                    <RushButton type="button" aria-expanded={rushOpen} onClick={() => setRushOpen((prev) => !prev)}>
                      <Zap size={13} aria-hidden="true" />
                      <span>{t('summary.rushButton')}</span>
                    </RushButton>
                  )}
                </ReadinessRow>
                {readinessRange?.canRush && rushOpen && (
                  <RushNoteBox role="note">
                    <p>{t('summary.rushDescription')}</p>
                    <RushContactButton type="button" onClick={handleRushOrderSubmit}>
                      {t('summary.rushContactButton')}
                    </RushContactButton>
                  </RushNoteBox>
                )}
              </ScheduleWrap>
            )}
            <PriceNote>{hasApplicationMethod ? t('summary.pricePlaceholderNote') : t('summary.missingMethodShort')}</PriceNote>
          </PriceBlock>

          <OrderActionButton type="button" onClick={handleOrderSubmit} disabled={!hasApplicationMethod}>
            <span>{t('summary.orderButton')}</span>
          </OrderActionButton>
        </PriceBar>
      </SummaryCard>

      <ModalSlider
        isOpen={galleryModal.isOpen}
        images={galleryModal.images}
        currentIndex={galleryModal.currentIndex}
        categoryTitle={galleryModal.categoryTitle}
        imageTitle={galleryModal.items[galleryModal.currentIndex]?.name || ''}
        imageAlt={`${galleryModal.categoryTitle} — ${galleryModal.items[galleryModal.currentIndex]?.name || ''}`}
        onClose={handleClosePaperGallery}
        onPrev={handlePrevPaperGallery}
        onNext={handleNextPaperGallery}
      />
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

const previewFrameStyles = css`
  position: relative;
  width: 100%;
  aspect-ratio: ${({ $hasImage }) => ($hasImage ? '4 / 3' : '1 / 1')};
  border-radius: 8px;
  overflow: hidden;
  border: 1px solid var(--borderSubtle);
  background: ${({ $hasImage, $color }) => ($hasImage ? '#ffffff' : $color)};
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12);

  @media screen and (max-width: 768px) {
    width: ${({ $hasImage }) => ($hasImage ? '104px' : '84px')};
    height: ${({ $hasImage }) => ($hasImage ? '78px' : '84px')};
    flex-shrink: 0;
  }
`;

const PreviewFrame = styled.div`
  ${previewFrameStyles}
`;

const PreviewZoomHint = styled.span`
  position: absolute;
  right: 6px;
  bottom: 6px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: rgba(15, 17, 22, 0.65);
  color: #ffffff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transform: scale(0.92);
  transition:
    opacity var(--transitionDuration) ease,
    transform var(--transitionDuration) ease;
  pointer-events: none;
`;

const PreviewImg = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
  display: block;
  transition: transform 0.25s ease;
`;

const PreviewFrameButton = styled.button`
  ${previewFrameStyles}
  padding: 0;
  display: block;
  cursor: pointer;
  transition: border-color var(--transitionDuration) ease;

  &:hover {
    border-color: var(--secondaryColor);
  }

  &:hover ${PreviewImg} {
    transform: scale(1.04);
  }

  &:hover ${PreviewZoomHint}, &:focus-visible ${PreviewZoomHint} {
    opacity: 1;
    transform: scale(1);
  }

  &:focus-visible {
    outline: 2px solid var(--secondaryColor);
    outline-offset: 2px;
  }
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

const LabelRow = styled.div`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  align-self: flex-start;
`;

const TooltipAnchor = styled.span`
  display: inline-flex;
  align-items: center;
`;

const InfoTrigger = styled.button`
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border-radius: 50%;
  border: 1px solid var(--borderSubtle);
  background: var(--surfaceElevated);
  color: var(--mutedColor);
  cursor: pointer;
  transition:
    border-color var(--transitionDuration) ease,
    color var(--transitionDuration) ease,
    background var(--transitionDuration) ease;

  &:hover,
  &:focus-visible,
  &[aria-expanded='true'] {
    border-color: var(--secondaryColor);
    color: var(--secondaryColor);
    outline: none;
  }
`;

const TooltipBubble = styled.div`
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  z-index: 40;
  width: max-content;
  max-width: min(300px, calc(100vw - 48px));
  padding: 10px 13px;
  border-radius: var(--borderRadius);
  background: var(--surfaceBg);
  border: 1px solid rgba(212, 175, 55, 0.55);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.28);
  font-size: 0.84rem;
  font-weight: 500;
  line-height: 1.45;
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

const ColorSelectWrap = styled.div`
  position: relative;
  width: 100%;
`;

const ColorSelectTrigger = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-family: inherit;
  font-size: 0.96rem;
  font-weight: 500;
  padding: 11px 14px;
  color: var(--mainColor);
  background: var(--surfaceElevated);
  border: 1px solid ${({ $open }) => ($open ? 'var(--secondaryColor)' : 'var(--borderSubtle)')};
  border-radius: var(--borderRadius);
  cursor: pointer;
  text-align: left;
  transition: border-color var(--transitionDuration) ease;

  &:hover:not(:disabled) {
    border-color: var(--secondaryColor);
  }

  &:focus-visible {
    outline: none;
    border-color: var(--secondaryColor);
    box-shadow: 0 0 0 2px rgba(212, 163, 115, 0.2);
  }

  &:disabled {
    opacity: 0.65;
    cursor: not-allowed;
  }
`;

const ColorTriggerContent = styled.span`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  flex: 1;
`;

const ColorTriggerText = styled.span`
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const ChevronWrap = styled.span`
  display: inline-flex;
  align-items: center;
  color: var(--mutedColor);
  flex-shrink: 0;
  transform: ${({ $open }) => ($open ? 'rotate(180deg)' : 'rotate(0deg)')};
  transition: transform var(--transitionDuration) ease;
`;

const ColorDropdown = styled.div`
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  right: 0;
  z-index: 80;
  max-height: 280px;
  overflow-y: auto;
  padding: 6px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--borderRadius);
  box-shadow: var(--darkShadow);
`;

const ColorOptionItem = styled.button`
  width: 100%;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 10px;
  border: none;
  border-radius: 6px;
  font-family: inherit;
  font-size: 0.94rem;
  font-weight: ${({ $selected }) => ($selected ? 700 : 500)};
  text-align: left;
  cursor: pointer;
  color: var(--mainColor);
  background: ${({ $active, $selected }) => ($active || $selected ? 'var(--surfaceElevated)' : 'transparent')};
  transition: background var(--transitionDuration) ease;

  &:hover {
    background: var(--surfaceElevated);
  }
`;

const OptionSwatchDot = styled.span`
  width: 16px;
  height: 16px;
  border-radius: 50%;
  flex-shrink: 0;
  border: 1px solid rgba(128, 128, 128, 0.45);
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.22);
`;

const OptionLabel = styled.span`
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const OptionCheck = styled.span`
  display: inline-flex;
  align-items: center;
  color: var(--secondaryColor);
  flex-shrink: 0;
`;

const SelectField = styled.select`
  width: 100%;
  font-family: inherit;
  font-size: 0.96rem;
  font-weight: 500;
  padding: 12px 14px;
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

const WarningBanner = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  border-radius: var(--borderRadius);
  background: rgba(217, 119, 6, 0.12);
  border: 1px solid rgba(217, 119, 6, 0.45);
  color: var(--mainColor);
  font-size: 0.92rem;
  font-weight: 600;
  line-height: 1.45;

  svg {
    color: #d97706;
    flex-shrink: 0;
  }
`;

const PriceBreakdown = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: min(320px, 100%);
`;

const BreakdownRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 24px;
  font-size: 0.96rem;
  color: var(--mutedColor);

  strong {
    font-weight: 700;
    color: var(--mainColor);
    white-space: nowrap;
  }
`;

const BreakdownTotal = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: 4px;
  padding-top: 10px;
  border-top: 1px solid var(--borderSubtle);
`;

const PriceAmount = styled.div`
  font-size: ${({ $muted }) => ($muted ? '1.35rem' : '2.2rem')};
  font-weight: 800;
  line-height: 1.2;
  opacity: ${({ $loading }) => ($loading ? 0.6 : 1)};
  transition: opacity var(--transitionDuration) ease;
  color: ${({ $muted }) => ($muted ? 'var(--mutedColor)' : 'var(--secondaryColor)')};
`;

const PriceStatus = styled.span`
  font-size: 0.84rem;
  font-weight: 600;
  color: var(--mutedColor);
`;

const PriceError = styled.span`
  font-size: 0.86rem;
  font-weight: 600;
  color: #dc2626;
`;

const DetailsWrap = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;
  margin-top: 6px;
`;

const BreakdownToggle = styled.button`
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 0;
  border: none;
  background: transparent;
  font-family: inherit;
  font-size: 0.86rem;
  font-weight: 700;
  color: var(--secondaryColor);
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
`;

const DetailsList = styled.div`
  width: 100%;
  max-width: 440px;
  box-sizing: border-box;
  padding: 12px 14px;
  border-radius: var(--borderRadius);
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  display: flex;
  flex-direction: column;
  gap: 7px;
`;

const DetailsRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  font-size: 0.86rem;
  color: var(--mutedColor);

  strong {
    font-weight: 700;
    color: var(--mainColor);
    white-space: nowrap;
  }
`;

const ScheduleWrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 6px;
`;

const ReadinessRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--mainColor);

  svg {
    color: var(--secondaryColor);
    flex-shrink: 0;
  }
`;

const DaysHint = styled.span`
  font-size: 0.86rem;
  font-weight: 600;
  color: var(--mutedColor);
`;

const RushButton = styled.button`
  appearance: none;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-family: inherit;
  font-size: 0.82rem;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: var(--borderRadius);
  border: 1px solid rgba(212, 175, 55, 0.55);
  background: var(--surfaceElevated);
  color: var(--secondaryColor);
  cursor: pointer;
  transition:
    background var(--transitionDuration) ease,
    border-color var(--transitionDuration) ease,
    color var(--transitionDuration) ease;

  &:hover,
  &[aria-expanded='true'] {
    background: var(--secondaryGrad);
    border-color: var(--secondaryColor);
    color: #ffffff;
    text-shadow: var(--darkShadow);

    svg {
      color: #ffffff;
    }
  }
`;

const RushNoteBox = styled.div`
  max-width: 560px;
  padding: 12px 14px;
  border-radius: var(--borderRadius);
  background: var(--surfaceElevated);
  border: 1px solid rgba(212, 175, 55, 0.45);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 10px;

  p {
    margin: 0;
    font-size: 0.88rem;
    line-height: 1.45;
    color: var(--mainColor);
  }
`;

const RushContactButton = styled.button`
  appearance: none;
  font-family: inherit;
  font-size: 0.84rem;
  font-weight: 700;
  padding: 0;
  background: transparent;
  border: none;
  color: var(--secondaryColor);
  text-decoration: underline;
  cursor: pointer;

  &:hover {
    opacity: 0.85;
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
    filter var(--transitionDuration) ease,
    opacity var(--transitionDuration) ease;

  &:hover:not(:disabled) {
    filter: brightness(1.06);
    transform: translateY(-1px);
  }

  &:active:not(:disabled) {
    transform: translateY(1px);
  }

  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    box-shadow: none;
  }
`;
