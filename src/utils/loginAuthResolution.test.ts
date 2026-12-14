import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolveAuthoritativeLoginUserAccount,
  authenticateTeamUserLogin,
  hashTeamPassword,
  type TeamUserAccount,
} from './studioLogic';

function makeUser(overrides: Partial<TeamUserAccount> = {}): TeamUserAccount {
  const userId = overrides.userId || 'FS-DOP01';
  const pwd = overrides.tempPassword || 'Pass#2026';
  return {
    userId,
    displayName: 'Test Crew',
    email: 'crew@studio.test',
    role: 'DOP',
    permission: 'edit',
    accountType: 'team',
    status: 'active',
    accessKey: 'FS-TEAM-2026',
    allowedProjectIds: ['proj-1'],
    tempPassword: pwd,
    passwordHash: hashTeamPassword(userId, pwd),
    mustChangePassword: false,
    createdAtIso: '2026-10-01T10:00:00.000Z',
    updatedAtIso: '2026-10-01T10:00:00.000Z',
    ...overrides,
  };
}

test('newer cloud suspension overrides stale local active cache', () => {
  const localActive = makeUser({
    status: 'active',
    updatedAtIso: '2026-12-10T09:00:00.000Z',
  });
  const cloudSuspended = makeUser({
    status: 'suspended',
    updatedAtIso: '2026-12-10T09:05:00.000Z',
  });

  const resolved = resolveAuthoritativeLoginUserAccount(localActive, cloudSuspended);
  assert.equal(resolved.source, 'cloud');
  assert.equal(resolved.account?.status, 'suspended');

  const auth = authenticateTeamUserLogin(
    { userId: 'FS-DOP01', password: 'Pass#2026', accessKey: 'FS-TEAM-2026' },
    [resolved.account!],
    'FS-TEAM-2026'
  );
  assert.equal(auth.valid, false);
  assert.match(auth.error, /suspended/i);
});

test('newer cloud reactivation overrides stale local suspended cache', () => {
  const localSuspended = makeUser({
    status: 'suspended',
    updatedAtIso: '2026-12-10T09:00:00.000Z',
  });
  const cloudReactivated = makeUser({
    status: 'active',
    updatedAtIso: '2026-12-10T09:10:00.000Z',
  });

  const resolved = resolveAuthoritativeLoginUserAccount(localSuspended, cloudReactivated);
  assert.equal(resolved.source, 'cloud');
  assert.equal(resolved.account?.status, 'active');

  const auth = authenticateTeamUserLogin(
    { userId: 'FS-DOP01', password: 'Pass#2026', accessKey: 'FS-TEAM-2026' },
    [resolved.account!],
    'FS-TEAM-2026'
  );
  assert.equal(auth.valid, true);
});

test('newer local suspension is NOT overwritten by older active cloud record', () => {
  const localSuspended = makeUser({
    status: 'suspended',
    updatedAtIso: '2026-12-10T09:15:00.000Z',
  });
  const staleCloudActive = makeUser({
    status: 'active',
    updatedAtIso: '2026-12-10T09:00:00.000Z',
  });

  const resolved = resolveAuthoritativeLoginUserAccount(localSuspended, staleCloudActive);
  assert.equal(resolved.source, 'local');
  assert.equal(resolved.account?.status, 'suspended');
});

test('exact timestamp tie fails safe toward suspended or expired record', () => {
  const sameTs = '2026-12-10T10:00:00.000Z';
  const localSuspended = makeUser({ status: 'suspended', updatedAtIso: sameTs });
  const cloudActive = makeUser({ status: 'active', updatedAtIso: sameTs });
  assert.equal(
    resolveAuthoritativeLoginUserAccount(localSuspended, cloudActive).account?.status,
    'suspended'
  );

  const nowMs = Date.parse('2026-12-14T12:00:00.000Z');
  const localExpiredGuest = makeUser({
    userId: 'G9001',
    accountType: 'guest',
    expiresAtIso: '2026-12-01',
    updatedAtIso: sameTs,
  });
  const cloudValidGuest = makeUser({
    userId: 'G9001',
    accountType: 'guest',
    expiresAtIso: '2027-12-01',
    updatedAtIso: sameTs,
  });
  assert.equal(
    resolveAuthoritativeLoginUserAccount(localExpiredGuest, cloudValidGuest, nowMs).account
      ?.expiresAtIso,
    '2026-12-01'
  );
});

test('handles missing local or cloud record gracefully', () => {
  const u = makeUser();
  assert.equal(resolveAuthoritativeLoginUserAccount(null, u).source, 'cloud');
  assert.equal(resolveAuthoritativeLoginUserAccount(u, null).source, 'local');
  assert.equal(resolveAuthoritativeLoginUserAccount(null, null).source, 'none');
});
