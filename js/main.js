import { initOverview } from './overview.js';
import { initPlayer } from './player.js';

initPlayer(document.querySelector('[data-player]'));
initOverview(document.querySelector('[data-overview]'));
