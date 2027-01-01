'use client';

import { useState, useMemo } from 'react';
import Image from 'next/image';
import styled from 'styled-components';
import { useTranslations } from 'next-intl';
import { ArrowRight } from 'lucide-react';
import Container from '@/layouts/container';
import { Link } from '@/i18n/routing';
import FeedbackSection from './feedback.section';
import { PRODUCT_GROUPS, productCategories } from '@/constants/products.data';

const ProductsCatalog = () => {
  const t = useTranslations('ProductsPage');
  const [activeGroup, setActiveGroup] = useState('all');
  const [prefilledMessage, setPrefilledMessage] = useState('');

  const filteredCategories = useMemo(() => {
    if (activeGroup === 'all') {
      return productCategories;
    }
    return productCategories.filter((item) => item.group === activeGroup);
  }, [activeGroup]);

  const handleOrderClick = (categoryId) => {
    const title = t(`categories.${categoryId}.title`);
    setPrefilledMessage(t('orderTemplate', { product: title }));
    const target = document.getElementById('order-form');
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <>
      <CatalogSection>
        <Container>
          <IntroBlock>
            <p>{t('intro')}</p>
          </IntroBlock>

          <FilterBar role="tablist" aria-label={t('filtersLabel')}>
            {PRODUCT_GROUPS.map((group) => {
              const isActive = activeGroup === group;
              return (
                <FilterButton key={group} type="button" role="tab" aria-selected={isActive} $active={isActive} onClick={() => setActiveGroup(group)}>
                  {t(`filters.${group}`)}
                </FilterButton>
              );
            })}
          </FilterBar>

          <CardsGrid>
            {filteredCategories.map((category) => (
              <ProductCard key={category.id}>
                <MediaLink href={category.href} aria-label={t(`categories.${category.id}.title`)}>
                  <MediaWrap>
                    <Image
                      src={category.image}
                      alt={t(`categories.${category.id}.title`)}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 600px"
                      style={{ objectFit: 'cover' }}
                    />
                    <MediaScrim />
                  </MediaWrap>
                </MediaLink>

                <CardBody>
                  <CategoryType>{t(`badges.${category.badgeKey}`)}</CategoryType>
                  <h3>
                    <TitleLink href={category.href}>{t(`categories.${category.id}.title`)}</TitleLink>
                  </h3>
                  <CardDescription>{t(`categories.${category.id}.description`)}</CardDescription>

                  <SpecsList>
                    <li>
                      <SpecLabel>{t('specLabels.material')}</SpecLabel>
                      <span>{t(`categories.${category.id}.material`)}</span>
                    </li>
                    <li>
                      <SpecLabel>{t('specLabels.finish')}</SpecLabel>
                      <span>{t(`categories.${category.id}.finish`)}</span>
                    </li>
                    <li>
                      <SpecLabel>{t('specLabels.format')}</SpecLabel>
                      <span>{t(`categories.${category.id}.format`)}</span>
                    </li>
                  </SpecsList>

                  <CardActions>
                    {category.hasCalculator ? (
                      <OrderLink href={`${category.href}#calculator`}>
                        <span>{t('orderButton')}</span>
                      </OrderLink>
                    ) : (
                      <OrderButton type="button" onClick={() => handleOrderClick(category.id)}>
                        <span>{t('orderButton')}</span>
                      </OrderButton>
                    )}
                    <SecondaryLink href={category.href}>
                      {t('moreLink')}
                      <ArrowRight size={16} aria-hidden="true" />
                    </SecondaryLink>
                  </CardActions>
                </CardBody>
              </ProductCard>
            ))}
          </CardsGrid>
        </Container>
      </CatalogSection>

      <FeedbackWrapper>
        <FeedbackSection id="order-form" prefilledMessage={prefilledMessage} />
      </FeedbackWrapper>
    </>
  );
};

export default ProductsCatalog;

const CatalogSection = styled.section`
  padding: 48px 0 64px;
  color: var(--mainColor);
`;

const IntroBlock = styled.div`
  max-width: 760px;
  margin: 0 auto 32px;
  text-align: center;

  p {
    margin: 0;
    font-size: 1.05rem;
    line-height: 1.6;
    color: var(--mutedColor);
  }
`;

const FilterBar = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
  margin-bottom: 40px;
`;

const FilterButton = styled.button`
  appearance: none;
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  padding: 10px 20px;
  border-radius: var(--borderRadius);
  cursor: pointer;
  border: 1px solid ${({ $active }) => ($active ? 'var(--secondaryColor)' : 'var(--borderSubtle)')};
  background: ${({ $active }) => ($active ? 'var(--secondaryGrad)' : 'var(--surfaceBg)')};
  color: ${({ $active }) => ($active ? '#ffffff' : 'var(--mainColor)')};
  text-shadow: ${({ $active }) => ($active ? 'var(--darkShadow)' : 'none')};
  transition:
    border-color var(--transitionDuration) ease,
    background var(--transitionDuration) ease,
    color var(--transitionDuration) ease,
    transform var(--transitionDuration) ease;

  &:hover {
    border-color: var(--secondaryColor);
  }

  &:focus-visible {
    outline: 2px solid var(--secondaryColor);
    outline-offset: 2px;
  }
`;

const CardsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 28px;

  @media screen and (max-width: 860px) {
    grid-template-columns: 1fr;
    gap: 24px;
  }
`;

const ProductCard = styled.article`
  display: flex;
  flex-direction: column;
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  border-radius: var(--radius);
  overflow: hidden;
  box-shadow: var(--darkShadow);
  transition:
    border-color 0.3s ease,
    transform 0.3s ease;

  &:hover {
    border-color: var(--secondaryColor);
    transform: translateY(-2px);
  }

  &:hover img {
    transform: scale(1.04);
  }
`;

const MediaLink = styled(Link)`
  display: block;
  text-decoration: none;
`;

const TitleLink = styled(Link)`
  color: inherit;
  text-decoration: none;
  transition: color var(--transitionDuration) ease;

  &:hover {
    color: var(--secondaryColor);
  }
`;

const MediaWrap = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: var(--surfaceElevated);

  img {
    transition: transform 0.5s ease;
  }
`;

const MediaScrim = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(14, 16, 21, 0) 55%, rgba(14, 16, 21, 0.35) 100%);
  pointer-events: none;
`;

const CardBody = styled.div`
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 24px;
  gap: 12px;

  h3 {
    margin: 0;
    font-size: 1.35rem;
    line-height: 1.25;
    color: var(--mainColor);
  }

  @media screen and (max-width: 480px) {
    padding: 20px;
  }
`;

const CategoryType = styled.span`
  font-size: 0.78rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--secondaryColor);
`;

const CardDescription = styled.p`
  margin: 0;
  font-size: 0.98rem;
  line-height: 1.55;
  color: var(--serviceTextColor);
`;

const SpecsList = styled.ul`
  list-style: none;
  margin: 6px 0 4px;
  padding: 14px 0 0;
  border-top: 1px solid var(--borderSubtle);
  display: flex;
  flex-direction: column;
  gap: 8px;

  li {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    font-size: 0.92rem;
    line-height: 1.4;
    color: var(--mainColor);
  }
`;

const SpecLabel = styled.span`
  font-weight: 700;
  color: var(--mutedColor);
`;

const CardActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-top: auto;
  padding-top: 14px;
`;

const OrderButton = styled.button`
  position: relative;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  padding: 12px 22px;
  background: transparent;
  color: var(--mainColor);
  cursor: pointer;
  z-index: 1;
  border-style: solid;
  border-width: 2px;
  border-image-source: var(--secondaryGrad);
  border-image-slice: 2;
  transition:
    color 0.35s ease,
    transform 0.25s ease;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--secondaryGrad);
    z-index: -1;
    opacity: 0;
    transform: scaleX(0);
    transform-origin: center;
    transition:
      transform 0.35s cubic-bezier(0.25, 1, 0.5, 1),
      opacity 0.35s ease;
  }

  span {
    position: relative;
    z-index: 2;
    transition: text-shadow 0.35s ease;
  }

  &:hover {
    color: var(--contrastColor);
  }

  &:hover span {
    text-shadow: var(--darkShadow);
  }

  &:hover::before {
    opacity: 1;
    transform: scaleX(1);
  }

  &:active {
    transform: translateY(1px);
  }
`;

const OrderLink = styled(Link)`
  position: relative;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  padding: 12px 22px;
  background: transparent;
  color: var(--mainColor);
  text-decoration: none;
  cursor: pointer;
  z-index: 1;
  border-style: solid;
  border-width: 2px;
  border-image-source: var(--secondaryGrad);
  border-image-slice: 2;
  transition:
    color 0.35s ease,
    transform 0.25s ease;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background: var(--secondaryGrad);
    z-index: -1;
    opacity: 0;
    transform: scaleX(0);
    transform-origin: center;
    transition:
      transform 0.35s cubic-bezier(0.25, 1, 0.5, 1),
      opacity 0.35s ease;
  }

  span {
    position: relative;
    z-index: 2;
    transition: text-shadow 0.35s ease;
  }

  &:hover {
    color: var(--contrastColor);
  }

  &:hover span {
    text-shadow: var(--darkShadow);
  }

  &:hover::before {
    opacity: 1;
    transform: scaleX(1);
  }

  &:active {
    transform: translateY(1px);
  }
`;

const SecondaryLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.95rem;
  font-weight: 600;
  color: var(--mutedColor);
  transition:
    color var(--transitionDuration) ease,
    gap var(--transitionDuration) ease;

  &:hover {
    color: var(--secondaryColor);
    gap: 10px;
  }
`;

const FeedbackWrapper = styled.div`
  background: var(--contrastGrad);
  border-top: 1px solid var(--borderSubtle);
  padding-top: 24px;
  padding-bottom: 12px;
`;
