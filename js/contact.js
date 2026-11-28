import { fields, mailtoLink, validate } from './validation.js';

export function initContact(form) {
  if (!form) return;

  const status = form.querySelector('[data-contact-status]');
  const counter = form.querySelector('[data-counter]');
  // Zieladresse direkt aus dem Text übernehmen, damit sie nur an einer Stelle gepflegt wird.
  const recipient = document.querySelector('[data-contact-address]').textContent;

  function validateField(field) {
    const input = form.elements[field];
    const error = validate(field, input.value);
    document.getElementById(`${field}-fehler`).textContent = error;
    input.setAttribute('aria-invalid', String(Boolean(error)));
    return !error;
  }

  for (const field of fields) {
    const input = form.elements[field];
    input.addEventListener('blur', () => {
      if (input.value) validateField(field);
    });
    // Fehlermeldung sofort wegräumen, sobald die Eingabe passt.
    input.addEventListener('input', () => {
      if (input.getAttribute('aria-invalid') === 'true') validateField(field);
    });
  }

  function updateCounter() {
    const { value, maxLength } = form.elements.message;
    counter.textContent = `${value.length} von ${maxLength} Zeichen`;
  }

  form.elements.message.addEventListener('input', updateCounter);
  // Bei Back-Navigation stellt der Browser Text ohne input-Event wieder her.
  window.addEventListener('pageshow', updateCounter);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const invalid = fields.filter((field) => !validateField(field));
    if (invalid.length) {
      status.textContent = '';
      form.elements[invalid[0]].focus();
      return;
    }

    const data = Object.fromEntries(new FormData(form));
    window.location.href = mailtoLink(recipient, data);
    status.textContent = `Falls sich nichts öffnet: Schreib direkt an ${recipient}.`;
  });
}
