import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mailtoLink, validate } from '../../js/validation.js';

test('leere Felder und reine Leerzeichen werden abgewiesen', () => {
  for (const field of ['name', 'email', 'message']) {
    assert.notEqual(validate(field, '   '), '');
  }
});

test('E-Mail-Adresse verlangt eine gültige Domain', () => {
  assert.equal(validate('email', 'name@firma.ch'), '');
  assert.notEqual(validate('email', 'name@firma'), '');
});

test('Sonderzeichen und Zeilenumbrüche bleiben im mailto-Link erhalten', () => {
  const url = new URL(mailtoLink('a@b.ch', { name: 'Zoë & Co', email: 'z@b.ch', message: 'Grüezi?\nBis bald' }));
  assert.equal(url.searchParams.get('subject'), 'Nachricht von Zoë & Co');
  assert.equal(url.searchParams.get('body'), 'Grüezi?\nBis bald\n\nZoë & Co\nz@b.ch');
});
