const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const rules = {
  name(value) {
    return value ? '' : 'Bitte gib deinen Namen ein.';
  },
  email(value) {
    if (!value) return 'Bitte gib deine E-Mail-Adresse ein.';
    if (!EMAIL_PATTERN.test(value)) {
      return 'Bitte gib eine gültige E-Mail-Adresse ein, zum Beispiel name@firma.ch.';
    }
    return '';
  },
  message(value) {
    if (!value) return 'Bitte schreib eine Nachricht.';
    if (value.length < 10) return 'Bitte schreib etwas mehr, mindestens 10 Zeichen.';
    return '';
  },
};

export const fields = Object.keys(rules);

export function validate(field, value) {
  return rules[field](value.trim());
}

export function mailtoLink(to, { name, email, message }) {
  const subject = encodeURIComponent(`Nachricht von ${name.trim()}`);
  const body = encodeURIComponent(`${message.trim()}\n\n${name.trim()}\n${email.trim()}`);
  return `mailto:${to}?subject=${subject}&body=${body}`;
}
