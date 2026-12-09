import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_MEDIA_AUTO_BACKUP_STATE,
  MEDIA_AUTO_BACKUP_INTERVAL_MS,
  buildBreadcrumbs,
  buildFolderTreeNodes,
  classifyPendingAssetsAvailability,
  collectAllFolderPaths,
  detectExplorerFileType,
  ensureFileNameWithExtension,
  evaluate12HourMediaAutoBackupSchedule,
  filterAndSortMediaAssets,
  filterAssetsByQuickView,
  formatFileSize,
  formatMediaAutoBackupActivitySummary,
  getChildFoldersForPath,
  getFileExtension,
  getParentFolderPath,
  getPendingAssetAvailability,
  isAssetPendingDrivePush,
  isSystemGeneratedMediaDriveFile,
  joinFolderPath,
  mergeDeletedIdLists,
  mergeModuleRecordsWithTombstones,
  normalizeFolderPath,
  parseMediaFoldersFromModuleRecords,
  reconcileDriveMediaSync,
  renameFolderPathPrefix,
  resolveAssetFolderPath,
  resolveDriveConnectionState,
  serializeMediaFolderToModuleRecord,
  type MediaFolderRecord,
} from './mediaExplorerLogic';
import type { ModuleRecord } from './studioLogic';
import {
  parseMediaAssetsFromModuleRecords,
  serializeMediaAssetToModuleRecord,
  type PlanMediaAsset,
} from './planLogic';

test('Folder paths normalize cleanly, build nested breadcrumbs/trees, and propagate folder renames', () => {
  assert.equal(normalizeFolderPath('/Location Scouts//Warehouse\\Night /'), 'Location Scouts/Warehouse/Night');
  assert.equal(joinFolderPath('Location Scouts', 'Warehouse'), 'Location Scouts/Warehouse');
  assert.equal(getParentFolderPath('Location Scouts/Warehouse/Night'), 'Location Scouts/Warehouse');
  assert.equal(getParentFolderPath('Location Scouts'), '');

  const crumbs = buildBreadcrumbs('Location Scouts/Warehouse/Night');
  assert.deepEqual(crumbs, [
    { label: 'Media Library', path: '' },
    { label: 'Location Scouts', path: 'Location Scouts' },
    { label: 'Warehouse', path: 'Location Scouts/Warehouse' },
    { label: 'Night', path: 'Location Scouts/Warehouse/Night' },
  ]);

  assert.equal(
    renameFolderPathPrefix(
      'Location Scouts/Warehouse/Night',
      'Location Scouts/Warehouse',
      'Location Scouts/Dockyard'
    ),
    'Location Scouts/Dockyard/Night'
  );
  assert.equal(
    renameFolderPathPrefix('Audio & Music/Score', 'Location Scouts/Warehouse', 'Location Scouts/Dockyard'),
    'Audio & Music/Score'
  );
});

test('Universal file-type detector recognizes images, video, audio, PDFs, Office docs, spreadsheets, scripts, archives/LUTs, and cloud links', () => {
  assert.equal(detectExplorerFileType('scout_01.jpg', 'image/jpeg'), 'image');
  assert.equal(detectExplorerFileType('camera_test.MOV', 'video/quicktime'), 'video');
  assert.equal(detectExplorerFileType('theme_demo.wav', 'audio/wav'), 'audio');
  assert.equal(detectExplorerFileType('location_permit.pdf', 'application/pdf'), 'pdf');
  assert.equal(detectExplorerFileType('call_notes.docx'), 'document');
  assert.equal(detectExplorerFileType('budget_sheet.xlsx'), 'spreadsheet');
  assert.equal(detectExplorerFileType('episode_01.fountain'), 'script');
  assert.equal(detectExplorerFileType('episode_01.fdx'), 'script');
  assert.equal(detectExplorerFileType('arri_rec709.cube'), 'archive');
  assert.equal(detectExplorerFileType('dailies_pack.zip', 'application/zip'), 'archive');
  assert.equal(detectExplorerFileType('Reference Reel', '', 'https://vimeo.com/123456'), 'video');
  assert.equal(detectExplorerFileType('Shared Folder', '', 'https://drive.google.com/drive/folders/abc'), 'link');

  assert.equal(getFileExtension('Camera_LUT_v2.CUBE'), 'cube');
  assert.equal(formatFileSize(0), '—');
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2.0 KB');
  assert.equal(formatFileSize(3 * 1024 * 1024), '3.0 MB');
});

test('Folder tree, custom folder serialization, filtering, and sorting work cleanly with legacy and Drive-backed assets', () => {
  const customFolder: MediaFolderRecord = {
    id: 'folder-1',
    projectId: 'p1',
    path: 'Location Scouts/Night Bridge',
    driveFolderId: 'drv-folder-99',
    updatedAt: 'Today',
  };
  const folderRecord = serializeMediaFolderToModuleRecord(customFolder, 'Master');

  const assets: PlanMediaAsset[] = [
    {
      id: 'a1',
      projectId: 'p1',
      title: 'Bridge Wide Scout.jpg',
      fileName: 'Bridge Wide Scout.jpg',
      category: 'Location Scouts',
      folderPath: 'Location Scouts/Night Bridge',
      kind: 'image',
      fileType: 'image',
      mimeType: 'image/jpeg',
      fileSizeBytes: 1_500_000,
      url: '',
      driveFileId: 'drv-file-1',
      storageProvider: 'google-drive',
      linkedScenes: ['1', '4'],
      tags: ['night', 'rain'],
      approvalStatus: 'Approved',
      starred: true,
      updatedAt: '2026-12-01',
      updatedAtIso: '2026-12-01T10:00:00.000Z',
    },
    {
      id: 'a2',
      projectId: 'p1',
      title: 'Municipal Permit.pdf',
      fileName: 'Municipal Permit.pdf',
      category: 'Contracts & Releases',
      folderPath: 'Contracts & Releases',
      kind: 'document_link',
      fileType: 'pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 240_000,
      url: '',
      localVaultKey: 'vault-a2',
      storageProvider: 'local-vault',
      linkedScenes: ['4'],
      tags: ['permit'],
      approvalStatus: 'In Review',
      starred: false,
      updatedAt: '2026-12-02',
      updatedAtIso: '2026-12-02T10:00:00.000Z',
    },
  ];

  // Ensure folder records are NOT parsed as assets, and assets round-trip Drive/explorer fields
  const combinedRecords = [
    folderRecord,
    ...assets.map((a) => serializeMediaAssetToModuleRecord(a, 'Master')),
  ];
  const parsedFolders = parseMediaFoldersFromModuleRecords(combinedRecords, 'p1');
  const parsedAssets = parseMediaAssetsFromModuleRecords(combinedRecords, 'p1');
  assert.equal(parsedFolders.length, 1);
  assert.equal(parsedFolders[0].path, 'Location Scouts/Night Bridge');
  assert.equal(parsedAssets.length, 2);
  assert.equal(parsedAssets[0].driveFileId, 'drv-file-1');
  assert.equal(parsedAssets[0].starred, true);
  assert.equal(resolveAssetFolderPath(parsedAssets[0]), 'Location Scouts/Night Bridge');

  const allPaths = collectAllFolderPaths(parsedAssets, parsedFolders);
  const tree = buildFolderTreeNodes(allPaths, parsedAssets);
  const locNode = tree.find((n) => n.path === 'Location Scouts');
  assert.ok(locNode);
  assert.equal(locNode.totalCount, 1);
  assert.equal(locNode.children.length, 1);
  assert.equal(locNode.children[0].path, 'Location Scouts/Night Bridge');

  const subFolders = getChildFoldersForPath('Location Scouts', allPaths, parsedAssets);
  assert.equal(subFolders.length, 1);
  assert.equal(subFolders[0].itemCount, 1);

  // Filter by folder
  const inNightBridge = filterAndSortMediaAssets(parsedAssets, {
    currentFolderPath: 'Location Scouts/Night Bridge',
  });
  assert.equal(inNightBridge.length, 1);
  assert.equal(inNightBridge[0].id, 'a1');

  // Filter by fileType + scene + starred + sort by size desc
  const pdfOnly = filterAndSortMediaAssets(parsedAssets, {
    currentFolderPath: '',
    fileTypeFilter: 'pdf',
    sceneFilter: 'Sc 4',
  });
  assert.equal(pdfOnly.length, 1);
  assert.equal(pdfOnly[0].id, 'a2');

  const starredOnly = filterAndSortMediaAssets(parsedAssets, {
    currentFolderPath: '',
    starredOnly: true,
  });
  assert.equal(starredOnly.length, 1);
  assert.equal(starredOnly[0].id, 'a1');

  const sortedBySizeAsc = filterAndSortMediaAssets(parsedAssets, {
    currentFolderPath: '',
    sortBy: 'size',
    sortDir: 'asc',
  });
  assert.equal(sortedBySizeAsc[0].id, 'a2');
  assert.equal(sortedBySizeAsc[1].id, 'a1');
});

test('Quick View filters (all, starred, recent, pending-drive) and Drive connection state resolution behave accurately', () => {
  const now = Date.parse('2026-12-05T12:00:00.000Z');
  const assets: PlanMediaAsset[] = [
    {
      id: 'd1',
      projectId: 'p1',
      title: 'Drive Photo.jpg',
      category: 'Location Scouts',
      kind: 'image',
      url: '',
      driveFileId: 'drv-1',
      storageProvider: 'google-drive',
      linkedScenes: [],
      tags: [],
      approvalStatus: 'Approved',
      starred: true,
      updatedAt: '2026-12-04',
      updatedAtIso: '2026-12-04T10:00:00.000Z',
    },
    {
      id: 'l1',
      projectId: 'p1',
      title: 'Local Draft.pdf',
      category: 'Contracts & Releases',
      kind: 'document_link',
      url: '',
      localVaultKey: 'vault-l1',
      storageProvider: 'local-vault',
      linkedScenes: [],
      tags: [],
      approvalStatus: 'Draft',
      starred: false,
      updatedAt: '2026-10-01',
      updatedAtIso: '2026-10-01T10:00:00.000Z',
    },
  ];

  assert.equal(filterAssetsByQuickView(assets, 'all', now).length, 2);
  assert.deepEqual(
    filterAssetsByQuickView(assets, 'starred', now).map((a) => a.id),
    ['d1']
  );
  assert.deepEqual(
    filterAssetsByQuickView(assets, 'pending-drive', now).map((a) => a.id),
    ['l1']
  );
  assert.deepEqual(
    filterAssetsByQuickView(assets, 'recent', now).map((a) => a.id),
    ['d1']
  );

  assert.equal(
    resolveDriveConnectionState({
      hasToken: true,
      tokenExpiresAtMs: now + 60_000,
      hadDriveSession: true,
      nowMs: now,
    }),
    'connected'
  );
  assert.equal(
    resolveDriveConnectionState({
      hasToken: true,
      tokenExpiresAtMs: now - 1,
      hadDriveSession: true,
      nowMs: now,
    }),
    'expired'
  );
  assert.equal(
    resolveDriveConnectionState({
      hasToken: false,
      hadDriveSession: true,
      nowMs: now,
    }),
    'expired'
  );
  assert.equal(
    resolveDriveConnectionState({
      hasToken: false,
      hadDriveSession: false,
      nowMs: now,
    }),
    'disconnected'
  );
});

test('Tombstone-aware module record merge prevents deleted Media Library records from resurrecting across sync polls', () => {
  const recA: ModuleRecord = {
    id: 'media-1',
    projectId: 'p1',
    category: 'Media Library',
    title: 'Keep Me.jpg',
    subtitle: 'Location Scouts',
    details: '{}',
    status: 'done',
    updatedAt: 'Today',
  };
  const recB: ModuleRecord = {
    id: 'media-2',
    projectId: 'p1',
    category: 'Media Library',
    title: 'Deleted File.pdf',
    subtitle: 'Contracts',
    details: '{}',
    status: 'done',
    updatedAt: 'Today',
  };
  const recC: ModuleRecord = {
    id: 'media-3',
    projectId: 'p1',
    category: 'Media Library',
    title: 'New Remote File.png',
    subtitle: 'Mood',
    details: '{}',
    status: 'done',
    updatedAt: 'Today',
  };

  const mergedTombstones = mergeDeletedIdLists(['media-2'], ['media-2', ' media-99 ']);
  assert.deepEqual(mergedTombstones, ['media-2', 'media-99']);

  // Even when the server poll still sends recB back, tombstones strip it out permanently
  const merged = mergeModuleRecordsWithTombstones([recA], [recA, recB, recC], mergedTombstones);
  assert.deepEqual(
    merged.map((r) => r.id),
    ['media-1', 'media-3']
  );
});

test('2-way Drive media sync filters system index files, respects deleted tombstones/trash queue, and removes files trashed in Drive', () => {
  assert.equal(isSystemGeneratedMediaDriveFile('Media_Library_Index.txt'), true);
  assert.equal(isSystemGeneratedMediaDriveFile('Project_Summary.txt'), true);
  assert.equal(isSystemGeneratedMediaDriveFile('scout_photo.jpg'), false);

  const existingAssets: PlanMediaAsset[] = [
    {
      id: 'local-1',
      projectId: 'p1',
      title: 'Still In Drive.jpg',
      category: 'Location Scouts',
      kind: 'image',
      url: 'https://drive.google.com/file/d/drv-keep/view',
      driveFileId: 'drv-keep',
      storageProvider: 'google-drive',
      linkedScenes: [],
      tags: [],
      approvalStatus: 'Draft',
      updatedAt: 'Today',
    },
    {
      id: 'local-trashed-in-drive',
      projectId: 'p1',
      title: 'Trashed Directly In Drive.pdf',
      category: 'Contracts & Releases',
      kind: 'document_link',
      url: 'https://drive.google.com/file/d/drv-gone/view',
      driveFileId: 'drv-gone',
      storageProvider: 'google-drive',
      linkedScenes: [],
      tags: [],
      approvalStatus: 'Draft',
      updatedAt: 'Today',
    },
    {
      id: 'local-only-pending',
      projectId: 'p1',
      title: 'Pending Local Upload.png',
      category: 'General Files',
      kind: 'image',
      url: '',
      localVaultKey: 'vault-local-only',
      storageProvider: 'local-vault',
      linkedScenes: [],
      tags: [],
      approvalStatus: 'Draft',
      updatedAt: 'Today',
    },
  ];

  assert.equal(isAssetPendingDrivePush(existingAssets[0]), false);
  assert.equal(isAssetPendingDrivePush(existingAssets[2]), true);
  assert.equal(
    isAssetPendingDrivePush({
      ...existingAssets[2],
      localVaultKey: undefined,
      url: 'data:image/png;base64,AAAA',
    }),
    true
  );

  const reconciled = reconcileDriveMediaSync({
    existingAssets,
    driveFiles: [
      {
        driveFileId: 'drv-index',
        driveFolderId: 'f1',
        folderPath: '',
        name: 'Media_Library_Index.txt',
        mimeType: 'text/plain',
        size: 120,
      },
      {
        driveFileId: 'drv-keep',
        driveFolderId: 'f1',
        folderPath: 'Location Scouts',
        name: 'Still In Drive.jpg',
        mimeType: 'image/jpeg',
        size: 5000,
      },
      {
        driveFileId: 'drv-queued-trash',
        driveFolderId: 'f1',
        folderPath: 'Location Scouts',
        name: 'Deleted Offline.jpg',
        mimeType: 'image/jpeg',
        size: 4000,
      },
      {
        driveFileId: 'drv-new',
        driveFolderId: 'f1',
        folderPath: 'Mood & Stills',
        name: 'Fresh From Drive.png',
        mimeType: 'image/png',
        size: 9000,
      },
    ],
    deletedModuleRecordIds: [],
    pendingDriveTrashIds: ['drv-queued-trash'],
  });

  assert.equal(reconciled.skippedSystemCount, 1);
  assert.deepEqual(
    reconciled.filesToImport.map((f) => f.driveFileId),
    ['drv-new']
  );
  // Only Drive-backed file missing from Drive is removed; local-only pending file is untouched
  assert.deepEqual(reconciled.staleAssetIdsToRemove, ['local-trashed-in-drive']);
});

test('12-hour automatic Media Library backup scheduler evaluates due state, countdown, and pause accurately', () => {
  const now = Date.parse('2026-12-01T12:00:00.000Z');

  // Never backed up yet + pending files -> due immediately
  const initialDue = evaluate12HourMediaAutoBackupSchedule(
    DEFAULT_MEDIA_AUTO_BACKUP_STATE,
    2,
    0,
    now
  );
  assert.equal(initialDue.isDue, true);
  assert.equal(initialDue.formattedCountdown, 'Due now');

  // Backed up 4 hours ago -> NOT due, 8h remaining
  const fourHoursAgo = now - 4 * 60 * 60 * 1000;
  const notYet = evaluate12HourMediaAutoBackupSchedule(
    { ...DEFAULT_MEDIA_AUTO_BACKUP_STATE, lastBackupAtMs: fourHoursAgo },
    3,
    0,
    now
  );
  assert.equal(notYet.isDue, false);
  assert.equal(notYet.formattedCountdown, 'In 8h');

  // Backed up 12h+ ago + pending files -> due!
  const thirteenHoursAgo = now - MEDIA_AUTO_BACKUP_INTERVAL_MS - 60_000;
  const dueNow = evaluate12HourMediaAutoBackupSchedule(
    { ...DEFAULT_MEDIA_AUTO_BACKUP_STATE, lastBackupAtMs: thirteenHoursAgo },
    1,
    0,
    now
  );
  assert.equal(dueNow.isDue, true);

  // Backed up 12h+ ago + 0 pending files & 0 queued trash -> not due (up to date)
  const upToDate = evaluate12HourMediaAutoBackupSchedule(
    { ...DEFAULT_MEDIA_AUTO_BACKUP_STATE, lastBackupAtMs: thirteenHoursAgo },
    0,
    0,
    now
  );
  assert.equal(upToDate.isDue, false);
  assert.equal(upToDate.formattedCountdown, 'Up to date');

  // Paused -> never due
  const paused = evaluate12HourMediaAutoBackupSchedule(
    { ...DEFAULT_MEDIA_AUTO_BACKUP_STATE, enabled: false, lastBackupAtMs: thirteenHoursAgo },
    5,
    1,
    now
  );
  assert.equal(paused.isDue, false);
  assert.equal(paused.formattedCountdown, 'Paused');
});

test('reconcileDriveMediaSync detects files renamed or moved in Google Drive and ensures extensions on Push', () => {
  assert.equal(ensureFileNameWithExtension('62929', 'image/jpeg'), '62929.jpg');
  assert.equal(ensureFileNameWithExtension('clip_01.mp4', 'video/mp4'), 'clip_01.mp4');
  assert.equal(ensureFileNameWithExtension('Notes', 'text/plain; charset=utf-8'), 'Notes.txt');

  const existing: PlanMediaAsset[] = [
    {
      id: 'media-1',
      projectId: 'p1',
      title: 'OldName.png',
      fileName: 'OldName.png',
      category: 'General Files',
      folderPath: 'General Files',
      kind: 'image',
      url: 'https://drive.google.com/file/d/drv-move/view',
      driveFileId: 'drv-move',
      driveFolderId: 'folder-old',
      storageProvider: 'google-drive',
      linkedScenes: [],
      tags: [],
      approvalStatus: 'Draft',
      updatedAt: 'Yesterday',
    },
  ];

  const res = reconcileDriveMediaSync({
    existingAssets: existing,
    driveFiles: [
      {
        driveFileId: 'drv-move',
        driveFolderId: 'folder-new',
        folderPath: 'Location Scouts',
        name: 'RenamedShot.png',
        mimeType: 'image/png',
        size: 12345,
        webViewLink: 'https://drive.google.com/file/d/drv-move/view',
      },
    ],
  });

  assert.equal(res.filesToImport.length, 0);
  assert.equal(res.staleAssetIdsToRemove.length, 0);
  assert.equal(res.assetsToUpdate.length, 1);
  assert.equal(res.assetsToUpdate[0].title, 'RenamedShot.png');
  assert.equal(res.assetsToUpdate[0].fileName, 'RenamedShot.png');
  assert.equal(res.assetsToUpdate[0].folderPath, 'Location Scouts');
  assert.equal(res.assetsToUpdate[0].driveFolderId, 'folder-new');
  assert.equal(res.assetsToUpdate[0].fileSizeBytes, 12345);
});

test('classifyPendingAssetsAvailability splits Ready to Push vs Original Device Only items accurately', () => {
  const readyVault: PlanMediaAsset = {
    id: 'p-ready',
    projectId: 'p1',
    title: 'Staged_Shot.jpg',
    category: 'Location Scouts',
    kind: 'image',
    url: '',
    localVaultKey: 'vault-ok',
    storageProvider: 'local-vault',
    linkedScenes: [],
    tags: [],
    approvalStatus: 'Draft',
    updatedAt: 'Today',
  };
  const readyInline: PlanMediaAsset = {
    id: 'p-inline',
    projectId: 'p1',
    title: 'Inline_Image.png',
    category: 'Mood & Stills',
    kind: 'image',
    url: 'data:image/png;base64,iVBORw0KGgo=',
    storageProvider: 'local-vault',
    linkedScenes: [],
    tags: [],
    approvalStatus: 'Draft',
    updatedAt: 'Today',
  };
  const missingOld: PlanMediaAsset = {
    id: 'p-missing',
    projectId: 'p1',
    title: 'Old_Device_File.pdf',
    category: 'Contracts & Releases',
    kind: 'document_link',
    url: '',
    localVaultKey: 'vault-gone',
    storageProvider: 'local-vault',
    linkedScenes: [],
    tags: [],
    approvalStatus: 'Draft',
    updatedAt: 'Yesterday',
  };

  const map = { 'vault-ok': true, 'vault-gone': false };
  assert.equal(getPendingAssetAvailability(readyVault, map), 'ready');
  assert.equal(getPendingAssetAvailability(readyInline, map), 'ready');
  assert.equal(getPendingAssetAvailability(missingOld, map), 'missing-local');
  assert.equal(getPendingAssetAvailability(missingOld, {}, true), 'checking');

  const classified = classifyPendingAssetsAvailability([readyVault, readyInline, missingOld], map);
  assert.deepEqual(
    classified.readyToPush.map((a) => a.id),
    ['p-ready', 'p-inline']
  );
  assert.deepEqual(
    classified.missingLocalOnly.map((a) => a.id),
    ['p-missing']
  );
});

test('formatMediaAutoBackupActivitySummary produces concise human-readable summaries', () => {
  const now = Date.parse('2026-12-01T14:00:00.000Z');
  assert.equal(
    formatMediaAutoBackupActivitySummary(DEFAULT_MEDIA_AUTO_BACKUP_STATE, now),
    'No Drive push recorded yet'
  );
  assert.equal(
    formatMediaAutoBackupActivitySummary(
      {
        ...DEFAULT_MEDIA_AUTO_BACKUP_STATE,
        lastStatus: 'running',
      },
      now
    ),
    'Pushing pending files to Google Drive...'
  );
  assert.equal(
    formatMediaAutoBackupActivitySummary(
      {
        ...DEFAULT_MEDIA_AUTO_BACKUP_STATE,
        lastStatus: 'success',
        lastBackupAtMs: now - 2 * 60 * 60 * 1000,
        lastUploadedCount: 3,
        lastTrashedCount: 1,
        lastMissingLocalCount: 0,
      },
      now
    ),
    'Last push: 3 uploaded, 1 trashed · 2h ago'
  );
  assert.equal(
    formatMediaAutoBackupActivitySummary(
      {
        ...DEFAULT_MEDIA_AUTO_BACKUP_STATE,
        lastStatus: 'success',
        lastBackupAtMs: now - 5 * 60 * 1000,
        lastUploadedCount: 0,
        lastTrashedCount: 0,
        lastMissingLocalCount: 2,
      },
      now
    ),
    'Last push: 2 skipped (original device only) · 5m ago'
  );
});



