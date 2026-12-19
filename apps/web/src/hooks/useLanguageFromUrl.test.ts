import { renderHook } from '@testing-library/react';
import { useLanguageFromUrl } from './useLanguageFromUrl';
import { useTranslation } from '@tmc/ui';

jest.mock('@tmc/ui', () => ({
  useTranslation: jest.fn(() => ({
    setLanguage: jest.fn(),
  })),
}));

describe('useLanguageFromUrl', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
    jest.clearAllMocks();
  });

  it('should set language from URL param', () => {
    window.history.pushState({}, '', '/?lang=es');
    const { setLanguage } = useTranslation();
    renderHook(() => useLanguageFromUrl());
    expect(setLanguage).toHaveBeenCalledWith('es');
  });

  it('should ignore invalid language params', () => {
    window.history.pushState({}, '', '/?lang=xx');
    const { setLanguage } = useTranslation();
    renderHook(() => useLanguageFromUrl());
    expect(setLanguage).not.toHaveBeenCalled();
  });

  it('should do nothing when no language param', () => {
    const { setLanguage } = useTranslation();
    renderHook(() => useLanguageFromUrl());
    expect(setLanguage).not.toHaveBeenCalled();
  });
});
