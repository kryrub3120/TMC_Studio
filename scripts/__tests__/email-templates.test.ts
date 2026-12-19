import { readFile, readdir } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

const directory = new URL('../../docs/content-sites/emails/', import.meta.url);

const LANGUAGES = ['pl', 'en', 'es'] as const;

/** Templates 2, 3, 4, 6 and 7 from IMPLEMENTATION_PLAN §10. */
const TEMPLATES = [
  { id: '2-welcome', campaign: 'welcome', variables: ['plan_name', 'cta_label', 'base_url'] },
  { id: '3-trial-ending', campaign: 'trial_ending', variables: ['plan_name', 'first_payment_amount', 'first_payment_date', 'card_brand', 'card_last4', 'portal_url'] },
  { id: '4-payment-failed', campaign: 'payment_failed', variables: ['plan_name', 'amount_due', 'retry_date', 'portal_url'] },
  { id: '6-account-deleted', campaign: 'account_deleted', variables: ['base_url'] },
  { id: '7-cancellation-scheduled', campaign: 'cancellation', variables: ['plan_name', 'access_until', 'portal_url'] },
] as const;

/** Every template carries the brand, the language and the button colours. */
const SHARED_VARIABLES = ['site_name', 'accent_color', 'button_text_color', 'lang'];

/**
 * Only the welcome message offers an unsubscribe link. Templates 3 and 4 are payment
 * messages and template 6 is the last message to the address, so none of them carries one.
 */
const UNSUBSCRIBE_TEMPLATES = new Set(['2-welcome']);

const OUR_DOMAINS = ['rondopedia.com', 'throwinpedia.com', 'tmcstudio.app', 'tacticsmadeclear.store'];

function variablesIn(source: string): string[] {
  return [...source.matchAll(/\{\{\s*([a-z][a-z0-9_]*)\s*\}\}/g)].map((match) => match[1]);
}

function linksIn(source: string): string[] {
  return [...source.matchAll(/href="([^"]+)"/g)].map((match) => match[1]);
}

describe('transactional e-mail templates', () => {
  it('ships HTML and plain text for every template in every language', async () => {
    const files = await readdir(directory);
    for (const template of TEMPLATES) {
      for (const language of LANGUAGES) {
        expect(files).toContain(`${template.id}.${language}.html`);
        expect(files).toContain(`${template.id}.${language}.txt`);
      }
    }
  });

  for (const template of TEMPLATES) {
    for (const language of LANGUAGES) {
      describe(`${template.id} (${language})`, () => {
        const html = readFile(new URL(`${template.id}.${language}.html`, directory), 'utf8');
        const text = readFile(new URL(`${template.id}.${language}.txt`, directory), 'utf8');

        it('declares the language and the 600 px table layout', async () => {
          const source = await html;
          expect(source).toContain(`<html lang="${language}"`);
          expect(source).toContain('max-width:600px');
          expect(source).toContain('role="presentation"');
        });

        it('uses only the documented variables', async () => {
          const allowed = new Set([
            ...SHARED_VARIABLES,
            ...template.variables,
            ...(UNSUBSCRIBE_TEMPLATES.has(template.id) ? ['unsubscribe_url'] : []),
          ]);
          const used = new Set([...variablesIn(await html), ...variablesIn(await text)]);
          expect([...used].filter((name) => !allowed.has(name))).toEqual([]);
        });

        it('uses every variable the template needs', async () => {
          const used = new Set(variablesIn(await html));
          for (const name of [...SHARED_VARIABLES, ...template.variables]) {
            expect(used, `${template.id}.${language}.html is missing {{${name}}}`).toContain(name);
          }
        });

        it('keeps the same variables in the plain-text version', async () => {
          const htmlVariables = new Set(variablesIn(await html));
          const textVariables = new Set(variablesIn(await text));
          expect([...textVariables].filter((name) => !htmlVariables.has(name))).toEqual([]);
        });

        it('tags every link to our own pages with UTM', async () => {
          const links = linksIn(await html).filter((href) => OUR_DOMAINS.some((domain) => href.includes(domain)));
          expect(links.length).toBeGreaterThan(0);
          for (const href of links) {
            expect(href, `${href} has no utm_source`).toContain('utm_source=postmark');
            expect(href, `${href} has no utm_medium`).toContain('utm_medium=email');
            expect(href, `${href} has no utm_campaign`).toContain(`utm_campaign=${template.campaign}`);
            expect(href, `${href} has no utm_content`).toContain('utm_content={{lang}}');
          }
        });

        it('leaves the Stripe portal link without UTM', async () => {
          const portal = linksIn(await html).filter((href) => href.includes('billing.stripe.com'));
          for (const href of portal) expect(href).not.toContain('utm_');
        });

        it('ships no images, so it renders with images blocked', async () => {
          expect(await html).not.toContain('<img');
        });

        it('has a dark-mode block for the card', async () => {
          const source = await html;
          expect(source).toContain('prefers-color-scheme: dark');
          expect(source).toContain('[data-ogsc]');
        });

        it('links the unsubscribe page only where it is expected', async () => {
          const source = await html;
          if (UNSUBSCRIBE_TEMPLATES.has(template.id)) {
            expect(source).toContain('{{unsubscribe_url}}');
          } else {
            expect(source).not.toContain('{{unsubscribe_url}}');
          }
        });
      });
    }
  }

  it('documents every template and variable in the README', async () => {
    const readme = await readFile(new URL('README.md', directory), 'utf8');
    for (const template of TEMPLATES) {
      expect(readme).toContain(template.id);
      expect(readme).toContain(template.campaign);
      for (const name of template.variables) expect(readme).toContain(name);
    }
    for (const name of SHARED_VARIABLES) expect(readme).toContain(name);
  });
});
