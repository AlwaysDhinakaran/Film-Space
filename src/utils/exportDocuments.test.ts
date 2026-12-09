import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import {
  buildStripboardXlsxBytes,
  buildSidesDocxBytes,
  buildLookbookPptxBytes,
} from './exportDocuments';
import {
  buildDoodCsv,
  buildDepartmentSheetCsv,
  buildShootingScheduleCsv,
  type ProjectBreakdownDocument,
} from './breakdownLogic';
import {
  buildShotListExportPayload,
  extractActiveHashTagQuery,
  buildMicroProductionReferenceCatalog,
  filterMicroProductionReferences,
  formatHashTagInsertToken,
  mergeTeamChatArchives,
  restoreTeamChatArchive,
  extractTeamChatsArchiveFromBackupJson,
  buildCleanedTeamChatArchive,
  countArchiveChatMessages,
  shouldBlockEmptyDriveChatBackup,
  TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID,
  formatTopBarUserBadgeLabel,
  buildGlobalCommandPaletteItems,
  filterGlobalCommandPaletteItems,
  type TeamChatBackupArchive,
  type TeamChatChannel,
  type Project,
  type ScreenplayDoc,
  type ModuleRecord,
  type StudioTask,
  type ProjectShotList,
  type ProjectLookbook,
} from './studioLogic';
import {
  sanitizeExternalMapsUrl,
  buildGoogleMapsDirectionsUrl,
} from './shootLogic';

const TINY_PNG_DATA_URL =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function makeProject(overrides?: Partial<Project>): Project {
  return {
    id: 'p-1',
    name: 'நெருப்பு மாலை (Fire Dusk)',
    initials: 'FD',
    color: '#0052CC',
    type: 'Feature Film',
    status: 'Active',
    locked: false,
    pwd: '',
    scenes: 1,
    ...overrides,
  };
}

function makeBreakdownDoc(): ProjectBreakdownDocument {
  return {
    id: 'bd-1',
    projectId: 'p-1',
    projectName: 'நெருப்பு மாலை (Fire Dusk)',
    screenplayId: 101,
    screenplayName: 'அத்தியாயம் 1',
    title: 'Main Breakdown',
    scenes: [
      {
        id: 'sc-1',
        sceneNumber: '1',
        heading: 'EXT. மெரினா கடற்கரை - DUSK',
        intExt: 'EXT',
        location: 'மெரினா கடற்கரை',
        timeOfDay: 'DUSK',
        synopsis: 'அர்ஜுன் கடற்கரையில் காத்திருக்கிறான்.',
        pageEighths: 4,
        estShootMinutes: 60,
        scriptDay: 'Day 1',
        unit: 'Main Unit',
        status: 'Tagged',
        elements: [
          {
            id: 'el-1',
            name: 'அர்ஜுன்',
            category: 'cast',
            quantity: 1,
            castId: 1,
          },
        ],
        lines: [
          { id: 1, type: 'scene', text: 'EXT. மெரினா கடற்கரை - DUSK' },
          { id: 2, type: 'character', text: 'ARJUN' },
          { id: 3, type: 'dialogue', text: 'வணக்கம்! Let us roll camera.' },
        ],
      },
    ],
    shootDays: [
      {
        id: 'day-1',
        dayNumber: 1,
        label: 'Day 1 - சென்னை',
        shootDate: '2026-05-01',
        locationHeader: 'மெரினா கடற்கரை',
        sceneIds: ['sc-1'],
      },
    ],
    unscheduledSceneIds: [],
    castIdMap: { 'அர்ஜுன்': 1 },
    elementMetaByKey: {},
    targetPagesPerDayEighths: 48,
    lastSyncedAt: Date.now(),
    updatedAt: Date.now(),
    lastEditedBy: 'Director',
  };
}

describe('OpenXML Exports (Tamil Unicode XLSX, Sides DOCX, Lookbook PPTX)', () => {
  it('builds a valid UTF-8 XLSX Stripboard preserving Tamil Unicode strings', async () => {
    const project = makeProject();
    const doc = makeBreakdownDoc();

    const bytes = await buildStripboardXlsxBytes(doc, project);
    assert.ok(bytes.length > 500, 'XLSX binary should be non-empty');

    const zip = await JSZip.loadAsync(bytes);
    const sheet1Xml = await zip.file('xl/worksheets/sheet1.xml')?.async('string');
    const sheet2Xml = await zip.file('xl/worksheets/sheet2.xml')?.async('string');
    assert.ok(sheet1Xml, 'sheet1.xml must exist');
    assert.ok(sheet1Xml.includes('மெரினா கடற்கரை'), 'Tamil location must survive in XLSX XML');
    assert.ok(sheet1Xml.includes('அர்ஜுன்'), 'Tamil cast name must survive in XLSX XML');
    assert.ok(
      (sheet1Xml + (sheet2Xml || '')).includes('நெருப்பு மாலை') ||
        (sheet1Xml + (sheet2Xml || '')).includes('சென்னை'),
      'Tamil schedule metadata must survive in XLSX workbook XML'
    );
  });

  it('builds a valid Sides DOCX containing Cover Sheet and Tamil/English screenplay lines', async () => {
    const project = makeProject({ name: 'Midnight Echo' });
    const doc = makeBreakdownDoc();

    const bytes = await buildSidesDocxBytes(doc, project, {
      title: 'Day 1 Shooting Sides',
      subtitle: 'Unit 1 · Chennai',
      sceneIds: ['sc-1'],
      includeCoverSheet: true,
      halfPageFormat: true,
    });
    assert.ok(bytes.length > 500, 'DOCX binary should be non-empty');

    const zip = await JSZip.loadAsync(bytes);
    const documentXml = await zip.file('word/document.xml')?.async('string');
    assert.ok(documentXml, 'word/document.xml must exist');
    assert.ok(documentXml.includes('Day 1 Shooting Sides'), 'Cover sheet title present');
    assert.ok(documentXml.includes('வணக்கம்! Let us roll camera.'), 'Tamil + English dialogue preserved');
  });

  it('builds a valid 16:9 Lookbook PPTX with cover slide, board slide, and embedded PNG image', async () => {
    const lookbook: ProjectLookbook = {
      id: 'lb-1',
      projectId: 'p-1',
      projectName: 'Neon Monsoon',
      title: 'Neon Monsoon Visual Bible',
      tagline: 'Rain-soaked noir thriller set in Chennai.',
      visualStatement: 'High contrast cyan and amber lighting.',
      aspectRatio: '2.39:1',
      primaryPaletteName: 'Monsoon Noir',
      primarySwatches: ['#00B8D9', '#FF8B00'],
      layoutStyle: 'hero-grid',
      status: 'Approved',
      items: [
        {
          id: 'b-1',
          sectionId: 'cinematography',
          title: 'Harbor Chase Reference',
          subtitle: 'Anamorphic 40mm',
          lightingTag: 'High Contrast Cyan',
          aspectRatioTag: '2.39:1',
          notes: 'Anamorphic 40mm lens flare through mist.',
          imageUrl: TINY_PNG_DATA_URL,
          colorSwatches: ['#00B8D9', '#FF8B00'],
          linkedSceneNumbers: ['1'],
          linkedCharacterNames: ['ARJUN'],
          linkedLocationNames: ['Harbor'],
          updatedAt: Date.now(),
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lastEditedBy: 'Director',
    };

    const bytes = await buildLookbookPptxBytes({ lookbook });
    assert.ok(bytes.length > 1000, 'PPTX binary should be non-empty');

    const zip = await JSZip.loadAsync(bytes);
    const slide1 = await zip.file('ppt/slides/slide1.xml')?.async('string');
    const slide2 = await zip.file('ppt/slides/slide2.xml')?.async('string');
    const mediaFile = zip.file('ppt/media/image1.png');

    assert.ok(slide1 && slide1.includes('Neon Monsoon Visual Bible'), 'Cover slide has title');
    assert.ok(slide2 && slide2.includes('Harbor Chase Reference'), 'Board slide has board title');
    assert.ok(mediaFile, 'Embedded PNG image must exist in ppt/media/image1.png');
  });
});

describe('CSV UTF-8 BOM Exports (Shot List, DOOD, Department Sheet, Schedule)', () => {
  it('generates Shot List CSV with UTF-8 BOM and Tamil text intact', () => {
    const shotList: ProjectShotList = {
      id: 'sl-1',
      projectId: 'p-1',
      projectName: 'Test Film',
      screenplayId: '101',
      screenplayName: 'Episode 1',
      screenplayVersion: 'v1',
      allCharacters: ['அர்ஜுன்'],
      scenes: [
        {
          id: 'sc-1',
          sceneNumber: '1',
          slugline: 'EXT. சென்னை - காலை',
          intExt: 'EXT',
          scriptLocation: 'சென்னை',
          timeOfDay: 'DAY',
          shootingLocation: 'சென்னை',
          shootDate: '2026-05-01',
          charactersInScene: ['அர்ஜுன்'],
          shots: [
            {
              id: 'sh-1',
              sceneId: 'sc-1',
              sceneNumber: '1',
              shotIndex: 1,
              shotLetter: 'A',
              shotIdentifier: '1.1',
              sourceType: 'action',
              sourceLineIds: [1],
              shotSize: 'Wide',
              cameraAngle: 'Eye Level',
              movementRig: 'Static',
              lens: '35mm',
              fps: '24',
              characters: ['அர்ஜுன்'],
              actionDescription: 'கதாநாயகன் நடந்து வருகிறான்',
              originalScreenplayText: 'கதாநாயகன் நடந்து வருகிறான்',
              equipment: 'Tripod',
              remarks: '',
              duration: '5s',
              takePriority: 'High',
              status: 'Planned',
              createdAt: Date.now(),
              updatedAt: Date.now(),
            },
          ],
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      lastEditedBy: 'Director',
    };

    const payload = buildShotListExportPayload({
      shotList,
      scope: 'complete',
      format: 'csv',
    });

    assert.equal(payload.extension, 'csv');
    assert.ok(payload.content.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM');
    assert.ok(payload.content.includes('கதாநாயகன் நடந்து வருகிறான்'), 'Tamil shot description intact');
  });

  it('includes UTF-8 BOM in DOOD, Department Sheet, and Shooting Schedule CSVs', () => {
    const doc = makeBreakdownDoc();
    assert.ok(buildDoodCsv(doc).startsWith('\uFEFF'));
    assert.ok(buildDepartmentSheetCsv(doc).startsWith('\uFEFF'));
    assert.ok(buildShootingScheduleCsv(doc).startsWith('\uFEFF'));
  });
});

describe('Shoot Locations Google Maps URL Sanitization & Fallback', () => {
  it('accepts valid https Google Maps links and rejects javascript: URLs', () => {
    assert.equal(
      sanitizeExternalMapsUrl('https://maps.app.goo.gl/abc123'),
      'https://maps.app.goo.gl/abc123'
    );
    assert.equal(sanitizeExternalMapsUrl('javascript:alert(1)'), undefined);
    assert.equal(sanitizeExternalMapsUrl('data:text/html,<script>'), undefined);
    assert.equal(
      buildGoogleMapsDirectionsUrl('Marina Beach, Chennai', 'https://maps.app.goo.gl/abc123'),
      'https://maps.app.goo.gl/abc123'
    );
    assert.ok(
      buildGoogleMapsDirectionsUrl('Marina Beach, Chennai', 'javascript:evil()').startsWith(
        'https://www.google.com/maps/search/?api=1&query='
      )
    );
  });
});

describe('Team Chats Micro-Level # Tagging Catalog & Filtering', () => {
  it('detects active # hashtag queries including shot IDs and Tamil text', () => {
    assert.deepEqual(extractActiveHashTagQuery('Check #1.1', 10), {
      active: true,
      query: '1.1',
      startIndex: 6,
      endIndex: 10,
    });
    assert.deepEqual(extractActiveHashTagQuery('#சீன்', 5), {
      active: true,
      query: 'சீன்',
      startIndex: 0,
      endIndex: 5,
    });
    assert.equal(extractActiveHashTagQuery('Done #Shot-1.1 ready', 20).active, false);
  });

  it('indexes and filters Project, Screenplay, Scene, Shot, Location, Task, Media, and Doc', () => {
    const projects: Project[] = [makeProject({ id: 'p-1', name: 'Solar Drift' })];
    const screenplaysByProject: Record<string, ScreenplayDoc[]> = {
      'p-1': [
        {
          id: 201,
          name: 'Master Script',
          version: 'v2',
          versionIdx: 1,
          versionNumber: 2,
          margin: 'normal',
          locked: false,
          pwd: null,
          nextId: 2,
          createdAt: Date.now(),
          lines: [{ id: 1, type: 'scene', text: 'INT. LAB - DAY' }],
          updatedAt: Date.now(),
        },
      ],
    };
    const moduleRecords: ModuleRecord[] = [
      {
        id: 'loc-1',
        projectId: 'p-1',
        category: 'Locations',
        title: 'Old Harbor Pier',
        subtitle: 'Pier 9, Chennai',
        details: JSON.stringify({ address: 'Pier 9, Chennai', permitStatus: 'Confirmed' }),
        status: 'done',
        updatedAt: 'Today',
      },
      {
        id: 'med-1',
        projectId: 'p-1',
        category: 'Media Library',
        title: 'Hero Costume Still.png',
        subtitle: 'Costume Reference',
        details: JSON.stringify({
          __planType: 'plan_media_asset_v1',
          title: 'Hero Costume Still.png',
          category: 'Costume',
          kind: 'image',
        }),
        status: 'done',
        updatedAt: 'Today',
      },
      {
        id: 'doc-1',
        projectId: 'p-1',
        category: 'Docs',
        title: 'Camera Package Memo',
        subtitle: 'Camera Dept',
        details: 'ARRI Mini LF',
        status: 'done',
        updatedAt: 'Today',
      },
    ];
    const tasks: StudioTask[] = [
      {
        id: 't-1',
        key: 'FS-101',
        title: 'Book Rain Tower',
        projectId: 'p-1',
        module: 'Shoot',
        assignee: 'Grip Dept',
        status: 'todo',
        priority: 'High',
        dueDate: '2026-05-01',
      },
    ];

    const catalog = buildMicroProductionReferenceCatalog({
      projects,
      screenplaysByProject,
      moduleRecords,
      tasks,
    });

    const kinds = new Set(catalog.map((c) => c.kind));
    assert.ok(kinds.has('project'));
    assert.ok(kinds.has('screenplay'));
    assert.ok(kinds.has('scene'));
    assert.ok(kinds.has('location'));
    assert.ok(kinds.has('task'));
    assert.ok(kinds.has('media'));
    assert.ok(kinds.has('doc'));

    const harborMatches = filterMicroProductionReferences(catalog, 'Harbor');
    assert.equal(harborMatches.length, 1);
    assert.equal(harborMatches[0].kind, 'location');
    assert.ok(formatHashTagInsertToken(harborMatches[0]).startsWith('#Location-'));
  });
});

describe('Team Chats backup & restore lossless merge', () => {
  it('honors deletedChannelIds, preserves referenceTags/attachmentUrl on conflict, and keeps newest Drive backup timestamp', () => {
    const base: TeamChatBackupArchive = {
      schemaVersion: '1.0',
      exportedAt: '2026-12-06T10:00:00.000Z',
      rollingCloudLimitPerChannel: 30,
      lastGoogleDriveBackupAt: '2026-12-06T09:00:00.000Z',
      autoBackupEvery24h: false,
      deletedChannelIds: ['ch-deleted'],
      deletedMessageIds: ['m-del'],
      channels: [
        {
          id: 'ch-gen',
          name: 'General',
          description: 'Studio General',
          type: 'custom',
          memberIds: ['ALL'],
          color: '#0052CC',
          createdBy: 'MASTER-01',
          createdAt: 100,
          updatedAt: 200,
        },
      ],
      messagesByChannel: {
        'ch-gen': [
          {
            id: 'm-1',
            channelId: 'ch-gen',
            senderId: 'MASTER-01',
            senderName: 'Dhinakaran',
            senderRole: 'Master Producer',
            text: 'Check #Shot-1A',
            mentions: [],
            referenceTags: [
              {
                id: 'ref-1',
                kind: 'shot',
                label: 'Shot 1A',
                projectId: 'p-1',
                projectName: 'Solar Drift',
                targetId: 'shot-1a',
              },
            ],
            attachmentUrl: 'https://drive.google.com/file/d/abc123/view',
            attachmentLabel: 'Hero_Still.png',
            createdAt: 1000,
            updatedAt: 1000,
            reactions: {},
            seenBy: ['Dhinakaran'],
          },
        ],
      },
    };

    const incomingOlderBackup: TeamChatBackupArchive = {
      schemaVersion: '1.0',
      exportedAt: '2026-12-05T08:00:00.000Z',
      rollingCloudLimitPerChannel: 30,
      lastGoogleDriveBackupAt: '2026-12-05T08:00:00.000Z',
      autoBackupEvery24h: true,
      channels: [
        {
          id: 'ch-gen',
          name: 'General',
          description: 'Studio General',
          type: 'custom',
          memberIds: ['ALL'],
          color: '#0052CC',
          createdBy: 'MASTER-01',
          createdAt: 100,
          updatedAt: 150,
        },
        {
          id: 'ch-deleted',
          name: 'Old Deleted Group',
          description: 'Should stay deleted',
          type: 'custom',
          memberIds: ['ALL'],
          color: '#00875A',
          createdBy: 'MASTER-01',
          createdAt: 120,
          updatedAt: 150,
        },
      ],
      messagesByChannel: {
        'ch-gen': [
          {
            id: 'm-1',
            channelId: 'ch-gen',
            senderId: 'MASTER-01',
            senderName: 'Dhinakaran',
            senderRole: 'Master Producer',
            text: 'Check #Shot-1A (edited)',
            mentions: [],
            referenceTags: [],
            createdAt: 1000,
            updatedAt: 1500,
            reactions: {},
            seenBy: ['Arjun'],
          },
          {
            id: 'm-old',
            channelId: 'ch-gen',
            senderId: 'DOP-01',
            senderName: 'Arjun',
            senderRole: 'DOP',
            text: 'Historical message from Drive backup',
            mentions: [],
            referenceTags: [],
            createdAt: 500,
            reactions: {},
            seenBy: ['Arjun'],
          },
        ],
        'ch-deleted': [
          {
            id: 'm-ghost',
            channelId: 'ch-deleted',
            senderId: 'DOP-01',
            senderName: 'Arjun',
            senderRole: 'DOP',
            text: 'Ghost msg',
            mentions: [],
            referenceTags: [],
            createdAt: 600,
            reactions: {},
            seenBy: [],
          },
        ],
      },
    };

    const merged = mergeTeamChatArchives(base, incomingOlderBackup);
    assert.equal(merged.channels.some((c) => c.id === 'ch-deleted'), false);
    assert.equal(merged.messagesByChannel['ch-deleted'], undefined);
    assert.equal(merged.lastGoogleDriveBackupAt, '2026-12-06T09:00:00.000Z');
    const msgs = merged.messagesByChannel['ch-gen'] || [];
    assert.equal(msgs.length, 2);
    const m1 = msgs.find((m) => m.id === 'm-1');
    assert.ok(m1);
    assert.equal(m1.referenceTags?.length, 1);
    assert.equal(m1.attachmentUrl, 'https://drive.google.com/file/d/abc123/view');
    assert.equal(m1.attachmentLabel, 'Hero_Still.png');
    assert.ok(m1.seenBy.includes('Dhinakaran') && m1.seenBy.includes('Arjun'));
  });

  it('restoreTeamChatArchive resurrects deleted/cleaned-up messages and channels and wins over stale server tombstones', () => {
    const backup: TeamChatBackupArchive = {
      schemaVersion: '1.0',
      exportedAt: '2026-12-05T08:00:00.000Z',
      rollingCloudLimitPerChannel: 35,
      channels: [
        {
          id: 'ch-gen',
          name: 'General',
          description: 'Studio General',
          type: 'custom',
          memberIds: ['ALL'],
          color: '#0052CC',
          createdBy: 'MASTER-01',
          createdAt: 100,
          updatedAt: 200,
        },
        {
          id: 'ch-secret',
          name: 'VFX Unit',
          description: 'Deleted earlier',
          type: 'custom',
          memberIds: ['ALL'],
          color: '#6554C0',
          createdBy: 'MASTER-01',
          createdAt: 150,
          updatedAt: 200,
        },
      ],
      messagesByChannel: {
        'ch-gen': [
          {
            id: 'm-backed-up-1',
            channelId: 'ch-gen',
            senderId: 'MASTER-01',
            senderName: 'Dhinakaran',
            senderRole: 'Master Producer',
            text: 'Important call time note',
            mentions: [],
            referenceTags: [],
            createdAt: 1000,
            reactions: {},
            seenBy: ['Dhinakaran'],
          },
        ],
        'ch-secret': [
          {
            id: 'm-secret-1',
            channelId: 'ch-secret',
            senderId: 'DOP-01',
            senderName: 'Arjun',
            senderRole: 'DOP',
            text: 'Plate delivery confirmed',
            mentions: [],
            referenceTags: [],
            createdAt: 1200,
            reactions: {},
            seenBy: ['Arjun'],
          },
        ],
      },
    };

    // Simulate Full Cleanup wiping all chats & tombstoning every message + deleting ch-secret
    const wipedAfterCleanup: TeamChatBackupArchive = {
      ...buildCleanedTeamChatArchive(backup, [], [], 2000),
      deletedChannelIds: ['ch-secret'],
    };
    assert.ok(wipedAfterCleanup.deletedMessageIds?.includes('m-backed-up-1'));
    assert.ok(wipedAfterCleanup.deletedMessageIds?.includes('m-secret-1'));

    // Explicit restore must resurrect both channels and both messages
    const restored = restoreTeamChatArchive(wipedAfterCleanup, backup, 5000);
    assert.equal(restored.restoredAt, 5000);
    assert.equal(restored.channels.some((c) => c.id === 'ch-secret'), true);
    assert.equal(
      (restored.messagesByChannel['ch-gen'] || []).some((m) => m.id === 'm-backed-up-1'),
      true
    );
    assert.equal(
      (restored.messagesByChannel['ch-secret'] || []).some((m) => m.id === 'm-secret-1'),
      true
    );
    assert.equal(restored.deletedMessageIds?.includes('m-backed-up-1'), false);
    assert.equal(restored.deletedChannelIds?.includes('ch-secret'), false);

    // Merging the restored archive against a stale server snapshot with old tombstones MUST NOT wipe it
    const syncedWithStaleServer = mergeTeamChatArchives(wipedAfterCleanup, restored);
    assert.equal(syncedWithStaleServer.channels.some((c) => c.id === 'ch-secret'), true);
    assert.equal(
      (syncedWithStaleServer.messagesByChannel['ch-gen'] || []).some(
        (m) => m.id === 'm-backed-up-1'
      ),
      true
    );

    // Deleting a message AFTER restore (same restoredAt) MUST still stay deleted
    const afterPostRestoreDelete: TeamChatBackupArchive = {
      ...syncedWithStaleServer,
      deletedMessageIds: [...(syncedWithStaleServer.deletedMessageIds || []), 'm-backed-up-1'],
      messagesByChannel: {
        ...syncedWithStaleServer.messagesByChannel,
        'ch-gen': [],
      },
    };
    const mergedAfterDelete = mergeTeamChatArchives(syncedWithStaleServer, afterPostRestoreDelete);
    assert.equal(
      (mergedAfterDelete.messagesByChannel['ch-gen'] || []).some((m) => m.id === 'm-backed-up-1'),
      false
    );
  });

  it('extractTeamChatsArchiveFromBackupJson parses standalone, full workspace, and legacy relay JSON shapes', () => {
    const sampleArchive: TeamChatBackupArchive = {
      schemaVersion: '1.0',
      exportedAt: '2026-12-07T00:00:00.000Z',
      rollingCloudLimitPerChannel: 35,
      channels: [
        {
          id: 'ch-1',
          name: 'Unit A',
          description: 'Test',
          type: 'custom',
          memberIds: ['ALL'],
          color: '#0052CC',
          createdBy: 'MASTER-01',
          createdAt: 1,
          updatedAt: 1,
        },
      ],
      messagesByChannel: {
        'ch-1': [
          {
            id: 'msg-1',
            channelId: 'ch-1',
            senderId: 'MASTER-01',
            senderName: 'Dhinakaran',
            senderRole: 'Master',
            text: 'Hello',
            mentions: [],
            referenceTags: [],
            createdAt: 10,
            reactions: {},
            seenBy: [],
          },
        ],
      },
    };

    assert.equal(extractTeamChatsArchiveFromBackupJson(sampleArchive)?.channels.length, 1);
    assert.equal(
      extractTeamChatsArchiveFromBackupJson({ teamChatsArchive: sampleArchive })?.messagesByChannel['ch-1']?.length,
      1
    );
    assert.equal(
      extractTeamChatsArchiveFromBackupJson({
        moduleRecords: [
          {
            id: TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID,
            details: JSON.stringify(sampleArchive),
          },
        ],
      })?.messagesByChannel['ch-1']?.length,
      1
    );
    assert.equal(extractTeamChatsArchiveFromBackupJson({ foo: 'bar' }), null);
  });
});

describe('Desktop UI/UX helpers (Top-Bar Badge & Workspace-Wide Ctrl+K Quick Jump)', () => {
  it('formatTopBarUserBadgeLabel turns Master(Name)/User(Name)/Guest(Name) into cleanly spaced labels', () => {
    assert.equal(formatTopBarUserBadgeLabel('Master(Dhinakaran)'), 'Master · Dhinakaran');
    assert.equal(formatTopBarUserBadgeLabel('User(Karthik)'), 'User · Karthik');
    assert.equal(formatTopBarUserBadgeLabel('Guest(Ravi)'), 'Guest · Ravi');
    assert.equal(formatTopBarUserBadgeLabel('Producer'), 'Producer');
  });

  it('buildGlobalCommandPaletteItems & filterGlobalCommandPaletteItems index views, projects, scenes, shots, channels, and filter accurately', () => {
    const projects: Project[] = [
      {
        id: 'proj-1',
        name: 'Vikram Chronicles',
        initials: 'VC',
        color: '#0052CC',
        type: 'Feature Film',
        status: 'Active',
        scenes: 12,
        locked: false,
        pwd: '',
      },
    ];
    const screenplaysByProject: Record<string, ScreenplayDoc[]> = {
      'proj-1': [
        {
          id: 'sp-1',
          name: 'Master Shooting Draft',
          lines: [
            { id: 'l1', type: 'scene', text: 'INT. HARBOR WAREHOUSE - NIGHT' },
          ],
        } as unknown as ScreenplayDoc,
      ],
    };
    const channels: TeamChatChannel[] = [
      {
        id: 'ch-proj-1',
        name: 'Vikram Chronicles Crew',
        type: 'project',
        projectId: 'proj-1',
        description: 'Main unit channel',
        memberIds: ['MASTER-01', 'FS-USR-02'],
        color: '#0052CC',
        createdBy: 'Master',
        createdAt: 100,
        updatedAt: 100,
      },
      {
        id: 'ch-dm-1',
        name: 'Master ↔ Arjun',
        description: 'Direct Message',
        type: 'dm',
        memberIds: ['MASTER-01', 'FS-USR-02'],
        dmParticipantIds: ['MASTER-01', 'FS-USR-02'],
        dmParticipantNames: ['Master(Dhinakaran)', 'Arjun (FS-USR-02)'],
        color: '#00875A',
        createdBy: 'Master',
        createdAt: 200,
        updatedAt: 200,
      },
    ];

    const catalog = buildGlobalCommandPaletteItems({
      projects,
      screenplaysByProject,
      moduleRecords: [],
      tasks: [],
      channels,
      currentUserId: 'MASTER-01',
      isMasterAdmin: true,
      canAccessTasks: true,
      canAccessChats: true,
    });

    assert.ok(catalog.some((i) => i.id === 'cmd-view-settings-admin'));
    assert.ok(catalog.some((i) => i.kind === 'project' && i.title === 'Vikram Chronicles'));
    assert.ok(catalog.some((i) => i.kind === 'screenplay' && i.title.includes('Master Shooting Draft')));
    assert.ok(catalog.some((i) => i.kind === 'channel' && i.title === 'Arjun' && i.badge === 'DM'));

    const harborMatches = filterGlobalCommandPaletteItems(catalog, 'harbor');
    assert.ok(harborMatches.length >= 1);
    assert.equal(harborMatches[0].kind, 'scene');

    const chatOnly = filterGlobalCommandPaletteItems(catalog, '', { category: 'chats' });
    assert.equal(chatOnly.length, 2);
    assert.ok(chatOnly.every((i) => i.kind === 'channel'));
  });
});

describe('Chats Cleanup Modes, Anti-Resurrection Epochs & Google Drive Backup Protection', () => {
  const sampleArchiveWithPriorRestore: TeamChatBackupArchive = {
    schemaVersion: '1.0',
    exportedAt: '2026-05-01T10:00:00.000Z',
    rollingCloudLimitPerChannel: 35,
    restoredAt: 5000,
    deletedMessageIds: [],
    deletedChannelIds: [],
    channels: [
      {
        id: 'ch-studio-general',
        name: 'Studio General',
        description: 'Studio-wide announcements',
        type: 'announcement',
        color: '#0052CC',
        memberIds: [],
        createdBy: 'Master',
        createdAt: 1000,
        updatedAt: 1000,
      },
      {
        id: 'ch-custom-vfx',
        name: 'VFX Review Squad',
        description: 'Custom group',
        type: 'custom',
        color: '#6554C0',
        memberIds: ['MASTER-01', 'FS-USR-02'],
        createdBy: 'Master',
        createdAt: 2000,
        updatedAt: 2000,
      },
      {
        id: 'ch-dm-arjun',
        name: 'Master ↔ Arjun',
        description: 'DM',
        type: 'dm',
        color: '#00875A',
        memberIds: ['MASTER-01', 'FS-USR-02'],
        dmParticipantIds: ['MASTER-01', 'FS-USR-02'],
        dmParticipantNames: ['Master(Dhinakaran)', 'Arjun (FS-USR-02)'],
        createdBy: 'Master',
        createdAt: 2500,
        updatedAt: 2500,
      },
    ],
    messagesByChannel: {
      'ch-studio-general': [
        {
          id: 'm-gen-1',
          channelId: 'ch-studio-general',
          senderId: 'MASTER-01',
          senderName: 'Master',
          senderRole: 'Master Admin',
          text: 'Call time 6am',
          createdAt: 3000,
          priority: 'standard',
          mentions: [],
          referenceTags: [],
          reactions: {},
          seenBy: ['MASTER-01'],
        },
      ],
      'ch-custom-vfx': [
        {
          id: 'm-vfx-1',
          channelId: 'ch-custom-vfx',
          senderId: 'FS-USR-02',
          senderName: 'Arjun',
          senderRole: 'VFX Lead',
          text: 'Shot 4B comp uploaded',
          createdAt: 3500,
          priority: 'standard',
          mentions: [],
          referenceTags: [],
          reactions: {},
          seenBy: ['FS-USR-02'],
        },
      ],
      'ch-dm-arjun': [
        {
          id: 'm-dm-1',
          channelId: 'ch-dm-arjun',
          senderId: 'MASTER-01',
          senderName: 'Master',
          senderRole: 'Master Admin',
          text: 'Approved final grade',
          createdAt: 4000,
          priority: 'standard',
          mentions: [],
          referenceTags: [],
          reactions: {},
          seenBy: ['MASTER-01'],
        },
      ],
    },
  };

  it('full-chats cleanup tombstones wiped custom/DM channels & messages, stamps cleanedAt > restoredAt, and resists stale poll resurrection', () => {
    const cleaned = buildCleanedTeamChatArchive(
      sampleArchiveWithPriorRestore,
      [],
      [],
      4500, // even if clock is behind previous restoredAt=5000, monotonic cleanedAt must beat 5000!
      'full-chats'
    );

    assert.equal(countArchiveChatMessages(cleaned), 0);
    assert.ok((cleaned.cleanedAt || 0) > 5000, 'cleanedAt must strictly beat prior restoredAt');
    assert.equal(cleaned.channels.some((c) => c.id === 'ch-custom-vfx'), false);
    assert.equal(cleaned.channels.some((c) => c.id === 'ch-dm-arjun'), false);
    assert.ok((cleaned.deletedChannelIds || []).includes('ch-custom-vfx'));
    assert.ok((cleaned.deletedChannelIds || []).includes('ch-dm-arjun'));
    assert.ok((cleaned.deletedMessageIds || []).includes('m-gen-1'));
    assert.ok((cleaned.deletedMessageIds || []).includes('m-dm-1'));

    // Stale poll carrying pre-cleanup archive (with older restoredAt=5000) MUST NOT resurrect wiped messages or DMs
    const afterStalePoll = mergeTeamChatArchives(cleaned, sampleArchiveWithPriorRestore);
    assert.equal(countArchiveChatMessages(afterStalePoll), 0);
    assert.equal(afterStalePoll.channels.some((c) => c.id === 'ch-custom-vfx'), false);
    assert.equal(afterStalePoll.channels.some((c) => c.id === 'ch-dm-arjun'), false);

    // A genuinely NEW message sent AFTER cleanedAt must still merge cleanly
    const postCleanupTime = (cleaned.cleanedAt || 5001) + 500;
    const defaultChId = cleaned.channels[0].id;
    const incomingNewMsgArchive: TeamChatBackupArchive = {
      ...cleaned,
      messagesByChannel: {
        [defaultChId]: [
          {
            id: 'm-new-after-cleanup',
            channelId: defaultChId,
            senderId: 'MASTER-01',
            senderName: 'Master',
            senderRole: 'Master Admin',
            text: 'Fresh production kick-off',
            createdAt: postCleanupTime,
            priority: 'standard',
            mentions: [],
            referenceTags: [],
            reactions: {},
            seenBy: ['MASTER-01'],
          },
        ],
      },
    };
    const afterNewMsg = mergeTeamChatArchives(cleaned, incomingNewMsgArchive);
    assert.equal(countArchiveChatMessages(afterNewMsg), 1);
    assert.equal(afterNewMsg.messagesByChannel[defaultChId][0].id, 'm-new-after-cleanup');
  });

  it('messages-only cleanup wipes all messages while preserving custom groups and DM channels', () => {
    const cleaned = buildCleanedTeamChatArchive(
      sampleArchiveWithPriorRestore,
      [],
      [],
      6000,
      'messages-only'
    );

    assert.equal(countArchiveChatMessages(cleaned), 0);
    assert.ok(cleaned.channels.some((c) => c.id === 'ch-custom-vfx'));
    assert.ok(cleaned.channels.some((c) => c.id === 'ch-dm-arjun'));
    assert.equal((cleaned.deletedChannelIds || []).includes('ch-custom-vfx'), false);
    assert.equal((cleaned.deletedChannelIds || []).includes('ch-dm-arjun'), false);
    assert.ok((cleaned.deletedMessageIds || []).includes('m-gen-1'));
    assert.ok((cleaned.deletedMessageIds || []).includes('m-vfx-1'));
    assert.ok((cleaned.deletedMessageIds || []).includes('m-dm-1'));
  });

  it('restoreTeamChatArchive cleanly restores wiped custom groups, DMs, and messages after a full cleanup', () => {
    const cleaned = buildCleanedTeamChatArchive(
      sampleArchiveWithPriorRestore,
      [],
      [],
      7000,
      'full-chats'
    );
    assert.equal(countArchiveChatMessages(cleaned), 0);

    const restored = restoreTeamChatArchive(cleaned, sampleArchiveWithPriorRestore, 7500);
    assert.ok((restored.restoredAt || 0) > (cleaned.cleanedAt || 0));
    assert.equal(countArchiveChatMessages(restored), 3);
    assert.ok(restored.channels.some((c) => c.id === 'ch-custom-vfx'));
    assert.ok(restored.channels.some((c) => c.id === 'ch-dm-arjun'));

    // Merging with an older cleaned snapshot MUST NOT re-wipe the newly restored chats
    const afterStaleCleanedPoll = mergeTeamChatArchives(restored, cleaned);
    assert.equal(countArchiveChatMessages(afterStaleCleanedPoll), 3);
    assert.ok(afterStaleCleanedPoll.channels.some((c) => c.id === 'ch-dm-arjun'));
  });

  it('shouldBlockEmptyDriveChatBackup protects Google Drive from 0-message post-cleanup overwrites', () => {
    const cleaned = buildCleanedTeamChatArchive(
      sampleArchiveWithPriorRestore,
      [],
      [],
      8000,
      'full-chats'
    );
    assert.equal(shouldBlockEmptyDriveChatBackup(cleaned), true);
    assert.equal(shouldBlockEmptyDriveChatBackup(null), true);
    assert.equal(shouldBlockEmptyDriveChatBackup(sampleArchiveWithPriorRestore), false);
  });
});


