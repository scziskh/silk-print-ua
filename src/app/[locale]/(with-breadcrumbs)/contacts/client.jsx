'use client';

import React, { useState } from 'react';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import styled from 'styled-components';
import { useLocale, useTranslations } from 'next-intl';
import Container from '@/layouts/container';
import Input from '@/components/form-elements/input';
import TextArea from '@/components/form-elements/textarea';
import FileInput from '@/components/form-elements/file.input';
import Button from '@/components/form-elements/button';
import IconLink from '@/components/icon-label/icon-link';
import IconText from '@/components/icon-label/icon-text';
import { useGetContactsQuery } from '@/store/api/contacts.api';
import { getFormatedPhone } from '@/helpers/formatedPhone';

const DEFAULT_EMAIL = 'sale@silk-print.com.ua';
const DEFAULT_PHONE = '+380932852262';
const MAPS_LINK = 'https://maps.app.goo.gl/yantv8MuC9VwKbUp9';

export default function ContactsClient() {
  const locale = useLocale();
  const t = useTranslations('ContactsPage');
  const tFeedback = useTranslations('Feedback');
  const { data } = useGetContactsQuery();

  const [submitted, setSubmitted] = useState(false);

  const methods = useForm({
    defaultValues: {
      name: '',
      email: '',
      message: '',
      files: null,
    },
  });

  const watchedFiles = useWatch({ control: methods.control, name: 'files' });
  const selectedFileName = watchedFiles?.[0]?.name;

  const email = data?.email || DEFAULT_EMAIL;
  const phone = data?.phone || DEFAULT_PHONE;

  const onSubmit = () => {
    setSubmitted(true);
    methods.reset();
  };

  const mapEmbedUrl = `https://maps.google.com/maps?q=Silk+Print,+Demiivskyi+Lane+7,+Kyiv&t=&z=16&ie=UTF8&iwloc=&output=embed&hl=${locale}`;

  return (
    <PageMain>
      <Container>
        <TopGrid>
          <FormColumn>
            <h2>{t('formTitle')}</h2>
            <FormProvider {...methods}>
              <StyledForm onSubmit={methods.handleSubmit(onSubmit)}>
                <Input type="text" name="name" placeholder={tFeedback('name')} aria-label={tFeedback('name')} required />
                <Input type="email" name="email" placeholder={tFeedback('email')} aria-label={tFeedback('email')} required />
                <CompactTextArea name="message" placeholder={t('messagePlaceholder')} aria-label={t('messagePlaceholder')} required />
                <FileInput name="files" label={selectedFileName ?? tFeedback('files')} control={methods.control} aria-label={tFeedback('files')} />
                <SubmitRow>
                  <Button type="submit" label={tFeedback('button')} aria-label={tFeedback('button')} />
                </SubmitRow>
                {submitted && <SuccessMessage role="status">{t('successMessage')}</SuccessMessage>}
              </StyledForm>
            </FormProvider>
          </FormColumn>

          <InfoColumn>
            <InfoBlock>
              <h2>{t('contactsTitle')}</h2>
              <ContactList>
                <IconLink icon="mail" href={`mailto:${email}`}>
                  {email}
                </IconLink>
                <IconLink icon="phone" href={`tel:${phone}`}>
                  {getFormatedPhone(phone)}
                </IconLink>
                <IconLink icon="location" href={MAPS_LINK} target="_blank" rel="noopener noreferrer">
                  {t('address')}
                </IconLink>
              </ContactList>
            </InfoBlock>

            <InfoBlock>
              <h2>{t('scheduleTitle')}</h2>
              <ContactList>
                <IconText icon="calendar">{t('workDays')}</IconText>
                <IconText icon="time">{t('workHours')}</IconText>
              </ContactList>
            </InfoBlock>
          </InfoColumn>
        </TopGrid>

        <MapWrapper>
          <iframe title={t('mapTitle')} src={mapEmbedUrl} loading="lazy" referrerPolicy="no-referrer-when-downgrade" allowFullScreen />
        </MapWrapper>
      </Container>
    </PageMain>
  );
}

const PageMain = styled.main`
  padding: 60px 0 64px;
  color: var(--mainColor);

  h2 {
    margin: 0 0 20px;
    font-size: 1.5em;
    font-weight: 800;
    color: var(--mainColor);
  }
`;

const TopGrid = styled.div`
  display: grid;
  grid-template-columns: 1.05fr 1fr;
  gap: 64px;
  align-items: start;

  @media (max-width: 900px) {
    gap: 40px;
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 36px;
  }
`;

const FormColumn = styled.section`
  width: 100%;
`;

const StyledForm = styled.form`
  display: flex;
  flex-direction: column;
`;

const CompactTextArea = styled(TextArea)`
  height: 220px;
  min-height: 160px;
`;

const SubmitRow = styled.div`
  display: flex;
  justify-content: flex-start;

  button {
    text-transform: uppercase;
  }
`;

const SuccessMessage = styled.p`
  margin: 8px 0 0;
  color: var(--secondaryColor);
  font-size: 0.95rem;
`;

const InfoColumn = styled.aside`
  display: flex;
  flex-direction: column;
  gap: 40px;
`;

const InfoBlock = styled.div`
  display: flex;
  flex-direction: column;
`;

const ContactList = styled.address`
  display: flex;
  flex-direction: column;
  gap: 18px;
  font-style: normal;

  a {
    color: var(--mainColor);
    text-decoration: none;
    transition: opacity 0.2s ease;

    &:hover {
      opacity: 0.8;
      text-decoration: underline;
    }
  }
`;

const MapWrapper = styled.section`
  margin-top: 48px;
  width: 100%;
  height: 380px;
  border-radius: var(--radius);
  overflow: hidden;
  border: 1px solid var(--borderSubtle);
  box-shadow: var(--darkShadow);
  background: var(--surfaceBg);

  iframe {
    width: 100%;
    height: 100%;
    border: 0;
    display: block;
  }

  @media (max-width: 640px) {
    margin-top: 32px;
    height: 280px;
  }
`;
