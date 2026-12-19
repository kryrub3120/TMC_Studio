import { useEffect } from 'react';
import { useTranslation } from '@tmc/ui';

/**
 * Reads language from URL param 'lang' and sets it using useTranslation
 * Only handles 'pl', 'en', and 'es' values
 * Runs once on component mount
 */
export function useLanguageFromUrl() {
  const { setLanguage } = useTranslation();

  useEffect(() => {
    const lang = new URLSearchParams(window.location.search).get('lang');
    if (['pl', 'en', 'es'].includes(lang)) {
      setLanguage(lang);
    }
  }, [setLanguage]);
}
