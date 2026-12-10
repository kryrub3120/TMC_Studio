import { hydrateSite } from '@tmc/site-kit';
import { site } from './site';
import './index.css';

const container = document.getElementById('root');
if (container) {
  hydrateSite(site, container);
}
