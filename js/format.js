const monthFormatter = new Intl.DateTimeFormat('de-CH', {
  month: 'short',
  year: 'numeric',
});

export function formatDate(date) {
  const [year, monthNumber] = date.split('-').map(Number);
  if (!monthNumber) return String(year);
  return monthFormatter.format(new Date(year, monthNumber - 1));
}

export function formatPeriod({ kind, begin, end, to, until }) {
  if (kind === 'certificate') return formatDate(begin);
  if (!end) return `seit ${formatDate(begin)}`;

  const suffix = to > until ? ' (geplant)' : '';
  return `${formatDate(begin)} bis ${formatDate(end)}${suffix}`;
}

export function plural(count, one, many) {
  return `${count} ${count === 1 ? one : many}`;
}

export function formatMonths(months) {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  const parts = [];
  if (years) parts.push(plural(years, 'Jahr', 'Jahre'));
  if (rest) parts.push(`${rest} Mt.`);
  return parts.join(' ');
}
