import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterProjectsForUserSession,
  reconcileAccessKeysAndUsersWithRealProjects,
  mergeSyncedTeamUsers,
  reconcileFirestoreMasterTeamUsers,
  authenticateTeamUserLogin,
  hashTeamPassword,
  computeTeamLoginProofId,
  computeTeamPasswordLoginProofId,
  MAX_TEAM_MEMBERS,
  type Project,
  type MasterAccessKeyRecord,
  type TeamUserAccount,
  type ActiveTeamUserSession,
} from './studioLogic';

const makeRealProject = (id: string, name: string): Project => ({
  id,
  name,
  type: 'Feature Film',
  initials: name.slice(0, 2).toUpperCase(),
  color: '#0052CC',
  locked: false,
  pwd: '',
  scenes: 1,
  status: 'Active',
});

test('filterProjectsForUserSession hides nothing when key & user only had dead legacy demo IDs (proj-1..proj-4)', () => {
  const realProj = makeRealProject('proj-1799000000001', 'Midnight Monsoon');
  const accessKeys: MasterAccessKeyRecord[] = [
    {
      keyCode: 'FS-TEAM-2026',
      label: 'All Productions Master Key',
      projectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
      active: true,
      status: 'active',
      createdAtIso: '2026-10-20T09:00:00.000Z',
    },
  ];
  const createdUsers: TeamUserAccount[] = [
    {
      userId: 'X742672',
      displayName: 'Dhina',
      email: 'dhina@studio.com',
      role: 'Director',
      permission: 'edit',
      tempPassword: 'Password123',
      passwordHash: hashTeamPassword('X742672', 'Password123'),
      mustChangePassword: false,
      accessKey: 'FS-TEAM-2026',
      allowedProjectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
      status: 'active',
      createdAtIso: '2026-12-06T04:07:09.619Z',
      updatedAtIso: '2026-12-08T09:29:49.465Z',
    },
  ];
  const session: ActiveTeamUserSession = {
    userId: 'X742672',
    displayName: 'Dhina',
    email: 'dhina@studio.com',
    role: 'Director',
    permission: 'edit',
    accessKey: 'FS-TEAM-2026',
    allowedProjectIds: ['proj-1', 'proj-2'],
    mustChangePassword: false,
    loggedInAtIso: '2026-12-12T00:00:00.000Z',
  };

  const visible = filterProjectsForUserSession(
    [realProj],
    session,
    false,
    accessKeys,
    createdUsers
  );
  assert.equal(visible.length, 1);
  assert.equal(visible[0].id, 'proj-1799000000001');
});

test('filterProjectsForUserSession respects live createdTeamUsers access updates even when session snapshot is stale', () => {
  const projA = makeRealProject('proj-1799000000001', 'Project Alpha');
  const projB = makeRealProject('proj-1799000000002', 'Project Beta');
  const accessKeys: MasterAccessKeyRecord[] = [
    {
      keyCode: 'UNIT-B',
      label: 'Unit B Key',
      projectIds: ['proj-1799000000002'],
      active: true,
      status: 'active',
      createdAtIso: '2026-10-20T09:00:00.000Z',
    },
  ];
  const createdUsers: TeamUserAccount[] = [
    {
      userId: 'FS-USR-01',
      displayName: 'Ganesh',
      email: 'ganesh@studio.com',
      role: 'Screenwriter',
      permission: 'view',
      tempPassword: 'Password123',
      passwordHash: hashTeamPassword('FS-USR-01', 'Password123'),
      mustChangePassword: false,
      accessKey: 'UNIT-B',
      allowedProjectIds: ['proj-1799000000002'],
      status: 'active',
      createdAtIso: '2026-10-31T08:01:18.249Z',
      updatedAtIso: '2026-12-05T10:51:02.333Z',
    },
  ];
  // Stale session still has old key & old allowedProjectIds
  const staleSession: ActiveTeamUserSession = {
    userId: 'FS-USR-01',
    displayName: 'Ganesh',
    email: 'ganesh@studio.com',
    role: 'Screenwriter',
    permission: 'view',
    accessKey: 'OLD-KEY',
    allowedProjectIds: ['proj-1'],
    mustChangePassword: false,
    loggedInAtIso: '2026-12-12T00:00:00.000Z',
  };

  const visible = filterProjectsForUserSession(
    [projA, projB],
    staleSession,
    false,
    accessKeys,
    createdUsers
  );
  assert.deepEqual(
    visible.map((p) => p.id),
    ['proj-1799000000002']
  );
});

test('filterProjectsForUserSession returns empty list if assigned key is revoked', () => {
  const projA = makeRealProject('proj-1799000000001', 'Project Alpha');
  const accessKeys: MasterAccessKeyRecord[] = [
    {
      keyCode: 'REVOKED-KEY',
      label: 'Revoked Key',
      projectIds: ['proj-1799000000001'],
      active: false,
      status: 'revoked',
      createdAtIso: '2026-10-20T09:00:00.000Z',
    },
  ];
  const session: ActiveTeamUserSession = {
    userId: 'FS-USR-01',
    displayName: 'Ganesh',
    email: 'ganesh@studio.com',
    role: 'Screenwriter',
    permission: 'view',
    accessKey: 'REVOKED-KEY',
    allowedProjectIds: ['proj-1799000000001'],
    mustChangePassword: false,
    loggedInAtIso: '2026-12-12T00:00:00.000Z',
  };

  const visible = filterProjectsForUserSession([projA], session, false, accessKeys);
  assert.equal(visible.length, 0);
});

test('reconcileAccessKeysAndUsersWithRealProjects prunes legacy demo IDs and links newly created real project to FS-TEAM-2026 and users', () => {
  const realProj = makeRealProject('proj-1799000000009', 'Solaris Drift');
  const keys: MasterAccessKeyRecord[] = [
    {
      keyCode: 'FS-TEAM-2026',
      label: 'All Productions Master Key',
      projectIds: ['proj-1', 'proj-2', 'proj-3', 'proj-4'],
      active: true,
      status: 'active',
      createdAtIso: '2026-10-20T09:00:00.000Z',
    },
    {
      keyCode: 'SCOPED-KEY',
      label: 'Scoped Project Key',
      projectIds: ['proj-1799000000005'],
      active: true,
      status: 'active',
      createdAtIso: '2026-10-20T09:00:00.000Z',
    },
  ];
  const users: TeamUserAccount[] = [
    {
      userId: 'X742672',
      displayName: 'Dhina',
      email: 'dhina@studio.com',
      role: 'Director',
      permission: 'edit',
      tempPassword: 'Password123',
      passwordHash: hashTeamPassword('X742672', 'Password123'),
      mustChangePassword: false,
      accessKey: 'FS-TEAM-2026',
      allowedProjectIds: ['proj-1', 'proj-2'],
      status: 'active',
      createdAtIso: '2026-12-06T04:07:09.619Z',
      updatedAtIso: '2026-12-08T09:29:49.465Z',
    },
  ];

  const reconciled = reconcileAccessKeysAndUsersWithRealProjects(keys, users, [realProj], []);
  assert.equal(reconciled.keysChanged, true);
  assert.equal(reconciled.usersChanged, true);
  assert.deepEqual(reconciled.accessKeys[0].projectIds, ['proj-1799000000009']);
  // Scoped key that already targets a specific non-demo project stays untouched
  assert.deepEqual(reconciled.accessKeys[1].projectIds, ['proj-1799000000005']);
  assert.deepEqual(reconciled.users[0].allowedProjectIds, ['proj-1799000000009']);
});

test('mergeSyncedTeamUsers preserves local passwordHash & tempPassword when server record lost them and returns healedForServer', () => {
  const validHash = hashTeamPassword('X742672', 'DhinaPass#2026');
  const localUsers: TeamUserAccount[] = [
    {
      userId: 'X742672',
      displayName: 'Dhina',
      email: 'dhina@studio.com',
      role: 'Director',
      permission: 'edit',
      tempPassword: 'DhinaPass#2026',
      passwordHash: validHash,
      mustChangePassword: false,
      accessKey: 'FS-TEAM-2026',
      status: 'active',
      createdAtIso: '2026-12-06T04:07:09.619Z',
      updatedAtIso: '2026-12-06T04:07:09.619Z',
    },
  ];
  // Server has newer updatedAtIso (e.g. after Master edited role/permissions), but auth fields were lost
  const serverUsers: TeamUserAccount[] = [
    {
      userId: 'X742672',
      displayName: 'Dhina',
      email: 'dhina@studio.com',
      role: 'Director',
      permission: 'full',
      tempPassword: '',
      passwordHash: '',
      mustChangePassword: false,
      accessKey: 'FS-TEAM-2026',
      status: 'active',
      createdAtIso: '2026-12-06T04:07:09.619Z',
      updatedAtIso: '2026-12-08T09:29:49.465Z',
    },
  ];

  const mergedNonMaster = mergeSyncedTeamUsers(localUsers, serverUsers, [], {
    isMasterAdmin: false,
  });
  assert.equal(mergedNonMaster.users.length, 1);
  assert.equal(mergedNonMaster.users[0].permission, 'full');
  assert.equal(mergedNonMaster.users[0].passwordHash, validHash);
  assert.equal(mergedNonMaster.users[0].tempPassword, 'DhinaPass#2026');
  assert.equal(mergedNonMaster.healedForServer?.length, 1);
  assert.equal(mergedNonMaster.healedForServer?.[0].userId, 'X742672');

  // Verify manual login succeeds with the healed user record
  const loginRes = authenticateTeamUserLogin(
    {
      userId: 'X742672',
      password: 'DhinaPass#2026',
      accessKey: 'FS-TEAM-2026',
    },
    mergedNonMaster.users,
    'FS-TEAM-2026',
    [
      {
        keyCode: 'FS-TEAM-2026',
        label: 'All Productions Master Key',
        projectIds: [],
        active: true,
        status: 'active',
        createdAtIso: '2026-10-20T09:00:00.000Z',
      },
    ],
    []
  );
  assert.equal(loginRes.valid, true);
  assert.equal(loginRes.session?.userId, 'X742672');
});

test('MAX_TEAM_MEMBERS supports up to 50 studio team members (covering 30-person team with headroom)', () => {
  assert.equal(MAX_TEAM_MEMBERS, 50);
});

test('computeTeamLoginProofId produces deterministic, rules-valid, high-entropy proof IDs sensitive to userId, passwordHash, and accessKey', () => {
  const hash1 = hashTeamPassword('M123456', 'MobilePass#1');
  const hash2 = hashTeamPassword('M123456', 'DifferentPass#2');

  const proofA = computeTeamLoginProofId('m123456', hash1, 'fs-team-2026');
  const proofB = computeTeamLoginProofId('M123456', hash1, 'FS-TEAM-2026');
  const proofWrongPwd = computeTeamLoginProofId('M123456', hash2, 'FS-TEAM-2026');
  const proofWrongKey = computeTeamLoginProofId('M123456', hash1, 'UNIT-B-KEY');

  // Deterministic and case-insensitive on userId & accessKey
  assert.equal(proofA, proofB);
  // Matches Firestore security rules proofId constraints
  assert.ok(proofA.length >= 24 && proofA.length <= 96);
  assert.match(proofA, /^[a-zA-Z0-9_\-]+$/);
  // Sensitive to password and access key changes
  assert.notEqual(proofA, proofWrongPwd);
  assert.notEqual(proofA, proofWrongKey);
});

test('reconcileFirestoreMasterTeamUsers revives recreated cloud user IDs over stale local tombstones, pushes newer local edits, and respects in-flight deletes', () => {
  const hashD = hashTeamPassword('FS-USR-01', '12345');
  const hashOld = hashTeamPassword('FS-USR-01', 'OldPwd');
  const hashDhana = hashTeamPassword('X742672', 'Dhana#1');
  const hashLocalOnly = hashTeamPassword('FS-USR-05', 'Local#5');

  const localUsers: TeamUserAccount[] = [
    {
      userId: 'X742672',
      displayName: 'Dhana',
      email: 'dhana@studio.com',
      role: 'Screenwriter',
      permission: 'edit',
      tempPassword: 'Dhana#1',
      passwordHash: hashDhana,
      mustChangePassword: true,
      accessKey: 'FS-PROJECT-1', // locally updated to new key!
      status: 'active',
      createdAtIso: '2026-12-12T13:14:11.000Z',
      updatedAtIso: '2026-12-12T13:16:17.000Z',
    },
    {
      userId: 'FS-USR-05',
      displayName: 'Local Crew',
      email: 'local@studio.com',
      role: 'Editor',
      permission: 'edit',
      tempPassword: 'Local#5',
      passwordHash: hashLocalOnly,
      mustChangePassword: true,
      accessKey: 'FS-TEAM-2026',
      status: 'active',
      createdAtIso: '2026-12-12T13:18:00.000Z',
      updatedAtIso: '2026-12-12T13:18:00.000Z',
    },
  ];

  const cloudUsers: TeamUserAccount[] = [
    // Recreated on Mobile with ID FS-USR-01 even though Desktop had FS-USR-01 in stale deletedUserIds!
    {
      userId: 'FS-USR-01',
      displayName: 'D',
      email: 'info.dhinakaran.4@gmail.com',
      role: 'Screenwriter',
      permission: 'full',
      tempPassword: '',
      passwordHash: hashD,
      mustChangePassword: true,
      accessKey: 'FS-PROJECT-1',
      status: 'active',
      createdAtIso: '2026-12-12T13:15:37.000Z',
      updatedAtIso: '2026-12-12T13:16:17.000Z',
    },
    // Older cloud copy of X742672 (local updated accessKey to FS-PROJECT-1)
    {
      userId: 'X742672',
      displayName: 'Dhana',
      email: 'dhana@studio.com',
      role: 'Screenwriter',
      permission: 'edit',
      tempPassword: '',
      passwordHash: hashDhana,
      mustChangePassword: true,
      accessKey: 'FS-TEAM-2026',
      status: 'active',
      createdAtIso: '2026-12-12T13:14:11.000Z',
      updatedAtIso: '2026-12-12T13:14:11.000Z',
    },
    // User currently being deleted on this device (within 15s grace window)
    {
      userId: 'FS-USR-09',
      displayName: 'Deleting User',
      email: 'del@studio.com',
      role: 'Editor',
      permission: 'view',
      tempPassword: '',
      passwordHash: hashOld,
      mustChangePassword: false,
      accessKey: 'FS-TEAM-2026',
      status: 'active',
      createdAtIso: '2026-12-12T10:00:00.000Z',
      updatedAtIso: '2026-12-12T10:00:00.000Z',
    },
  ];

  const res = reconcileFirestoreMasterTeamUsers(localUsers, cloudUsers, {
    localDeletedIds: ['FS-USR-01', 'FS-USR-99'],
    recentlyDeletedIds: ['FS-USR-09'],
  });

  // 1. FS-USR-01 from Mobile MUST appear and be revived out of stale deletedUserIds
  assert.ok(res.users.some((u) => u.userId === 'FS-USR-01' && u.displayName === 'D'));
  assert.deepEqual(res.revivedUserIds, ['FS-USR-01']);

  // 2. FS-USR-09 (in-flight delete) MUST stay suppressed
  assert.equal(res.users.some((u) => u.userId === 'FS-USR-09'), false);

  // 3. Both newer local edit (X742672) AND local-only user (FS-USR-05) MUST be queued to upload
  const uploadIds = res.toUploadToCloud.map((u) => u.userId).sort();
  assert.deepEqual(uploadIds, ['FS-USR-05', 'X742672']);
  const dhanaMerged = res.users.find((u) => u.userId === 'X742672');
  assert.equal(dhanaMerged?.accessKey, 'FS-PROJECT-1');
  assert.equal(dhanaMerged?.tempPassword, 'Dhana#1');
});

test('computeTeamPasswordLoginProofId produces Firestore-valid 36-char deterministic proof IDs distinct from keyed lp_ proofs', () => {
  const hash1 = hashTeamPassword('X742672', 'Film#3283Y');
  const hash2 = hashTeamPassword('X742672', 'Different#9');

  const pwdProofLower = computeTeamPasswordLoginProofId('x742672', hash1);
  const pwdProofUpper = computeTeamPasswordLoginProofId('X742672', hash1);
  const pwdProofOther = computeTeamPasswordLoginProofId('X742672', hash2);
  const keyedProof = computeTeamLoginProofId('X742672', hash1, 'FS-PROJECT-1');

  assert.equal(pwdProofLower, pwdProofUpper);
  assert.notEqual(pwdProofUpper, pwdProofOther);
  assert.notEqual(pwdProofUpper, keyedProof);
  assert.ok(pwdProofUpper.startsWith('lpp_'));
  assert.equal(pwdProofUpper.length, 36);
  assert.ok(/^[a-zA-Z0-9_\-]+$/.test(pwdProofUpper));
});

test('authenticateTeamUserLogin allows blank accessKey (auto-assigning user key) while still rejecting explicitly typed invalid keys', () => {
  const hashDhana = hashTeamPassword('X742672', 'Film#3283Y');
  const users: TeamUserAccount[] = [
    {
      userId: 'X742672',
      displayName: 'Dhana',
      email: 'dhana@studio.com',
      role: 'Screenwriter',
      permission: 'view',
      tempPassword: '',
      passwordHash: hashDhana,
      mustChangePassword: true,
      accessKey: 'FS-PROJECT-1',
      allowedProjectIds: ['proj-1796525466137'],
      status: 'active',
      createdAtIso: '2026-12-12T13:14:11.000Z',
      updatedAtIso: '2026-12-12T16:36:04.000Z',
    },
  ];
  const keys: MasterAccessKeyRecord[] = [
    {
      keyCode: 'FS-PROJECT-1',
      label: 'Project-1 Key',
      projectIds: ['proj-1796525466137'],
      active: true,
      status: 'active',
      createdAtIso: '2026-12-08T13:11:12.000Z',
      updatedAtIso: '2026-12-08T13:11:12.000Z',
    },
  ];

  // 1. Blank Access Key succeeds and resolves session.accessKey to FS-PROJECT-1
  const blankRes = authenticateTeamUserLogin(
    { userId: 'X742672', password: 'Film#3283Y', accessKey: '' },
    users,
    'FS-TEAM-2026',
    keys,
    []
  );
  assert.equal(blankRes.valid, true);
  assert.equal(blankRes.session?.accessKey, 'FS-PROJECT-1');
  assert.deepEqual(blankRes.session?.allowedProjectIds, ['proj-1796525466137']);

  // 2. Explicitly typed bogus Access Key is strictly rejected
  const wrongKeyRes = authenticateTeamUserLogin(
    { userId: 'X742672', password: 'Film#3283Y', accessKey: 'WRONG-KEY-999' },
    users,
    'FS-TEAM-2026',
    keys,
    []
  );
  assert.equal(wrongKeyRes.valid, false);
  assert.match(wrongKeyRes.error, /Invalid Team Access Key/i);
});


