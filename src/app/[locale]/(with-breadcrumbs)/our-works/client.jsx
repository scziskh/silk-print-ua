'use client';

import React, { useState, useCallback, useMemo } from 'react';
import Image from 'next/image';
import styled from 'styled-components';
import { useTranslations } from 'next-intl';
import Container from '@/layouts/container';
import ModalSlider from '@/components/gallery';
import { works } from '@/configs/works';

export default function OurWorksClient() {
  const tWorks = useTranslations('WorksList');
  const tPages = useTranslations('PagesName');

  const images = useMemo(() => works.map((slug) => `/assets/works/${slug}.webp`), []);

  const [modal, setModal] = useState({
    isOpen: false,
    currentIndex: 0,
  });

  const handleOpenModal = useCallback((index) => {
    setModal({
      isOpen: true,
      currentIndex: index,
    });
  }, []);

  const handleCloseModal = useCallback(() => {
    setModal((prev) => ({ ...prev, isOpen: false }));
  }, []);

  const handlePrev = useCallback(() => {
    setModal((prev) => ({
      ...prev,
      currentIndex: prev.currentIndex === 0 ? images.length - 1 : prev.currentIndex - 1,
    }));
  }, [images.length]);

  const handleNext = useCallback(() => {
    setModal((prev) => ({
      ...prev,
      currentIndex: prev.currentIndex === images.length - 1 ? 0 : prev.currentIndex + 1,
    }));
  }, [images.length]);

  const currentSlug = works[modal.currentIndex];
  const currentImageTitle = currentSlug && tWorks.has(`${currentSlug}.title`) ? tWorks(`${currentSlug}.title`) : '';
  const currentImageAlt = currentSlug && tWorks.has(`${currentSlug}.alt`) ? tWorks(`${currentSlug}.alt`) : '';

  return (
    <PageSection>
      <Container>
        <WorksGrid>
          {works.map((slug, idx) => {
            const alt = tWorks.has(`${slug}.alt`) ? tWorks(`${slug}.alt`) : slug;
            const title = tWorks.has(`${slug}.title`) ? tWorks(`${slug}.title`) : alt;

            return (
              <WorkCard key={slug} type="button" onClick={() => handleOpenModal(idx)} aria-label={alt}>
                <Image
                  src={`/assets/works/${slug}.webp`}
                  alt={alt}
                  title={title}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  priority={idx < 6}
                  style={{ objectFit: 'cover' }}
                />
              </WorkCard>
            );
          })}
        </WorksGrid>
      </Container>

      <ModalSlider
        isOpen={modal.isOpen}
        images={images}
        currentIndex={modal.currentIndex}
        categoryTitle={tPages('our-works.short')}
        imageTitle={currentImageTitle}
        imageAlt={currentImageAlt}
        onClose={handleCloseModal}
        onPrev={handlePrev}
        onNext={handleNext}
      />
    </PageSection>
  );
}

const PageSection = styled.main`
  padding: 48px 0 64px;
`;

const WorksGrid = styled.div`
  width: 100%;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: calc(var(--gap) - 12px);

  @media screen and (max-width: 1024px) {
    grid-template-columns: repeat(2, 1fr);
    gap: calc(var(--gap) - 16px);
  }

  @media screen and (max-width: 640px) {
    grid-template-columns: 1fr;
  }
`;

const WorkCard = styled.button`
  background: var(--contrastGrad);
  padding: 0;
  cursor: pointer;
  display: flex;
  position: relative;
  aspect-ratio: 1 / 1;
  overflow: hidden;
  border-radius: var(--radius);
  width: 100%;
  font-family: inherit;
  border: 1px solid transparent;
  transition:
    border-color 0.3s ease,
    box-shadow 0.3s ease;

  img {
    transition: transform 0.35s ease;
  }

  &:hover {
    border-color: var(--secondaryColor);
    box-shadow: var(--darkShadow);

    img {
      transform: scale(1.06);
    }
  }

  &:focus-visible {
    outline: 2px solid var(--secondaryColor);
    outline-offset: 4px;
  }
`;
