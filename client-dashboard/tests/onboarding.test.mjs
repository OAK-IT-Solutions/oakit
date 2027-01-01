import test from 'node:test';
import assert from 'node:assert/strict';
import { decideOnboarding } from '../src/features/auth/onboarding.ts';
import {
  getTimezoneGroups,
  getTimezoneLabel,
  isValidTimezone,
  resolveDefaultTimezone,
  validateOptionalPhone,
} from '../src/features/auth/onboarding-timezones.ts';

test('shows the wizard when onboarding_completed is false', () => {
  assert.equal(decideOnboarding({ id: 'u1', onboarding_completed: false }), 'show');
});

test('hides the wizard when onboarding_completed is true', () => {
  assert.equal(decideOnboarding({ id: 'u1', onboarding_completed: true }), 'hide');
});

test('falls back to /auth/me when onboarding_completed is missing (older payload)', () => {
  assert.equal(decideOnboarding({ id: 'u1' }), 'fetch-me');
  assert.equal(decideOnboarding({ id: 'u1', onboarding_completed: undefined }), 'fetch-me');
  assert.equal(decideOnboarding({ id: 'u1', onboarding_completed: null }), 'fetch-me');
});

test('does nothing when there is no user', () => {
  assert.equal(decideOnboarding(null), 'hide');
  assert.equal(decideOnboarding(undefined), 'hide');
});

test('timezone defaults to the browser timezone when available', () => {
  assert.equal(resolveDefaultTimezone('Europe/Paris', 'UGX'), 'Europe/Paris');
  assert.equal(resolveDefaultTimezone('  America/New_York  ', 'USD'), 'America/New_York');
});

test('timezone falls back to Africa/Kampala for UGX when browser detection fails', () => {
  assert.equal(resolveDefaultTimezone('', 'UGX'), 'Africa/Kampala');
  assert.equal(resolveDefaultTimezone(null, 'ugx'), 'Africa/Kampala');
});

test('timezone falls back to the nearest currency default, then Africa/Nairobi', () => {
  assert.equal(resolveDefaultTimezone('', 'KES'), 'Africa/Nairobi');
  assert.equal(resolveDefaultTimezone('', 'USD'), 'America/New_York');
  assert.equal(resolveDefaultTimezone('', 'GBP'), 'Europe/London');
  assert.equal(resolveDefaultTimezone('', 'XYZ'), 'Africa/Nairobi');
  assert.equal(resolveDefaultTimezone(undefined, undefined), 'Africa/Nairobi');
});

test('timezone options include Kampala and inject an unlisted detected timezone', () => {
  const groups = getTimezoneGroups('Africa/Kampala');
  const values = groups.flatMap((group) => group.options.map((option) => option.value));
  assert.ok(values.includes('Africa/Kampala'));
  assert.ok(!groups.some((group) => group.region === 'Detected'));

  const withDetected = getTimezoneGroups('Antarctica/Troll');
  assert.equal(withDetected[0].region, 'Detected');
  assert.equal(withDetected[0].options[0].value, 'Antarctica/Troll');
});

test('timezone label lookup and empty-timezone validation', () => {
  assert.equal(getTimezoneLabel('Africa/Kampala'), 'Uganda (EAT)');
  assert.equal(getTimezoneLabel('Antarctica/Troll'), 'Antarctica/Troll');
  assert.equal(isValidTimezone('Africa/Kampala'), true);
  assert.equal(isValidTimezone(''), false);
  assert.equal(isValidTimezone('   '), false);
  assert.equal(isValidTimezone(null), false);
});

test('optional phone validation accepts empty and normal formats, rejects junk', () => {
  assert.equal(validateOptionalPhone(''), '');
  assert.equal(validateOptionalPhone('+256 700 000000'), '');
  assert.equal(validateOptionalPhone('(041) 123-4567'), '');
  assert.notEqual(validateOptionalPhone('abc'), '');
  assert.notEqual(validateOptionalPhone('123'), '');
  assert.notEqual(validateOptionalPhone('+256700000000000000000000000000000'), '');
});
