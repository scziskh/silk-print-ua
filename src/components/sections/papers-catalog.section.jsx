'use client';

import { useEffect, useMemo, useState } from 'react';
import styled from 'styled-components';
import { useTranslations } from 'next-intl';
import { AlertTriangle, ArrowRight, ChevronLeft, ChevronRight, Info, Search, X } from 'lucide-react';
import Container from '@/layouts/container';
import { Link } from '@/i18n/routing';
import FeedbackSection from './feedback.section';
import { PAPER_PRICE_MULTIPLIER, PAPER_TYPES, PAPER_TYPE_IMAGES } from '@/constants/materials.data';

const isColorLight = (hex) => {
  if (!hex || typeof hex !== 'string') return false;
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 175;
};

const applyPaperMarkup = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Math.ceil(num * PAPER_PRICE_MULTIPLIER);
};

const formatDisplayPrice = (value) => {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= 0) return null;
  return Number.isInteger(num) ? String(num) : num.toFixed(2).replace('.', ',');
};

const formatPrice = (value) => formatDisplayPrice(applyPaperMarkup(value));

const getPriceSummary = (colors, t) => {
  const prices = colors.map((c) => applyPaperMarkup(c.price)).filter((p) => p !== null);
  if (prices.length === 0) return t('priceOnRequest');
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  if (min === max) return t('pricePerUnit', { price: formatDisplayPrice(min) });
  return t('priceRange', { min: formatDisplayPrice(min), max: formatDisplayPrice(max) });
};

const getColorsCountLabel = (count, t) => {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return t('colorsCountOne', { count });
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return t('colorsCountFew', { count });
  return t('colorsCount', { count });
};

const SwatchMedia = ({ paperType, material, color, large = false }) => {
  const explicitImage = color?.image || material?.image || null;
  const textureImage = PAPER_TYPE_IMAGES[paperType] || null;
  const hex = color?.hex || '#2a2d34';
  const isTransparentPlastic = paperType === 'plastic' && color?.id === 'transparent';
  const light = isColorLight(hex);

  return (
    <MediaFrame $color={hex} $hasImage={Boolean(explicitImage)} $large={large}>
      {explicitImage ? (
        <SwatchImg src={explicitImage} alt={`${material?.name || ''} ${color?.name || ''}`} loading={large ? 'eager' : 'lazy'} />
      ) : textureImage ? (
        <>
          <TextureTint style={{ backgroundColor: hex }} />
          <TextureOverlay src={textureImage} alt="" aria-hidden="true" $isLight={light} $paperType={paperType} />
          {paperType === 'metallic' && <MetallicSheen aria-hidden="true" />}
        </>
      ) : (
        <PlasticSurface $color={hex} $isTransparent={isTransparentPlastic} aria-hidden="true" />
      )}
    </MediaFrame>
  );
};

const PapersCatalog = ({ initialMaterials = [] }) => {
  const t = useTranslations('PapersPage');
  const tPaperTypes = useTranslations('Calculator.paperTypes');
  const [materials, setMaterials] = useState(initialMaterials);
  const [activeType, setActiveType] = useState('all');
  const [query, setQuery] = useState('');
  const [prefilledMessage, setPrefilledMessage] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch('/api/materials/');
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && Array.isArray(data.materials) && data.materials.length > 0) {
          setMaterials(data.materials);
        }
      } catch {
        // Keep initial SSR materials on transient network errors
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  const typeCounts = useMemo(() => {
    const counts = { all: materials.length };
    for (const type of PAPER_TYPES) {
      counts[type.id] = materials.filter((m) => m.paperType === type.id).length;
    }
    return counts;
  }, [materials]);

  const totalColors = useMemo(() => materials.reduce((sum, m) => sum + (m.colors?.length || 0), 0), [materials]);

  const filteredMaterials = useMemo(() => {
    const q = query.trim().toLowerCase();
    return materials
      .filter((m) => activeType === 'all' || m.paperType === activeType)
      .map((m) => {
        if (!q) return m;
        const matMatch = m.name.toLowerCase().includes(q) || m.id.toLowerCase().includes(q) || tPaperTypes(m.paperType).toLowerCase().includes(q);
        if (matMatch) return m;
        const colors = (m.colors || []).filter((c) => c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q));
        return colors.length > 0 ? { ...m, colors } : null;
      })
      .filter(Boolean);
  }, [materials, activeType, query, tPaperTypes]);

  const activeSelection = useMemo(() => {
    if (!selected) return null;
    const material = materials.find((m) => m.id === selected.materialId);
    if (!material) return null;
    const colorIndex = (material.colors || []).findIndex((c) => c.id === selected.colorId);
    if (colorIndex === -1) return null;
    return {
      material,
      color: material.colors[colorIndex],
      colorIndex,
      totalInMaterial: material.colors.length,
    };
  }, [selected, materials]);

  useEffect(() => {
    if (!activeSelection) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape') {
        setSelected(null);
      } else if (event.key === 'ArrowRight' && activeSelection.totalInMaterial > 1) {
        const nextIdx = (activeSelection.colorIndex + 1) % activeSelection.totalInMaterial;
        setSelected({ materialId: activeSelection.material.id, colorId: activeSelection.material.colors[nextIdx].id });
      } else if (event.key === 'ArrowLeft' && activeSelection.totalInMaterial > 1) {
        const prevIdx = (activeSelection.colorIndex - 1 + activeSelection.totalInMaterial) % activeSelection.totalInMaterial;
        setSelected({ materialId: activeSelection.material.id, colorId: activeSelection.material.colors[prevIdx].id });
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [activeSelection]);

  const handleResetFilters = () => {
    setActiveType('all');
    setQuery('');
  };

  const handleAskManager = (material, color) => {
    setPrefilledMessage(t('orderTemplate', { material: material.name, color: color.name }));
    setSelected(null);
    const target = document.getElementById('paper-order-form');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleModalStep = (delta) => {
    if (!activeSelection || activeSelection.totalInMaterial < 2) return;
    const nextIdx = (activeSelection.colorIndex + delta + activeSelection.totalInMaterial) % activeSelection.totalInMaterial;
    setSelected({ materialId: activeSelection.material.id, colorId: activeSelection.material.colors[nextIdx].id });
  };

  const getCalcHref = (material, color) => {
    const params = new URLSearchParams({
      paperType: material.paperType,
      material: material.id,
      color: color.id,
    });
    return `/products/designer-business-cards?${params.toString()}#calculator`;
  };

  return (
    <>
      <CatalogSection>
        <Container>
          <IntroBlock>
            <p>{t('intro')}</p>
            <SupplierNote>
              <Info size={16} aria-hidden="true" />
              <span>
                {t('supplierNotePrefix')}
                <a href="https://avgust.ua" target="_blank" rel="noopener noreferrer">
                  {t('supplierNoteLink')}
                </a>
                {t('supplierNoteSuffix')}
              </span>
            </SupplierNote>
            <StatsLine>{t('stats', { collections: materials.length, colors: totalColors })}</StatsLine>
          </IntroBlock>

          <ControlsWrap>
            <FilterBar role="tablist" aria-label={t('filtersLabel')}>
              <FilterButton
                type="button"
                role="tab"
                aria-selected={activeType === 'all'}
                $active={activeType === 'all'}
                onClick={() => setActiveType('all')}
              >
                {t('allFilter')}
                <FilterCount $active={activeType === 'all'}>{typeCounts.all}</FilterCount>
              </FilterButton>
              {PAPER_TYPES.map((type) => {
                const isActive = activeType === type.id;
                const count = typeCounts[type.id] || 0;
                if (count === 0) return null;
                return (
                  <FilterButton
                    key={type.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    $active={isActive}
                    onClick={() => setActiveType(type.id)}
                  >
                    {tPaperTypes(type.id)}
                    <FilterCount $active={isActive}>{count}</FilterCount>
                  </FilterButton>
                );
              })}
            </FilterBar>

            <SearchBox>
              <Search size={18} aria-hidden="true" />
              <SearchInput
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('searchPlaceholder')}
                aria-label={t('searchLabel')}
              />
              {query && (
                <ClearSearchBtn type="button" onClick={() => setQuery('')} aria-label={t('clearFilters')}>
                  <X size={16} aria-hidden="true" />
                </ClearSearchBtn>
              )}
            </SearchBox>
          </ControlsWrap>

          {filteredMaterials.length === 0 ? (
            <EmptyState>
              <h2>{t('emptyTitle')}</h2>
              <p>{t('emptyDescription')}</p>
              <ResetBtn type="button" onClick={handleResetFilters}>
                {t('clearFilters')}
              </ResetBtn>
            </EmptyState>
          ) : (
            <CollectionsList>
              {filteredMaterials.map((material) => {
                const colors = material.colors || [];
                const supportsCards = Array.isArray(material.suitableFor) && material.suitableFor.includes('business-cards');
                return (
                  <CollectionBlock key={material.id} id={material.id}>
                    <CollectionHeader>
                      <CollectionTitleGroup>
                        <TypeEyebrow>{tPaperTypes(material.paperType)}</TypeEyebrow>
                        <h2>{material.name}</h2>
                      </CollectionTitleGroup>
                      <CollectionMeta>
                        <span>{getColorsCountLabel(colors.length, t)}</span>
                        <MetaDot aria-hidden="true">·</MetaDot>
                        <strong>{getPriceSummary(colors, t)}</strong>
                      </CollectionMeta>
                    </CollectionHeader>

                    <SwatchesGrid>
                      {colors.map((color) => {
                        const formattedPrice = formatPrice(color.price);
                        const isPlikeBlue = material.id === 'plike-330' && color.id === 'blue';
                        return (
                          <SwatchCard key={`${material.id}-${color.id}`}>
                            <SwatchButton
                              type="button"
                              onClick={() => setSelected({ materialId: material.id, colorId: color.id })}
                              aria-label={t('openPreview', { material: material.name, color: color.name })}
                            >
                              <SwatchMedia paperType={material.paperType} material={material} color={color} />
                              <SwatchInfo>
                                <ColorNameRow>
                                  <ColorDot style={{ backgroundColor: color.hex }} aria-hidden="true" />
                                  <ColorName>{color.name}</ColorName>
                                </ColorNameRow>
                                <PriceRow>
                                  <SwatchPrice>{formattedPrice ? t('pricePerUnit', { price: formattedPrice }) : t('priceOnRequest')}</SwatchPrice>
                                  {isPlikeBlue && (
                                    <WarningIconWrap title={t('whiteInkWarning')}>
                                      <AlertTriangle size={14} aria-hidden="true" />
                                    </WarningIconWrap>
                                  )}
                                </PriceRow>
                              </SwatchInfo>
                            </SwatchButton>
                            {supportsCards && (
                              <CalcMiniLink href={getCalcHref(material, color)}>
                                <span>{t('calculateLink')}</span>
                                <ArrowRight size={14} aria-hidden="true" />
                              </CalcMiniLink>
                            )}
                          </SwatchCard>
                        );
                      })}
                    </SwatchesGrid>
                  </CollectionBlock>
                );
              })}
            </CollectionsList>
          )}
        </Container>
      </CatalogSection>

      {activeSelection && (
        <ModalBackdrop role="dialog" aria-modal="true" aria-labelledby="paper-modal-title" onClick={() => setSelected(null)}>
          <ModalPanel onClick={(e) => e.stopPropagation()}>
            <ModalClose type="button" onClick={() => setSelected(null)} aria-label={t('modal.close')}>
              <X size={20} aria-hidden="true" />
            </ModalClose>

            <ModalGrid>
              <ModalMediaCol>
                <SwatchMedia paperType={activeSelection.material.paperType} material={activeSelection.material} color={activeSelection.color} large />
                {activeSelection.totalInMaterial > 1 && (
                  <ModalNav>
                    <NavBtn type="button" onClick={() => handleModalStep(-1)} aria-label={t('modal.prev')}>
                      <ChevronLeft size={18} aria-hidden="true" />
                    </NavBtn>
                    <span>
                      {activeSelection.colorIndex + 1} / {activeSelection.totalInMaterial}
                    </span>
                    <NavBtn type="button" onClick={() => handleModalStep(1)} aria-label={t('modal.next')}>
                      <ChevronRight size={18} aria-hidden="true" />
                    </NavBtn>
                  </ModalNav>
                )}
              </ModalMediaCol>

              <ModalContent>
                <TypeEyebrow>{tPaperTypes(activeSelection.material.paperType)}</TypeEyebrow>
                <h3 id="paper-modal-title">{activeSelection.material.name}</h3>
                <ModalColorTitle>
                  <ColorDotLarge style={{ backgroundColor: activeSelection.color.hex }} aria-hidden="true" />
                  <span>{activeSelection.color.name}</span>
                </ModalColorTitle>

                <ModalSpecs>
                  <div>
                    <span>{t('modal.collection')}</span>
                    <strong>{activeSelection.material.name}</strong>
                  </div>
                  <div>
                    <span>{t('modal.paperType')}</span>
                    <strong>{tPaperTypes(activeSelection.material.paperType)}</strong>
                  </div>
                  <div>
                    <span>{t('modal.price')}</span>
                    <strong>
                      {formatPrice(activeSelection.color.price)
                        ? t('pricePerUnit', { price: formatPrice(activeSelection.color.price) })
                        : t('priceOnRequest')}
                    </strong>
                  </div>
                  {Array.isArray(activeSelection.material.suitableFor) && activeSelection.material.suitableFor.includes('business-cards') && (
                    <div>
                      <span>{t('modal.suitableFor')}</span>
                      <strong>{t('modal.businessCards')}</strong>
                    </div>
                  )}
                </ModalSpecs>

                {activeSelection.material.id === 'plike-330' && activeSelection.color.id === 'blue' && (
                  <ModalWarning role="alert">
                    <AlertTriangle size={18} aria-hidden="true" />
                    <span>{t('whiteInkWarning')}</span>
                  </ModalWarning>
                )}

                <ModalActions>
                  {Array.isArray(activeSelection.material.suitableFor) && activeSelection.material.suitableFor.includes('business-cards') && (
                    <PrimaryLink href={getCalcHref(activeSelection.material, activeSelection.color)}>{t('modal.calculateCta')}</PrimaryLink>
                  )}
                  <SecondaryBtn type="button" onClick={() => handleAskManager(activeSelection.material, activeSelection.color)}>
                    {t('modal.askManagerCta')}
                  </SecondaryBtn>
                </ModalActions>
              </ModalContent>
            </ModalGrid>
          </ModalPanel>
        </ModalBackdrop>
      )}

      <FeedbackWrapper>
        <FeedbackSection id="paper-order-form" prefilledMessage={prefilledMessage} />
      </FeedbackWrapper>
    </>
  );
};

export default PapersCatalog;

const CatalogSection = styled.section`
  padding: 44px 0 68px;
  color: var(--mainColor);
`;

const IntroBlock = styled.div`
  max-width: 780px;
  margin: 0 auto 28px;
  text-align: center;

  p {
    margin: 0 0 10px;
    font-size: 1.03rem;
    line-height: 1.6;
    color: var(--mutedColor);
  }
`;

const SupplierNote = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  max-width: 720px;
  margin: 14px auto 12px;
  padding: 10px 16px;
  border-radius: var(--borderRadius);
  border: 1px solid var(--borderSubtle);
  background: var(--surfaceBg);
  font-size: 0.92rem;
  line-height: 1.45;
  color: var(--mainColor);

  svg {
    flex-shrink: 0;
    color: var(--secondaryColor);
  }

  a {
    color: var(--secondaryColor);
    font-weight: 700;
    text-decoration: underline;
    text-underline-offset: 2px;
  }

  a:hover {
    opacity: 0.85;
  }

  @media screen and (max-width: 640px) {
    align-items: flex-start;
    text-align: left;

    svg {
      margin-top: 2px;
    }
  }
`;

const StatsLine = styled.div`
  font-size: 0.92rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--secondaryColor);
`;

const ControlsWrap = styled.div`
  display: flex;
  flex-direction: column;
  gap: 18px;
  margin-bottom: 40px;
`;

const FilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
`;

const FilterButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  appearance: none;
  font-family: inherit;
  font-size: 0.92rem;
  font-weight: 600;
  padding: 9px 16px;
  border-radius: var(--borderRadius);
  cursor: pointer;
  border: 1px solid ${({ $active }) => ($active ? 'var(--secondaryColor)' : 'var(--borderSubtle)')};
  background: ${({ $active }) => ($active ? 'var(--secondaryGrad)' : 'var(--surfaceBg)')};
  color: ${({ $active }) => ($active ? '#ffffff' : 'var(--mainColor)')};
  text-shadow: ${({ $active }) => ($active ? 'var(--darkShadow)' : 'none')};
  transition:
    border-color var(--transitionDuration) ease,
    background var(--transitionDuration) ease,
    color var(--transitionDuration) ease;

  &:hover {
    border-color: var(--secondaryColor);
  }

  &:focus-visible {
    outline: 2px solid var(--secondaryColor);
    outline-offset: 2px;
  }
`;

const FilterCount = styled.span`
  font-size: 0.78rem;
  font-weight: 700;
  opacity: ${({ $active }) => ($active ? 0.9 : 0.65)};
`;

const SearchBox = styled.div`
  position: relative;
  max-width: 480px;
  width: 100%;
  margin: 0 auto;
  display: flex;
  align-items: center;
  color: var(--mutedColor);

  svg:first-child {
    position: absolute;
    left: 14px;
    pointer-events: none;
  }
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 12px 42px 12px 42px;
  font-family: inherit;
  font-size: 0.96rem;
  color: var(--mainColor);
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--borderRadius);
  transition: border-color var(--transitionDuration) ease;

  &::placeholder {
    color: var(--mutedColor);
    opacity: 0.8;
  }

  &:focus {
    outline: none;
    border-color: var(--secondaryColor);
  }
`;

const ClearSearchBtn = styled.button`
  position: absolute;
  right: 10px;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--mutedColor);
  cursor: pointer;

  &:hover {
    color: var(--mainColor);
    background: var(--surfaceElevated);
  }
`;

const CollectionsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 44px;
`;

const CollectionBlock = styled.section`
  scroll-margin-top: 100px;
`;

const CollectionHeader = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding-bottom: 14px;
  margin-bottom: 20px;
  border-bottom: 1px solid var(--borderSubtle);
`;

const CollectionTitleGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;

  h2 {
    margin: 0;
    font-size: clamp(1.25rem, 2.2vw, 1.55rem);
    line-height: 1.25;
    color: var(--mainColor);
  }
`;

const TypeEyebrow = styled.span`
  font-size: 0.76rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--secondaryColor);
`;

const CollectionMeta = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.92rem;
  color: var(--mutedColor);

  strong {
    color: var(--mainColor);
    font-weight: 700;
  }
`;

const MetaDot = styled.span`
  opacity: 0.5;
`;

const SwatchesGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));
  gap: 18px;

  @media screen and (max-width: 520px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
`;

const SwatchCard = styled.article`
  display: flex;
  flex-direction: column;
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--borderRadius);
  overflow: hidden;
  transition:
    border-color var(--transitionDuration) ease,
    transform var(--transitionDuration) ease;

  &:hover {
    border-color: var(--secondaryColor);
    transform: translateY(-2px);
  }
`;

const SwatchButton = styled.button`
  display: flex;
  flex-direction: column;
  width: 100%;
  padding: 0;
  border: none;
  background: transparent;
  text-align: left;
  cursor: pointer;
  color: inherit;
  font-family: inherit;
  flex: 1;

  &:focus-visible {
    outline: 2px solid var(--secondaryColor);
    outline-offset: -2px;
  }
`;

const MediaFrame = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: ${({ $hasImage, $color }) => ($hasImage ? '#ffffff' : $color)};
  border-bottom: 1px solid var(--borderSubtle);
`;

const SwatchImg = styled.img`
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: center;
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
  background: linear-gradient(125deg, rgba(255, 255, 255, 0) 20%, rgba(255, 255, 255, 0.34) 48%, rgba(255, 255, 255, 0) 76%);
  pointer-events: none;
`;

const PlasticSurface = styled.div`
  position: absolute;
  inset: 0;
  background: ${({ $color, $isTransparent }) =>
    $isTransparent
      ? 'linear-gradient(135deg, rgba(255,255,255,0.82) 0%, rgba(210,220,232,0.58) 50%, rgba(255,255,255,0.9) 100%)'
      : `linear-gradient(135deg, ${$color} 0%, ${$color} 100%)`};
`;

const SwatchInfo = styled.div`
  padding: 12px 12px 10px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
  flex: 1;
`;

const ColorNameRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ColorDot = styled.span`
  width: 12px;
  height: 12px;
  border-radius: 50%;
  flex-shrink: 0;
  border: 1px solid rgba(128, 128, 128, 0.35);
`;

const ColorDotLarge = styled(ColorDot)`
  width: 18px;
  height: 18px;
`;

const ColorName = styled.span`
  font-size: 0.9rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--mainColor);
`;

const PriceRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-top: auto;
`;

const SwatchPrice = styled.span`
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--mutedColor);
`;

const WarningIconWrap = styled.span`
  display: inline-flex;
  align-items: center;
  color: #d97706;
`;

const CalcMiniLink = styled(Link)`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--mutedColor);
  text-decoration: none;
  border-top: 1px solid var(--borderSubtle);
  transition:
    color var(--transitionDuration) ease,
    background var(--transitionDuration) ease;

  &:hover {
    color: var(--secondaryColor);
    background: var(--surfaceElevated);
  }
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 56px 24px;
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--radius);

  h2 {
    margin: 0 0 8px;
    font-size: 1.35rem;
    color: var(--mainColor);
  }

  p {
    margin: 0 0 20px;
    color: var(--mutedColor);
  }
`;

const ResetBtn = styled.button`
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  padding: 10px 22px;
  border-radius: var(--borderRadius);
  border: 1px solid var(--secondaryColor);
  background: var(--secondaryGrad);
  color: #ffffff;
  cursor: pointer;
`;

const ModalBackdrop = styled.div`
  position: fixed;
  inset: 0;
  z-index: 1200;
  background: rgba(10, 12, 16, 0.72);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
`;

const ModalPanel = styled.div`
  position: relative;
  width: 100%;
  max-width: 820px;
  max-height: 90vh;
  overflow-y: auto;
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--radius);
  box-shadow: var(--darkShadow);
  padding: 28px;

  @media screen and (max-width: 680px) {
    padding: 20px;
  }
`;

const ModalClose = styled.button`
  position: absolute;
  top: 14px;
  right: 14px;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--borderSubtle);
  background: var(--surfaceElevated);
  color: var(--mainColor);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  z-index: 2;

  &:hover {
    border-color: var(--secondaryColor);
  }
`;

const ModalGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 28px;
  align-items: start;

  @media screen and (max-width: 680px) {
    grid-template-columns: 1fr;
    gap: 20px;
  }
`;

const ModalMediaCol = styled.div`
  display: flex;
  flex-direction: column;
  gap: 12px;

  ${MediaFrame} {
    border: 1px solid var(--borderSubtle);
    border-radius: var(--borderRadius);
  }
`;

const ModalNav = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--mutedColor);
`;

const NavBtn = styled.button`
  width: 34px;
  height: 34px;
  border-radius: var(--borderRadius);
  border: 1px solid var(--borderSubtle);
  background: var(--surfaceElevated);
  color: var(--mainColor);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    border-color: var(--secondaryColor);
  }
`;

const ModalContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-right: 28px;

  h3 {
    margin: 0;
    font-size: 1.5rem;
    line-height: 1.2;
    color: var(--mainColor);
  }

  @media screen and (max-width: 680px) {
    padding-right: 0;
  }
`;

const ModalColorTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 1.08rem;
  font-weight: 600;
  color: var(--mainColor);
`;

const ModalSpecs = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 14px 0;
  border-top: 1px solid var(--borderSubtle);
  border-bottom: 1px solid var(--borderSubtle);

  div {
    display: flex;
    justify-content: space-between;
    gap: 12px;
    font-size: 0.92rem;
  }

  span {
    color: var(--mutedColor);
  }

  strong {
    color: var(--mainColor);
    text-align: right;
  }
`;

const ModalWarning = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 14px;
  border-radius: var(--borderRadius);
  border: 1px solid rgba(217, 119, 6, 0.45);
  background: rgba(217, 119, 6, 0.1);
  color: var(--mainColor);
  font-size: 0.88rem;
  line-height: 1.45;

  svg {
    flex-shrink: 0;
    color: #d97706;
    margin-top: 2px;
  }
`;

const ModalActions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 4px;
`;

const PrimaryLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 20px;
  font-size: 0.95rem;
  font-weight: 700;
  text-decoration: none;
  border-radius: var(--borderRadius);
  background: var(--secondaryGrad);
  color: #ffffff;
  text-shadow: var(--darkShadow);
  transition: opacity var(--transitionDuration) ease;

  &:hover {
    opacity: 0.92;
  }
`;

const SecondaryBtn = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 11px 20px;
  font-family: inherit;
  font-size: 0.94rem;
  font-weight: 600;
  border-radius: var(--borderRadius);
  border: 1px solid var(--borderSubtle);
  background: var(--surfaceElevated);
  color: var(--mainColor);
  cursor: pointer;

  &:hover {
    border-color: var(--secondaryColor);
  }
`;

const FeedbackWrapper = styled.div`
  background: var(--contrastGrad);
  border-top: 1px solid var(--borderSubtle);
  padding-top: 24px;
  padding-bottom: 12px;
`;
