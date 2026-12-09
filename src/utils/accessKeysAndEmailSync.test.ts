import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeSyncedMasterAccessKeys,
  ensureAccessKeyOptionsForUser,
  mergeImportedLoginLinkUser,
  propagateGroupAccessKeyToUsers,
  propagateAccessKeyProjectsToUsers,
  buildTeamUserEmailDraft,
  buildTeamUserLoginLink,
  parseTeamUserLoginFromSearch,
  evaluateUserChatDmEligibility,
  isSelfChatWorkspaceUser,
  resolveGoogleUserMatchedTeamAccount,
  mergeSyncedTeamUsers,
  DEFAULT_PERMISSION_PRESETS,
  type MasterAccessKeyRecord,
  type TeamUserAccount,
  type TeamGroupRecord,
  type CustomPermissionPreset,
} from './studioLogic';

const SEED_KEY: MasterAccessKeyRecord = {
  keyCode: 'FS-TEAM-2026',
  label: 'All Productions Master Key',
  projectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
  active: true,
  createdAtIso: '2026-10-01T00:00:00.000Z',
  updatedAtIso: '2026-10-01T00:00:00.000Z',
};

const NEW_DESKTOP_KEY: MasterAccessKeyRecord = {
  keyCode: 'FS-UNIT-9988',
  label: 'Unit B Shoot Key',
  projectIds: ['proj-1', 'proj-2'],
  active: true,
  createdAtIso: '2026-12-08T10:00:00.000Z',
  updatedAtIso: '2026-12-08T10:00:00.000Z',
};

test('mergeSyncedMasterAccessKeys pulls new desktop key into mobile live state', () => {
  const res = mergeSyncedMasterAccessKeys({
    localKeys: [SEED_KEY],
    serverKeys: [SEED_KEY, NEW_DESKTOP_KEY],
    localDeletedCodes: [],
    serverDeletedCodes: [],
  });

  assert.equal(res.keys.length, 2);
  assert.ok(res.keys.some((k) => k.keyCode === 'FS-UNIT-9988'));
  assert.equal(res.missingOnServer.length, 0);
});

test('mergeSyncedMasterAccessKeys removes key on mobile when deleted on desktop', () => {
  const res = mergeSyncedMasterAccessKeys({
    localKeys: [SEED_KEY, NEW_DESKTOP_KEY],
    serverKeys: [SEED_KEY],
    localDeletedCodes: [],
    serverDeletedCodes: ['FS-UNIT-9988'],
  });

  assert.equal(res.keys.length, 1);
  assert.equal(res.keys[0].keyCode, 'FS-TEAM-2026');
  assert.ok(res.deletedKeyCodes.includes('FS-UNIT-9988'));
  assert.equal(res.missingOnServer.length, 0);
});

test('mergeSyncedMasterAccessKeys keeps newest updatedAtIso across devices', () => {
  const olderRevoked: MasterAccessKeyRecord = {
    ...NEW_DESKTOP_KEY,
    active: true,
    updatedAtIso: '2026-12-08T10:00:00.000Z',
  };
  const newerRevoked: MasterAccessKeyRecord = {
    ...NEW_DESKTOP_KEY,
    active: false,
    projectIds: ['proj-1'],
    updatedAtIso: '2026-12-08T10:05:00.000Z',
  };

  const res = mergeSyncedMasterAccessKeys({
    localKeys: [olderRevoked],
    serverKeys: [newerRevoked],
  });
  assert.equal(res.keys.length, 1);
  assert.equal(res.keys[0].active, false);
  assert.deepEqual(res.keys[0].projectIds, ['proj-1']);
});

test('ensureAccessKeyOptionsForUser preserves user assigned key before sync finishes', () => {
  const opts = ensureAccessKeyOptionsForUser([SEED_KEY], 'FS-UNIT-9988');
  assert.equal(opts.length, 2);
  assert.equal(opts[1].keyCode, 'FS-UNIT-9988');

  const noDup = ensureAccessKeyOptionsForUser([SEED_KEY, NEW_DESKTOP_KEY], 'fs-unit-9988');
  assert.equal(noDup.length, 2);
});

test('mergeImportedLoginLinkUser updates existing cached user accessKey and projects from new link', () => {
  const cachedUser: TeamUserAccount = {
    userId: 'X742672',
    displayName: 'Dhina',
    email: 'dhina@studio.com',
    role: 'Director',
    permission: 'edit',
    accountType: 'team',
    tempPassword: 'OldPassword1',
    passwordHash: 'old_hash',
    mustChangePassword: false,
    accessKey: 'FS-TEAM-2026',
    allowedProjectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
    status: 'active',
    createdAtIso: '2026-12-06T04:07:09.619Z',
    updatedAtIso: '2026-12-06T04:07:09.619Z',
  };

  const updatedUser: TeamUserAccount = {
    ...cachedUser,
    accessKey: 'FS-UNIT-9988',
    allowedProjectIds: ['proj-1', 'proj-2'],
    updatedAtIso: '2026-12-08T10:10:00.000Z',
  };

  const link = buildTeamUserLoginLink('https://film-space.ai.studio', updatedUser);
  const query = link.slice(link.indexOf('?'));
  const parsed = parseTeamUserLoginFromSearch(query);
  assert.ok(parsed?.importedUser);

  const merged = mergeImportedLoginLinkUser([cachedUser], parsed.importedUser, []);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].accessKey, 'FS-UNIT-9988');
  assert.deepEqual(merged[0].allowedProjectIds, ['proj-1', 'proj-2']);
});

test('propagateGroupAccessKeyToUsers and propagateAccessKeyProjectsToUsers keep linked users in sync', () => {
  const userInGroup: TeamUserAccount = {
    userId: 'X742672',
    displayName: 'Dhina',
    email: 'dhina@studio.com',
    role: 'Director',
    permission: 'edit',
    accountType: 'team',
    tempPassword: 'Film#1234A',
    passwordHash: 'hash_123',
    mustChangePassword: false,
    accessKey: 'FS-TEAM-2026',
    allowedProjectIds: ['proj-1'],
    groupId: 'grp-direction',
    groupName: 'Direction Unit',
    status: 'active',
    createdAtIso: '2026-12-06T04:07:09.619Z',
    updatedAtIso: '2026-12-06T04:07:09.619Z',
  };

  const updatedGroup: TeamGroupRecord = {
    id: 'grp-direction',
    name: 'Direction & Camera',
    description: 'Core unit',
    defaultAccessKey: 'FS-UNIT-9988',
    projectIds: ['proj-1', 'proj-2'],
    defaultPermission: 'edit',
    updatedAtIso: '2026-12-08T10:15:00.000Z',
  };

  const afterGroup = propagateGroupAccessKeyToUsers(
    [userInGroup],
    updatedGroup,
    [SEED_KEY, NEW_DESKTOP_KEY]
  );
  assert.equal(afterGroup[0].accessKey, 'FS-UNIT-9988');
  assert.deepEqual(afterGroup[0].allowedProjectIds, ['proj-1', 'proj-2']);
  assert.equal(afterGroup[0].groupName, 'Direction & Camera');

  const afterKeyToggle = propagateAccessKeyProjectsToUsers(
    afterGroup,
    'FS-UNIT-9988',
    ['proj-1', 'proj-2', 'proj-3']
  );
  assert.deepEqual(afterKeyToggle[0].allowedProjectIds, ['proj-1', 'proj-2', 'proj-3']);
});

test('buildTeamUserEmailDraft reflects updated accessKey, linked projects, custom role, and encoded uToken', () => {
  const user: TeamUserAccount = {
    userId: 'X742672',
    displayName: 'Dhina',
    email: 'dhina@studio.com',
    role: 'Director',
    permission: 'edit',
    permissionPresetName: 'Senior Director Custom',
    accountType: 'team',
    tempPassword: 'Film#9988X',
    passwordHash: 'hash_xyz',
    mustChangePassword: false,
    accessKey: 'FS-UNIT-9988',
    allowedProjectIds: ['proj-1', 'proj-2'],
    status: 'active',
    createdAtIso: '2026-12-06T04:07:09.619Z',
    updatedAtIso: '2026-12-08T10:15:00.000Z',
  };

  const loginLink = buildTeamUserLoginLink('https://film-space.ai.studio', user);
  const draft = buildTeamUserEmailDraft({
    studioName: 'Film Studio',
    masterEmail: 'info.dhinakaran@gmail.com',
    user,
    loginLink,
    linkedProjectsLabel: 'Crimson Horizon, Midnight Protocol',
  });

  assert.ok(draft.body.includes('• Team Access Key: FS-UNIT-9988'));
  assert.ok(draft.body.includes('• Linked Projects: Crimson Horizon, Midnight Protocol'));
  assert.ok(draft.body.includes('• Permission Level: Senior Director Custom'));
  assert.ok(draft.subject.includes('Senior Director Custom'));
  assert.ok(draft.gmailComposeUrl.includes(encodeURIComponent('FS-UNIT-9988')));
  assert.ok(draft.mailtoUrl.includes(encodeURIComponent('FS-UNIT-9988')));

  const parsedLink = parseTeamUserLoginFromSearch(loginLink.slice(loginLink.indexOf('?')));
  assert.equal(parsedLink?.importedUser?.accessKey, 'FS-UNIT-9988');
});

test('evaluateUserChatDmEligibility prioritizes live hidden chat preset over stale cached assignedPresetSnapshot', () => {
  const staleSnapshot: CustomPermissionPreset = {
    ...DEFAULT_PERMISSION_PRESETS[2],
    id: 'perm-custom-1796379097152',
    name: '☑️Line Production',
    chatAccess: 'post_dm',
    allowChatDms: true,
    updatedAtIso: '2026-12-01T00:00:00.000Z',
  };

  const liveHiddenPreset: CustomPermissionPreset = {
    ...staleSnapshot,
    chatAccess: 'hidden',
    allowChatDms: false,
    updatedAtIso: '2026-12-04T10:15:30.587Z',
  };

  const ganeshWithStaleSnapshot: Partial<TeamUserAccount> = {
    userId: 'FS-USR-01',
    displayName: 'Ganesh',
    permissionPresetId: 'perm-custom-1796379097152',
    permissionPresetName: '☑️Line Production',
    assignedPresetSnapshot: staleSnapshot,
    status: 'active',
  };

  const elig = evaluateUserChatDmEligibility(ganeshWithStaleSnapshot, [
    ...DEFAULT_PERMISSION_PRESETS,
    liveHiddenPreset,
  ]);
  assert.equal(elig.eligibleForChat, false);
  assert.equal(elig.status, 'hidden');
});

test('isSelfChatWorkspaceUser and resolveGoogleUserMatchedTeamAccount recognize Dhina across Google and Team login', () => {
  const dhina: TeamUserAccount = {
    userId: 'X742672',
    displayName: 'Dhina',
    email: 'dhina@studio.com',
    role: 'Director',
    permission: 'edit',
    accountType: 'team',
    tempPassword: 'Film#1234A',
    passwordHash: 'hash_123',
    mustChangePassword: false,
    accessKey: 'FS-TEAM-2026',
    allowedProjectIds: ['proj-1'],
    status: 'active',
    createdAtIso: '2026-12-06T04:07:09.619Z',
    updatedAtIso: '2026-12-08T09:29:49.465Z',
  };

  // Match by Google displayName or email prefix even when Google email domain differs from studio email
  const matchedByName = resolveGoogleUserMatchedTeamAccount(
    { email: 'dhina.personal@gmail.com', displayName: 'Dhina' },
    [dhina]
  );
  assert.equal(matchedByName?.userId, 'X742672');

  const matchedByPrefix = resolveGoogleUserMatchedTeamAccount(
    { email: 'dhina@gmail.com', displayName: 'Director Account' },
    [dhina]
  );
  assert.equal(matchedByPrefix?.userId, 'X742672');

  assert.equal(
    isSelfChatWorkspaceUser(dhina, 'X742672', 'Dhina (X742672)', false),
    true
  );
  assert.equal(
    isSelfChatWorkspaceUser(dhina, 'GOOGLE-USR', 'Dhina', false),
    true
  );
  assert.equal(
    isSelfChatWorkspaceUser(dhina, 'MASTER-01', 'Dhinakaran (MASTER-01)', true),
    false
  );
});

test('mergeSyncedTeamUsers drops stale cached users on non-Master sessions and overwrites stale snapshots', () => {
  const serverDhina: TeamUserAccount = {
    userId: 'X742672',
    displayName: 'Dhina',
    email: 'dhina@studio.com',
    role: 'Director',
    permission: 'edit',
    accountType: 'team',
    tempPassword: 'Film#1234A',
    passwordHash: 'hash_123',
    mustChangePassword: false,
    accessKey: 'FS-TEAM-2026',
    allowedProjectIds: ['proj-1'],
    status: 'active',
    createdAtIso: '2026-12-06T04:07:09.619Z',
    updatedAtIso: '2026-12-08T09:29:49.465Z',
  };

  const staleLocalGhostUser: TeamUserAccount = {
    ...serverDhina,
    userId: 'FS-USR-99',
    displayName: 'Old Cached User',
    email: 'old@studio.com',
  };

  const nonMasterSync = mergeSyncedTeamUsers(
    [serverDhina, staleLocalGhostUser],
    [serverDhina],
    [],
    { isMasterAdmin: false }
  );

  assert.equal(nonMasterSync.users.length, 1);
  assert.equal(nonMasterSync.users[0].userId, 'X742672');
  assert.equal(nonMasterSync.missingOnServer.length, 0);
});

