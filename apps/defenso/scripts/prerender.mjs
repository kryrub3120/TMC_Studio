import { prerender } from '@tmc/site-kit/prerender';

await prerender(new URL('..', import.meta.url), { library: 'defence', drillPages: true, blog: 'defence' });
