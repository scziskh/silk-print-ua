'use client';

import React from 'react';
import Image from 'next/image';
import styled from 'styled-components';
import { useTranslations } from 'next-intl';
import Container from '@/layouts/container';
import { ServiceFaq } from '@/components/faq';
import { richTags } from '@/configs/richTags';

export default function StampingClient({ pricingRows, clichePrices }) {
  const t = useTranslations('Services.stamping');
  const tWorks = useTranslations('WorksList');
  const tableRows = Array.isArray(pricingRows) && pricingRows.length > 0 ? pricingRows : t.raw('pricing.rows');
  const minClichePrice = clichePrices?.minPrice ?? t.raw('pricing.fallbackMinCliche');
  const fullClichePrice = clichePrices?.fullPrice ?? t.raw('pricing.fallbackFullCliche');
  const pricingNotes = [
    t('pricing.clicheMinLabel', { price: minClichePrice }),
    t('pricing.clicheFullLabel', { price: fullClichePrice }),
    t('pricing.note'),
  ];

  const galleryImages = [
    {
      src: '/assets/works/vizytky-plike-chornyi-obiemnyi-konhrev-tysnennia-sriblom.webp',
      alt: tWorks('vizytky-plike-chornyi-obiemnyi-konhrev-tysnennia-sriblom.alt'),
    },
    {
      src: '/assets/works/vizytky-perukar-wild-bavovna-blintove-tysnennia.webp',
      alt: tWorks('vizytky-perukar-wild-bavovna-blintove-tysnennia.alt'),
    },
    {
      src: '/assets/works/vizytky-dupleks-plike-bilyi-synii-obiemnyi-konhrev.webp',
      alt: tWorks('vizytky-dupleks-plike-bilyi-synii-obiemnyi-konhrev.alt'),
    },
  ];

  return (
    <Container>
      <PageWrapper>
        <ServiceHeader title={t('hero.title')} price={t('hero.price')} />
        <TextContent>
          <p>{t.rich('hero.description', richTags)}</p>
        </TextContent>
        <Quote>{t.rich('quotes.first', richTags)}</Quote>
        <TextContent>
          <h3>{t('blocks.technology_title')}</h3>
          <p>{t.rich('blocks.technology', richTags)}</p>
        </TextContent>

        <Gallery images={galleryImages} />

        <Quote>{t.rich('quotes.second', richTags)}</Quote>
        <TextContent>
          <h3>{t('blocks.blind_title')}</h3>
          <p>{t.rich('blocks.blind', richTags)}</p>
          <h3>{t('blocks.congrieve_title')}</h3>
          <p>{t.rich('blocks.congrieve', richTags)}</p>
          <h3>{t('features.title')}</h3>
          <ul>
            {t.raw('features.items').map((_, idx) => (
              <li key={idx}>{t.rich(`features.items.${idx}`, richTags)}</li>
            ))}
          </ul>
        </TextContent>
        <PricingTable title={t('pricing.title')} headers={t.raw('pricing.columns')} rows={tableRows} notes={pricingNotes} />
        <ComparisonTable title={t('comparison.title')} headers={t.raw('comparison.headers')} rows={t.raw('comparison.rows')} />
        <ServiceFaq namespace="Services.stamping.faq" />
      </PageWrapper>
    </Container>
  );
}

const ServiceHeader = ({ title, price }) => (
  <HeaderStyled>
    <h2>{title}</h2>
    <span>{price}</span>
  </HeaderStyled>
);

const HeaderStyled = styled.header`
  h2 {
    font-size: 2em;
    padding: 25px 0 0px;
    font-weight: 800;
    margin: 0;
  }
  span {
    display: block;
    font-size: 1.1em;
    padding: 0 0 25px;
  }
`;

const Gallery = ({ images }) => (
  <GalleryStyled>
    <div className="post">
      {images.map((img, idx) => (
        <article key={idx}>
          <div className="item">
            <Image
              src={img.src}
              alt={img.alt}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 800px) 50vw, 33vw"
              priority={idx === 0}
              style={{ objectFit: 'cover' }}
            />
          </div>
        </article>
      ))}
    </div>
  </GalleryStyled>
);

const GalleryStyled = styled.section`
  margin: 20px 0;
  .post {
    display: grid;
    gap: 12px;
    grid-template-columns: repeat(3, 1fr);
  }
  article {
    overflow: hidden;
    aspect-ratio: 1;
    border-radius: 10px;
    cursor: pointer;
    position: relative;
    .item {
      width: 100%;
      height: 100%;
      position: relative;
    }
    img {
      transition: transform 0.25s;
    }
    &:hover img {
      transform: scale(1.3) rotate(10deg);
    }
  }
  @media (max-width: 800px) {
    .post {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  @media (max-width: 640px) {
    .post {
      grid-template-columns: 1fr;
    }
  }
`;

const PageWrapper = styled.main`
  padding: 60px 0 0;
  color: var(--mainColor);

  strong {
    color: var(--strongColor);
    font-weight: 600;
  }
  a {
    color: var(--mainColor);
    text-decoration: none;
    transition: opacity 0.2s;
    &:hover {
      text-decoration: underline;
      opacity: 0.8;
    }
  }
`;

const TextContent = styled.div`
  p {
    margin-bottom: 20px;
    text-align: justify;
    line-height: 1.25;
  }
  h3 {
    font-size: 1.5em;
    padding: 25px 0 10px;
    font-weight: 800;
  }
  ul {
    list-style-type: square;
    padding-left: 40px;
    margin-bottom: 20px;
    li {
      margin-bottom: 5px;
    }
  }
`;

const Quote = styled.blockquote`
  text-transform: uppercase;
  font-size: 1em;
  max-width: 800px;
  text-align: center;
  margin: 30px auto;
  padding: 25px 0;
  border-top: 1px solid var(--secondaryColor);
  border-bottom: 1px solid var(--secondaryColor);
  strong {
    font-weight: 800;
  }
`;

const PricingTable = ({ title, headers, rows, notes = [] }) => (
  <TableWrapper $cols={headers.length}>
    <h3>{title}</h3>
    <div className="d-table">
      <div className="d-tr header">
        {headers.map((h, i) => (
          <div key={i} className="d-td">
            {h}
          </div>
        ))}
      </div>
      {rows.map((row, i) => (
        <div key={i} className="d-tr">
          {row.map((cell, j) => (
            <div key={j} className="d-td">
              {cell}
            </div>
          ))}
        </div>
      ))}
    </div>
    <NotesList>
      {notes.map((note, i) => (
        <small key={i}>{note}</small>
      ))}
    </NotesList>
  </TableWrapper>
);

const NotesList = styled.div`
  margin: 20px 0;
  display: flex;
  flex-direction: column;
  gap: 6px;

  small {
    display: block;
    color: var(--mutedColor);
  }
`;

const TableWrapper = styled.div`
  margin: 40px 0;
  .d-table {
    display: flex;
    flex-direction: column;
    width: 100%;
    border: 1px solid var(--lightColor);
    margin: 14px 0;
  }
  .d-tr {
    display: grid;
    grid-template-columns: repeat(${({ $cols }) => $cols || 3}, 1fr);
    width: 100%;
  }
  .d-tr:not(:last-child) {
    border-bottom: 1px solid var(--lightColor);
  }
  .d-td {
    display: flex;
    justify-content: center;
    align-items: center;
    text-align: center;
    padding: 8px;
    min-height: 40px;
  }
  .d-tr:not(.header) .d-td:not(:last-child) {
    border-right: 1px solid var(--lightColor);
  }
  .header {
    background: var(--contrastGrad);
    font-weight: bold;
    border-bottom: 1px solid var(--lightColor);
  }
  .header .d-td:not(:last-child) {
    border-right: 1px solid var(--lightColor);
  }
`;

const ComparisonTable = ({ title, headers, rows }) => (
  <ComparisonStyled>
    <h3>{title}</h3>
    <div className="table-responsive">
      <div className="b-table">
        <div className="b-tr b-header">
          {headers.map((h, i) => (
            <div key={`th-${i}`} className="b-td">
              <h4>{h}</h4>
            </div>
          ))}
        </div>
        {rows.map((row, i) => (
          <div key={i} className="b-tr data-row">
            {row.map((cell, j) => (
              <div key={`${i}-${j}`} className="b-td">
                {cell}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  </ComparisonStyled>
);

const ComparisonStyled = styled.div`
  margin: 40px 0;

  .table-responsive {
    width: 100%;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;

    &::-webkit-scrollbar {
      height: 6px;
    }
    &::-webkit-scrollbar-thumb {
      background-color: var(--scrollbarThumb);
      border-radius: 4px;
    }
  }

  .b-table {
    display: flex;
    flex-direction: column;
    gap: 2px;
    width: 100%;
    min-width: 650px;
  }

  .b-tr {
    display: grid;
    grid-template-columns: 2.2fr 1fr 1fr 1fr;
    width: 100%;
    background: var(--tableBg);
  }

  .b-td {
    display: flex;
    justify-content: center;
    align-items: center;
    padding: 10px 12px;
    text-align: center;
    min-height: 44px;
    background: transparent;
  }

  .b-table .data-row:nth-child(odd) {
    background: var(--tableOddBg);
  }

  .b-header {
    font-weight: bold;
    background: var(--tableHeaderBg);
    border-bottom: 1px solid var(--borderSubtle);
  }

  .b-td:nth-child(4n + 1) {
    font-weight: 600;
    justify-content: flex-start;
    text-align: left;
  }

  @media (max-width: 768px) {
    h3 {
      font-size: 1.3em;
      margin-bottom: 15px;
    }
    .b-td {
      font-size: 0.9em;
      padding: 8px 10px;
    }
    h4 {
      font-size: 0.95em;
    }
  }
`;
