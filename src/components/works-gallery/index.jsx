'use client';

/*Libs*/
import React, { useState, useCallback, useMemo } from 'react';
import styled from 'styled-components';
import { useTranslations } from 'next-intl';
import SingleWork from './single-work';
import ModalSlider from '../gallery';
import { works } from '@/configs/works';

const WorksGallery = () => {
  const tWorks = useTranslations('WorksList');
  const tPages = useTranslations('PagesName');

  const displayedWorks = works.slice(0, 6);
  const allImages = useMemo(() => works.map((slug) => `/assets/works/${slug}.webp`), []);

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
      currentIndex: prev.currentIndex === 0 ? allImages.length - 1 : prev.currentIndex - 1,
    }));
  }, [allImages.length]);

  const handleNext = useCallback(() => {
    setModal((prev) => ({
      ...prev,
      currentIndex: prev.currentIndex === allImages.length - 1 ? 0 : prev.currentIndex + 1,
    }));
  }, [allImages.length]);

  const currentSlug = works[modal.currentIndex];
  const currentImageTitle = currentSlug && tWorks.has(`${currentSlug}.title`) ? tWorks(`${currentSlug}.title`) : '';
  const currentImageAlt = currentSlug && tWorks.has(`${currentSlug}.alt`) ? tWorks(`${currentSlug}.alt`) : '';

  return (
    <>
      <StyledWorksGallery>
        {displayedWorks.map((item, idx) => (
          <WorkButton
            key={item}
            type="button"
            onClick={() => handleOpenModal(idx)}
            aria-label={tWorks.has(`${item}.alt`) ? tWorks(`${item}.alt`) : item}
          >
            <SingleWork item={item} />
          </WorkButton>
        ))}
      </StyledWorksGallery>

      <ModalSlider
        isOpen={modal.isOpen}
        images={allImages}
        currentIndex={modal.currentIndex}
        categoryTitle={tPages('our-works.short')}
        imageTitle={currentImageTitle}
        imageAlt={currentImageAlt}
        onClose={handleCloseModal}
        onPrev={handlePrev}
        onNext={handleNext}
      />
    </>
  );
};

export default WorksGallery;

const StyledWorksGallery = styled.div`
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

const WorkButton = styled.button`
  background: transparent;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--radius);
  cursor: pointer;
  display: block;
  width: 100%;
  font-family: inherit;
  transition:
    border-color 0.3s ease,
    box-shadow 0.3s ease;

  &:hover {
    border-color: var(--secondaryColor);
    box-shadow: var(--darkShadow);
  }

  &:focus-visible {
    outline: 2px solid var(--secondaryColor);
    outline-offset: 4px;
  }
`;
