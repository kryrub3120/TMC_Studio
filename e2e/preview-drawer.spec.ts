/**
 * A deploy preview gets Netlify's drawer: a fixed, 48 px frame over the foot of the page.
 * The CSP leaves it blank, so on a phone it swallowed the taps of the bottom bar unseen.
 */
import { test, expect } from '@playwright/test';
import { openBoard, useCloudUser } from './cloud-board';

test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });

test("Netlify's preview drawer does not cover the phone's bottom bar", async ({ page }) => {
  await useCloudUser(page, 'dev-e2e-phone');
  await openBoard(page);
  // The markup and the styles that Netlify's script gives it.
  await page.evaluate(() => {
    const host = document.createElement('div');
    host.setAttribute('data-netlify-deploy-id', 'test');
    host.style.cssText = 'position:fixed;bottom:0;left:0;padding:0;margin:0;z-index:2147483647';
    const frame = document.createElement('iframe');
    frame.style.cssText = 'display:block;border:0;height:48px;width:100vw';
    host.appendChild(frame);
    document.body.appendChild(host);
  });
  await page.getByTestId('phone-add').tap();
  await expect(page.getByTestId('phone-tools')).toHaveAttribute('data-row', 'add');
});
