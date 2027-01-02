'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import styled from 'styled-components';
import { PAPER_TYPES } from '@/constants/materials.data';

const PAPER_TYPE_LABELS = {
  smooth: 'Гладкая',
  soft_touch: 'Soft Touch',
  textured: 'Фактурная',
  dense: 'Плотная',
  metallic: 'Металлизированная',
  velvet: 'Бархатная',
  plastic: 'Пластик',
};

const SAFE_HEX_RE = /^#[0-9a-fA-F]{3,8}$/;

function makeColorKey(materialSlug, colorSlug) {
  return `${materialSlug}::${colorSlug}`;
}

function getSafeSwatchColor(hex) {
  return typeof hex === 'string' && SAFE_HEX_RE.test(hex.trim()) ? hex.trim() : '#d1d5db';
}

function formatPriceNumber(value) {
  const num = Number(value);
  return Number.isFinite(num) ? Math.round(num * 100) / 100 : 0;
}

const TabPanel = styled.div`
  display: ${({ $hidden }) => ($hidden ? 'none' : 'block')};
`;

const FallbackNotice = styled.div`
  margin-bottom: 20px;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  border: 1px solid var(--adminFallbackBorder);
  background-color: var(--adminFallbackBg);
  color: var(--adminFallbackText);
`;

const StatusBanner = styled.div`
  margin-bottom: 20px;
  padding: 12px 16px;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  border: 1px solid ${({ $type }) => ($type === 'success' ? 'var(--adminSuccessBorder)' : 'var(--adminFallbackBorder)')};
  background-color: ${({ $type }) => ($type === 'success' ? 'var(--adminSuccessBg)' : 'var(--adminFallbackBg)')};
  color: ${({ $type }) => ($type === 'success' ? 'var(--adminSuccessText)' : 'var(--adminFallbackText)')};
`;

const Toolbar = styled.div`
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-bottom: 24px;
`;

const ToolbarTop = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const SearchWrapper = styled.div`
  position: relative;
  flex: 1 1 280px;
  max-width: 440px;
`;

const SearchInput = styled.input`
  width: 100%;
  padding: 9px 14px;
  border-radius: 8px;
  border: 1px solid var(--adminInputBorder);
  background-color: var(--adminInputBg);
  color: var(--adminText);
  font-size: 14px;

  &::placeholder {
    color: var(--adminMuted);
  }

  &:focus {
    outline: none;
    border-color: var(--adminInputFocusBorder);
    box-shadow: 0 0 0 2px var(--adminInputFocusRing);
  }
`;

const ClearSearchButton = styled.button`
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  border: none;
  background: transparent;
  color: var(--adminMuted);
  font-size: 13px;
  cursor: pointer;
  padding: 4px 6px;

  &:hover {
    color: var(--adminText);
  }
`;

const StatsText = styled.div`
  font-size: 13px;
  color: var(--adminMuted);
`;

const FiltersGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const FilterChip = styled.button`
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;
  background-color: ${({ $active }) => ($active ? 'var(--adminTabActiveBg)' : 'var(--adminTabBg)')};
  color: ${({ $active }) => ($active ? 'var(--adminTabActiveText)' : 'var(--adminTabText)')};
  border: 1px solid ${({ $active }) => ($active ? 'var(--adminTabActiveBg)' : 'var(--adminTabBorder)')};

  &:hover {
    background-color: ${({ $active }) => ($active ? 'var(--adminTabActiveHoverBg)' : 'var(--adminTabHoverBg)')};
  }
`;

const ChipCount = styled.span`
  margin-left: 6px;
  font-size: 11px;
  opacity: 0.75;
`;

const EmptyState = styled.div`
  background-color: var(--adminCardBg);
  border: 1px solid var(--adminBorder);
  border-radius: 12px;
  padding: 32px;
  text-align: center;
  color: var(--adminMuted);
  font-size: 15px;
`;

const CardsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 24px;
  align-items: start;

  @media (min-width: 1024px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const Card = styled.section`
  background-color: var(--adminCardBg);
  border: 1px solid var(--adminBorder);
  border-radius: 12px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
  overflow: hidden;
`;

const CardHeader = styled.div`
  padding: 16px 20px;
  background-color: var(--adminCardHeaderBg);
  border-bottom: 1px solid var(--adminBorder);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const CardTitle = styled.h2`
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--adminText);
`;

const CardSlug = styled.span`
  display: block;
  margin-top: 2px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
  color: var(--adminMuted);
`;

const BadgesRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
`;

const Badge = styled.span`
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 12px;
  font-weight: 500;
  white-space: nowrap;
  background-color: ${({ $variant }) => ($variant === 'flat' ? 'var(--adminFlatBadgeBg)' : 'var(--adminBadgeBg)')};
  color: ${({ $variant }) => ($variant === 'flat' ? 'var(--adminFlatBadgeText)' : 'var(--adminBadgeText)')};
`;

const TableWrapper = styled.div`
  width: 100%;
  overflow-x: auto;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  text-align: left;
`;

const Thead = styled.thead`
  background-color: var(--adminTheadBg);
  color: var(--adminTheadText);
  border-bottom: 1px solid var(--adminBorder);
`;

const Th = styled.th`
  padding: 10px 16px;
  font-weight: 500;
  text-align: ${({ $align }) => $align || 'left'};
  width: ${({ $width }) => $width || 'auto'};
`;

const Tr = styled.tr`
  border-bottom: 1px solid var(--adminRowBorder);

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background-color: var(--adminRowHover);
  }
`;

const Td = styled.td`
  padding: 8px 16px;
  color: var(--adminTdText);
  vertical-align: middle;
`;

const ColorCell = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 160px;
`;

const SwatchDot = styled.span`
  width: 18px;
  height: 18px;
  border-radius: 999px;
  flex-shrink: 0;
  border: 1px solid rgba(128, 128, 128, 0.35);
  background-color: ${({ $hex }) => $hex};
`;

const ColorMeta = styled.div`
  min-width: 0;
`;

const ColorName = styled.div`
  font-weight: 500;
  color: var(--adminText);
  line-height: 1.25;
`;

const ColorSlug = styled.div`
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 11px;
  color: var(--adminMuted);
  margin-top: 2px;
`;

const PriceInputWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
`;

const PriceInput = styled.input`
  width: 112px;
  padding: 6px 10px;
  border-radius: 6px;
  border: 1px solid ${({ $dirty }) => ($dirty ? 'var(--adminInputDirtyBorder)' : 'var(--adminInputBorder)')};
  background-color: ${({ $dirty }) => ($dirty ? 'var(--adminInputDirtyBg)' : 'var(--adminInputBg)')};
  color: ${({ $dirty }) => ($dirty ? 'var(--adminInputDirtyText)' : 'var(--adminText)')};
  font-weight: ${({ $dirty }) => ($dirty ? 600 : 400)};
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 14px;
  text-align: right;
  transition:
    border-color 0.15s ease,
    background-color 0.15s ease;

  &:focus {
    outline: none;
    border-color: var(--adminInputFocusBorder);
    box-shadow: 0 0 0 2px var(--adminInputFocusRing);
  }
`;

const CurrencySymbol = styled.span`
  font-size: 13px;
  color: var(--adminMuted);
  font-weight: 500;
`;

const PriceHint = styled.div`
  margin-top: 3px;
  text-align: right;
  font-size: 11px;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  color: ${({ $dirty }) => ($dirty ? 'var(--adminDirtyAccent)' : 'var(--adminSubText)')};
`;

const FloatingSaveBar = styled.div`
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: var(--adminSaveBarBg);
  backdrop-filter: blur(8px);
  border-top: 1px solid var(--adminBorder);
  box-shadow: 0 -4px 16px rgba(0, 0, 0, 0.18);
  z-index: 50;
`;

const SaveBarInner = styled.div`
  max-width: 1280px;
  margin: 0 auto;
  padding: 14px 24px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
`;

const DirtyCounter = styled.span`
  font-size: 14px;
  font-weight: 600;
  color: var(--adminDirtyAccent);
`;

const ValidationError = styled.span`
  margin-left: 12px;
  font-size: 14px;
  font-weight: 500;
  color: var(--adminErrorText);
`;

const ActionsGroup = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const SecondaryButton = styled.button`
  padding: 8px 16px;
  border-radius: 8px;
  border: 1px solid var(--adminTabBorder);
  background-color: var(--adminSecondaryBtnBg);
  color: var(--adminSecondaryBtnText);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;

  &:hover:not(:disabled) {
    background-color: var(--adminSecondaryBtnHoverBg);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const PrimaryButton = styled.button`
  padding: 8px 20px;
  border-radius: 8px;
  border: none;
  background-color: var(--adminPrimaryBtnBg);
  color: var(--adminPrimaryBtnText);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;

  &:hover:not(:disabled) {
    background-color: var(--adminPrimaryBtnHoverBg);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

export default function MaterialsPricingTab({ initialMaterials = [], materialsSource = 'db', isActive = false, onDirtyCountChange }) {
  const router = useRouter();
  const [savedMaterials, setSavedMaterials] = useState(initialMaterials);
  const [drafts, setDrafts] = useState({});
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedPaperType, setSelectedPaperType] = useState('all');
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState(null);

  const originalPricesMap = useMemo(() => {
    const map = {};
    for (const material of savedMaterials) {
      for (const color of material.colors || []) {
        map[makeColorKey(material.id, color.id)] = formatPriceNumber(color.price);
      }
    }
    return map;
  }, [savedMaterials]);

  const countsByPaperType = useMemo(() => {
    const counts = { all: savedMaterials.length };
    for (const type of PAPER_TYPES) {
      counts[type.id] = 0;
    }
    for (const material of savedMaterials) {
      if (counts[material.paperType] !== undefined) {
        counts[material.paperType] += 1;
      } else {
        counts[material.paperType] = 1;
      }
    }
    return counts;
  }, [savedMaterials]);

  const totalColorsCount = useMemo(
    () => savedMaterials.reduce((sum, material) => sum + (Array.isArray(material.colors) ? material.colors.length : 0), 0),
    [savedMaterials],
  );

  const filteredMaterials = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return savedMaterials.reduce((acc, material) => {
      if (selectedPaperType !== 'all' && material.paperType !== selectedPaperType) {
        return acc;
      }

      const colors = Array.isArray(material.colors) ? material.colors : [];

      if (!query) {
        acc.push({ ...material, colors });
        return acc;
      }

      const materialMatches = (material.name || '').toLowerCase().includes(query) || (material.id || '').toLowerCase().includes(query);

      if (materialMatches) {
        acc.push({ ...material, colors });
        return acc;
      }

      const matchingColors = colors.filter(
        (color) => (color.name || '').toLowerCase().includes(query) || (color.id || '').toLowerCase().includes(query),
      );

      if (matchingColors.length > 0) {
        acc.push({ ...material, colors: matchingColors });
      }

      return acc;
    }, []);
  }, [savedMaterials, searchQuery, selectedPaperType]);

  const visibleColorsCount = useMemo(() => filteredMaterials.reduce((sum, material) => sum + material.colors.length, 0), [filteredMaterials]);

  const pendingUpdates = useMemo(() => {
    const list = [];

    for (const [cellKey, rawDraftValue] of Object.entries(drafts)) {
      const [materialSlug, colorSlug] = cellKey.split('::');
      const originalPrice = originalPricesMap[cellKey];
      if (originalPrice === undefined) continue;

      const parsedDraft = Number(rawDraftValue);
      const isValid = rawDraftValue !== '' && Number.isFinite(parsedDraft) && parsedDraft >= 0;

      if (!isValid) {
        list.push({ cellKey, materialSlug, colorSlug, price: null, isValid: false });
      } else {
        const rounded = Math.round(parsedDraft * 100) / 100;
        if (rounded !== originalPrice) {
          list.push({ cellKey, materialSlug, colorSlug, price: rounded, isValid: true });
        }
      }
    }

    return list;
  }, [drafts, originalPricesMap]);

  useEffect(() => {
    if (typeof onDirtyCountChange === 'function') {
      onDirtyCountChange(pendingUpdates.length);
    }
  }, [pendingUpdates.length, onDirtyCountChange]);

  const hasInvalidValues = pendingUpdates.some((item) => !item.isValid);

  function handlePriceChange(materialSlug, colorSlug, rawValue) {
    const cellKey = makeColorKey(materialSlug, colorSlug);
    const originalPrice = originalPricesMap[cellKey];
    setStatusMessage(null);

    if (rawValue !== '' && Math.round(Number(rawValue) * 100) / 100 === originalPrice) {
      setDrafts((prev) => {
        const copy = { ...prev };
        delete copy[cellKey];
        return copy;
      });
      return;
    }

    setDrafts((prev) => ({
      ...prev,
      [cellKey]: rawValue,
    }));
  }

  function handleReset() {
    setDrafts({});
    setStatusMessage(null);
  }

  async function handleSave() {
    if (pendingUpdates.length === 0 || hasInvalidValues) return;

    setIsSaving(true);
    setStatusMessage(null);

    try {
      const response = await fetch('/api/materials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          updates: pendingUpdates.map(({ materialSlug, colorSlug, price }) => ({
            materialSlug,
            colorSlug,
            price,
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Ошибка при сохранении цен на бумагу');
      }

      const updatesMap = new Map(pendingUpdates.map((item) => [item.cellKey, item.price]));
      const nextMaterials = savedMaterials.map((material) => ({
        ...material,
        colors: (material.colors || []).map((color) => {
          const key = makeColorKey(material.id, color.id);
          return updatesMap.has(key) ? { ...color, price: updatesMap.get(key) } : color;
        }),
      }));

      setSavedMaterials(nextMaterials);
      setDrafts({});
      setStatusMessage({
        type: 'success',
        text:
          data.source === 'fallback'
            ? `Обновлено цен в памяти сервера (в ₴): ${data.updatedCount}`
            : `Сохранено изменений цен на бумагу в БД (в ₴): ${data.updatedCount}`,
      });
      router.refresh();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err.message || 'Не удалось сохранить цены на бумагу',
      });
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <TabPanel $hidden={!isActive}>
      {materialsSource === 'fallback' && (
        <FallbackNotice>
          База данных PostgreSQL не подключена — показаны локальные данные. Изменения сохраняются в памяти сервера до перезапуска.
        </FallbackNotice>
      )}

      {statusMessage && <StatusBanner $type={statusMessage.type}>{statusMessage.text}</StatusBanner>}

      <Toolbar>
        <ToolbarTop>
          <SearchWrapper>
            <SearchInput
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск по коллекции или цвету..."
              aria-label="Поиск по коллекции или цвету"
            />
            {searchQuery && (
              <ClearSearchButton type="button" onClick={() => setSearchQuery('')} aria-label="Очистить поиск">
                ✕
              </ClearSearchButton>
            )}
          </SearchWrapper>

          <StatsText>
            Показано: {filteredMaterials.length} из {savedMaterials.length} коллекций · {visibleColorsCount} из {totalColorsCount} цветов
          </StatsText>
        </ToolbarTop>

        <FiltersGroup>
          <FilterChip type="button" $active={selectedPaperType === 'all'} onClick={() => setSelectedPaperType('all')}>
            Все виды
            <ChipCount>{countsByPaperType.all}</ChipCount>
          </FilterChip>

          {PAPER_TYPES.map((type) => (
            <FilterChip key={type.id} type="button" $active={selectedPaperType === type.id} onClick={() => setSelectedPaperType(type.id)}>
              {PAPER_TYPE_LABELS[type.id] || type.id}
              <ChipCount>{countsByPaperType[type.id] || 0}</ChipCount>
            </FilterChip>
          ))}
        </FiltersGroup>
      </Toolbar>

      {filteredMaterials.length === 0 ? (
        <EmptyState>По заданным фильтрам бумага не найдена.</EmptyState>
      ) : (
        <CardsGrid>
          {filteredMaterials.map((material) => (
            <Card key={material.id}>
              <CardHeader>
                <div>
                  <CardTitle>{material.name}</CardTitle>
                  <CardSlug>{material.id}</CardSlug>
                </div>

                <BadgesRow>
                  <Badge $variant="flat">{PAPER_TYPE_LABELS[material.paperType] || material.paperType}</Badge>
                  <Badge>{material.colors.length} цв.</Badge>
                </BadgesRow>
              </CardHeader>

              <TableWrapper>
                <Table>
                  <Thead>
                    <tr>
                      <Th>Цвет</Th>
                      <Th $width="165px" $align="right">
                        Цена за 100 шт. (₴)
                      </Th>
                    </tr>
                  </Thead>
                  <tbody>
                    {material.colors.map((color) => {
                      const cellKey = makeColorKey(material.id, color.id);
                      const originalPrice = originalPricesMap[cellKey] ?? 0;
                      const hasDraft = Object.prototype.hasOwnProperty.call(drafts, cellKey);
                      const displayValue = hasDraft ? drafts[cellKey] : String(originalPrice);
                      const parsedNum = Number(displayValue);
                      const isValidNum = displayValue !== '' && Number.isFinite(parsedNum) && parsedNum >= 0;
                      const dirty = hasDraft && (!isValidNum || Math.round(parsedNum * 100) / 100 !== originalPrice);

                      return (
                        <Tr key={color.id}>
                          <Td>
                            <ColorCell>
                              <SwatchDot $hex={getSafeSwatchColor(color.hex)} />
                              <ColorMeta>
                                <ColorName>{color.name}</ColorName>
                                <ColorSlug>{color.id}</ColorSlug>
                              </ColorMeta>
                            </ColorCell>
                          </Td>
                          <Td>
                            <PriceInputWrapper>
                              <PriceInput
                                type="number"
                                step="0.01"
                                min="0"
                                $dirty={dirty}
                                value={displayValue}
                                onChange={(e) => handlePriceChange(material.id, color.id, e.target.value)}
                              />
                              <CurrencySymbol>₴</CurrencySymbol>
                            </PriceInputWrapper>
                            {dirty && <PriceHint $dirty>{`было ${originalPrice} ₴`}</PriceHint>}
                          </Td>
                        </Tr>
                      );
                    })}
                  </tbody>
                </Table>
              </TableWrapper>
            </Card>
          ))}
        </CardsGrid>
      )}

      {isActive && pendingUpdates.length > 0 && (
        <FloatingSaveBar>
          <SaveBarInner>
            <div>
              <DirtyCounter>Изменено цен: {pendingUpdates.length}</DirtyCounter>
              {hasInvalidValues && <ValidationError>Проверьте корректность введённых чисел</ValidationError>}
            </div>

            <ActionsGroup>
              <SecondaryButton type="button" onClick={handleReset} disabled={isSaving}>
                Отменить
              </SecondaryButton>
              <PrimaryButton type="button" onClick={handleSave} disabled={isSaving || hasInvalidValues}>
                {isSaving ? 'Сохранение...' : 'Сохранить в ₴'}
              </PrimaryButton>
            </ActionsGroup>
          </SaveBarInner>
        </FloatingSaveBar>
      )}
    </TabPanel>
  );
}
