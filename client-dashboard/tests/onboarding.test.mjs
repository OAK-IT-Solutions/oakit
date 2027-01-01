import test from 'node:test';
import assert from 'node:assert/strict';
import { decideOnboarding } from '../src/features/auth/onboarding.ts';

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
