import { initContact } from './contact.js';
import { initNavigation } from './navigation.js';
import { initOverview } from './overview.js';
import { initPlayer } from './player.js';
import { initProject } from './project.js';

initPlayer(document.querySelector('[data-player]'));
initOverview(document.querySelector('[data-overview]'));
initProject(document.querySelector('[data-project]'));
initContact(document.querySelector('[data-contact]'));
initNavigation(document.querySelector('.site-nav'));
