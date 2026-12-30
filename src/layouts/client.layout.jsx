'use client';

import Footer from '@/components/footer';
import LoadingComponent from '@/components/loading/component';
import Navbar from '@/components/navbar';
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from 'react';
import { useLocale } from 'next-intl';
import { getPathname, routing, usePathname } from '@/i18n/routing';
import {
  LOCALE_STORAGE_KEY,
  detectPreferredLocale,
  getStoredLocale,
  setStoredLocale,
  subscribeToTheme,
  syncThemeFromStorage,
} from '@/lib/preferences';

const emptySubscribe = () => () => {};

const redirectToLocale = (targetLocale, pathname) => {
  const localizedPath = getPathname({ locale: targetLocale, href: pathname });
  const normalizedPath = localizedPath.endsWith('/') ? localizedPath : `${localizedPath}/`;
  const targetUrl = `${normalizedPath}${window.location.search}${window.location.hash}`;
  window.location.replace(targetUrl);
};

const ClientLayout = ({ children }) => {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const currentLocale = useLocale();
  const pathname = usePathname();
  const hasCheckedLocaleRef = useRef(false);

  useLayoutEffect(() => {
    syncThemeFromStorage();
    return subscribeToTheme(syncThemeFromStorage);
  }, []);

  useLayoutEffect(() => {
    if (!isClient || hasCheckedLocaleRef.current) return;
    hasCheckedLocaleRef.current = true;

    const storedLocale = getStoredLocale();

    if (!storedLocale) {
      const initialLocale = currentLocale !== routing.defaultLocale ? currentLocale : detectPreferredLocale();
      setStoredLocale(initialLocale);
      if (initialLocale !== currentLocale) {
        redirectToLocale(initialLocale, pathname);
      }
      return;
    }

    if (storedLocale !== currentLocale) {
      redirectToLocale(storedLocale, pathname);
    }
  }, [isClient, currentLocale, pathname]);

  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key !== LOCALE_STORAGE_KEY) return;
      const nextLocale = getStoredLocale();
      if (nextLocale && nextLocale !== currentLocale) {
        redirectToLocale(nextLocale, pathname);
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [currentLocale, pathname]);

  return !isClient ? (
    <LoadingComponent />
  ) : (
    <>
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  );
};

export default ClientLayout;
