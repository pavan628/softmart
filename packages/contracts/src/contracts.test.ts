import * as assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  DEFAULT_COMMISSION_RATE_BPS,
  DEFAULT_CURRENCY,
  MANUFACTURING_CATEGORY_SLUGS,
  UserRole,
} from './index';

test('SoftMart domain constants match MVP baseline', () => {
  assert.equal(DEFAULT_COMMISSION_RATE_BPS, 1500);
  assert.equal(DEFAULT_CURRENCY, 'INR');
  assert.equal(MANUFACTURING_CATEGORY_SLUGS.length, 7);
  assert.ok(Object.values(UserRole).includes(UserRole.PLATFORM_ADMIN));
});
