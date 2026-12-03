import { initContact } from './contact.js';
import { initNavigation } from './navigation.js';
import { initOverview } from './overview.js';
import { initPlayer } from './player.js';

initPlayer(document.querySelector('[data-player]'));
initOverview(document.querySelector('[data-overview]'));
initContact(document.querySelector('[data-contact]'));
initNavigation(document.querySelector('.site-nav'));
