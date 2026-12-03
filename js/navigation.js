// Hebt den Navigationspunkt hervor, dessen Sektion gerade in der Viewport-Mitte liegt.
export function initNavigation(nav) {
  if (!nav) return;

  const links = new Map();
  for (const link of nav.querySelectorAll('a')) {
    links.set(link.hash.slice(1), link);
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const link = links.get(entry.target.id);
      if (!link) continue;
      if (entry.isIntersecting) {
        link.setAttribute('aria-current', 'true');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  }, { rootMargin: '-50% 0px -50% 0px' });

  for (const id of links.keys()) {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  }
}
