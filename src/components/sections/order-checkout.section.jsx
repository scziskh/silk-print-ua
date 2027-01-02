'use client';

import { useState, useEffect, useRef, useMemo, useSyncExternalStore } from 'react';
import styled from 'styled-components';
import { useLocale, useTranslations } from 'next-intl';
import { AlertCircle, ArrowLeft, CalendarClock, CheckCircle2, FileText, MapPin, Paperclip, Search, Send, Truck, Upload, X, Zap } from 'lucide-react';
import Container from '@/layouts/container';
import { Link } from '@/i18n/routing';
import { ALLOWED_UPLOAD_EXTENSIONS, MAX_UPLOAD_SIZE_BYTES, ORDER_DRAFT_STORAGE_KEY } from '@/constants/order-draft';

const DELIVERY_TYPES = ['novaposhta_warehouse', 'novaposhta_courier', 'pickup'];

const subscribeStorage = (callback) => {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback);
  return () => window.removeEventListener('storage', callback);
};

const getDraftSnapshot = () => {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(ORDER_DRAFT_STORAGE_KEY) || '';
  } catch {
    return '';
  }
};

const getServerDraftSnapshot = () => '';

const formatFileSize = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const OrderCheckoutSection = () => {
  const t = useTranslations('OrderPage');
  const locale = useLocale();
  const isRu = locale === 'ru';

  const rawDraft = useSyncExternalStore(subscribeStorage, getDraftSnapshot, getServerDraftSnapshot);

  const orderDraft = useMemo(() => {
    if (!rawDraft) return null;
    try {
      const parsed = JSON.parse(rawDraft);
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  }, [rawDraft]);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [deliveryType, setDeliveryType] = useState('novaposhta_warehouse');

  const [cityQuery, setCityQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState(null);
  const [cityOptions, setCityOptions] = useState([]);
  const [isCitiesLoading, setIsCitiesLoading] = useState(false);
  const [cityDropdownOpen, setCityDropdownOpen] = useState(false);
  const [npUnavailable, setNpUnavailable] = useState(false);

  const [warehouseQuery, setWarehouseQuery] = useState('');
  const [selectedWarehouse, setSelectedWarehouse] = useState(null);
  const [warehouseOptions, setWarehouseOptions] = useState([]);
  const [isWarehousesLoading, setIsWarehousesLoading] = useState(false);
  const [warehouseDropdownOpen, setWarehouseDropdownOpen] = useState(false);

  const [streetAddress, setStreetAddress] = useState('');
  const [comment, setComment] = useState('');

  const [attachedFile, setAttachedFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);

  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedOrder, setSubmittedOrder] = useState(null);

  const cityWrapRef = useRef(null);
  const warehouseWrapRef = useRef(null);

  // Закрытие выпадающих списков Новой Почты при клике вне
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (cityWrapRef.current && !cityWrapRef.current.contains(event.target)) {
        setCityDropdownOpen(false);
      }
      if (warehouseWrapRef.current && !warehouseWrapRef.current.contains(event.target)) {
        setWarehouseDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Поиск городов через серверный прокси Новой Почты
  useEffect(() => {
    if (deliveryType === 'pickup') return undefined;
    const query = cityQuery.trim();
    if (selectedCity && (query === selectedCity.name || query === selectedCity.nameRu)) {
      return undefined;
    }
    if (query.length < 2) {
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsCitiesLoading(true);
      try {
        const res = await fetch(`/api/novaposhta/?action=cities&q=${encodeURIComponent(query)}`);
        const data = await res.json();
        if (cancelled) return;
        if (data?.fallback) {
          setNpUnavailable(true);
          setCityOptions([]);
        } else {
          setNpUnavailable(false);
          setCityOptions(Array.isArray(data?.items) ? data.items : []);
        }
      } catch {
        if (!cancelled) {
          setNpUnavailable(true);
          setCityOptions([]);
        }
      } finally {
        if (!cancelled) {
          setIsCitiesLoading(false);
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cityQuery, selectedCity, deliveryType]);

  // Поиск отделений/почтоматов Новой Почты по выбранному городу
  useEffect(() => {
    if (deliveryType !== 'novaposhta_warehouse' || !selectedCity?.ref) return undefined;
    const query = warehouseQuery.trim();
    if (selectedWarehouse && (query === selectedWarehouse.name || query === selectedWarehouse.nameRu)) {
      return undefined;
    }

    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsWarehousesLoading(true);
      try {
        const url = `/api/novaposhta/?action=warehouses&cityRef=${encodeURIComponent(selectedCity.ref)}&q=${encodeURIComponent(query)}`;
        const res = await fetch(url);
        const data = await res.json();
        if (cancelled) return;
        if (data?.fallback) {
          setNpUnavailable(true);
          setWarehouseOptions([]);
        } else {
          setNpUnavailable(false);
          setWarehouseOptions(Array.isArray(data?.items) ? data.items : []);
        }
      } catch {
        if (!cancelled) {
          setNpUnavailable(true);
          setWarehouseOptions([]);
        }
      } finally {
        if (!cancelled) {
          setIsWarehousesLoading(false);
        }
      }
    }, 280);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [deliveryType, selectedCity, warehouseQuery, selectedWarehouse]);

  const handleCitySelect = (city) => {
    const label = isRu ? city.nameRu || city.name : city.name;
    setSelectedCity(city);
    setCityQuery(label);
    setCityDropdownOpen(false);
    setSelectedWarehouse(null);
    setWarehouseQuery('');
    setWarehouseOptions([]);
  };

  const handleCityInputChange = (event) => {
    const val = event.target.value;
    setCityQuery(val);
    if (selectedCity) {
      setSelectedCity(null);
      setSelectedWarehouse(null);
      setWarehouseQuery('');
      setWarehouseOptions([]);
    }
    if (val.trim().length < 2) {
      setCityOptions([]);
    }
    setCityDropdownOpen(true);
  };

  const handleWarehouseSelect = (wh) => {
    const label = isRu ? wh.nameRu || wh.name : wh.name;
    setSelectedWarehouse(wh);
    setWarehouseQuery(label);
    setWarehouseDropdownOpen(false);
  };

  const handleWarehouseInputChange = (event) => {
    setWarehouseQuery(event.target.value);
    if (selectedWarehouse) {
      setSelectedWarehouse(null);
    }
    setWarehouseDropdownOpen(true);
  };

  const validateAndAttachFile = (file) => {
    setFileError('');
    if (!file) {
      setAttachedFile(null);
      return;
    }
    const lowerName = (file.name || '').toLowerCase();
    const dotIndex = lowerName.lastIndexOf('.');
    const ext = dotIndex >= 0 ? lowerName.slice(dotIndex) : '';
    if (!ALLOWED_UPLOAD_EXTENSIONS.includes(ext)) {
      setFileError(t('errors.fileType'));
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      setFileError(t('errors.fileSize'));
      return;
    }
    setAttachedFile(file);
  };

  const handleFileInput = (event) => {
    const file = event.target.files?.[0] || null;
    validateAndAttachFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer?.files?.[0] || null;
    validateAndAttachFile(file);
  };

  const handleRemoveFile = () => {
    setAttachedFile(null);
    setFileError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setFormError('');

    const cleanName = fullName.trim();
    const cleanPhone = phone.trim();
    const cleanCity = cityQuery.trim();
    const cleanWarehouse = warehouseQuery.trim();
    const cleanStreet = streetAddress.trim();

    if (cleanName.length < 2) {
      setFormError(t('errors.name'));
      return;
    }
    if ((cleanPhone.match(/\d/g) || []).length < 7) {
      setFormError(t('errors.phone'));
      return;
    }
    if (deliveryType === 'novaposhta_warehouse' && (!cleanCity || !cleanWarehouse)) {
      setFormError(t('errors.warehouse'));
      return;
    }
    if (deliveryType === 'novaposhta_courier' && (!cleanCity || !cleanStreet)) {
      setFormError(t('errors.address'));
      return;
    }

    const payload = new FormData();
    payload.append('fullName', cleanName);
    payload.append('phone', cleanPhone);
    payload.append('email', email.trim());
    payload.append('deliveryType', deliveryType);
    payload.append('cityName', deliveryType === 'pickup' ? '' : cleanCity);
    payload.append('cityRef', selectedCity?.ref || '');
    payload.append('warehouseName', deliveryType === 'novaposhta_warehouse' ? cleanWarehouse : '');
    payload.append('warehouseRef', selectedWarehouse?.ref || '');
    payload.append('streetAddress', deliveryType === 'novaposhta_courier' ? cleanStreet : '');
    payload.append('comment', comment.trim());
    if (orderDraft) {
      payload.append('orderParamsJson', JSON.stringify(orderDraft));
    }
    if (attachedFile) {
      payload.append('file', attachedFile);
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/orders/', {
        method: 'POST',
        body: payload,
      });
      const data = await res.json();
      if (!res.ok || !data?.ok) {
        const knownErrors = new Set([
          'INVALID_NAME',
          'INVALID_PHONE',
          'INVALID_EMAIL',
          'MISSING_WAREHOUSE',
          'MISSING_ADDRESS',
          'FILE_TOO_LARGE',
          'FILE_TYPE_NOT_ALLOWED',
        ]);
        const code = typeof data?.error === 'string' && knownErrors.has(data.error) ? data.error : null;
        setFormError(code ? t(`errors.server.${code}`) : t('errors.submitFailed'));
        return;
      }

      try {
        window.sessionStorage.removeItem(ORDER_DRAFT_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }

      setSubmittedOrder({
        orderNumber: data.orderNumber,
        fullName: cleanName,
        phone: cleanPhone,
        deliveryLabel: t(`delivery.options.${deliveryType}`),
        addressSummary:
          deliveryType === 'pickup'
            ? t('delivery.pickupAddress')
            : deliveryType === 'novaposhta_courier'
              ? `${cleanCity}, ${cleanStreet}`
              : `${cleanCity}, ${cleanWarehouse}`,
        attachmentName: data.attachmentName || null,
      });
    } catch {
      setFormError(t('errors.submitFailed'));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedOrder) {
    return (
      <PageSection>
        <Container>
          <SuccessCard>
            <SuccessIcon aria-hidden="true">
              <CheckCircle2 size={44} />
            </SuccessIcon>
            <h2>{t('success.title')}</h2>
            <OrderNumBadge>
              {t('success.orderNumberLabel')}: <strong>{submittedOrder.orderNumber}</strong>
            </OrderNumBadge>
            <SuccessText>{t('success.description')}</SuccessText>

            <SuccessDetails>
              <div>
                <span>{t('fields.fullName')}</span>
                <strong>{submittedOrder.fullName}</strong>
              </div>
              <div>
                <span>{t('fields.phone')}</span>
                <strong>{submittedOrder.phone}</strong>
              </div>
              <div>
                <span>{t('delivery.title')}</span>
                <strong>{submittedOrder.deliveryLabel}</strong>
              </div>
              <div>
                <span>{t('fields.address')}</span>
                <strong>{submittedOrder.addressSummary}</strong>
              </div>
              {submittedOrder.attachmentName && (
                <div>
                  <span>{t('file.title')}</span>
                  <strong>{submittedOrder.attachmentName}</strong>
                </div>
              )}
            </SuccessDetails>

            <SuccessActions>
              <PrimaryLink href="/products">{t('success.toProducts')}</PrimaryLink>
              <GhostLink href="/">{t('success.toHome')}</GhostLink>
            </SuccessActions>
          </SuccessCard>
        </Container>
      </PageSection>
    );
  }

  return (
    <PageSection>
      <Container>
        <BackRow>
          <BackLink href={orderDraft?.backHref || '/products/designer-business-cards#calculator'}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{t('backToCalculator')}</span>
          </BackLink>
        </BackRow>

        <CheckoutGrid>
          <FormColumn onSubmit={handleSubmit} noValidate>
            {/* 1. Контакты */}
            <FormCard>
              <CardTitle>{t('contacts.title')}</CardTitle>
              <FieldsGrid>
                <FieldBlock>
                  <label htmlFor="order-fullname">
                    {t('fields.fullName')} <Req>*</Req>
                  </label>
                  <TextInput
                    id="order-fullname"
                    type="text"
                    required
                    autoComplete="name"
                    placeholder={t('placeholders.fullName')}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </FieldBlock>

                <FieldBlock>
                  <label htmlFor="order-phone">
                    {t('fields.phone')} <Req>*</Req>
                  </label>
                  <TextInput
                    id="order-phone"
                    type="tel"
                    required
                    autoComplete="tel"
                    placeholder={t('placeholders.phone')}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </FieldBlock>
              </FieldsGrid>

              <FieldBlock>
                <label htmlFor="order-email">{t('fields.email')}</label>
                <TextInput
                  id="order-email"
                  type="email"
                  autoComplete="email"
                  placeholder={t('placeholders.email')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </FieldBlock>
            </FormCard>

            {/* 2. Доставка (Новая Почта API / Самовывоз) */}
            <FormCard>
              <CardTitleRow>
                <Truck size={20} aria-hidden="true" />
                <CardTitle>{t('delivery.title')}</CardTitle>
              </CardTitleRow>

              <DeliveryOptions role="radiogroup" aria-label={t('delivery.title')}>
                {DELIVERY_TYPES.map((type) => (
                  <DeliveryOptionBtn
                    key={type}
                    type="button"
                    role="radio"
                    aria-checked={deliveryType === type}
                    $active={deliveryType === type}
                    onClick={() => setDeliveryType(type)}
                  >
                    {t(`delivery.options.${type}`)}
                  </DeliveryOptionBtn>
                ))}
              </DeliveryOptions>

              {deliveryType === 'pickup' ? (
                <PickupInfoBox>
                  <MapPin size={18} aria-hidden="true" />
                  <div>
                    <strong>{t('delivery.pickupAddress')}</strong>
                    <span>{t('delivery.pickupHours')}</span>
                  </div>
                </PickupInfoBox>
              ) : (
                <>
                  <AutocompleteWrap ref={cityWrapRef}>
                    <label htmlFor="np-city">
                      {t('fields.city')} <Req>*</Req>
                    </label>
                    <InputWithIcon>
                      <Search size={16} aria-hidden="true" />
                      <TextInput
                        id="np-city"
                        type="text"
                        $withIcon
                        autoComplete="off"
                        placeholder={t('placeholders.city')}
                        value={cityQuery}
                        onFocus={() => setCityDropdownOpen(true)}
                        onChange={handleCityInputChange}
                      />
                    </InputWithIcon>

                    {cityDropdownOpen && cityQuery.trim().length >= 2 && (isCitiesLoading || cityOptions.length > 0) && (
                      <DropdownList role="listbox">
                        {isCitiesLoading ? (
                          <DropdownState>{t('delivery.searching')}</DropdownState>
                        ) : (
                          cityOptions.map((city) => {
                            const label = isRu ? city.nameRu || city.name : city.name;
                            const area = isRu ? city.areaRu || city.area : city.area;
                            return (
                              <DropdownOption key={city.ref} type="button" onClick={() => handleCitySelect(city)}>
                                <strong>{label}</strong>
                                {area && <span>{area}</span>}
                              </DropdownOption>
                            );
                          })
                        )}
                      </DropdownList>
                    )}
                  </AutocompleteWrap>

                  {deliveryType === 'novaposhta_warehouse' && (
                    <AutocompleteWrap ref={warehouseWrapRef}>
                      <label htmlFor="np-warehouse">
                        {t('fields.warehouse')} <Req>*</Req>
                      </label>
                      <InputWithIcon>
                        <MapPin size={16} aria-hidden="true" />
                        <TextInput
                          id="np-warehouse"
                          type="text"
                          $withIcon
                          autoComplete="off"
                          placeholder={selectedCity ? t('placeholders.warehouse') : t('placeholders.warehouseWaitCity')}
                          value={warehouseQuery}
                          onFocus={() => {
                            if (selectedCity) setWarehouseDropdownOpen(true);
                          }}
                          onChange={handleWarehouseInputChange}
                        />
                      </InputWithIcon>

                      {warehouseDropdownOpen && selectedCity && (isWarehousesLoading || warehouseOptions.length > 0) && (
                        <DropdownList role="listbox">
                          {isWarehousesLoading ? (
                            <DropdownState>{t('delivery.searching')}</DropdownState>
                          ) : (
                            warehouseOptions.map((wh) => {
                              const label = isRu ? wh.nameRu || wh.name : wh.name;
                              return (
                                <DropdownOption key={wh.ref} type="button" onClick={() => handleWarehouseSelect(wh)}>
                                  <strong>{label}</strong>
                                </DropdownOption>
                              );
                            })
                          )}
                        </DropdownList>
                      )}
                    </AutocompleteWrap>
                  )}

                  {deliveryType === 'novaposhta_courier' && (
                    <FieldBlock>
                      <label htmlFor="np-street">
                        {t('fields.streetAddress')} <Req>*</Req>
                      </label>
                      <TextInput
                        id="np-street"
                        type="text"
                        placeholder={t('placeholders.streetAddress')}
                        value={streetAddress}
                        onChange={(e) => setStreetAddress(e.target.value)}
                      />
                    </FieldBlock>
                  )}

                  {npUnavailable && <ApiFallbackHint>{t('delivery.manualFallbackHint')}</ApiFallbackHint>}
                </>
              )}
            </FormCard>

            {/* 3. Файл макета */}
            <FormCard>
              <CardTitleRow>
                <Paperclip size={20} aria-hidden="true" />
                <CardTitle>{t('file.title')}</CardTitle>
              </CardTitleRow>

              <DropZone
                $dragging={isDragging}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
              >
                <input ref={fileInputRef} type="file" accept={ALLOWED_UPLOAD_EXTENSIONS.join(',')} onChange={handleFileInput} hidden />
                <Upload size={26} aria-hidden="true" />
                <strong>{t('file.dropTitle')}</strong>
                <span>{t('file.dropHint')}</span>
              </DropZone>

              {fileError && (
                <InlineError role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  <span>{fileError}</span>
                </InlineError>
              )}

              {attachedFile && (
                <SelectedFileRow>
                  <FileText size={18} aria-hidden="true" />
                  <FileMeta>
                    <strong>{attachedFile.name}</strong>
                    <span>{formatFileSize(attachedFile.size)}</span>
                  </FileMeta>
                  <RemoveFileBtn type="button" onClick={handleRemoveFile} aria-label={t('file.remove')}>
                    <X size={16} aria-hidden="true" />
                  </RemoveFileBtn>
                </SelectedFileRow>
              )}
            </FormCard>

            {/* 4. Дополнительное уточнение для менеджера */}
            <FormCard>
              <CardTitle>{t('comment.title')}</CardTitle>
              <FieldBlock>
                <label htmlFor="order-comment">{t('comment.label')}</label>
                <CommentArea
                  id="order-comment"
                  rows={5}
                  maxLength={2000}
                  placeholder={t('placeholders.comment')}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                />
              </FieldBlock>
            </FormCard>

            {formError && (
              <InlineError role="alert">
                <AlertCircle size={18} aria-hidden="true" />
                <span>{formError}</span>
              </InlineError>
            )}

            <SubmitButton type="submit" disabled={isSubmitting}>
              <Send size={18} aria-hidden="true" />
              <span>{isSubmitting ? t('submit.sending') : t('submit.button')}</span>
            </SubmitButton>
          </FormColumn>

          {/* Правая колонка: параметры заказа */}
          <SummaryColumn>
            <SummaryCard>
              <h3>{t('summary.title')}</h3>

              {orderDraft ? (
                <>
                  {orderDraft.productTitle && <ProductBadge>{orderDraft.productTitle}</ProductBadge>}

                  {orderDraft.rushRequested && (
                    <RushNotice>
                      <Zap size={15} aria-hidden="true" />
                      <span>{t('summary.rushNotice')}</span>
                    </RushNotice>
                  )}

                  <SummaryList>
                    {(orderDraft.rows || []).map((row) => (
                      <SummaryRow key={row.label}>
                        <dt>{row.label}</dt>
                        <dd>
                          {row.swatch && <SwatchDot style={{ backgroundColor: row.swatch }} aria-hidden="true" />}
                          <span>{row.value}</span>
                        </dd>
                      </SummaryRow>
                    ))}
                  </SummaryList>

                  {Number.isFinite(orderDraft.total) && (
                    <DraftPriceBox>
                      {Number.isFinite(orderDraft.manufacturingTotal) && orderDraft.clicheTotal > 0 && (
                        <>
                          <DraftPriceRow>
                            <span>{t('summary.manufacturingCostLabel')}</span>
                            <strong>{Math.round(orderDraft.manufacturingTotal).toLocaleString('uk-UA')} ₴</strong>
                          </DraftPriceRow>
                          <DraftPriceRow>
                            <span>{t('summary.clicheCostLabel')}</span>
                            <strong>{Math.round(orderDraft.clicheTotal).toLocaleString('uk-UA')} ₴</strong>
                          </DraftPriceRow>
                        </>
                      )}
                      <DraftPriceTotal>
                        <span>{t('summary.totalCostLabel')}</span>
                        <strong>{Math.round(orderDraft.total).toLocaleString('uk-UA')} ₴</strong>
                      </DraftPriceTotal>
                    </DraftPriceBox>
                  )}

                  {orderDraft.readiness && (
                    <ReadinessBox>
                      <CalendarClock size={16} aria-hidden="true" />
                      <span>{orderDraft.readiness}</span>
                    </ReadinessBox>
                  )}
                </>
              ) : (
                <EmptyDraftBox>
                  <p>{t('summary.emptyDraft')}</p>
                  <GhostLink href="/products/designer-business-cards#calculator">{t('summary.openCalculator')}</GhostLink>
                </EmptyDraftBox>
              )}
            </SummaryCard>
          </SummaryColumn>
        </CheckoutGrid>
      </Container>
    </PageSection>
  );
};

export default OrderCheckoutSection;

const PageSection = styled.section`
  padding: 40px 0 72px;
  color: var(--mainColor);
`;

const BackRow = styled.div`
  margin-bottom: 24px;
`;

const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.94rem;
  font-weight: 600;
  color: var(--mutedColor);
  transition: color var(--transitionDuration) ease;

  &:hover {
    color: var(--secondaryColor);
  }
`;

const CheckoutGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 4fr);
  gap: 28px;
  align-items: start;

  @media screen and (max-width: 960px) {
    grid-template-columns: 1fr;
  }
`;

const FormColumn = styled.form`
  display: flex;
  flex-direction: column;
  gap: 22px;
`;

const FormCard = styled.div`
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--radius);
  padding: 24px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  box-shadow: var(--darkShadow);

  @media screen and (max-width: 600px) {
    padding: 18px;
  }
`;

const CardTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--secondaryColor);
`;

const CardTitle = styled.h2`
  margin: 0;
  font-size: 1.2rem;
  font-weight: 700;
  color: var(--mainColor);
`;

const FieldsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  @media screen and (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

const FieldBlock = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;

  label {
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--mainColor);
  }
`;

const Req = styled.span`
  color: #dc2626;
`;

const TextInput = styled.input`
  width: 100%;
  box-sizing: border-box;
  font-family: inherit;
  font-size: 0.96rem;
  padding: 12px 14px;
  padding-left: ${({ $withIcon }) => ($withIcon ? '38px' : '14px')};
  color: var(--mainColor);
  background: var(--surfaceElevated);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--borderRadius);
  transition: border-color var(--transitionDuration) ease;

  &:focus {
    outline: none;
    border-color: var(--secondaryColor);
  }

  &::placeholder {
    color: var(--mutedColor);
    opacity: 0.75;
  }
`;

const InputWithIcon = styled.div`
  position: relative;
  display: flex;
  align-items: center;

  svg {
    position: absolute;
    left: 12px;
    color: var(--mutedColor);
    pointer-events: none;
  }
`;

const CommentArea = styled.textarea`
  width: 100%;
  box-sizing: border-box;
  font-family: inherit;
  font-size: 0.96rem;
  line-height: 1.5;
  padding: 12px 14px;
  color: var(--mainColor);
  background: var(--surfaceElevated);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--borderRadius);
  resize: vertical;
  transition: border-color var(--transitionDuration) ease;

  &:focus {
    outline: none;
    border-color: var(--secondaryColor);
  }

  &::placeholder {
    color: var(--mutedColor);
    opacity: 0.75;
  }
`;

const DeliveryOptions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
`;

const DeliveryOptionBtn = styled.button`
  appearance: none;
  font-family: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  padding: 10px 15px;
  border-radius: var(--borderRadius);
  border: 1px solid ${({ $active }) => ($active ? 'var(--secondaryColor)' : 'var(--borderSubtle)')};
  background: ${({ $active }) => ($active ? 'var(--secondaryGrad)' : 'var(--surfaceElevated)')};
  color: ${({ $active }) => ($active ? '#ffffff' : 'var(--mainColor)')};
  text-shadow: ${({ $active }) => ($active ? 'var(--darkShadow)' : 'none')};
  cursor: pointer;
  transition: border-color var(--transitionDuration) ease;

  &:hover {
    border-color: var(--secondaryColor);
  }
`;

const PickupInfoBox = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 14px 16px;
  border-radius: var(--borderRadius);
  background: var(--surfaceElevated);
  border: 1px solid var(--borderSubtle);

  svg {
    color: var(--secondaryColor);
    margin-top: 2px;
    flex-shrink: 0;
  }

  div {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  strong {
    font-size: 0.95rem;
    color: var(--mainColor);
  }

  span {
    font-size: 0.88rem;
    color: var(--mutedColor);
  }
`;

const AutocompleteWrap = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;

  label {
    font-size: 0.9rem;
    font-weight: 700;
    color: var(--mainColor);
  }
`;

const DropdownList = styled.div`
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  right: 0;
  z-index: 30;
  max-height: 260px;
  overflow-y: auto;
  border-radius: var(--borderRadius);
  background: var(--surfaceBg);
  border: 1px solid rgba(212, 175, 55, 0.45);
  box-shadow: 0 12px 28px rgba(0, 0, 0, 0.25);
  display: flex;
  flex-direction: column;
`;

const DropdownOption = styled.button`
  appearance: none;
  width: 100%;
  text-align: left;
  font-family: inherit;
  padding: 10px 14px;
  border: none;
  border-bottom: 1px solid var(--borderSubtle);
  background: transparent;
  color: var(--mainColor);
  cursor: pointer;
  display: flex;
  flex-direction: column;
  gap: 2px;

  strong {
    font-size: 0.92rem;
    font-weight: 600;
  }

  span {
    font-size: 0.8rem;
    color: var(--mutedColor);
  }

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    background: var(--surfaceElevated);
  }
`;

const DropdownState = styled.div`
  padding: 12px 14px;
  font-size: 0.88rem;
  color: var(--mutedColor);
`;

const ApiFallbackHint = styled.p`
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.45;
  color: var(--mutedColor);
`;

const DropZone = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  gap: 8px;
  padding: 26px 20px;
  border-radius: var(--borderRadius);
  border: 1px dashed ${({ $dragging }) => ($dragging ? 'var(--secondaryColor)' : 'var(--borderSubtle)')};
  background: ${({ $dragging }) => ($dragging ? 'rgba(212, 175, 55, 0.08)' : 'var(--surfaceElevated)')};
  cursor: pointer;
  transition:
    border-color var(--transitionDuration) ease,
    background var(--transitionDuration) ease;

  svg {
    color: var(--secondaryColor);
  }

  strong {
    font-size: 0.96rem;
    color: var(--mainColor);
  }

  span {
    font-size: 0.84rem;
    color: var(--mutedColor);
  }

  &:hover {
    border-color: var(--secondaryColor);
  }
`;

const SelectedFileRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border-radius: var(--borderRadius);
  background: var(--surfaceElevated);
  border: 1px solid var(--borderSubtle);

  svg {
    color: var(--secondaryColor);
    flex-shrink: 0;
  }
`;

const FileMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;

  strong {
    font-size: 0.92rem;
    color: var(--mainColor);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  span {
    font-size: 0.8rem;
    color: var(--mutedColor);
  }
`;

const RemoveFileBtn = styled.button`
  appearance: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: 1px solid var(--borderSubtle);
  background: var(--surfaceBg);
  color: var(--mutedColor);
  cursor: pointer;

  &:hover {
    border-color: #dc2626;
    color: #dc2626;
  }
`;

const InlineError = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 15px;
  border-radius: var(--borderRadius);
  background: rgba(220, 38, 38, 0.1);
  border: 1px solid rgba(220, 38, 38, 0.35);
  color: var(--mainColor);
  font-size: 0.9rem;
  font-weight: 600;

  svg {
    color: #dc2626;
    flex-shrink: 0;
  }
`;

const SubmitButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-family: inherit;
  font-size: 1rem;
  font-weight: 700;
  padding: 15px 28px;
  border: none;
  border-radius: var(--borderRadius);
  background: var(--secondaryGrad);
  color: #ffffff;
  text-shadow: var(--darkShadow);
  box-shadow: var(--darkShadow);
  cursor: pointer;
  align-self: flex-start;
  transition:
    filter var(--transitionDuration) ease,
    transform var(--transitionDuration) ease,
    opacity var(--transitionDuration) ease;

  &:hover:not(:disabled) {
    filter: brightness(1.06);
    transform: translateY(-1px);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  @media screen and (max-width: 600px) {
    width: 100%;
  }
`;

const SummaryColumn = styled.aside`
  position: sticky;
  top: 90px;

  @media screen and (max-width: 960px) {
    position: static;
  }
`;

const SummaryCard = styled.div`
  background: var(--contrastGrad);
  border: 1px solid rgba(212, 175, 55, 0.45);
  border-radius: var(--radius);
  padding: 24px;
  box-shadow: var(--darkShadow);
  display: flex;
  flex-direction: column;
  gap: 16px;

  h3 {
    margin: 0;
    font-size: 1.25rem;
    color: var(--mainColor);
  }
`;

const ProductBadge = styled.div`
  font-size: 0.96rem;
  font-weight: 700;
  color: var(--secondaryColor);
`;

const RushNotice = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 12px;
  border-radius: var(--borderRadius);
  background: rgba(212, 175, 55, 0.14);
  border: 1px solid rgba(212, 175, 55, 0.45);
  font-size: 0.85rem;
  font-weight: 700;
  color: var(--mainColor);

  svg {
    color: var(--secondaryColor);
    flex-shrink: 0;
  }
`;

const SummaryList = styled.dl`
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const SummaryRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--borderSubtle);

  dt {
    font-size: 0.85rem;
    color: var(--mutedColor);
    flex-shrink: 0;
  }

  dd {
    margin: 0;
    display: inline-flex;
    align-items: center;
    gap: 7px;
    text-align: right;
    font-size: 0.88rem;
    font-weight: 700;
    color: var(--mainColor);
  }
`;

const SwatchDot = styled.span`
  width: 11px;
  height: 11px;
  border-radius: 50%;
  border: 1px solid var(--borderSubtle);
  flex-shrink: 0;
`;

const DraftPriceBox = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px 14px;
  border-radius: var(--borderRadius);
  background: var(--surfaceBg);
  border: 1px solid rgba(212, 175, 55, 0.35);
`;

const DraftPriceRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  font-size: 0.86rem;
  color: var(--mutedColor);

  strong {
    color: var(--mainColor);
    font-weight: 700;
    white-space: nowrap;
  }
`;

const DraftPriceTotal = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  padding-top: 6px;
  border-top: 1px solid var(--borderSubtle);
  font-size: 0.92rem;
  font-weight: 700;
  color: var(--mainColor);

  &:first-child {
    padding-top: 0;
    border-top: none;
  }

  strong {
    font-size: 1.2rem;
    font-weight: 800;
    color: var(--secondaryColor);
    white-space: nowrap;
  }
`;

const ReadinessBox = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px;
  border-radius: var(--borderRadius);
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  font-size: 0.9rem;
  font-weight: 700;
  color: var(--mainColor);

  svg {
    color: var(--secondaryColor);
    flex-shrink: 0;
  }
`;

const EmptyDraftBox = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 12px;

  p {
    margin: 0;
    font-size: 0.94rem;
    line-height: 1.5;
    color: var(--mutedColor);
  }
`;

const SuccessCard = styled.div`
  max-width: 680px;
  margin: 0 auto;
  padding: 36px 28px;
  border-radius: var(--radius);
  background: var(--contrastGrad);
  border: 1px solid rgba(212, 175, 55, 0.5);
  box-shadow: var(--darkShadow);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 16px;

  h2 {
    margin: 0;
    font-size: 1.7rem;
    color: var(--mainColor);
  }
`;

const SuccessIcon = styled.div`
  color: #16a34a;
`;

const OrderNumBadge = styled.div`
  padding: 8px 18px;
  border-radius: var(--borderRadius);
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  font-size: 0.98rem;
  color: var(--mutedColor);

  strong {
    color: var(--secondaryColor);
    font-size: 1.08rem;
  }
`;

const SuccessText = styled.p`
  margin: 0;
  font-size: 0.98rem;
  line-height: 1.55;
  color: var(--serviceTextColor);
`;

const SuccessDetails = styled.div`
  width: 100%;
  box-sizing: border-box;
  margin-top: 8px;
  padding: 18px;
  border-radius: var(--borderRadius);
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  display: flex;
  flex-direction: column;
  gap: 10px;
  text-align: left;

  div {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    font-size: 0.92rem;
    padding-bottom: 8px;
    border-bottom: 1px solid var(--borderSubtle);

    &:last-child {
      padding-bottom: 0;
      border-bottom: none;
    }

    span {
      color: var(--mutedColor);
    }

    strong {
      color: var(--mainColor);
      text-align: right;
    }
  }
`;

const SuccessActions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 14px;
  margin-top: 8px;
`;

const PrimaryLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.96rem;
  font-weight: 700;
  padding: 12px 24px;
  border-radius: var(--borderRadius);
  background: var(--secondaryGrad);
  color: #ffffff;
  text-shadow: var(--darkShadow);
  box-shadow: var(--darkShadow);
`;

const GhostLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.94rem;
  font-weight: 600;
  padding: 11px 20px;
  border-radius: var(--borderRadius);
  border: 1px solid var(--borderSubtle);
  background: var(--surfaceBg);
  color: var(--mainColor);

  &:hover {
    border-color: var(--secondaryColor);
    color: var(--secondaryColor);
  }
`;
