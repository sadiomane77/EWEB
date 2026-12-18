import { el } from './dom.js';
import { formatDay, formatPercent, plural } from './format.js';
import { loadCommits, loadProject } from './github-api.js';

export async function initProject(root) {
  if (!root) return;

  const status = root.querySelector('[data-project-status]');
  const languages = root.querySelector('[data-languages]');
  const commitList = root.querySelector('[data-commits]');
  const pager = root.querySelector('[data-pager]');
  const pageLabel = root.querySelector('[data-page]');
  const newerBtn = root.querySelector('[data-newer]');
  const olderBtn = root.querySelector('[data-older]');

  let current = 1;
  let loading = false;

  function showError(error) {
    console.error(error);
    status.textContent = 'GitHub antwortet gerade nicht. Der ganze Verlauf steht im Repository.';
  }

  function renderSummary(project) {
    status.textContent = `${plural(project.commitCount, 'Commit', 'Commits')}, zuletzt am ${formatDay(project.updated)}.`;
    languages.replaceChildren(...project.languages.map(({ name, share }) => {
      const item = el(
        'li',
        { class: 'language' },
        el('span', { class: 'language__name' }, name),
        el('span', { class: 'language__value' }, formatPercent(share)),
        el('span', { class: 'language__bar', 'aria-hidden': 'true' }),
      );
      // Über das CSSOM gesetzt, weil die CSP style-Attribute blockiert
      item.style.setProperty('--share', share);
      return item;
    }));
  }

  function renderCommits({ page, lastPage, commits }) {
    current = page;
    commitList.replaceChildren(...commits.map(({ title, date, url }) => el(
      'li',
      { class: 'commit' },
      el('time', { class: 'commit__date', datetime: date }, formatDay(date)),
      el('a', { href: url }, title),
    )));
    pageLabel.textContent = `Seite ${page} von ${lastPage}`;
    newerBtn.disabled = page <= 1;
    olderBtn.disabled = page >= lastPage;
    pager.hidden = lastPage <= 1;
  }

  async function turnPage(step, button, otherButton) {
    if (loading) return;
    loading = true;
    try {
      renderCommits(await loadCommits(current + step));
      if (button.disabled) otherButton.focus(); // Fokus nicht auf dem gesperrten Button verlieren
    } catch (error) {
      showError(error);
    } finally {
      loading = false;
    }
  }

  newerBtn.addEventListener('click', () => turnPage(-1, newerBtn, olderBtn));
  olderBtn.addEventListener('click', () => turnPage(1, olderBtn, newerBtn));

  try {
    const [project, firstPage] = await Promise.all([loadProject(), loadCommits(1)]);
    renderSummary(project);
    renderCommits(firstPage);
    root.querySelector('[data-project-content]').hidden = false;
  } catch (error) {
    showError(error);
  }
}
