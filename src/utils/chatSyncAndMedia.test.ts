import test from 'node:test';
import assert from 'node:assert/strict';
import {
  trimChatArchiveForCloudRelay,
  mergeTeamChatArchives,
  shouldNotifyUserForChatMessage,
  isLightweightChatMediaUrl,
  isUnrenderableHeicMediaUrl,
  type TeamChatBackupArchive,
  type TeamChatChannel,
  type TeamChatMessage,
} from './studioLogic';

const dhinaChannel: TeamChatChannel = {
  id: 'chan-dm-MASTER-01-X742672',
  name: 'Dhinakaran (MASTER-01) ↔ Dhina (X742672)',
  description: 'Direct Message between Dhinakaran and Dhina',
  type: 'dm',
  memberIds: ['MASTER-01', 'X742672'],
  dmParticipantIds: ['MASTER-01', 'X742672'],
  dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Dhina (X742672)'],
  color: '#00875A',
  isAnnouncementOnly: false,
  allowGuestRead: false,
  frozen: false,
  createdBy: 'Dhinakaran (MASTER-01)',
  createdAt: 1796530029619,
  updatedAt: 1796637162010,
};

const dhinaHeicMsg: TeamChatMessage = {
  id: 'msg-dhina-heic-1',
  channelId: dhinaChannel.id,
  senderId: 'X742672',
  senderName: 'Dhina (X742672)',
  senderRole: 'Director',
  text: 'Check this shot',
  images: [
    'data:image/heic;base64,' + 'A'.repeat(400_000),
    '/api/media-vault/chat-img-safe-1',
    'https://drive.google.com/file/d/abc123/view',
  ],
  voiceNote: {
    dataUrl: 'data:audio/webm;base64,' + 'B'.repeat(50_000),
    durationSec: 4,
    mimeType: 'audio/webm',
  },
  attachmentUrl: '/api/media-vault/chat-media-heic-0',
  attachmentLabel: 'photo.heic (2.10 MB · HEIC)',
  mentions: [],
  referenceTags: [],
  reactions: {},
  createdAt: 1796637119001,
  seenBy: ['Dhina (X742672)', 'Dhinakaran (MASTER-01)'],
};

test('trimChatArchiveForCloudRelay strips all inline base64 blobs and keeps lightweight Drive/Vault links', () => {
  const archive: TeamChatBackupArchive = {
    schemaVersion: '1.0',
    exportedAt: new Date(1796645585637).toISOString(),
    rollingCloudLimitPerChannel: 35,
    cleanedAt: 1796643448592,
    restoredAt: 1796645585637,
    channels: [dhinaChannel],
    messagesByChannel: { [dhinaChannel.id]: [dhinaHeicMsg] },
  };

  const { relayArchive } = trimChatArchiveForCloudRelay(archive, 35);
  const relayMsg = relayArchive.messagesByChannel[dhinaChannel.id][0];

  assert.deepEqual(relayMsg.images, [
    '/api/media-vault/chat-img-safe-1',
    'https://drive.google.com/file/d/abc123/view',
  ]);
  assert.equal(relayMsg.voiceNote?.dataUrl, '');
  assert.equal(relayMsg.attachmentUrl, '/api/media-vault/chat-media-heic-0');
  assert.equal(relayArchive.cleanedAt, undefined);
  assert.equal(relayArchive.restoredAt, 1796645585637);
  assert.equal(JSON.stringify(relayArchive).includes('data:image/'), false);
  assert.equal(JSON.stringify(relayArchive).includes('data:audio/'), false);
});

test('mergeTeamChatArchives preserves restored Dhina DM against stale post-cleanup snapshot and keeps local media', () => {
  const restoredLocal: TeamChatBackupArchive = {
    schemaVersion: '1.0',
    exportedAt: new Date(1796645585637).toISOString(),
    rollingCloudLimitPerChannel: 35,
    cleanedAt: 1796643448592,
    restoredAt: 1796645585637,
    channels: [dhinaChannel],
    messagesByChannel: { [dhinaChannel.id]: [dhinaHeicMsg] },
  };

  const stalePostCleanup: TeamChatBackupArchive = {
    schemaVersion: '1.0',
    exportedAt: new Date(1796643500000).toISOString(),
    rollingCloudLimitPerChannel: 35,
    cleanedAt: 1796643448592,
    channels: [],
    messagesByChannel: {},
  };

  const merged = mergeTeamChatArchives(restoredLocal, stalePostCleanup);
  assert.equal(merged.channels.some((c) => c.id === dhinaChannel.id), true);
  assert.equal(merged.messagesByChannel[dhinaChannel.id]?.length, 1);
  assert.equal(merged.cleanedAt, undefined);
  assert.equal(merged.restoredAt, 1796645585637);

  // Merging a stripped Firestore relay back into local archive preserves voiceNote dataUrl
  const { relayArchive } = trimChatArchiveForCloudRelay(restoredLocal, 35);
  const mergedWithRelay = mergeTeamChatArchives(restoredLocal, relayArchive);
  assert.equal(
    mergedWithRelay.messagesByChannel[dhinaChannel.id][0].voiceNote?.dataUrl,
    dhinaHeicMsg.voiceNote?.dataUrl
  );
});

test('shouldNotifyUserForChatMessage suppresses already-seen messages but notifies on unseen messages', () => {
  const seenResult = shouldNotifyUserForChatMessage(dhinaHeicMsg, dhinaChannel, {
    currentUserId: 'MASTER-01',
    currentActorLabel: 'Dhinakaran (MASTER-01)',
    isChannelAccessible: true,
    activeChannelId: null,
    isChatViewActive: false,
  });
  assert.equal(seenResult, false);

  const unseenMsg: TeamChatMessage = {
    ...dhinaHeicMsg,
    id: 'msg-dhina-unseen-2',
    seenBy: ['Dhina (X742672)'],
  };
  const unseenResult = shouldNotifyUserForChatMessage(unseenMsg, dhinaChannel, {
    currentUserId: 'MASTER-01',
    currentActorLabel: 'Dhinakaran (MASTER-01)',
    isChannelAccessible: true,
    activeChannelId: null,
    isChatViewActive: false,
  });
  assert.equal(unseenResult, true);
});

test('media URL helpers classify inline base64, HEIC, and lightweight Drive/Vault links', () => {
  assert.equal(isLightweightChatMediaUrl('/api/media-vault/chat-img-1'), true);
  assert.equal(isLightweightChatMediaUrl('https://drive.google.com/file/d/123/view'), true);
  assert.equal(isLightweightChatMediaUrl('data:image/jpeg;base64,/9j/4AAQ'), false);
  assert.equal(isUnrenderableHeicMediaUrl('data:image/heic;base64,AAAAGG'), true);
  assert.equal(isUnrenderableHeicMediaUrl('/api/media-vault/photo.heic'), true);
  assert.equal(isUnrenderableHeicMediaUrl('/api/media-vault/photo.jpg'), false);
});
