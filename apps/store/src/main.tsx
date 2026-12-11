import { hydrateSite } from '@tmc/site-kit';
import { site } from './config';
import './index.css';

const container = document.getElementById('root');
if (container) hydrateSite(site, container);
