export interface LegalSection {
  title: string;
  paragraphs?: string[];
  items?: string[];
}

export interface LegalDoc {
  title: string;
  intro: string;
  sections: LegalSection[];
}

export interface LegalContent {
  updated: string;
  back: string;
  terms: LegalDoc;
  privacy: LegalDoc;
  cookies: LegalDoc & { changeConsent: string };
  refunds: LegalDoc;
  legalNotice: Record<
    'title' | 'intro' | 'providerTitle' | 'registeredAt' | 'contactTitle' | 'contactBody' | 'vatTitle' | 'vatBody' | 'responsibleTitle' | 'responsibleBody',
    string
  >;
  accessibility: Record<'title' | 'commitmentTitle' | 'commitmentBody' | 'statusTitle' | 'statusBody' | 'feedbackTitle' | 'feedbackBody', string>;
}
