import test from 'node:test';
import assert from 'node:assert/strict';
import {
  evaluateUserChatDmEligibility,
  formatChatChannelDisplayName,
  formatChatChannelMembersDisplay,
  getVisibleChatChannelsForUser,
  isChatMessageUnreadForUser,
  getUnreadChatMessageCount,
  createCustomChatChannelOrDm,
  deleteTeamChatChannelOrGroup,
  mergeTeamChatArchives,
  syncChatArchiveWithProjectsAndGroups,
  stripChatUserIdentifier,
  resolveDefaultDmTargetUserId,
  seedDefaultTeamChatArchive,
  packageTeamChatBackupArchive,
  extractTeamChatsArchiveFromBackupJson,
  buildFirestoreRollingChatRelayRecord,
  extractAndMergeChatRelayFromModuleRecords,
  buildCleanedTeamChatArchive,
  type TeamUserAccount,
  type TeamChatChannel,
  type TeamChatMessage,
  type Project,
} from './studioLogic';

const NOW_MS = new Date('2026-12-08T12:00:00.000Z').getTime();

const activeChatUser: TeamUserAccount = {
  userId: 'X742672',
  displayName: 'Dhina',
  email: 'dhina@studio.com',
  role: 'Director',
  permission: 'edit',
  accountType: 'team',
  tempPassword: 'Password123',
  passwordHash: 'hash',
  mustChangePassword: false,
  accessKey: 'FS-TEAM-2026',
  status: 'active',
  createdAtIso: '2026-12-01T00:00:00.000Z',
  updatedAtIso: '2026-12-01T00:00:00.000Z',
};

const chatHiddenTeamUser: TeamUserAccount = {
  userId: 'FS-USR-01',
  displayName: 'Ganesh',
  email: 'ganesh@studio.com',
  role: 'Screenwriter',
  permission: 'view',
  accountType: 'team',
  tempPassword: 'Password123',
  passwordHash: 'hash',
  mustChangePassword: false,
  accessKey: 'FS-TEAM-2026',
  status: 'active',
  createdAtIso: '2026-10-31T00:00:00.000Z',
  updatedAtIso: '2026-12-05T00:00:00.000Z',
  assignedPresetSnapshot: {
    id: 'perm-custom-line',
    name: 'Line Production',
    description: 'Chat hidden role',
    baseLevel: 'view',
    capabilities: {
      canView: true,
      canCreate: false,
      canEdit: false,
      canDelete: false,
      canLockUnlock: false,
      canExport: false,
      canShareToChat: false,
      canCopyClipboard: false,
    },
    allowedStages: ['write'],
    stageAccess: {
      write: 'view',
      breakdown: 'hidden',
      visualize: 'hidden',
      plan: 'hidden',
      shoot: 'hidden',
    },
    chatAccess: 'hidden',
    allowChatDms: false,
    allowChatMediaPolls: false,
    allowChatAnnouncements: false,
    activitiesScope: 'own',
    maskContactPii: false,
    updatedAtIso: '2026-12-04T00:00:00.000Z',
  },
};

const expiredChatHiddenGuest: TeamUserAccount = {
  userId: 'GKKBBMC',
  displayName: 'FE',
  email: 'guest@studio.com',
  role: 'Guest Viewer',
  permission: 'view',
  accountType: 'guest',
  expiresAtIso: '2026-11-01',
  tempPassword: 'Password123',
  passwordHash: 'hash',
  mustChangePassword: true,
  accessKey: 'FS-TEAM-2026',
  status: 'active',
  createdAtIso: '2026-10-25T00:00:00.000Z',
  updatedAtIso: '2026-12-04T00:00:00.000Z',
  assignedPresetSnapshot: {
    id: 'perm-guest-investor',
    name: 'Guest',
    description: 'Read only guest',
    baseLevel: 'view',
    capabilities: {
      canView: true,
      canCreate: false,
      canEdit: false,
      canDelete: false,
      canLockUnlock: false,
      canExport: false,
      canShareToChat: false,
      canCopyClipboard: false,
    },
    allowedStages: ['visualize'],
    stageAccess: {
      write: 'hidden',
      breakdown: 'hidden',
      visualize: 'view',
      plan: 'hidden',
      shoot: 'hidden',
    },
    chatAccess: 'hidden',
    allowChatDms: false,
    allowChatMediaPolls: false,
    allowChatAnnouncements: false,
    activitiesScope: 'disabled',
    maskContactPii: true,
    updatedAtIso: '2026-10-21T00:00:00.000Z',
  },
};

const suspendedChatEnabledUser: TeamUserAccount = {
  ...activeChatUser,
  userId: 'FS-USR-02',
  displayName: 'Meera (DP)',
  email: 'meera@studio.com',
  status: 'suspended',
};

const expiredChatEnabledUser: TeamUserAccount = {
  ...activeChatUser,
  userId: 'FS-USR-03',
  displayName: 'Kiran',
  email: 'kiran@studio.com',
  expiresAtIso: '2026-11-15',
  status: 'active',
};

test('evaluateUserChatDmEligibility excludes chatAccess:hidden users completely and separates active vs inactive chat-enabled users', () => {
  assert.deepEqual(evaluateUserChatDmEligibility(activeChatUser, [], NOW_MS), {
    eligibleForChat: true,
    status: 'active',
  });
  assert.deepEqual(evaluateUserChatDmEligibility(chatHiddenTeamUser, [], NOW_MS), {
    eligibleForChat: false,
    status: 'hidden',
  });
  assert.deepEqual(evaluateUserChatDmEligibility(expiredChatHiddenGuest, [], NOW_MS), {
    eligibleForChat: false,
    status: 'hidden',
  });
  assert.deepEqual(evaluateUserChatDmEligibility(suspendedChatEnabledUser, [], NOW_MS), {
    eligibleForChat: true,
    status: 'inactive',
    inactiveReason: 'disabled',
  });
  assert.deepEqual(evaluateUserChatDmEligibility(expiredChatEnabledUser, [], NOW_MS), {
    eligibleForChat: true,
    status: 'inactive',
    inactiveReason: 'expired',
  });
});

test('getVisibleChatChannelsForUser filters out uncreated users and chatAccess:hidden users even for Master Admin', () => {
  const base = seedDefaultTeamChatArchive([], [], NOW_MS);
  const channels: TeamChatChannel[] = [
    ...base.channels,
    {
      id: 'chan-dm-MASTER-01-X742672',
      name: 'Dhinakaran (MASTER-01) ↔ Dhina (X742672)',
      description: 'Valid active DM',
      type: 'dm',
      memberIds: ['MASTER-01', 'X742672'],
      dmParticipantIds: ['MASTER-01', 'X742672'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Dhina (X742672)'],
      color: '#00875A',
      createdBy: 'Dhinakaran (MASTER-01)',
      createdAt: NOW_MS,
      updatedAt: NOW_MS,
    },
    {
      id: 'dm-master-fs-101-verify',
      name: 'Direct · Karthik DP',
      description: 'Uncreated user DM',
      type: 'dm',
      memberIds: ['MASTER', 'FS-101'],
      dmParticipantIds: ['MASTER', 'FS-101'],
      dmParticipantNames: ['Dhinakaran', 'Karthik DP'],
      color: '#00875A',
      createdBy: 'Dhinakaran',
      createdAt: NOW_MS,
      updatedAt: NOW_MS,
    },
    {
      id: 'chan-dm-FS-USR-01-MASTER-01',
      name: 'Dhinakaran (MASTER-01) ↔ Ganesh (FS-USR-01)',
      description: 'Chat-hidden user DM',
      type: 'dm',
      memberIds: ['MASTER-01', 'FS-USR-01'],
      dmParticipantIds: ['MASTER-01', 'FS-USR-01'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Ganesh (FS-USR-01)'],
      color: '#00875A',
      createdBy: 'Dhinakaran (MASTER-01)',
      createdAt: NOW_MS,
      updatedAt: NOW_MS,
    },
    {
      id: 'chan-dm-GKKBBMC-MASTER-01',
      name: 'Dhinakaran (MASTER-01) ↔ FE (GKKBBMC)',
      description: 'Expired chat-hidden guest DM',
      type: 'dm',
      memberIds: ['MASTER-01', 'GKKBBMC'],
      dmParticipantIds: ['MASTER-01', 'GKKBBMC'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'FE (GKKBBMC)'],
      color: '#00875A',
      createdBy: 'Dhinakaran (MASTER-01)',
      createdAt: NOW_MS,
      updatedAt: NOW_MS,
    },
    {
      id: 'chan-dm-FS-USR-02-MASTER-01',
      name: 'Dhinakaran (MASTER-01) ↔ Meera (DP) (FS-USR-02)',
      description: 'Suspended chat-enabled history DM',
      type: 'dm',
      memberIds: ['MASTER-01', 'FS-USR-02'],
      dmParticipantIds: ['MASTER-01', 'FS-USR-02'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Meera (DP) (FS-USR-02)'],
      color: '#00875A',
      createdBy: 'Dhinakaran (MASTER-01)',
      createdAt: NOW_MS,
      updatedAt: NOW_MS,
    },
  ];
  const archive = { ...base, channels };
  const teamUsers = [
    activeChatUser,
    chatHiddenTeamUser,
    expiredChatHiddenGuest,
    suspendedChatEnabledUser,
  ];

  const visible = getVisibleChatChannelsForUser(archive, {
    isMasterAdmin: true,
    userId: 'MASTER-01',
    visibleProjectIds: [],
    teamUsers,
    nowMs: NOW_MS,
  });
  const dmIds = visible.filter((c) => c.type === 'dm').map((c) => c.id);
  assert.deepEqual(dmIds, [
    'chan-dm-MASTER-01-X742672',
    'chan-dm-FS-USR-02-MASTER-01',
  ]);
});

test('formatChatChannelDisplayName and formatChatChannelMembersDisplay resolve live User Management names over stale DM snapshots', () => {
  const staleDm: TeamChatChannel = {
    id: 'ch-dm-stale',
    name: 'Master ↔ Arjun',
    description: 'Legacy name',
    type: 'dm',
    memberIds: ['MASTER-01', 'FS-USR-02'],
    dmParticipantIds: ['MASTER-01', 'FS-USR-02'],
    dmParticipantNames: ['Master(Dhinakaran)', 'Old Name (FS-USR-02)'],
    color: '#00875A',
    createdBy: 'Dhinakaran (MASTER-01)',
    createdAt: NOW_MS,
    updatedAt: NOW_MS,
  };
  const teamUsers = [suspendedChatEnabledUser, activeChatUser];

  // Preserves intentional parentheses in displayName ("Meera (DP)")
  assert.equal(
    formatChatChannelDisplayName(staleDm, 'MASTER-01', 'Dhinakaran (MASTER-01)', teamUsers),
    'Meera (DP)'
  );
  assert.equal(
    formatChatChannelMembersDisplay(staleDm, teamUsers),
    'Dhinakaran, Meera (DP)'
  );
  assert.equal(stripChatUserIdentifier('Ganesh (FS-USR-01)'), 'Ganesh');
});

test('deleting a DM and later re-creating it overrides older deletion tombstones during archive merge', () => {
  const base = seedDefaultTeamChatArchive([], [], NOW_MS);
  const created1 = createCustomChatChannelOrDm(
    base,
    {
      name: 'Dhinakaran (MASTER-01) ↔ Dhina (X742672)',
      type: 'dm',
      dmParticipantIds: ['MASTER-01', 'X742672'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Dhina (X742672)'],
      createdBy: 'Dhinakaran (MASTER-01)',
    },
    NOW_MS + 1000
  );
  const dmId = created1.channel.id;

  // Delete at t + 2000 (simulating server holding the tombstone)
  const serverDeleted = deleteTeamChatChannelOrGroup(created1.archive, dmId, NOW_MS + 2000);
  assert.ok((serverDeleted.deletedChannelIds || []).includes(dmId));

  // Client re-creates the DM at t + 5000
  const clientRecreated = createCustomChatChannelOrDm(
    serverDeleted,
    {
      name: 'Dhinakaran (MASTER-01) ↔ Dhina (X742672)',
      type: 'dm',
      dmParticipantIds: ['MASTER-01', 'X742672'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Dhina (X742672)'],
      createdBy: 'Dhinakaran (MASTER-01)',
    },
    NOW_MS + 5000
  );

  // Merge server (with older tombstone) + client (with newer re-creation)
  const merged = mergeTeamChatArchives(serverDeleted, clientRecreated.archive);
  assert.ok(
    merged.channels.some((c) => c.id === dmId),
    'Re-created DM must survive merge against older server tombstone'
  );
  assert.ok(
    !(merged.deletedChannelIds || []).includes(dmId),
    'Re-created DM ID must be removed from deletedChannelIds'
  );

  // Stale client from before deletion (t + 1000) still cannot resurrect a deleted channel
  const mergedStale = mergeTeamChatArchives(serverDeleted, created1.archive);
  assert.ok(
    !mergedStale.channels.some((c) => c.id === dmId),
    'Stale copy created before deletion must remain deleted'
  );
});

test('packageTeamChatBackupArchive and Firestore relay preserve recreatedChannelTimestamps so re-created DMs survive server sync and re-delete works', () => {
  const base = seedDefaultTeamChatArchive([]);
  const created1 = createCustomChatChannelOrDm(
    base,
    {
      name: 'Dhinakaran (MASTER-01) ↔ Dhina (X742672)',
      type: 'dm',
      dmParticipantIds: ['MASTER-01', 'X742672'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Dhina (X742672)'],
      createdBy: 'Dhinakaran (MASTER-01)',
    },
    NOW_MS + 1000
  );
  const dmId = created1.channel.id;

  // Simulate legacy server tombstone (deletedChannelIds present, no deletedChannelTimestamps)
  const legacyServerDeleted = {
    ...packageTeamChatBackupArchive(
      deleteTeamChatChannelOrGroup(created1.archive, dmId, NOW_MS + 2000)
    ),
    deletedChannelTimestamps: undefined,
  };
  assert.ok((legacyServerDeleted.deletedChannelIds || []).includes(dmId));

  // Client re-creates DM via handleUpdateTeamChatsArchive -> packageTeamChatBackupArchive
  const rawRecreated = createCustomChatChannelOrDm(
    legacyServerDeleted,
    {
      name: 'Dhinakaran (MASTER-01) ↔ Dhina (X742672)',
      type: 'dm',
      dmParticipantIds: ['MASTER-01', 'X742672'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Dhina (X742672)'],
      createdBy: 'Dhinakaran (MASTER-01)',
    },
    NOW_MS + 5000
  );
  const packagedRecreated = packageTeamChatBackupArchive(rawRecreated.archive);
  assert.ok(
    Number(packagedRecreated.recreatedChannelTimestamps?.[dmId] || 0) >= NOW_MS + 5000,
    'packageTeamChatBackupArchive must preserve recreatedChannelTimestamps'
  );

  // Merge packaged client update against legacy server tombstone AND against old Firestore relay
  const serverMerged = mergeTeamChatArchives(legacyServerDeleted, packagedRecreated);
  assert.ok(
    serverMerged.channels.some((c) => c.id === dmId),
    'Packaged re-created DM must survive merge against server tombstone'
  );
  assert.ok(
    !(serverMerged.deletedChannelIds || []).includes(dmId),
    'Tombstone must be cleared after re-creation'
  );

  const staleRelayRecord = buildFirestoreRollingChatRelayRecord(legacyServerDeleted);
  const afterRelayMerge = extractAndMergeChatRelayFromModuleRecords(packagedRecreated, [
    staleRelayRecord,
  ]);
  assert.ok(
    afterRelayMerge.channels.some((c) => c.id === dmId),
    'Stale Firestore relay with old tombstone must not wipe newly re-created DM'
  );

  // Round-trip through extractTeamChatsArchiveFromBackupJson preserves timestamps
  const extracted = extractTeamChatsArchiveFromBackupJson(packagedRecreated);
  assert.ok(
    Number(extracted?.recreatedChannelTimestamps?.[dmId] || 0) >= NOW_MS + 5000,
    'extractTeamChatsArchiveFromBackupJson must preserve recreatedChannelTimestamps'
  );

  // Deleting again after re-creation still succeeds and wins over server copy
  const deletedAgain = packageTeamChatBackupArchive(
    deleteTeamChatChannelOrGroup(serverMerged, dmId, NOW_MS + 9000)
  );
  const mergedAfterSecondDelete = mergeTeamChatArchives(serverMerged, deletedAgain);
  assert.ok(
    !mergedAfterSecondDelete.channels.some((c) => c.id === dmId),
    'Second delete after re-creation must win over previous recreatedChannelTimestamps'
  );

  // Full cleanup followed by re-creating DM also survives merge against cleanup snapshot
  const cleaned = buildCleanedTeamChatArchive(created1.archive, [], [], NOW_MS + 12000, 'full-chats');
  const afterCleanupRecreated = packageTeamChatBackupArchive(
    createCustomChatChannelOrDm(
      cleaned,
      {
        name: 'Dhinakaran (MASTER-01) ↔ Dhina (X742672)',
        type: 'dm',
        dmParticipantIds: ['MASTER-01', 'X742672'],
        dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Dhina (X742672)'],
        createdBy: 'Dhinakaran (MASTER-01)',
      },
      NOW_MS + 15000
    ).archive
  );
  const mergedPostCleanup = mergeTeamChatArchives(cleaned, afterCleanupRecreated);
  assert.ok(
    mergedPostCleanup.channels.some((c) => c.id === dmId),
    'DM created after Full Chats Cleanup must survive merge against cleaned archive'
  );
});

test('isChatMessageUnreadForUser never marks own messages or legacy-seen messages as unread', () => {
  const ownMsg: TeamChatMessage = {
    id: 'm1',
    channelId: 'c1',
    senderId: 'MASTER-01',
    senderName: 'Master(Dhinakaran)',
    senderRole: 'Master Admin',
    text: 'My old message',
    createdAt: NOW_MS,
    mentions: [],
    referenceTags: [],
    reactions: {},
    seenBy: ['Master(Dhinakaran)'],
  };
  const otherSeenLegacyMsg: TeamChatMessage = {
    id: 'm2',
    channelId: 'c1',
    senderId: 'X742672',
    senderName: 'Dhina (X742672)',
    senderRole: 'Director',
    text: 'Seen under old label',
    createdAt: NOW_MS + 100,
    mentions: [],
    referenceTags: [],
    reactions: {},
    seenBy: ['Master(Dhinakaran)'],
  };
  const otherUnreadMsg: TeamChatMessage = {
    id: 'm3',
    channelId: 'c1',
    senderId: 'X742672',
    senderName: 'Dhina (X742672)',
    senderRole: 'Director',
    text: 'Actually unread',
    createdAt: NOW_MS + 200,
    mentions: [],
    referenceTags: [],
    reactions: {},
    seenBy: ['Dhina (X742672)'],
  };

  assert.equal(isChatMessageUnreadForUser(ownMsg, 'MASTER-01', 'Dhinakaran (MASTER-01)'), false);
  assert.equal(
    isChatMessageUnreadForUser(otherSeenLegacyMsg, 'MASTER-01', 'Dhinakaran (MASTER-01)'),
    false
  );
  assert.equal(
    isChatMessageUnreadForUser(otherUnreadMsg, 'MASTER-01', 'Dhinakaran (MASTER-01)'),
    true
  );
  assert.equal(
    getUnreadChatMessageCount(
      [ownMsg, otherSeenLegacyMsg, otherUnreadMsg],
      'MASTER-01',
      'Dhinakaran (MASTER-01)'
    ),
    1
  );
});

test('syncChatArchiveWithProjectsAndGroups prunes deleted project channels and resolveDefaultDmTargetUserId picks only active chat-enabled users', () => {
  const activeProject: Project = {
    id: 'proj-1',
    name: 'Crimson Horizon',
    type: 'Feature Film',
    initials: 'CH',
    color: '#0052CC',
    locked: false,
    pwd: '',
    scenes: 12,
    status: 'Pre-Prod',
  };
  const deletedProject: Project = {
    ...activeProject,
    id: 'proj-deleted',
    name: 'Old Deleted Film',
  };
  const seeded = seedDefaultTeamChatArchive([activeProject, deletedProject], [], NOW_MS);
  const synced = syncChatArchiveWithProjectsAndGroups(seeded, [activeProject], [], NOW_MS + 1000);
  assert.ok(synced.channels.some((c) => c.projectId === 'proj-1'));
  assert.ok(!synced.channels.some((c) => c.projectId === 'proj-deleted'));

  assert.equal(
    resolveDefaultDmTargetUserId(
      'MASTER-01',
      [chatHiddenTeamUser, expiredChatHiddenGuest, suspendedChatEnabledUser, activeChatUser],
      [],
      NOW_MS
    ),
    'X742672'
  );
  assert.equal(
    resolveDefaultDmTargetUserId(
      'MASTER-01',
      [chatHiddenTeamUser, expiredChatHiddenGuest, suspendedChatEnabledUser],
      [],
      NOW_MS
    ),
    ''
  );
});
