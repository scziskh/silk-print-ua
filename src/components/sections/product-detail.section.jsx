'use client';

import { useState } from 'react';
import Image from 'next/image';
import styled from 'styled-components';
import { useTranslations } from 'next-intl';
import { ArrowDown, ArrowLeft, Award, Calculator, Layers, ShieldCheck, Wrench } from 'lucide-react';
import Container from '@/layouts/container';
import { Link } from '@/i18n/routing';
import FeedbackSection from './feedback.section';
import DesignerBusinessCardsCalculator from '@/components/calculators/designer-business-cards.calculator';
import { productCategories } from '@/constants/products.data';

const EEAT_PILLARS = [
  { key: 'experience', Icon: Layers },
  { key: 'expertise', Icon: Wrench },
  { key: 'authoritativeness', Icon: Award },
  { key: 'trustworthiness', Icon: ShieldCheck },
];

const ProductDetailSection = ({ product }) => {
  const t = useTranslations('ProductsPage');
  const tDetail = useTranslations('ProductDetail');
  const tEeat = useTranslations(`ProductEeat.${product.id}`);
  const [prefilledMessage, setPrefilledMessage] = useState('');

  const title = t(`categories.${product.id}.title`);
  const description = t(`categories.${product.id}.description`);

  const scrollToSection = (sectionId, message) => {
    if (message) {
      setPrefilledMessage(message);
    }
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const otherProducts = productCategories.filter((item) => item.id !== product.id).slice(0, 4);

  return (
    <>
      <HeroSection>
        <Container>
          <BackLink href="/products">
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{tDetail('backToProducts')}</span>
          </BackLink>

          <HeroGrid>
            <HeroMedia>
              <Image src={product.image} alt={title} fill sizes="(max-width: 900px) 100vw, 540px" style={{ objectFit: 'cover' }} priority />
            </HeroMedia>

            <HeroContent>
              <BadgeLabel>{t(`badges.${product.badgeKey}`)}</BadgeLabel>
              <h2>{title}</h2>
              <HeroDescription>{description}</HeroDescription>

              <SpecsBox>
                <SpecRow>
                  <SpecKey>{t('specLabels.material')}</SpecKey>
                  <SpecVal>{t(`categories.${product.id}.material`)}</SpecVal>
                </SpecRow>
                <SpecRow>
                  <SpecKey>{t('specLabels.finish')}</SpecKey>
                  <SpecVal>{t(`categories.${product.id}.finish`)}</SpecVal>
                </SpecRow>
                <SpecRow>
                  <SpecKey>{t('specLabels.format')}</SpecKey>
                  <SpecVal>{t(`categories.${product.id}.format`)}</SpecVal>
                </SpecRow>
              </SpecsBox>

              <HeroActions>
                {product.hasCalculator ? (
                  <PrimaryButton type="button" onClick={() => scrollToSection('calculator')}>
                    <Calculator size={18} aria-hidden="true" />
                    <span>{tDetail('goToCalculator')}</span>
                  </PrimaryButton>
                ) : (
                  <PrimaryButton type="button" onClick={() => scrollToSection('order-form', t('orderTemplate', { product: title }))}>
                    <span>{t('orderButton')}</span>
                  </PrimaryButton>
                )}
                <SecondaryAnchorButton type="button" onClick={() => scrollToSection('about-technology')}>
                  <span>{tDetail('aboutTechnology')}</span>
                  <ArrowDown size={16} aria-hidden="true" />
                </SecondaryAnchorButton>
              </HeroActions>
            </HeroContent>
          </HeroGrid>
        </Container>
      </HeroSection>

      <CalculatorSection>
        <Container>
          {product.hasCalculator ? (
            <DesignerBusinessCardsCalculator onOrder={(msg) => scrollToSection('order-form', msg)} />
          ) : (
            <ComingSoonBox>
              <CalculatorIconWrap aria-hidden="true">
                <Calculator size={28} />
              </CalculatorIconWrap>
              <div>
                <h3>{tDetail('calculatorSoonTitle')}</h3>
                <p>{tDetail('calculatorSoonText', { product: title })}</p>
              </div>
              <OutlineButton type="button" onClick={() => scrollToSection('order-form', t('orderTemplate', { product: title }))}>
                <span>{tDetail('requestQuoteButton')}</span>
              </OutlineButton>
            </ComingSoonBox>
          )}
        </Container>
      </CalculatorSection>

      <EeatSection id="about-technology">
        <Container>
          <EeatHeader>
            <BadgeLabel>{tDetail('eeatEyebrow')}</BadgeLabel>
            <h2>{tEeat('title')}</h2>
            <EeatIntro>{tEeat('intro')}</EeatIntro>
          </EeatHeader>

          <EeatGrid>
            {EEAT_PILLARS.map(({ key, Icon }) => (
              <EeatCard key={key}>
                <EeatIconWrap aria-hidden="true">
                  <Icon size={20} />
                </EeatIconWrap>
                <EeatCardContent>
                  <EeatPillarLabel>{tDetail(`eeatPillars.${key}`)}</EeatPillarLabel>
                  <h3>{tEeat(`${key}_title`)}</h3>
                  <p>{tEeat(`${key}_text`)}</p>
                </EeatCardContent>
              </EeatCard>
            ))}
          </EeatGrid>

          <EeatFooterNote>
            <span>{tEeat('quality_note')}</span>
          </EeatFooterNote>
        </Container>
      </EeatSection>

      <RelatedSection>
        <Container>
          <RelatedHeading>{tDetail('otherCategories')}</RelatedHeading>
          <RelatedGrid>
            {otherProducts.map((item) => (
              <RelatedCard key={item.id} href={item.href}>
                <RelatedMedia>
                  <Image
                    src={item.image}
                    alt={t(`categories.${item.id}.title`)}
                    fill
                    sizes="(max-width: 640px) 100vw, 280px"
                    style={{ objectFit: 'cover' }}
                  />
                </RelatedMedia>
                <RelatedInfo>
                  <span>{t(`badges.${item.badgeKey}`)}</span>
                  <strong>{t(`categories.${item.id}.title`)}</strong>
                </RelatedInfo>
              </RelatedCard>
            ))}
          </RelatedGrid>
        </Container>
      </RelatedSection>

      <FeedbackWrapper>
        <FeedbackSection id="order-form" prefilledMessage={prefilledMessage} />
      </FeedbackWrapper>
    </>
  );
};

export default ProductDetailSection;

const HeroSection = styled.section`
  padding: 36px 0 48px;
  color: var(--mainColor);
`;

const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 24px;
  font-size: 0.94rem;
  font-weight: 600;
  color: var(--mutedColor);
  transition: color var(--transitionDuration) ease;

  &:hover {
    color: var(--secondaryColor);
  }
`;

const HeroGrid = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
  gap: 40px;
  align-items: center;

  @media screen and (max-width: 900px) {
    grid-template-columns: 1fr;
    gap: 28px;
  }
`;

const HeroMedia = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  border-radius: var(--radius);
  overflow: hidden;
  border: 1px solid var(--borderSubtle);
  box-shadow: var(--darkShadow);
  background: var(--surfaceElevated);
`;

const HeroContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;

  h2 {
    margin: 0;
    font-size: 2rem;
    line-height: 1.2;
    color: var(--mainColor);
  }
`;

const BadgeLabel = styled.span`
  font-size: 0.8rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--secondaryColor);
`;

const HeroDescription = styled.p`
  margin: 0;
  font-size: 1.04rem;
  line-height: 1.6;
  color: var(--serviceTextColor);
`;

const SpecsBox = styled.dl`
  margin: 6px 0;
  padding: 18px;
  border-radius: var(--radius);
  background: var(--surfaceElevated);
  border: 1px solid var(--borderSubtle);
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const SpecRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 0.94rem;
  line-height: 1.45;
`;

const SpecKey = styled.dt`
  font-weight: 700;
  color: var(--mutedColor);
`;

const SpecVal = styled.dd`
  margin: 0;
  color: var(--mainColor);
`;

const HeroActions = styled.div`
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 18px;
  margin-top: 6px;
`;

const PrimaryButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-family: inherit;
  font-size: 0.98rem;
  font-weight: 700;
  padding: 13px 26px;
  border: none;
  border-radius: var(--borderRadius);
  background: var(--secondaryGrad);
  color: #ffffff;
  text-shadow: var(--darkShadow);
  cursor: pointer;
  box-shadow: var(--darkShadow);
  transition:
    transform var(--transitionDuration) ease,
    filter var(--transitionDuration) ease;

  &:hover {
    filter: brightness(1.06);
    transform: translateY(-1px);
  }
`;

const SecondaryAnchorButton = styled.button`
  appearance: none;
  background: transparent;
  border: none;
  padding: 8px 4px;
  font-family: inherit;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.96rem;
  font-weight: 600;
  color: var(--mutedColor);
  cursor: pointer;
  transition:
    color var(--transitionDuration) ease,
    gap var(--transitionDuration) ease;

  &:hover {
    color: var(--secondaryColor);
    gap: 10px;
  }
`;

const CalculatorSection = styled.section`
  padding: 48px 0;
  background: var(--contrastGrad);
  border-top: 1px solid var(--borderSubtle);
  border-bottom: 1px solid var(--borderSubtle);
`;

const ComingSoonBox = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 24px;
  padding: 28px;
  border-radius: var(--radius);
  background: var(--surfaceBg);
  border: 1px dashed rgba(212, 175, 55, 0.5);
  box-shadow: var(--darkShadow);

  h3 {
    margin: 0 0 6px;
    font-size: 1.25rem;
    color: var(--mainColor);
  }

  p {
    margin: 0;
    max-width: 600px;
    font-size: 0.96rem;
    line-height: 1.5;
    color: var(--mutedColor);
  }
`;

const CalculatorIconWrap = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: var(--borderRadius);
  background: var(--surfaceElevated);
  color: var(--secondaryColor);
  border: 1px solid var(--borderSubtle);
  flex-shrink: 0;
`;

const OutlineButton = styled.button`
  font-family: inherit;
  font-size: 0.95rem;
  font-weight: 600;
  padding: 12px 22px;
  border-radius: var(--borderRadius);
  background: transparent;
  color: var(--mainColor);
  border: 2px solid var(--secondaryColor);
  cursor: pointer;
  transition:
    background var(--transitionDuration) ease,
    color var(--transitionDuration) ease;

  &:hover {
    background: var(--secondaryGrad);
    color: #ffffff;
    text-shadow: var(--darkShadow);
  }
`;

const EeatSection = styled.section`
  padding: 60px 0;
  color: var(--mainColor);
  scroll-margin-top: 90px;
`;

const EeatHeader = styled.div`
  max-width: 820px;
  margin-bottom: 36px;

  h2 {
    margin: 6px 0 12px;
    font-size: 1.85rem;
    line-height: 1.25;
    color: var(--mainColor);
  }
`;

const EeatIntro = styled.p`
  margin: 0;
  font-size: 1.03rem;
  line-height: 1.65;
  color: var(--serviceTextColor);
`;

const EeatGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;

  @media screen and (max-width: 820px) {
    grid-template-columns: 1fr;
    gap: 18px;
  }
`;

const EeatCard = styled.article`
  display: flex;
  gap: 16px;
  padding: 24px;
  border-radius: var(--radius);
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  box-shadow: var(--darkShadow);
`;

const EeatIconWrap = styled.div`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--borderRadius);
  background: var(--surfaceElevated);
  color: var(--secondaryColor);
  border: 1px solid rgba(212, 175, 55, 0.3);
  flex-shrink: 0;
`;

const EeatCardContent = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;

  h3 {
    margin: 0;
    font-size: 1.15rem;
    line-height: 1.3;
    color: var(--mainColor);
  }

  p {
    margin: 0;
    font-size: 0.96rem;
    line-height: 1.6;
    color: var(--serviceTextColor);
  }
`;

const EeatPillarLabel = styled.span`
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--secondaryColor);
`;

const EeatFooterNote = styled.div`
  margin-top: 28px;
  padding: 18px 24px;
  width: 100%;
  box-sizing: border-box;
  border-radius: var(--radius);
  background: var(--surfaceElevated);
  border: 1px solid var(--borderSubtle);
  text-align: center;

  span {
    display: block;
    width: 100%;
    font-size: 0.94rem;
    line-height: 1.5;
    color: var(--mutedColor);
  }
`;

const RelatedSection = styled.section`
  padding: 48px 0 56px;
  background: var(--contrastGrad);
  border-top: 1px solid var(--borderSubtle);
`;

const RelatedHeading = styled.h2`
  margin: 0 0 24px;
  font-size: 1.5rem;
  color: var(--mainColor);
`;

const RelatedGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 20px;

  @media screen and (max-width: 1024px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media screen and (max-width: 520px) {
    grid-template-columns: 1fr;
  }
`;

const RelatedCard = styled(Link)`
  display: flex;
  flex-direction: column;
  border-radius: var(--radius);
  overflow: hidden;
  background: var(--surfaceBg);
  border: 1px solid var(--borderSubtle);
  box-shadow: var(--darkShadow);
  transition:
    border-color 0.3s ease,
    transform 0.3s ease;

  &:hover {
    border-color: var(--secondaryColor);
    transform: translateY(-2px);
  }
`;

const RelatedMedia = styled.div`
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  background: var(--surfaceElevated);
`;

const RelatedInfo = styled.div`
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;

  span {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--secondaryColor);
  }

  strong {
    font-size: 0.98rem;
    line-height: 1.3;
    color: var(--mainColor);
  }
`;

const FeedbackWrapper = styled.div`
  background: var(--surfaceBg);
  border-top: 1px solid var(--borderSubtle);
  padding-top: 24px;
  padding-bottom: 12px;
`;
