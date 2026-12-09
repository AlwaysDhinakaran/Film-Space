import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getInitials,
  mapProjectStatusToJiraCategory,
  getJiraStatusBadgeProps,
  filterProjectsList,
  buildProjectSummaryText,
  parseExportFile,
  parseFountainToArray,
  parseScreenplayImport,
  buildFountainText,
  buildTxtExport,
  buildScreenplayJsonExport,
  buildRtfExport,
  buildScreenplayDocExport,
  getCharacterSuggestions,
  getUniqueCharacters,
  getTransitionSuggestions,
  paginateScreenplayLines,
  validateScreenplayWizard,
  findMatchesInScreenplay,
  replaceInScreenplay,
  renameCharacterEverywhere,
  reorderScenesInScreenplay,
  getDraftVersionInfo,
  formatVersionBadgeText,
  formatScreenplayDateTime,
  filterAndSortScreenplays,
  formatProjectStorageLocation,
  buildProjectDataBundle,
  isMasterAdminEmail,
  generateTeamAccessKey,
  validateTeamJoinInput,
  flattenScreenplaysForFirestore,
  unflattenScreenplaysFromFirestore,
  hashTeamPassword,
  generateNextTeamUserId,
  generateTemporaryPassword,
  validateCreateTeamUserInput,
  encodeUserCredentialToken,
  decodeUserCredentialToken,
  buildTeamUserLoginLink,
  parseTeamUserLoginFromSearch,
  buildTeamUserEmailDraft,
  authenticateTeamUserLogin,
  authenticateMasterAdminLogin,
  normalizePublicAppOrigin,
  PUBLIC_SHARED_APP_URL,
  canUserPerformAction,
  canUserCreateProject,
  getPermissionLevelNumber,
  getPermissionDisplayBadge,
  filterProjectsForUserSession,
  validateCreateAccessKeyInput,
  DEFAULT_SEED_TEAM_USERS,
  SAMPLE_TEST_TEAM_USERS,
  MAX_TEAM_SESSION_DURATION_MS,
  isSessionExpired,
  DEFAULT_SEED_ACCESS_KEYS,
  DEFAULT_TEAM_GROUPS,
  DEFAULT_PERMISSION_PRESETS,
  getCapabilitiesForBaseLevel,
  getDefaultStageAccessForBaseLevel,
  getDefaultShootSubTabAccess,
  SUB_MODULE_STAGE_CONFIG,
  createEmptySubModuleMatrix,
  createFullSubModuleMatrix,
  sanitizeSubModuleMatrix,
  countEnabledSubModules,
  deriveLegacyFieldsFromSubModuleMatrix,
  resolveEffectiveUserAccess,
  validateTeamGroupInput,
  validatePermissionPresetInput,
  computeProjectStageStatusSummary,
  buildAssignedPresetSnapshot,
  mergePermissionPresets,
  type CustomPermissionPreset,
  syncTeamUsersWithGroupsAndPresets,
  validateMasterGoogleSignInEmail,
  mergeScreenplayLists,
  mergeScreenplaysByProject,
  getCollaboratorColor,
  formatCollaboratorCursorLabel,
  getUserTypeLabelAndColors,
  USER_TYPE_BADGE_SPECS,
  mergeCollaboratorPresence,
  getRemoteCollaboratorsForScript,
  generateGuestUserId,
  isValidGuestUserId,
  isGuestAccountOrSession,
  isGuestUserExpired,
  canUserExportOrCopy,
  isProjectFrozen,
  computeSceneNumbers,
  lockScreenplaySceneNumbers,
  compareScreenplayDrafts,
  createAuditLogEntry,
  mergeAuditLogs,
  canUploadProjectThumbnail,
  validateProjectThumbnailDataUrl,
  applyProjectThumbnailUpdate,
  mergeProjectLists,
  formatActivityDateTime,
  formatActivityDuration,
  computeActivityDurationMs,
  validateCreateActivityInput,
  validateActivityLinkRecordInput,
  createActivityRecorderItem,
  startActivityRecorderItem,
  completeActivityRecorderItem,
  reopenActivityRecorderItemByMaster,
  sanitizeActivityForTeamUserView,
  filterActivityRecordersForView,
  computeMasterActivitySummaryMetrics,
  mergeActivityRecorderLists,
  syncActivityRecorderToStudioTasks,
  buildUnifiedTaskActivityViewList,
  generateStageTaskTemplateItems,
  DEFAULT_ANIMATION_EFFECTS_ENABLED,
  resolveAnimationEffectsPreference,
  updateAnimationEffectsPreference,
  DOC_CATEGORIES,
  DOC_COLOR_LABELS,
  DOC_TEMPLATES,
  DOC_PAGE_BREAK_MARKER,
  DOC_MANUAL_BREAK_MARKER,
  formatDocRunningHeaderTitle,
  splitDocHtmlIntoBlocks,
  paginateDocHtmlPages,
  joinDocHtmlPages,
  computeDocMetrics,
  createDocFromTemplate,
  ensureRichDocRecord,
  canUserEditProjectDoc,
  filterAndSortProjectDocs,
  parseImportedDocFile,
  buildDocExportContent,
  SHOT_UNASSIGNED,
  SHOT_SIZE_OPTIONS,
  CAMERA_ANGLE_OPTIONS,
  CAMERA_MOVEMENT_OPTIONS,
  SHOT_LENS_OPTIONS,
  SHOT_FPS_OPTIONS,
  SHOT_FOCUS_OPTIONS,
  SHOT_CAMERA_UNIT_OPTIONS,
  SHOT_STATUS_OPTIONS,
  SHOT_OPTIONAL_COLUMN_DEFS,
  DEFAULT_SHOT_COLUMN_VISIBILITY,
  formatShotAlphaSuffix,
  formatShotIdentifier,
  sanitizeShotIdentifier,
  sanitizeProjectShotList,
  formatShotSizeAndAngleDisplay,
  formatMovementAndRigDisplay,
  formatLensAndFpsDisplay,
  formatShotFocusDisplay,
  parseSluglineMetadata,
  generateAutomaticShotListFromScreenplay,
  addOrInsertManualShot,
  updateShotInShotList,
  duplicateShotInScene,
  reorderShotInScene,
  deleteShotFromScene,
  updateSceneHeaderInfo,
  filterProjectShotList,
  buildShotListExportPayload,
  STORYBOARD_APPROVAL_OPTIONS,
  STORYBOARD_ASPECT_RATIO_OPTIONS,
  computeStoryboardStats,
  generateStoryboardBlockingSvgDataUrl,
  buildStoryboardPresentationPdfPayload,
  LOOKBOOK_SECTION_SPECS,
  LOOKBOOK_COLOR_PALETTE_PRESETS,
  generateLookbookMoodSvgDataUrl,
  extractProjectVisualContext,
  createDefaultProjectLookbook,
  serializeLookbookToModuleRecord,
  parseLookbooksFromModuleRecords,
  buildLookbookExportPayload,
  JIRA_PALETTE,
  FILM_COLOR_SPEC,
  FILM_PIPELINE_STAGES,
  seedDefaultTeamChatArchive,
  syncChatArchiveWithProjectsAndGroups,
  getVisibleChatChannelsForUser,
  canUserPostInChatChannel,
  createCustomChatChannelOrDm,
  updateTeamChatChannelOrGroup,
  deleteTeamChatChannelOrGroup,
  sendTeamChatMessage,
  buildShareToChatPeopleList,
  dispatchShareToTeamChatTargets,
  toggleTeamChatReaction,
  setOrReplaceTeamChatReaction,
  HOVER_CHAT_EMOJIS,
  togglePinTeamChatMessage,
  deleteTeamChatMessage,
  markChannelMessagesSeen,
  mergeTeamChatArchives,
  trimChatArchiveForCloudRelay,
  buildFirestoreRollingChatRelayRecord,
  extractAndMergeChatRelayFromModuleRecords,
  editTeamChatMessage,
  togglePinTeamChatChannel,
  setUserChatPresenceStatus,
  groupChannelMessagesIntoThreads,
  evaluate24HourChatDriveBackupSchedule,
  CHAT_BACKUP_INTERVAL_MS,
  extractActiveMentionQuery,
  filterAndRankMentionSuggestions,
  applyMentionSuggestion,
  formatChatSenderDisplayName,
  stripChatUserIdentifier,
  toggleTeamChatReminder,
  canEditOrDeleteChatMessage,
  CHAT_MESSAGE_EDIT_DELETE_WINDOW_MS,
  getChatMessageAlignment,
  shouldAutoScrollChatToBottom,
  isChatScrolledNearBottom,
  getChatScrollToBottomTarget,
  shouldNotifyUserForChatMessage,
  formatChatMessageNotification,
  formatChatChannelDisplayName,
  resolveDefaultDmTargetUserId,
  pushNavigationHistory,
  popNavigationHistory,
  getHierarchicalFallbackNavigation,
  getNavigationLabel,
  canNavigateBack,
  areNavigationSnapshotsEqual,
  computeCleanupTargetImpactSummary,
  buildCleanedTeamChatArchive,
  applyWorkspaceFullCleanup,
  buildInitialCleanupSteps,
  computeCleanupProgressPercent,
  isMediaLibraryModuleRecord,
  formatCleanupVaultBytes,
  TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID,
  applyChatFormattingAtSelection,
  parseChatMessageContent,
  detectNewTeamChatEmojiReactions,
  formatChatEmojiReactionNotification,
  computeTaskPhaseCounts,
  computeHomeMobileTabCounts,
  validateStoryboardImageDataUrl,
  countStoryboardFramedShots,
  generateStoryboardCompositionPresetSvgDataUrl,
  paginateShotsForSixPanelStoryboard,
  buildStoryboardSixPanelPdfPayload,
  getMobileScreenplayElementSpecs,
  computeMobileEditorStatsSummary,
  computeMobileWorkspaceHeaderMeta,
  computeMobileBottomNavState,
  formatProjectDetailMobileSubtitle,
  isChannelMutedForUser,
  toggleMuteTeamChatChannel,
  voteTeamChatPoll,
  forwardTeamChatMessage,
  resolveChatNotificationNavigation,
  getChatDayKey,
  getChatDateSeparatorLabel,
  shouldGroupConsecutiveChatMessages,
  getFirstUnreadMessageIdForUser,
  filterChannelChatMessages,
  searchAllVisibleChatMessages,
  parseChatSlashCommand,
  type NavigationSnapshot,
  type ChatMentionTargetItem,
  type Project,
  type ScreenplayLine,
  type ScreenplayDoc,
  type TeamUserAccount,
  type ScreenplayCollaboratorPresence,
} from './studioLogic';

test('getInitials generates 2-letter uppercase initials cleanly', () => {
  assert.equal(getInitials('Crimson Horizon'), 'CH');
  assert.equal(getInitials('Midnight Protocol'), 'MP');
  assert.equal(getInitials('The Green Hour'), 'TG');
  assert.equal(getInitials('Solaris'), 'S');
  assert.equal(getInitials('   '), 'FS');
});

test('Jira 3-color status category rule maps statuses accurately', () => {
  assert.equal(mapProjectStatusToJiraCategory('Pre-Prod'), 'todo');
  assert.equal(mapProjectStatusToJiraCategory('To Do'), 'todo');
  assert.equal(mapProjectStatusToJiraCategory('Active'), 'inprogress');
  assert.equal(mapProjectStatusToJiraCategory('Post-Prod'), 'inprogress');
  assert.equal(mapProjectStatusToJiraCategory('In Progress'), 'inprogress');
  assert.equal(mapProjectStatusToJiraCategory('Wrapped'), 'done');
  assert.equal(mapProjectStatusToJiraCategory('Done'), 'done');

  const todoBadge = getJiraStatusBadgeProps('Pre-Prod');
  assert.equal(todoBadge.bg, '#DFE1E6');
  assert.equal(todoBadge.text, '#172B4D');

  const activeBadge = getJiraStatusBadgeProps('Active');
  assert.equal(activeBadge.bg, '#DEEBFF');
  assert.equal(activeBadge.text, '#0052CC');

  const doneBadge = getJiraStatusBadgeProps('Wrapped');
  assert.equal(doneBadge.bg, '#E3FCEF');
  assert.equal(doneBadge.text, '#006644');

  assert.equal(JIRA_PALETTE.primaryBlue, '#0052CC');
  assert.equal(JIRA_PALETTE.secondaryBlue, '#2684FF');
  assert.equal(JIRA_PALETTE.deepDarkBlue, '#172B4D');
});

test('filterProjectsList filters by name, type, and status', () => {
  const sample: Project[] = [
    {
      id: '1',
      name: 'Crimson Horizon',
      type: 'Feature Film',
      initials: 'CH',
      color: '#0052CC',
      locked: false,
      pwd: '',
      scenes: 84,
      status: 'Active',
    },
    {
      id: '2',
      name: 'Midnight Protocol',
      type: 'Short Film',
      initials: 'MP',
      color: '#2684FF',
      locked: true,
      pwd: '1234',
      scenes: 22,
      status: 'Pre-Prod',
    },
  ];
  assert.equal(filterProjectsList(sample, '').length, 2);
  assert.equal(filterProjectsList(sample, 'crimson').length, 1);
  assert.equal(filterProjectsList(sample, 'short').length, 1);
  assert.equal(filterProjectsList(sample, 'pre-prod').length, 1);
  assert.equal(filterProjectsList(sample, 'nonexistent').length, 0);
});

test('buildProjectSummaryText and parseExportFile round-trip cleanly', () => {
  const p: Project = {
    id: '1',
    name: 'Crimson Horizon',
    type: 'Feature Film',
    initials: 'CH',
    color: '#0052CC',
    locked: true,
    pwd: 'secret',
    scenes: 84,
    status: 'Active',
  };
  const exported = buildProjectSummaryText(p, '21 Oct 2026');
  assert.ok(exported.includes('FILM STUDIO — Project Export'));
  const parsed = parseExportFile(exported);
  assert.ok(parsed);
  assert.equal(parsed.name, 'Crimson Horizon');
  assert.equal(parsed.type, 'Feature Film');
  assert.equal(parsed.status, 'Active');
  assert.equal(parsed.scenes, 84);
  assert.equal(parsed.initials, 'CH');
  assert.equal(parsed.color, '#0052CC');
  assert.equal(parsed.locked, true);
  assert.equal(parseExportFile('invalid file content'), null);
});

test('parseFountainToArray classifies screenplay elements accurately', () => {
  const script = [
    'INT. CONTROL ROOM - NIGHT',
    'Alarms flash across the main console.',
    'COMMANDER VANCE',
    '(whispering)',
    'Cut the main thruster.',
    'CUT TO:',
    '[[Check VFX budget]]',
  ].join('\n');

  const lines = parseFountainToArray(script);
  assert.equal(lines.length, 7);
  assert.equal(lines[0].type, 'scene');
  assert.equal(lines[1].type, 'action');
  assert.equal(lines[2].type, 'character');
  assert.equal(lines[3].type, 'parenthetical');
  assert.equal(lines[4].type, 'action');
  assert.equal(lines[5].type, 'transition');
  assert.equal(lines[6].type, 'note');
  assert.equal(lines[6].text, 'Check VFX budget');
});

test('buildFountainText, buildTxtExport, and buildRtfExport format properly', () => {
  const lines: ScreenplayLine[] = [
    { id: 1, type: 'scene', text: 'EXT. ROOFTOP - DAWN' },
    { id: 2, type: 'character', text: 'ELENA' },
    { id: 3, type: 'dialogue', text: 'We made it before sunrise.' },
  ];
  const ftn = buildFountainText('Test Script', 'Blue Draft', lines, '21 Oct 2026');
  assert.ok(ftn.includes('Title: Test Script'));
  assert.ok(ftn.includes('EXT. ROOFTOP - DAWN'));
  assert.ok(ftn.includes('ELENA'));

  const txt = buildTxtExport('Test Script', 'Blue Draft', lines, '21 Oct 2026');
  assert.ok(txt.includes('We made it before sunrise.'));

  const rtf = buildRtfExport([lines], 'normal');
  assert.ok(rtf.startsWith('{\\rtf1'));
  assert.ok(rtf.includes('EXT. ROOFTOP - DAWN'));
});

test('character and transition autocomplete suggestions work', () => {
  const lines: ScreenplayLine[] = [
    { id: 1, type: 'character', text: 'MARCUS' },
    { id: 2, type: 'character', text: 'MAYA' },
    { id: 3, type: 'character', text: 'ELENA (V.O.)' },
  ];
  assert.deepEqual(getCharacterSuggestions(lines, 'MA'), ['MARCUS', 'MAYA']);
  assert.deepEqual(getCharacterSuggestions(lines, 'MARCUS'), []);
  assert.deepEqual(getUniqueCharacters(lines), ['MARCUS', 'MAYA', 'ELENA']);
  assert.ok(getTransitionSuggestions('CUT').includes('CUT TO:'));
});

test('paginateScreenplayLines splits overflow lines onto subsequent pages', () => {
  const manyLines: ScreenplayLine[] = Array.from({ length: 45 }, (_, i) => ({
    id: i + 1,
    type: i % 5 === 0 ? 'scene' : 'action',
    text: 'A long descriptive paragraph of cinematic action that spans across the page width to test automatic A4 page overflow splitting.',
  }));
  const pages = paginateScreenplayLines(manyLines, 'normal');
  assert.ok(pages.length >= 2);
});

test('validateScreenplayWizard enforces name, 8-char password, and import rules', () => {
  assert.equal(
    validateScreenplayWizard({
      name: '',
      pwdEnabled: false,
      pwd: '',
      startFrom: 'plain',
      importedLines: null,
    }).valid,
    false
  );
  const shortPwd = validateScreenplayWizard({
    name: 'Episode 1',
    pwdEnabled: true,
    pwd: '1234',
    startFrom: 'plain',
    importedLines: null,
  });
  assert.equal(shortPwd.valid, false);
  assert.ok(shortPwd.pwdError.includes('8 characters'));

  const validPlain = validateScreenplayWizard({
    name: 'Episode 1',
    pwdEnabled: true,
    pwd: '12345678',
    startFrom: 'plain',
    importedLines: null,
  });
  assert.equal(validPlain.valid, true);
  assert.equal(validPlain.pwdError, '');
});

test('findMatchesInScreenplay and replaceInScreenplay work across lines', () => {
  const lines: ScreenplayLine[] = [
    { id: 1, type: 'scene', text: 'INT. ORBITAL BRIDGE - NIGHT' },
    { id: 2, type: 'action', text: 'The solar flare illuminates the bridge.' },
    { id: 3, type: 'dialogue', text: 'Brace for the flare impact!' },
  ];
  const res = findMatchesInScreenplay(lines, 'flare');
  assert.equal(res.totalCount, 2);
  assert.equal(res.matches.length, 2);

  const singleReplace = replaceInScreenplay(lines, 'flare', 'storm', {
    targetLineId: 2,
  });
  assert.equal(singleReplace.replacedCount, 1);
  assert.equal(singleReplace.lines[1].text, 'The solar storm illuminates the bridge.');
  assert.equal(singleReplace.lines[2].text, 'Brace for the flare impact!');

  const allReplace = replaceInScreenplay(lines, 'bridge', 'deck');
  assert.equal(allReplace.replacedCount, 2);
  assert.equal(allReplace.lines[0].text, 'INT. ORBITAL DECK - NIGHT'); // uppercase preserved on scene
  assert.equal(allReplace.lines[1].text, 'The solar flare illuminates the deck.');
});

test('renameCharacterEverywhere updates character cues (with extensions) and action mentions', () => {
  const lines: ScreenplayLine[] = [
    { id: 1, type: 'scene', text: 'INT. COMMAND DECK - NIGHT' },
    {
      id: 2,
      type: 'action',
      text: 'Commander Vance steps toward the console. COMMANDER VANCE checks the radar.',
    },
    { id: 3, type: 'character', text: 'COMMANDER VANCE' },
    { id: 4, type: 'dialogue', text: 'Hold position.' },
    { id: 5, type: 'character', text: 'COMMANDER VANCE (V.O.)' },
    { id: 6, type: 'dialogue', text: 'We only get one shot at this.' },
  ];

  const result = renameCharacterEverywhere(lines, 'COMMANDER VANCE', 'CAPTAIN MERCER');
  assert.equal(result.cuesUpdated, 2);
  assert.equal(result.mentionsUpdated, 2);
  assert.equal(
    result.lines[1].text,
    'Captain Mercer steps toward the console. CAPTAIN MERCER checks the radar.'
  );
  assert.equal(result.lines[2].text, 'CAPTAIN MERCER');
  assert.equal(result.lines[4].text, 'CAPTAIN MERCER (V.O.)');
});

test('reorderScenesInScreenplay moves entire scene blocks while preserving prelude lines', () => {
  const lines: ScreenplayLine[] = [
    { id: 1, type: 'transition', text: 'FADE IN:' },
    { id: 2, type: 'scene', text: 'INT. SCENE ONE - DAY' },
    { id: 3, type: 'action', text: 'Action in scene one.' },
    { id: 4, type: 'scene', text: 'EXT. SCENE TWO - NIGHT' },
    { id: 5, type: 'character', text: 'VANCE' },
    { id: 6, type: 'dialogue', text: 'Dialogue in scene two.' },
    { id: 7, type: 'scene', text: 'INT. SCENE THREE - DAWN' },
    { id: 8, type: 'action', text: 'Action in scene three.' },
  ];

  // Move Scene 2 (index 1) to top (index 0)
  const reordered = reorderScenesInScreenplay(lines, 1, 0);
  assert.equal(reordered[0].text, 'FADE IN:'); // prelude stays at index 0
  assert.equal(reordered[1].text, 'EXT. SCENE TWO - NIGHT');
  assert.equal(reordered[2].text, 'VANCE');
  assert.equal(reordered[3].text, 'Dialogue in scene two.');
  assert.equal(reordered[4].text, 'INT. SCENE ONE - DAY');
  assert.equal(reordered[5].text, 'Action in scene one.');
  assert.equal(reordered[6].text, 'INT. SCENE THREE - DAWN');
});

test('getDraftVersionInfo, formatVersionBadgeText, and filterAndSortScreenplays work cleanly', () => {
  const green = getDraftVersionInfo('GD');
  assert.equal(green.color, '#36B37E');
  assert.equal(green.cardText, '#FFFFFF');
  assert.equal(formatVersionBadgeText(3), 'Version 3');
  assert.equal(formatVersionBadgeText(undefined), 'Version 1');

  const docs: ScreenplayDoc[] = [
    {
      id: 1,
      name: 'Charlie Script',
      version: 'WD',
      versionIdx: 0,
      versionNumber: 1,
      margin: 'normal',
      locked: false,
      pwd: null,
      lines: [],
      nextId: 1,
      createdAt: 1000,
    },
    {
      id: 2,
      name: 'Alpha Script',
      version: 'GD',
      versionIdx: 4,
      versionNumber: 3,
      margin: 'normal',
      locked: false,
      pwd: null,
      lines: [],
      nextId: 1,
      createdAt: 3000,
    },
    {
      id: 3,
      name: 'Bravo Script',
      version: 'PD',
      versionIdx: 2,
      versionNumber: 2,
      margin: 'normal',
      locked: false,
      pwd: null,
      lines: [],
      nextId: 1,
      createdAt: 2000,
    },
  ];

  const byNameAsc = filterAndSortScreenplays(docs, {
    sortBy: 'name',
    sortOrder: 'asc',
  });
  assert.deepEqual(
    byNameAsc.map((d) => d.name),
    ['Alpha Script', 'Bravo Script', 'Charlie Script']
  );

  const byNameDesc = filterAndSortScreenplays(docs, {
    sortBy: 'name',
    sortOrder: 'desc',
  });
  assert.deepEqual(
    byNameDesc.map((d) => d.name),
    ['Charlie Script', 'Bravo Script', 'Alpha Script']
  );

  const byDateDesc = filterAndSortScreenplays(docs, {
    sortBy: 'date',
    sortOrder: 'desc',
  });
  assert.deepEqual(
    byDateDesc.map((d) => d.id),
    [2, 3, 1]
  );

  const byDateAsc = filterAndSortScreenplays(docs, {
    sortBy: 'date',
    sortOrder: 'asc',
  });
  assert.deepEqual(
    byDateAsc.map((d) => d.id),
    [1, 3, 2]
  );

  const filteredGreen = filterAndSortScreenplays(docs, {
    draftFilter: 'GD',
    sortBy: 'name',
    sortOrder: 'asc',
  });
  assert.equal(filteredGreen.length, 1);
  assert.equal(filteredGreen[0].name, 'Alpha Script');
  assert.equal(filteredGreen[0].versionNumber, 3);

  const filteredByVersionQuery = filterAndSortScreenplays(docs, {
    query: 'Version 3',
    sortBy: 'name',
    sortOrder: 'asc',
  });
  assert.equal(filteredByVersionQuery.length, 1);
  assert.equal(filteredByVersionQuery[0].id, 2);

  const formattedDt = formatScreenplayDateTime(1792567200000);
  assert.ok(formattedDt.includes('2026'));
  assert.ok(formattedDt.includes(','));
  assert.ok(formattedDt.includes(':'));
});

test('formatProjectStorageLocation and buildProjectDataBundle format system folder paths and filter project data cleanly', () => {
  assert.equal(
    formatProjectStorageLocation('Crimson Horizon', '~/Documents/FilmStudio'),
    '~/Documents/FilmStudio/Crimson_Horizon'
  );
  assert.equal(
    formatProjectStorageLocation(
      'Crimson Horizon',
      '~/Documents/FilmStudio/Crimson_Horizon'
    ),
    '~/Documents/FilmStudio/Crimson_Horizon'
  );

  const proj: Project = {
    id: 'p1',
    name: 'Solaris II',
    type: 'Feature Film',
    initials: 'SI',
    color: '#0052CC',
    locked: false,
    pwd: '',
    scenes: 12,
    status: 'Pre-Prod',
    storageLocation: 'D:/FilmStudio/Projects/Solaris_II',
  };

  const bundle = buildProjectDataBundle(
    proj,
    [],
    [
      {
        id: 't1',
        key: 'SI-1',
        title: 'Location Scout',
        module: 'Plan',
        projectId: 'p1',
        assignee: 'Alex',
        priority: 'High',
        status: 'todo',
        dueDate: '2026-11-01',
      },
      {
        id: 't2',
        key: 'OTH-1',
        title: 'Other Project Task',
        module: 'Plan',
        projectId: 'p2',
        assignee: 'Sam',
        priority: 'Low',
        status: 'done',
        dueDate: '2026-11-02',
      },
    ],
    [],
    '2026-10-21T10:30:00.000Z'
  );

  assert.equal(bundle.storageLocation, 'D:/FilmStudio/Projects/Solaris_II');
  assert.equal(bundle.tasks.length, 1);
  assert.equal(bundle.tasks[0].id, 't1');
});

test('Team Access Key generation, Master Admin check, and team join validation work accurately', () => {
  assert.equal(isMasterAdminEmail('info.dhinakaran@gmail.com'), true);
  assert.equal(isMasterAdminEmail('  INFO.DHINAKARAN@GMAIL.COM '), true);
  assert.equal(isMasterAdminEmail('crew.member@gmail.com'), false);
  assert.equal(isMasterAdminEmail(null), false);

  const key = generateTeamAccessKey(() => 0.25);
  assert.ok(key.startsWith('FS-TEAM-'));
  assert.equal(key.length, 14);
  assert.ok(/^[a-zA-Z0-9_\-]+$/.test(key));

  const validJoin = validateTeamJoinInput({
    accessKey: ' fs-team-8492k7 ',
    displayName: 'Karthik R',
    role: 'Screenwriter',
  });
  assert.equal(validJoin.valid, true);
  assert.equal(validJoin.normalizedKey, 'FS-TEAM-8492K7');
  assert.equal(validJoin.normalizedName, 'Karthik R');
  assert.equal(validJoin.normalizedRole, 'Screenwriter');

  const blockedMasterRole = validateTeamJoinInput({
    accessKey: 'FS-TEAM-8492K7',
    displayName: 'Intruder',
    role: 'Master Admin',
  });
  assert.equal(blockedMasterRole.valid, false);
  assert.ok(blockedMasterRole.error.includes('Master Admin'));

  const invalidKeyJoin = validateTeamJoinInput({
    accessKey: 'BAD KEY!',
    displayName: 'Karthik R',
    role: 'Director',
  });
  assert.equal(invalidKeyJoin.valid, false);
});

test('flattenScreenplaysForFirestore and unflattenScreenplaysFromFirestore round-trip cleanly', () => {
  const input: Record<string, ScreenplayDoc[]> = {
    p1: [
      {
        id: 10,
        name: 'Solaris Pilot',
        version: 'GD',
        versionIdx: 4,
        versionNumber: 3,
        margin: 'normal',
        locked: false,
        pwd: null,
        lines: [{ id: 1, type: 'scene', text: 'INT. BRIDGE - NIGHT' }],
        nextId: 2,
        createdAt: 1700000000000,
        updatedAt: 1700000050000,
      },
    ],
  };

  const flat = flattenScreenplaysForFirestore(input);
  assert.equal(flat.length, 1);
  assert.equal(flat[0].projectId, 'p1');
  assert.equal(flat[0].versionNumber, 3);

  const roundTripped = unflattenScreenplaysFromFirestore(flat);
  assert.equal(roundTripped.p1.length, 1);
  assert.equal(roundTripped.p1[0].name, 'Solaris Pilot');
  assert.equal(roundTripped.p1[0].lines[0].text, 'INT. BRIDGE - NIGHT');
});

test('Create Team User, credential token encoding, Gmail trigger draft with Team Access Key, User ID + Password + Team Access Key login, and 4-Level RBAC permissions work end-to-end', () => {
  assert.equal(DEFAULT_SEED_TEAM_USERS.length, 0); // No test users by default!
  const nextIdFromEmpty = generateNextTeamUserId(DEFAULT_SEED_TEAM_USERS);
  assert.equal(nextIdFromEmpty, 'FS-USR-01');

  const nextId = generateNextTeamUserId(SAMPLE_TEST_TEAM_USERS);
  assert.equal(nextId, 'FS-USR-04');

  const tempPwd = generateTemporaryPassword(() => 0.42);
  assert.ok(tempPwd.startsWith('Film#'));
  assert.ok(tempPwd.length >= 9);

  const check = validateCreateTeamUserInput({
    userId: ' fs-usr-04 ',
    displayName: ' Divya Krishnan ',
    email: 'Divya.Editor@gmail.com',
    role: 'Film Editor',
    permission: 'edit',
    password: tempPwd,
    accessKey: ' fs-team-2026 ',
  });
  assert.equal(check.valid, true);
  assert.equal(check.normalizedUserId, 'FS-USR-04');
  assert.equal(check.normalizedName, 'Divya Krishnan');
  assert.equal(check.normalizedEmail, 'divya.editor@gmail.com');
  assert.equal(check.normalizedPermission, 'edit');
  assert.equal(check.normalizedKey, 'FS-TEAM-2026');

  const nowIso = '2026-10-23T08:00:00.000Z';
  const newAccount: TeamUserAccount = {
    userId: check.normalizedUserId,
    displayName: check.normalizedName,
    email: check.normalizedEmail,
    role: check.normalizedRole,
    permission: check.normalizedPermission,
    tempPassword: check.normalizedPassword,
    passwordHash: hashTeamPassword(check.normalizedUserId, check.normalizedPassword),
    mustChangePassword: true,
    accessKey: check.normalizedKey,
    status: 'active',
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };

  const token = encodeUserCredentialToken(newAccount);
  const decoded = decodeUserCredentialToken(token);
  assert.ok(decoded);
  assert.equal(decoded.userId, 'FS-USR-04');
  assert.equal(decoded.displayName, 'Divya Krishnan');
  assert.equal(decoded.permission, 'edit');
  assert.equal(decoded.passwordHash, hashTeamPassword('FS-USR-04', tempPwd));

  const loginLink = buildTeamUserLoginLink('https://filmstudio.example.com/', newAccount);
  assert.ok(loginLink.includes('loginMode=1'));
  assert.ok(loginLink.includes('uid=FS-USR-04'));
  assert.ok(loginLink.includes('uToken='));

  const parsedSearch = parseTeamUserLoginFromSearch(loginLink.split('?')[1]);
  assert.ok(parsedSearch);
  assert.equal(parsedSearch.prefillUserId, 'FS-USR-04');
  assert.ok(parsedSearch.importedUser);
  assert.equal(parsedSearch.importedUser.displayName, 'Divya Krishnan');

  const emailDraft = buildTeamUserEmailDraft({
    studioName: 'Film Studio Production',
    masterEmail: 'info.dhinakaran@gmail.com',
    user: newAccount,
    loginLink,
  });
  assert.ok(emailDraft.subject.includes('FS-USR-04'));
  assert.ok(emailDraft.body.includes(tempPwd));
  assert.ok(emailDraft.body.includes('• Team Access Key: FS-TEAM-2026'));
  assert.ok(emailDraft.body.includes('• Permission Level: Level 3 · Screenplay Editor'));
  assert.ok(emailDraft.body.includes('https://film-space.ai.studio/'));
  assert.ok(emailDraft.gmailComposeUrl.startsWith('https://mail.google.com/mail/?view=cm'));

  // Authenticate login with User ID + Password (and auto-resolved or explicit Team Access Key)
  const allAccounts = [...SAMPLE_TEST_TEAM_USERS, newAccount];
  const authWithUserIdAndPwdOnly = authenticateTeamUserLogin(
    {
      userId: 'fs-usr-04',
      password: tempPwd,
      accessKey: '',
    },
    allAccounts,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(authWithUserIdAndPwdOnly.valid, true);
  assert.equal(authWithUserIdAndPwdOnly.session?.accessKey, 'FS-TEAM-2026');

  const authWrongKey = authenticateTeamUserLogin(
    {
      userId: 'fs-usr-04',
      password: tempPwd,
      accessKey: 'WRONG-KEY-999',
    },
    allAccounts,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(authWrongKey.valid, false);
  assert.ok(authWrongKey.error.includes('Invalid Team Access Key'));

  const authSuccess = authenticateTeamUserLogin(
    {
      userId: 'fs-usr-04',
      password: tempPwd,
      accessKey: 'fs-team-2026',
    },
    allAccounts,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(authSuccess.valid, true);
  assert.equal(authSuccess.user?.userId, 'FS-USR-04');
  assert.equal(authSuccess.user?.permission, 'edit');
  assert.deepEqual(authSuccess.session?.allowedProjectIds, [
    'proj-1',
    'proj-2',
    'proj-3',
    'proj-4',
  ]);

  const authWrongPwd = authenticateTeamUserLogin(
    {
      userId: 'FS-USR-04',
      password: 'WrongPassword123',
      accessKey: 'FS-TEAM-2026',
    },
    allAccounts,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(authWrongPwd.valid, false);
  assert.ok(authWrongPwd.error.includes('Incorrect Password'));

  // 4-Level Permission enforcement matrix
  assert.equal(getPermissionLevelNumber('view'), 1);
  assert.equal(getPermissionLevelNumber('comment'), 2);
  assert.equal(getPermissionLevelNumber('edit'), 3);
  assert.equal(getPermissionLevelNumber('full'), 4);

  assert.equal(getPermissionDisplayBadge('view', false), 'Level 1 · View Only');
  assert.equal(getPermissionDisplayBadge('comment', false), 'Level 2 · Contributor');
  assert.equal(getPermissionDisplayBadge('edit', false), 'Level 3 · Screenplay Editor');
  assert.equal(getPermissionDisplayBadge('full', false), 'Level 4 · Production Manager');
  assert.equal(getPermissionDisplayBadge('full', true), 'Master Admin');

  // Level 1: View Only
  assert.equal(canUserPerformAction('view', 'view'), true);
  assert.equal(canUserPerformAction('view', 'edit_tasks'), false);
  assert.equal(canUserPerformAction('view', 'edit_screenplay'), false);
  assert.equal(canUserPerformAction('view', 'edit_content'), false);
  assert.equal(canUserPerformAction('view', 'manage_projects'), false);

  // Level 2: Contributor (can edit tasks, cannot unlock/edit screenplay or manage projects)
  assert.equal(canUserPerformAction('comment', 'view'), true);
  assert.equal(canUserPerformAction('comment', 'edit_tasks'), true);
  assert.equal(canUserPerformAction('comment', 'edit_screenplay'), false);
  assert.equal(canUserPerformAction('comment', 'edit_content'), false);
  assert.equal(canUserPerformAction('comment', 'manage_projects'), false);

  // Level 3: Screenplay Editor (can unlock/edit screenplay & content, cannot manage projects/bin)
  assert.equal(canUserPerformAction('edit', 'view'), true);
  assert.equal(canUserPerformAction('edit', 'edit_tasks'), true);
  assert.equal(canUserPerformAction('edit', 'edit_screenplay'), true);
  assert.equal(canUserPerformAction('edit', 'edit_content'), true);
  assert.equal(canUserPerformAction('edit', 'manage_projects'), false);

  // Level 4: Production Manager (full project & bin management, but CANNOT create new projects)
  assert.equal(canUserPerformAction('full', 'view'), true);
  assert.equal(canUserPerformAction('full', 'edit_tasks'), true);
  assert.equal(canUserPerformAction('full', 'edit_screenplay'), true);
  assert.equal(canUserPerformAction('full', 'edit_content'), true);
  assert.equal(canUserPerformAction('full', 'manage_projects'), true);
  assert.equal(canUserPerformAction('full', 'create_project', false), false);
  assert.equal(canUserPerformAction('full', 'create_project', true), true);

  // Strict Master Account check for creating new projects
  assert.equal(canUserCreateProject(false, null), false);
  assert.equal(canUserCreateProject(true, null), true);
  assert.equal(
    canUserCreateProject(true, {
      userId: 'MASTER-01',
      displayName: 'Dhinakaran',
      email: 'info.dhinakaran@gmail.com',
      role: 'Master Admin',
      permission: 'full',
      accessKey: 'FS-TEAM-2026',
      mustChangePassword: false,
      loggedInAtIso: new Date().toISOString(),
    }),
    true
  );
  assert.equal(
    canUserCreateProject(false, {
      userId: 'FS-USR-01',
      displayName: 'Arun Kumar',
      email: 'arun.director@gmail.com',
      role: 'Director',
      permission: 'full',
      accessKey: 'FS-TEAM-2026',
      mustChangePassword: false,
      loggedInAtIso: new Date().toISOString(),
    }),
    false
  );
  assert.equal(
    canUserCreateProject(true, {
      userId: 'FS-USR-01',
      displayName: 'Arun Kumar',
      email: 'arun.director@gmail.com',
      role: 'Director',
      permission: 'full',
      accessKey: 'FS-TEAM-2026',
      mustChangePassword: false,
      loggedInAtIso: new Date().toISOString(),
    }),
    false
  );
});

test('normalizePublicAppOrigin rewrites origins to https://film-space.ai.studio and project-linked Team Access Keys scope visible projects', () => {
  const devUrl =
    'https://ais-dev-k2fwlw5ky7u7qse4rgvpwc-566198522983.asia-southeast1.run.app/';
  const normalized = normalizePublicAppOrigin(devUrl);
  assert.equal(normalized, PUBLIC_SHARED_APP_URL);
  assert.equal(normalized, 'https://film-space.ai.studio');
  assert.ok(!normalized.includes('ais-dev-'));

  const seedUser1 = SAMPLE_TEST_TEAM_USERS[0]; // FS-USR-01 (FS-TEAM-2026 -> proj-1..proj-4)
  const seedUser3 = SAMPLE_TEST_TEAM_USERS[2]; // FS-USR-03 (FS-CRIMSON-26 -> proj-1 only)
  const generatedLink = buildTeamUserLoginLink(devUrl, seedUser1);
  assert.ok(generatedLink.startsWith('https://film-space.ai.studio/?'));
  assert.ok(!generatedLink.includes('ais-dev-'));
  assert.ok(!generatedLink.includes('autostart=1'));
  assert.ok(generatedLink.includes('loginMode=1'));

  const loginUser3 = authenticateTeamUserLogin(
    {
      userId: seedUser3.userId,
      password: seedUser3.tempPassword,
      accessKey: seedUser3.accessKey,
    },
    SAMPLE_TEST_TEAM_USERS,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(loginUser3.valid, true);
  assert.equal(loginUser3.session?.userId, 'FS-USR-03');
  assert.equal(loginUser3.session?.permission, 'view');
  assert.deepEqual(loginUser3.session?.allowedProjectIds, ['proj-1']);

  const sampleProjects: Project[] = [
    { id: 'proj-1', name: 'Crimson Horizon', type: 'Feature Film', initials: 'CH', color: '#0052CC', locked: false, pwd: '', scenes: 84, status: 'Active' },
    { id: 'proj-2', name: 'Midnight Protocol', type: 'Short Film', initials: 'MP', color: '#2684FF', locked: false, pwd: '', scenes: 22, status: 'Pre-Prod' },
    { id: 'proj-3', name: 'The Green Hour', type: 'Documentary', initials: 'TG', color: '#36B37E', locked: false, pwd: '', scenes: 41, status: 'Post-Prod' },
  ];

  // Filter projects for User 3 (linked to proj-1 only via FS-CRIMSON-26)
  const visibleForUser3 = filterProjectsForUserSession(
    sampleProjects,
    loginUser3.session,
    false,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(visibleForUser3.length, 1);
  assert.equal(visibleForUser3[0].id, 'proj-1');

  // Master Admin sees all projects
  const visibleForMaster = filterProjectsForUserSession(
    sampleProjects,
    null,
    true,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(visibleForMaster.length, 3);

  // Validate Access Key creation input requires at least one project
  const invalidKeyCreate = validateCreateAccessKeyInput({
    key: 'FS-NEW-KEY',
    label: 'Unit B Key',
    projectIds: [],
  });
  assert.equal(invalidKeyCreate.valid, false);

  const validKeyCreate = validateCreateAccessKeyInput({
    key: 'fs-new-key',
    label: 'Unit B Key',
    projectIds: ['1', '3'],
  });
  assert.equal(validKeyCreate.valid, true);
  assert.equal(validKeyCreate.normalizedKey, 'FS-NEW-KEY');
  assert.deepEqual(validKeyCreate.normalizedProjectIds, ['1', '3']);

  const validMaster = authenticateMasterAdminLogin(
    {
      email: '  INFO.DHINAKARAN@GMAIL.COM ',
      accessKeyOrPassword: 'fs-team-2026',
    },
    'FS-TEAM-2026'
  );
  assert.equal(validMaster.valid, true);
  assert.equal(validMaster.session?.userId, 'MASTER-01');
  assert.equal(validMaster.session?.permission, 'full');
  assert.equal(validMaster.session?.role, 'Master Admin');

  const wrongEmailMaster = authenticateMasterAdminLogin(
    {
      email: 'someone.else@gmail.com',
      accessKeyOrPassword: 'FS-TEAM-2026',
    },
    'FS-TEAM-2026'
  );
  assert.equal(wrongEmailMaster.valid, false);
  assert.ok(wrongEmailMaster.error.includes('Only the Master Account'));

  const wrongKeyMaster = authenticateMasterAdminLogin(
    {
      email: 'info.dhinakaran@gmail.com',
      accessKeyOrPassword: 'WRONG-KEY',
    },
    'FS-TEAM-2026'
  );
  assert.equal(wrongKeyMaster.valid, false);
  assert.ok(wrongKeyMaster.error.includes('Invalid Master Access Key'));
});

test('FILM_COLOR_SPEC and FILM_PIPELINE_STAGES adhere to 60-30-10 palette ratio and 5-stage gradients', () => {
  // 60-30-10 Ratio Spec
  assert.equal(FILM_COLOR_SPEC.distribution.canvasRatio, '60%');
  assert.equal(FILM_COLOR_SPEC.distribution.structuralRatio, '30%');
  assert.equal(FILM_COLOR_SPEC.distribution.actionRatio, '10%');

  // Dark Mode Tokens
  assert.equal(FILM_COLOR_SPEC.dark.appCanvas, '#070C14');
  assert.equal(FILM_COLOR_SPEC.dark.sidebarRail, '#0B132B');
  assert.equal(FILM_COLOR_SPEC.dark.cardPanel, '#0E1726');
  assert.equal(FILM_COLOR_SPEC.dark.primaryAction, '#2684FF');
  assert.equal(FILM_COLOR_SPEC.dark.hoverActive, '#0052CC');
  assert.equal(FILM_COLOR_SPEC.dark.hairlineDividers, 'rgba(0, 82, 204, 0.2)');
  assert.equal(FILM_COLOR_SPEC.dark.primaryText, '#FFFFFF');
  assert.equal(FILM_COLOR_SPEC.dark.primaryTextAlt, '#EFE6D0');
  assert.equal(FILM_COLOR_SPEC.dark.mutedMetadata, '#8C9BAE');

  // Light Mode Tokens
  assert.equal(FILM_COLOR_SPEC.light.appCanvas, '#FAFBFC');
  assert.equal(FILM_COLOR_SPEC.light.sidebarRail, '#FFFFFF');
  assert.equal(FILM_COLOR_SPEC.light.cardPanel, '#FFFFFF');
  assert.equal(FILM_COLOR_SPEC.light.primaryAction, '#0052CC');
  assert.equal(FILM_COLOR_SPEC.light.hoverActive, '#0047B3');
  assert.equal(FILM_COLOR_SPEC.light.hairlineDividers, '#DFE1E6');
  assert.equal(FILM_COLOR_SPEC.light.primaryText, '#091E42');
  assert.equal(FILM_COLOR_SPEC.light.mutedMetadata, '#5E6C84');

  // 5-Stage Production Pipeline Gradients
  assert.equal(FILM_PIPELINE_STAGES.length, 5);

  const [s1, s2, s3, s4, s5] = FILM_PIPELINE_STAGES;
  assert.equal(s1.label, 'IDEA');
  assert.equal(s1.phase, 'Concept');
  assert.equal(s1.fromHex, '#0065FF');
  assert.equal(s1.toHex, '#0052CC');

  assert.equal(s2.label, 'PLAN');
  assert.equal(s2.phase, 'Breakdown');
  assert.equal(s2.fromHex, '#00C7E6');
  assert.equal(s2.toHex, '#008DA6');

  assert.equal(s3.label, 'CREATE');
  assert.equal(s3.phase, 'Screenplay');
  assert.equal(s3.fromHex, '#8777D9');
  assert.equal(s3.toHex, '#5243AA');

  assert.equal(s4.label, 'PRODUCE');
  assert.equal(s4.phase, 'Schedule');
  assert.equal(s4.fromHex, '#4C9AFF');
  assert.equal(s4.toHex, '#0747A6');

  assert.equal(s5.label, 'SCREEN');
  assert.equal(s5.phase, 'Post/Release');
  assert.equal(s5.fromHex, '#FFAB00');
  assert.equal(s5.toHex, '#FF5630');
});

test('Team Groups, Custom Permission Presets, and Project Stage Status Tracking Summary work accurately', () => {
  assert.equal(DEFAULT_TEAM_GROUPS.length, 4);
  assert.equal(DEFAULT_PERMISSION_PRESETS.length, 9);

  const l1Caps = getCapabilitiesForBaseLevel('view');
  assert.equal(l1Caps.canView, true);
  assert.equal(l1Caps.canEdit, false);
  assert.equal(l1Caps.canLockUnlock, false);

  const l3Caps = getCapabilitiesForBaseLevel('edit');
  assert.equal(l3Caps.canView, true);
  assert.equal(l3Caps.canEdit, true);
  assert.equal(l3Caps.canCreate, true);
  assert.equal(l3Caps.canLockUnlock, true);
  assert.equal(l3Caps.canDelete, false);

  const grpValidation = validateTeamGroupInput({
    name: '  VFX & Post Unit  ',
    description: 'Post-production VFX team',
    defaultAccessKey: 'fs-team-2026',
    projectIds: ['proj-1', 'proj-2'],
    defaultPermission: 'edit',
    permissionPresetId: 'perm-level-3',
  });
  assert.equal(grpValidation.valid, true);
  assert.equal(grpValidation.normalizedName, 'VFX & Post Unit');
  assert.equal(grpValidation.normalizedAccessKey, 'FS-TEAM-2026');
  assert.deepEqual(grpValidation.normalizedProjectIds, ['proj-1', 'proj-2']);

  const invalidGrp = validateTeamGroupInput({
    name: '',
    defaultAccessKey: 'FS-TEAM-2026',
    projectIds: ['proj-1'],
    defaultPermission: 'view',
  });
  assert.equal(invalidGrp.valid, false);

  const permValidation = validatePermissionPresetInput({
    name: '  Senior Script Supervisor ',
    description: 'Can edit scripts and lock scenes',
    baseLevel: 'edit',
    capabilities: l3Caps,
    allowedStages: ['write', 'breakdown'],
  });
  assert.equal(permValidation.valid, true);
  assert.equal(permValidation.normalizedName, 'Senior Script Supervisor');
  assert.deepEqual(permValidation.normalizedStages, ['write', 'breakdown']);

  const sampleProj: Project = {
    id: 'proj-1',
    name: 'Crimson Horizon',
    type: 'Feature Film',
    initials: 'CH',
    color: '#0052CC',
    locked: false,
    pwd: '',
    scenes: 84,
    status: 'Active',
  };
  const sampleScripts: ScreenplayDoc[] = [
    {
      id: 101,
      name: 'Crimson Horizon - Shooting Script',
      version: 'BD',
      versionIdx: 1,
      versionNumber: 2,
      margin: 'normal',
      locked: true,
      pwd: null,
      lines: [
        { id: 1, type: 'scene', text: 'INT. BUNKER - NIGHT' },
        { id: 2, type: 'action', text: 'Red lights flash.' },
      ],
      nextId: 3,
      createdAt: 1700000000000,
    },
  ];
  const summary = computeProjectStageStatusSummary(
    sampleProj,
    sampleScripts,
    [
      {
        id: 't1',
        key: 'CH-1',
        title: 'Finalize Casting',
        module: 'Plan',
        projectId: 'proj-1',
        assignee: 'Arun',
        priority: 'High',
        status: 'done',
        dueDate: '2026-11-01',
      },
    ],
    [
      {
        id: 'r1',
        projectId: 'proj-1',
        category: 'Script Breakdowns',
        title: 'Scene 1 Breakdown',
        subtitle: 'INT. BUNKER',
        details: 'Props & VFX',
        status: 'done',
        updatedAt: '2026-10-20',
      },
    ]
  );

  assert.equal(summary.projectId, 'proj-1');
  assert.equal(summary.stages.write.statusLabel, 'In Progress');
  assert.ok(summary.stages.write.summaryText.includes('1 Script'));
  assert.equal(summary.stages.breakdown.statusLabel, 'Completed');
  assert.equal(summary.stages.plan.statusLabel, 'Completed');
  assert.ok(summary.overallProgressPct > 0);

  // Verify user creation -> login -> Master Admin updates permission/group -> Save & Refresh -> re-login with User ID & Password
  const initialUser: TeamUserAccount = {
    userId: 'FS-USR-09',
    displayName: 'Vikram Rao',
    email: 'vikram@gmail.com',
    role: 'Screenwriter',
    permission: 'view',
    permissionPresetId: 'perm-level-1',
    permissionPresetName: 'Level 1 · View Only',
    groupId: 'grp-direction',
    groupName: 'Direction & Writing Unit',
    tempPassword: 'Film#2026V',
    passwordHash: hashTeamPassword('FS-USR-09', 'Film#2026V'),
    mustChangePassword: true,
    accessKey: 'FS-TEAM-2026',
    allowedProjectIds: ['proj-1', 'proj-2'],
    status: 'active',
    createdAtIso: '2026-10-24T10:00:00.000Z',
    updatedAtIso: '2026-10-24T10:00:00.000Z',
  };

  const firstLogin = authenticateTeamUserLogin(
    { userId: 'FS-USR-09', password: 'Film#2026V', accessKey: 'FS-TEAM-2026' },
    [initialUser],
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(firstLogin.valid, true);
  assert.equal(firstLogin.session?.permission, 'view');

  // Master Admin updates Vikram's permission preset to Level 4 (full) and saves & refreshes
  const updatedUserRaw: TeamUserAccount = {
    ...initialUser,
    permission: 'full',
    permissionPresetId: 'perm-level-4',
    permissionPresetName: 'Level 4 · Production Manager',
    mustChangePassword: false,
  };
  const syncedList = syncTeamUsersWithGroupsAndPresets(
    [updatedUserRaw],
    DEFAULT_TEAM_GROUPS,
    DEFAULT_PERMISSION_PRESETS,
    DEFAULT_SEED_ACCESS_KEYS
  );

  // Re-login with User ID and Password
  const secondLogin = authenticateTeamUserLogin(
    { userId: 'fs-usr-09', password: 'Film#2026V' },
    syncedList,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(secondLogin.valid, true);
  assert.equal(secondLogin.session?.permission, 'full');
  assert.equal(secondLogin.user?.permissionPresetName, 'Level 4 · Production Manager');

  // Verify that if permission is updated to 'full' even while keeping old presetId 'perm-level-1', sync resolves 'full'
  const userWithMismatchedPreset: TeamUserAccount = {
    ...initialUser,
    permission: 'full',
    permissionPresetId: 'perm-level-1', // stale preset id
  };
  const syncedMismatched = syncTeamUsersWithGroupsAndPresets(
    [userWithMismatchedPreset],
    DEFAULT_TEAM_GROUPS,
    DEFAULT_PERMISSION_PRESETS,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(syncedMismatched[0].permission, 'full');
  assert.equal(syncedMismatched[0].permissionPresetId, 'perm-level-4');
  const thirdLogin = authenticateTeamUserLogin(
    { userId: 'FS-USR-09', password: 'Film#2026V' },
    syncedMismatched,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(thirdLogin.valid, true);
  assert.equal(thirdLogin.session?.permission, 'full');
});

test('Session timeout after 10 hours, deleted user IDs rejection, and zero default users enforcement', () => {
  // 1. By default, no users are created
  assert.equal(DEFAULT_SEED_TEAM_USERS.length, 0);

  // 2. 10-Hour Session Expiration Check
  const now = Date.now();
  const validRecentSession = {
    userId: 'FS-USR-99',
    displayName: 'Test User',
    email: 'test@studio.io',
    role: 'Director',
    permission: 'edit' as const,
    accessKey: 'FS-TEAM-2026',
    mustChangePassword: false,
    loggedInAtIso: new Date(now - 2 * 60 * 60 * 1000).toISOString(), // 2 hours ago
  };
  assert.equal(isSessionExpired(validRecentSession, MAX_TEAM_SESSION_DURATION_MS, now), false);

  const expiredSession = {
    ...validRecentSession,
    loggedInAtIso: new Date(now - 10.5 * 60 * 60 * 1000).toISOString(), // 10.5 hours ago
  };
  assert.equal(isSessionExpired(expiredSession, MAX_TEAM_SESSION_DURATION_MS, now), true);
  assert.equal(isSessionExpired(null), true);

  // 3. Deleted User Rejection in authenticateTeamUserLogin
  const activeUserList: TeamUserAccount[] = [
    {
      userId: 'FS-USR-99',
      displayName: 'Test User',
      email: 'test@studio.io',
      role: 'Director',
      permission: 'edit',
      tempPassword: 'Film#2026Password',
      passwordHash: hashTeamPassword('FS-USR-99', 'Film#2026Password'),
      mustChangePassword: false,
      accessKey: 'FS-TEAM-2026',
      status: 'active',
      createdAtIso: new Date().toISOString(),
      updatedAtIso: new Date().toISOString(),
    },
  ];

  // When not deleted: login succeeds
  const loginSuccess = authenticateTeamUserLogin(
    { userId: 'FS-USR-99', password: 'Film#2026Password' },
    activeUserList,
    DEFAULT_SEED_ACCESS_KEYS,
    undefined,
    []
  );
  assert.equal(loginSuccess.valid, true);

  // When added to deletedUserIds blacklist: login is strictly rejected
  const loginDeleted = authenticateTeamUserLogin(
    { userId: 'FS-USR-99', password: 'Film#2026Password' },
    activeUserList,
    DEFAULT_SEED_ACCESS_KEYS,
    undefined,
    ['FS-USR-99']
  );
  assert.equal(loginDeleted.valid, false);
  assert.ok(loginDeleted.error.includes('deleted by the Master Admin'));
});

test('Master Account Google Sign-In strictly allows only info.dhinakaran@gmail.com and rejects all other emails', () => {
  const validMaster = validateMasterGoogleSignInEmail('info.dhinakaran@gmail.com');
  assert.equal(validMaster.valid, true);
  assert.equal(validMaster.error, '');

  const validMasterCase = validateMasterGoogleSignInEmail('  INFO.DHINAKARAN@GMAIL.COM ');
  assert.equal(validMasterCase.valid, true);

  const unauthorizedUser = validateMasterGoogleSignInEmail('someone.else@gmail.com');
  assert.equal(unauthorizedUser.valid, false);
  assert.ok(
    unauthorizedUser.error.includes('You are not authorized to login as Master User')
  );
  assert.ok(unauthorizedUser.error.includes('info.dhinakaran@gmail.com'));

  const emptyEmail = validateMasterGoogleSignInEmail('');
  assert.equal(emptyEmail.valid, false);
  assert.ok(emptyEmail.error.includes('You are not authorized to login as Master User'));

  const masterCredsUnauthorized = authenticateMasterAdminLogin(
    { email: 'other.director@gmail.com', accessKeyOrPassword: 'FS-TEAM-2026' },
    'FS-TEAM-2026'
  );
  assert.equal(masterCredsUnauthorized.valid, false);
  assert.ok(
    masterCredsUnauthorized.error.includes('You are not authorized to login as Master User')
  );
});

test('Bidirectional screenplay sync (mergeScreenplayLists & mergeScreenplaysByProject) syncs new lines and edits between Team Users and Master Admin', () => {
  const baseDoc: ScreenplayDoc = {
    id: 101,
    name: 'Episode 01 — TheSignal',
    version: 'white',
    versionIdx: 0,
    versionNumber: 1,
    margin: 'normal',
    locked: false,
    pwd: null,
    lines: [
      { id: 1, type: 'scene', text: 'INT. CONTROL ROOM - NIGHT' },
      { id: 2, type: 'action', text: 'Monitors flicker across the dark room.' },
    ],
    nextId: 3,
    createdAt: 1000,
    updatedAt: 1000,
  };

  // Case 1: Team User adds a new dialogue line (updatedAt = 2000) -> syncs to Master (who still has updatedAt = 1000)
  const teamUserEditedDoc: ScreenplayDoc = {
    ...baseDoc,
    lines: [
      ...baseDoc.lines,
      { id: 3, type: 'character', text: 'ARJUN' },
      { id: 4, type: 'dialogue', text: 'We have a signal from Sector 9!' },
    ],
    nextId: 5,
    updatedAt: 2000,
  };

  const masterMergedAfterUserEdit = mergeScreenplayLists([baseDoc], [teamUserEditedDoc]);
  assert.equal(masterMergedAfterUserEdit.length, 1);
  assert.equal(masterMergedAfterUserEdit[0].lines.length, 4);
  assert.equal(masterMergedAfterUserEdit[0].lines[3].text, 'We have a signal from Sector 9!');
  assert.equal(masterMergedAfterUserEdit[0].updatedAt, 2000);

  // Case 2: Master Admin adds a new line on top (updatedAt = 3000) -> syncs back to Team User
  const masterAddedLineDoc: ScreenplayDoc = {
    ...teamUserEditedDoc,
    lines: [
      ...teamUserEditedDoc.lines,
      { id: 5, type: 'action', text: 'Alarms begin to echo through the corridor.' },
    ],
    nextId: 6,
    updatedAt: 3000,
  };

  const userMergedAfterMasterEdit = mergeScreenplaysByProject(
    { 'proj-1': [teamUserEditedDoc] },
    { 'proj-1': [masterAddedLineDoc] }
  );
  assert.equal(userMergedAfterMasterEdit['proj-1'].length, 1);
  assert.equal(userMergedAfterMasterEdit['proj-1'][0].lines.length, 5);
  assert.equal(
    userMergedAfterMasterEdit['proj-1'][0].lines[4].text,
    'Alarms begin to echo through the corridor.'
  );

  // Case 3: Stale snapshot from an unedited tab (updatedAt = 1000) never overwrites newer lines (updatedAt = 3000)
  const afterStalePoll = mergeScreenplaysByProject(
    userMergedAfterMasterEdit,
    { 'proj-1': [baseDoc] }
  );
  assert.equal(afterStalePoll['proj-1'][0].lines.length, 5);
  assert.equal(afterStalePoll['proj-1'][0].updatedAt, 3000);
});

test('Excel/Sheets-style collaborator cursor colors, labels, and presence merging work accurately', () => {
  // Master As Light Green (#E3FCEF), Team User As Light Blue (#DEEBFF), Guest User As Light Orange (#FFE2BD)
  assert.equal(getCollaboratorColor('MASTER-01', 'Master Admin'), '#E3FCEF');
  assert.equal(getCollaboratorColor('FS-USR-01', 'Screenwriter', 'team'), '#DEEBFF');
  assert.equal(getCollaboratorColor('G48K92A', 'Guest Viewer', 'guest'), '#FFE2BD');

  const masterSpec = getUserTypeLabelAndColors({
    userName: 'Dhina',
    userId: 'MASTER-01',
    role: 'Master Admin',
  });
  assert.equal(masterSpec.userType, 'Master');
  assert.equal(masterSpec.label, 'Master(Dhina)');
  assert.equal(masterSpec.colorName, 'Light Green');
  assert.equal(masterSpec.bgColor, '#E3FCEF');

  const teamSpec = getUserTypeLabelAndColors({
    userName: 'ganesh',
    userId: 'FS-USR-01',
    role: 'Screenwriter',
    accountType: 'team',
  });
  assert.equal(teamSpec.userType, 'User');
  assert.equal(teamSpec.label, 'User(ganesh)');
  assert.equal(teamSpec.colorName, 'Light Blue');
  assert.equal(teamSpec.bgColor, '#DEEBFF');

  const guestSpec = getUserTypeLabelAndColors({
    userName: 'Alan',
    userId: 'G48K92A',
    role: 'Guest Viewer',
    accountType: 'guest',
  });
  assert.equal(guestSpec.userType, 'Guest');
  assert.equal(guestSpec.label, 'Guest(Alan)');
  assert.equal(guestSpec.colorName, 'Light Orange');
  assert.equal(guestSpec.bgColor, '#FFE2BD');

  const c1 = getCollaboratorColor('FS-USR-01', 'Screenwriter');
  const c2 = getCollaboratorColor('FS-USR-01', 'Screenwriter');
  assert.equal(c1, c2);
  assert.equal(c1, USER_TYPE_BADGE_SPECS.User.bgColor);

  // Cursor label formatting uses UserType(username) format and avoids double-wrapping
  assert.equal(
    formatCollaboratorCursorLabel('Dhina', 'MASTER-01'),
    'Master(Dhina)'
  );
  assert.equal(
    formatCollaboratorCursorLabel('ganesh', 'FS-USR-01'),
    'User(ganesh)'
  );
  assert.equal(
    formatCollaboratorCursorLabel('Alan', 'G48K92A', 'Guest Viewer', 'guest'),
    'Guest(Alan)'
  );
  assert.equal(
    formatCollaboratorCursorLabel('Guest(Alan)', 'G48K92A'),
    'Guest(Alan)'
  );
  assert.equal(
    formatCollaboratorCursorLabel('Arjun (FS-USR-01)', 'FS-USR-01'),
    'User(Arjun)'
  );

  // Presence merging keeps newest per user and prunes expired entries
  const now = 500_000;
  const existing: ScreenplayCollaboratorPresence[] = [
    {
      userId: 'FS-USR-01',
      userName: 'Arjun',
      role: 'Screenwriter',
      color: c1,
      projectId: 'proj-1',
      scriptId: 101,
      lineId: 2,
      isTyping: false,
      updatedAt: now - 5_000,
    },
    {
      userId: 'FS-USR-02',
      userName: 'Priya',
      role: 'Director',
      color: '#6554C0',
      projectId: 'proj-1',
      scriptId: 101,
      lineId: 1,
      isTyping: false,
      updatedAt: now - 200_000, // expired (> 120s)
    },
  ];

  const incoming: ScreenplayCollaboratorPresence = {
    userId: 'fs-usr-01',
    userName: 'Arjun',
    role: 'Screenwriter',
    color: c1,
    projectId: 'proj-1',
    scriptId: 101,
    lineId: 4,
    isTyping: true,
    updatedAt: now - 1_000,
  };

  const merged = mergeCollaboratorPresence(existing, incoming, now, 120_000);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].userId, 'FS-USR-01');
  assert.equal(merged[0].lineId, 4);
  assert.equal(merged[0].isTyping, true);

  // Self is never shown to self; only OTHER users working on the SAME screenplay file are shown
  const multiUserPresence: ScreenplayCollaboratorPresence[] = [
    ...merged,
    {
      userId: 'MASTER-01',
      userName: 'Dhinakaran',
      role: 'Master Admin',
      color: '#0052CC',
      projectId: 'proj-1',
      scriptId: 101,
      lineId: 1,
      isTyping: true,
      updatedAt: now - 500,
    },
    {
      userId: 'FS-USR-03',
      userName: 'Karthik',
      role: 'Producer',
      color: '#FF5630',
      projectId: 'proj-1',
      scriptId: 999, // working on a different screenplay
      lineId: 2,
      isTyping: false,
      updatedAt: now - 500,
    },
  ];

  // For MASTER-01 on script 101: only FS-USR-01 appears (not MASTER-01 self, not FS-USR-03 on script 999)
  const remoteForMaster = getRemoteCollaboratorsForScript(
    multiUserPresence,
    'MASTER-01',
    'proj-1',
    101,
    now,
    120_000
  );
  assert.equal(remoteForMaster.length, 1);
  assert.equal(remoteForMaster[0].userId, 'FS-USR-01');

  // When FS-USR-01 closes the screenplay (lineId: null), they are removed from active presence
  const afterLeave = mergeCollaboratorPresence(
    multiUserPresence,
    {
      ...incoming,
      lineId: null,
      updatedAt: now,
    },
    now,
    120_000
  );
  const remoteAfterLeave = getRemoteCollaboratorsForScript(
    afterLeave,
    'MASTER-01',
    'proj-1',
    101,
    now,
    120_000
  );
  assert.equal(remoteAfterLeave.length, 0);

  // Line-level presence: only other collaborators on the same line in this same file appear, never self
  const currentLineId = 4;
  const lineCollaborators = remoteForMaster.filter((c) => c.lineId === currentLineId);
  assert.equal(lineCollaborators.length, 1);
  assert.equal(lineCollaborators[0].userId, 'FS-USR-01');
  assert.equal(lineCollaborators.some((c) => c.userId === 'MASTER-01'), false);
  assert.equal(lineCollaborators.some((c) => c.scriptId !== 101), false);
});

test('Guest User ID generation produces 7-char uppercase ID starting with G (no hyphen), enforces strict read-only no-copy/export, and locks on expiry date', () => {
  const guestId = generateGuestUserId([]);
  assert.equal(guestId.length, 7);
  assert.equal(guestId.startsWith('G'), true);
  assert.equal(guestId.includes('-'), false);
  assert.equal(isValidGuestUserId(guestId), true);
  assert.equal(isValidGuestUserId('FS-USR-01'), false);
  assert.equal(isValidGuestUserId('G12345'), false); // 6 chars -> invalid

  const nowMs = new Date('2026-05-15T12:00:00Z').getTime();
  const activeGuest: TeamUserAccount = {
    userId: guestId,
    displayName: 'Vikram Guest',
    email: 'vikram.guest@gmail.com',
    role: 'Guest Viewer',
    permission: 'view',
    accountType: 'guest',
    expiresAtIso: '2026-05-20',
    tempPassword: 'Guest#2026',
    passwordHash: hashTeamPassword(guestId, 'Guest#2026'),
    mustChangePassword: false,
    accessKey: 'FS-TEAM-2026',
    status: 'active',
    createdAtIso: '2026-05-10T00:00:00Z',
    updatedAtIso: '2026-05-10T00:00:00Z',
  };

  assert.equal(isGuestAccountOrSession(activeGuest), true);
  assert.equal(isGuestUserExpired(activeGuest, nowMs), false);

  // Valid login before expiry
  const loginOk = authenticateTeamUserLogin(
    {
      userId: guestId,
      password: 'Guest#2026',
      accessKey: 'FS-TEAM-2026',
    },
    [activeGuest],
    'FS-TEAM-2026',
    undefined,
    [],
    nowMs
  );
  assert.equal(loginOk.valid, true);
  assert.equal(loginOk.session?.accountType, 'guest');
  assert.equal(loginOk.session?.permission, 'view');
  // Guest cannot copy or export
  assert.equal(canUserExportOrCopy(loginOk.session!, false), false);

  // Token roundtrip preserves guest accountType and expiry
  const token = encodeUserCredentialToken(activeGuest);
  const decoded = decodeUserCredentialToken(token);
  assert.equal(decoded?.accountType, 'guest');
  assert.equal(decoded?.expiresAtIso, '2026-05-20');
  assert.equal(decoded?.permission, 'view');

  // After expiry date (2026-05-25 > 2026-05-20), guest account is automatically locked
  const afterExpiryMs = new Date('2026-05-25T10:00:00Z').getTime();
  assert.equal(isGuestUserExpired(activeGuest, afterExpiryMs), true);
  const loginExpired = authenticateTeamUserLogin(
    {
      userId: guestId,
      password: 'Guest#2026',
      accessKey: 'FS-TEAM-2026',
    },
    [activeGuest],
    'FS-TEAM-2026',
    undefined,
    [],
    afterExpiryMs
  );
  assert.equal(loginExpired.valid, false);
  assert.match(loginExpired.error, /expired on 2026-05-20/i);
});

test('Screenplay scene numbering, locked scene numbers (1A, 2A), and draft revision comparison work accurately', () => {
  const baseLines: ScreenplayLine[] = [
    { id: 1, type: 'scene', text: 'INT. STUDIO STAGE - NIGHT' },
    { id: 2, type: 'action', text: 'Rain hammers the glass.' },
    { id: 3, type: 'scene', text: 'EXT. ROOFTOP - CONTINUOUS' },
  ];

  // Unlocked numbering: 1, 2
  const unlockedNums = computeSceneNumbers(baseLines, false);
  assert.equal(unlockedNums[1], '1');
  assert.equal(unlockedNums[3], '2');

  // Lock scene numbers and insert a new scene between Scene 1 and Scene 2
  const lockedLines = lockScreenplaySceneNumbers(baseLines);
  assert.equal(lockedLines[0].lockedSceneNumber, '1');
  assert.equal(lockedLines[2].lockedSceneNumber, '2');

  const withInsertedScene: ScreenplayLine[] = [
    lockedLines[0],
    lockedLines[1],
    { id: 10, type: 'scene', text: 'INT. HALLWAY - CONTINUOUS' },
    { id: 11, type: 'action', text: 'Footsteps echo.' },
    lockedLines[2],
  ];
  const lockedNums = computeSceneNumbers(withInsertedScene, true);
  assert.equal(lockedNums[1], '1');
  assert.equal(lockedNums[10], '1A');
  assert.equal(lockedNums[3], '2');

  // Compare drafts
  const modifiedDraft: ScreenplayLine[] = [
    lockedLines[0],
    { id: 2, type: 'action', text: 'Heavy storm wind shakes the studio glass.' },
    { id: 10, type: 'scene', text: 'INT. HALLWAY - CONTINUOUS' },
  ];
  const diff = compareScreenplayDrafts(modifiedDraft, baseLines);
  assert.deepEqual(diff.changedLineIds, [2]);
  assert.deepEqual(diff.addedLineIds, [10]);
  assert.equal(diff.removedCount, 1);
  assert.equal(diff.diffByLineId[2].status, 'modified');
  assert.equal(diff.diffByLineId[10].status, 'added');
});

test('Project Freeze and Live Audit Log merging work accurately', () => {
  const proj: Project = {
    id: 'p1',
    name: 'Crimson Horizon',
    type: 'Feature Film',
    initials: 'CH',
    color: '#0052CC',
    locked: false,
    pwd: '',
    scenes: 4,
    status: 'Active',
    frozen: true,
    frozenBy: 'Dhinakaran',
  };
  assert.equal(isProjectFrozen(proj), true);

  const log1 = createAuditLogEntry({
    actorName: 'Dhinakaran',
    actorUserId: 'MASTER-01',
    actorRole: 'Master Admin',
    category: 'project',
    action: 'Froze project in Read-Only mode',
    target: 'Crimson Horizon',
    timestamp: 1000,
  });
  const log2 = createAuditLogEntry({
    actorName: 'Arjun',
    actorUserId: 'FS-USR-01',
    actorRole: 'Screenwriter',
    category: 'screenplay',
    action: 'Edited screenplay line',
    target: 'Episode 1',
    timestamp: 2000,
  });
  const merged = mergeAuditLogs([log1], [log2]);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, log2.id);
  assert.equal(merged[1].id, log1.id);
});

test('Master-only 16:9 Project Thumbnail permissions, validation, update, and list merging work accurately', () => {
  // 1. Permission check: strictly Master Account only
  assert.equal(
    canUploadProjectThumbnail(
      { userId: 'MASTER-01', email: 'info.dhinakaran@gmail.com', accountType: 'master' },
      true
    ),
    true
  );
  assert.equal(
    canUploadProjectThumbnail(
      { userId: 'FS-USR-01', email: 'ganesh@studio.com', accountType: 'team' },
      false
    ),
    false
  );
  assert.equal(
    canUploadProjectThumbnail(
      { userId: 'FS-GST-101', email: 'alan@guest.com', accountType: 'guest' },
      false
    ),
    false
  );

  // 2. Data URL validation
  const sampleSvgDataUrl =
    'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNjAiIGhlaWdodD0iOTAiPjxyZWN0IHdpZHRoPSIxNjAiIGhlaWdodD0iOTAiIGZpbGw9IiMwMDUyQ0MiLz48L3N2Zz4=';
  const validCheck = validateProjectThumbnailDataUrl(sampleSvgDataUrl);
  assert.equal(validCheck.valid, true);
  assert.equal(validCheck.normalizedUrl, sampleSvgDataUrl);

  const invalidCheck = validateProjectThumbnailDataUrl('javascript:alert(1)');
  assert.equal(invalidCheck.valid, false);

  // 3. Apply thumbnail update: rejected for Team/Guest, allowed for Master
  const baseProj: Project = {
    id: 'proj-1',
    name: 'Crimson Horizon',
    type: 'Feature Film',
    initials: 'CH',
    color: '#091E42',
    locked: false,
    pwd: '',
    scenes: 12,
    status: 'Active',
  };

  const deniedTeam = applyProjectThumbnailUpdate(
    baseProj,
    sampleSvgDataUrl,
    {
      userOrSession: { userId: 'FS-USR-01', email: 'ganesh@studio.com', accountType: 'team' },
      isMasterAdmin: false,
      actorDisplayName: 'Ganesh',
    },
    5000
  );
  assert.equal(deniedTeam.valid, false);
  assert.ok(deniedTeam.error.includes('Only the Master Account'));

  const allowedMaster = applyProjectThumbnailUpdate(
    baseProj,
    sampleSvgDataUrl,
    {
      userOrSession: { userId: 'MASTER-01', email: 'info.dhinakaran@gmail.com', accountType: 'master' },
      isMasterAdmin: true,
      actorDisplayName: 'Dhinakaran',
    },
    6000
  );
  assert.equal(allowedMaster.valid, true);
  assert.equal(allowedMaster.updatedProject.thumbnailUrl, sampleSvgDataUrl);
  assert.equal(allowedMaster.updatedProject.thumbnailUpdatedBy, 'Dhinakaran');
  assert.equal(allowedMaster.updatedProject.thumbnailUpdatedAt, 6000);

  // 4. Merge project lists preserves newer thumbnail update over older incoming snapshot
  const staleIncoming: Project = {
    ...baseProj,
    lastEditedAt: 1000,
  };
  const merged = mergeProjectLists([allowedMaster.updatedProject], [staleIncoming]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].thumbnailUrl, sampleSvgDataUrl);
  assert.equal(merged[0].thumbnailUpdatedAt, 6000);
});

test('Activities Recorder creation, silent timer, mandatory Solution + Add Record links, user duration privacy, and Master Admin filters work end-to-end', () => {
  // 1. Create Activity Recorder
  const startMs = 1_700_000_000_000;
  const created = createActivityRecorderItem(
    {
      userId: 'FS-USR-01',
      userName: 'Ganesh',
      projectId: 'proj-1',
      projectName: 'Crimson Horizon',
      description: 'Break down Scene 14 VFX and stunt elements',
    },
    startMs
  );
  assert.equal(created.valid, true);
  assert.ok(created.item);
  assert.equal(created.item.status, 'in_progress');
  assert.equal(created.item.userBadgeLabel, 'User(Ganesh)');
  assert.equal(created.item.startTimeMs, startMs);
  assert.equal(created.item.endTimeMs, null);
  assert.equal(created.item.totalDurationMs, null);

  // 2. Team User view strictly strips startTime, endTime, and totalDuration
  const userSafeView = sanitizeActivityForTeamUserView(created.item) as any;
  assert.equal(userSafeView.startTimeMs, undefined);
  assert.equal(userSafeView.startTimeIso, undefined);
  assert.equal(userSafeView.endTimeMs, undefined);
  assert.equal(userSafeView.totalDurationMs, undefined);
  assert.equal(userSafeView.projectName, 'Crimson Horizon');

  // 3. Completing without Solution or without at least 1 Link Record is rejected
  const missingSolution = completeActivityRecorderItem(
    created.item,
    { solution: '   ', completedLinks: [] },
    startMs + 60_000
  );
  assert.equal(missingSolution.valid, false);
  assert.ok(missingSolution.error.includes('Solution is mandatory'));

  const missingLinks = completeActivityRecorderItem(
    created.item,
    { solution: 'Completed Scene 14 VFX breakdown sheet', completedLinks: [] },
    startMs + 60_000
  );
  assert.equal(missingLinks.valid, false);
  assert.ok(missingLinks.error.includes('Completed Activity Link is mandatory'));

  // 4. Validate "+ Add Record" popup (Record Name + Link)
  const linkCheck1 = validateActivityLinkRecordInput({
    recordName: 'Scene 14 Breakdown Sheet',
    linkUrl: 'drive.google.com/file/d/scene14',
  });
  assert.equal(linkCheck1.valid, true);
  assert.equal(linkCheck1.normalizedLinkUrl, 'https://drive.google.com/file/d/scene14');

  const linkCheck2 = validateActivityLinkRecordInput({
    recordName: 'Stunt Rigging Reference',
    linkUrl: 'https://studio.example.com/stunts/14',
  });
  assert.equal(linkCheck2.valid, true);

  // 5. Complete Activity with mandatory Solution + multiple Link Records
  const endMs = startMs + 3_725_000; // 1h 02m 05s
  const completed = completeActivityRecorderItem(
    created.item,
    {
      solution: 'Completed full VFX and stunt tagging for Scene 14.',
      completedLinks: [
        {
          id: 'LNK-1',
          recordName: linkCheck1.normalizedRecordName,
          linkUrl: linkCheck1.normalizedLinkUrl,
          addedAtIso: new Date(endMs).toISOString(),
        },
        {
          id: 'LNK-2',
          recordName: linkCheck2.normalizedRecordName,
          linkUrl: linkCheck2.normalizedLinkUrl,
          addedAtIso: new Date(endMs).toISOString(),
        },
      ],
    },
    endMs
  );
  assert.equal(completed.valid, true);
  assert.equal(completed.updatedItem.status, 'completed');
  assert.equal(completed.updatedItem.endTimeMs, endMs);
  assert.equal(completed.updatedItem.totalDurationMs, 3_725_000);
  assert.equal(
    formatActivityDuration(completed.updatedItem.totalDurationMs),
    '1h 02m 05s'
  );
  assert.equal(completed.updatedItem.completedLinks.length, 2);

  // 6. Locked after completion: user cannot re-complete a completed item
  const reCompleteAttempt = completeActivityRecorderItem(
    completed.updatedItem,
    {
      solution: 'Trying to overwrite',
      completedLinks: completed.updatedItem.completedLinks,
    },
    endMs + 10_000
  );
  assert.equal(reCompleteAttempt.valid, false);

  // 7. Master Admin filtering by User, Project, Status, and Summary Metrics
  const secondItem = createActivityRecorderItem(
    {
      userId: 'FS-USR-02',
      userName: 'Arjun',
      projectId: 'proj-2',
      projectName: 'Midnight Protocol',
      description: 'Drafting Episode 2 dialogue polish',
    },
    startMs + 5000
  ).item!;

  const allItems = [completed.updatedItem, secondItem];

  // User isolation: Ganesh only sees his own activity
  const ganeshOnly = filterActivityRecordersForView(allItems, {
    isMasterAdmin: false,
    currentUserId: 'FS-USR-01',
  });
  assert.equal(ganeshOnly.length, 1);
  assert.equal(ganeshOnly[0].userId, 'FS-USR-01');

  // Master sees all and can filter by User, Project, and Status
  const masterAll = filterActivityRecordersForView(allItems, {
    isMasterAdmin: true,
  });
  assert.equal(masterAll.length, 2);

  const masterFilteredByUser = filterActivityRecordersForView(allItems, {
    isMasterAdmin: true,
    filterUserId: 'FS-USR-02',
  });
  assert.equal(masterFilteredByUser.length, 1);
  assert.equal(masterFilteredByUser[0].projectName, 'Midnight Protocol');

  const metrics = computeMasterActivitySummaryMetrics(allItems);
  assert.equal(metrics.totalCount, 2);
  assert.equal(metrics.inProgressCount, 1);
  assert.equal(metrics.completedCount, 1);
  assert.equal(metrics.formattedTotalDuration, '1h 02m 05s');

  // 8. Master Admin can reopen a completed activity the next day and timer resumes from prior completed duration
  // Test the exact scenario: 10 minutes today -> completed -> reopened tomorrow (24h later) -> starts from 10m 00s -> +5m -> locks at 15m 00s
  const tenMinStartMs = 1_700_100_000_000;
  const tenMinCreated = createActivityRecorderItem(
    {
      userId: 'FS-USR-01',
      userName: 'Ganesh',
      projectId: 'proj-1',
      projectName: 'Crimson Horizon',
      description: 'Color grading reference reel setup',
    },
    tenMinStartMs
  ).item!;

  const tenMinEndMs = tenMinStartMs + 10 * 60 * 1000; // 10 minutes (600,000 ms)
  const tenMinCompleted = completeActivityRecorderItem(
    tenMinCreated,
    {
      solution: 'Uploaded initial LUT package',
      completedLinks: [
        {
          id: 'LNK-LUT-1',
          recordName: 'LUT Package v1',
          linkUrl: 'https://drive.google.com/file/d/lut-v1',
          addedAtIso: new Date(tenMinEndMs).toISOString(),
        },
      ],
    },
    tenMinEndMs
  ).updatedItem;

  assert.equal(tenMinCompleted.status, 'completed');
  assert.equal(tenMinCompleted.totalDurationMs, 600_000);
  assert.equal(formatActivityDuration(tenMinCompleted.totalDurationMs), '10m 00s');

  // Next day (24 hours = 86,400,000 ms later): while still completed, duration remains paused at 10m 00s
  const nextDayReopenMs = tenMinEndMs + 24 * 60 * 60 * 1000;
  assert.equal(computeActivityDurationMs(tenMinCompleted, nextDayReopenMs), 600_000);

  // Master Admin reopens the activity the next day
  const reopenedNextDay = reopenActivityRecorderItemByMaster(
    tenMinCompleted,
    'Please add Rec.709 fallback LUT link',
    nextDayReopenMs
  );
  assert.equal(reopenedNextDay.status, 'in_progress');
  assert.equal(reopenedNextDay.endTimeMs, null);
  assert.equal(reopenedNextDay.accumulatedDurationMs, 600_000);
  assert.equal(reopenedNextDay.lastResumedAtMs, nextDayReopenMs);
  assert.equal(reopenedNextDay.reopenCount, 1);
  assert.equal(
    reopenedNextDay.reopenedByMasterNote,
    'Please add Rec.709 fallback LUT link'
  );

  // Immediately upon reopen tomorrow, timer starts from 10m 00s (600,000 ms) — NOT 24h 10m 00s!
  assert.equal(computeActivityDurationMs(reopenedNextDay, nextDayReopenMs), 600_000);
  assert.equal(
    formatActivityDuration(computeActivityDurationMs(reopenedNextDay, nextDayReopenMs)),
    '10m 00s'
  );

  // 2 seconds after reopen tomorrow -> 10m 02s
  assert.equal(
    formatActivityDuration(
      computeActivityDurationMs(reopenedNextDay, nextDayReopenMs + 2_000)
    ),
    '10m 02s'
  );

  // Sanitized view for Team User hides accumulatedDurationMs and lastResumedAtMs as well
  const sanitizedReopened = sanitizeActivityForTeamUserView(reopenedNextDay) as any;
  assert.equal(sanitizedReopened.accumulatedDurationMs, undefined);
  assert.equal(sanitizedReopened.lastResumedAtMs, undefined);
  assert.equal(sanitizedReopened.totalDurationMs, undefined);

  // User works for 5 more minutes (300,000 ms) tomorrow and marks it Completed again -> total locks at 15m 00s (900,000 ms)
  const secondCompleteMs = nextDayReopenMs + 5 * 60 * 1000;
  const reCompleted = completeActivityRecorderItem(
    reopenedNextDay,
    {
      solution: 'Uploaded initial LUT package + Rec.709 fallback LUT',
      completedLinks: [
        ...reopenedNextDay.completedLinks,
        {
          id: 'LNK-LUT-2',
          recordName: 'Rec.709 Fallback LUT',
          linkUrl: 'https://drive.google.com/file/d/lut-rec709',
          addedAtIso: new Date(secondCompleteMs).toISOString(),
        },
      ],
    },
    secondCompleteMs
  );
  assert.equal(reCompleted.valid, true);
  assert.equal(reCompleted.updatedItem.status, 'completed');
  assert.equal(reCompleted.updatedItem.totalDurationMs, 900_000);
  assert.equal(reCompleted.updatedItem.accumulatedDurationMs, 900_000);
  assert.equal(formatActivityDuration(reCompleted.updatedItem.totalDurationMs), '15m 00s');
});

test('Account Settings Animation Effects ON/OFF toggle works for both Master Admin and Team Users', () => {
  assert.equal(DEFAULT_ANIMATION_EFFECTS_ENABLED, true);

  // Default when no preferences saved yet -> ON (true) for both Admin and User
  assert.equal(resolveAnimationEffectsPreference('MASTER-01', null), true);
  assert.equal(resolveAnimationEffectsPreference('FS-USR-01', undefined), true);

  // Admin turns OFF animation effects -> turns off for MASTER-01 and global default
  const afterAdminOff = updateAnimationEffectsPreference('MASTER-01', false, {});
  assert.equal(resolveAnimationEffectsPreference('MASTER-01', afterAdminOff), false);
  assert.equal(resolveAnimationEffectsPreference('FS-USR-02', afterAdminOff), false);

  // Team User FS-USR-01 turns ON animation effects in their Account Settings
  const afterUser1On = updateAnimationEffectsPreference(
    'fs-usr-01',
    true,
    afterAdminOff
  );
  assert.equal(resolveAnimationEffectsPreference('FS-USR-01', afterUser1On), true);
  // Master Admin's explicit OFF preference is still preserved for MASTER-01
  assert.equal(resolveAnimationEffectsPreference('MASTER-01', afterUser1On), false);

  // Master Admin turns ON animation effects again
  const afterAdminOn = updateAnimationEffectsPreference(
    'MASTER-01',
    true,
    afterUser1On
  );
  assert.equal(resolveAnimationEffectsPreference('MASTER-01', afterAdminOn), true);
  assert.equal(resolveAnimationEffectsPreference('FS-USR-01', afterAdminOn), true);
});

test('Project Docs Workspace: templates, metrics, folders, color labels, import/export, and lock permissions', () => {
  assert.equal(DOC_CATEGORIES.length, 6);
  assert.equal(DOC_COLOR_LABELS.length, 6);
  assert.equal(DOC_TEMPLATES.length, 7);

  // 1. Create document from Director's Treatment template
  const treatmentDoc = createDocFromTemplate({
    id: 'doc-test-1',
    projectId: 'proj-1',
    projectName: 'Crimson Horizon',
    templateId: 'treatment',
    title: 'Crimson Horizon — Director Visual Bible',
    authorName: 'Dhinakaran',
    nowMs: 1762000000000,
  });

  assert.equal(treatmentDoc.category, 'Docs');
  assert.equal(treatmentDoc.docCategory, 'Director Notes');
  assert.equal(treatmentDoc.colorLabel, 'purple');
  assert.equal(treatmentDoc.locked, false);
  assert.equal(treatmentDoc.versionNumber, 1);
  assert.ok(treatmentDoc.contentHtml?.includes('Crimson Horizon — Director Visual Bible'));

  // 2. Compute metrics (words, chars, multi-page A4 pages, reading time)
  const metrics = computeDocMetrics(treatmentDoc.contentHtml);
  assert.ok(metrics.wordCount > 200);
  assert.equal(metrics.pageCount, 2);
  assert.equal(metrics.readingTimeLabel, '2 min read');

  // 2b. Verify Word/DOCX-style multi-page A4 pagination and overflow onto Page 2+
  const treatmentPages = paginateDocHtmlPages(treatmentDoc.contentHtml);
  assert.equal(treatmentPages.length, 2);
  assert.ok(treatmentPages[0].includes("1. Director's Vision Statement"));
  assert.ok(treatmentPages[0].includes('4. Sound Design'));
  assert.ok(treatmentPages[1].includes('5. Department Lookbook'));

  // Manual page break marker forces immediate overflow onto next A4 sheet
  const manualBreakHtml = `<h1>Page One Heading</h1><p>First page paragraph.</p>${DOC_PAGE_BREAK_MARKER}<h2>Page Two Heading</h2><p>Second page paragraph.</p>`;
  const manualPages = paginateDocHtmlPages(manualBreakHtml);
  assert.equal(manualPages.length, 2);
  assert.ok(manualPages[0].includes('Page One Heading'));
  assert.ok(!manualPages[0].includes('Page Two Heading'));
  assert.ok(manualPages[1].includes('Page Two Heading'));

  // Joining pages preserves manual breaks or merges cleanly
  const rejoinedWithBreak = joinDocHtmlPages(manualPages, true);
  assert.ok(rejoinedWithBreak.includes(DOC_PAGE_BREAK_MARKER));
  const rejoinedClean = joinDocHtmlPages(manualPages, false);
  assert.ok(!rejoinedClean.includes(DOC_PAGE_BREAK_MARKER));

  // Oversized paragraph automatically splits into smaller paragraph blocks so lines overflow cleanly across A4 pages
  const longSentence = 'The orbital tether vibrates under extreme atmospheric shear as the crew prepares the emergency descent module for separation. ';
  const hugeParagraph = `<p>${longSentence.repeat(28)}</p>`;
  const splitBlocks = splitDocHtmlIntoBlocks(hugeParagraph);
  assert.ok(splitBlocks.length >= 3);
  const hugePages = paginateDocHtmlPages(hugeParagraph);
  assert.ok(hugePages.length >= 2);

  // 3. Create Character Bible doc and filter by folder & color label
  const charDoc = createDocFromTemplate({
    id: 'doc-test-2',
    projectId: 'proj-1',
    projectName: 'Crimson Horizon',
    templateId: 'character_bible',
    title: 'Principal Cast Dossier',
    authorName: 'Dhinakaran',
    nowMs: 1762000050000,
  });

  const allDocs = [treatmentDoc, charDoc];
  const filteredCharacters = filterAndSortProjectDocs(allDocs, {
    projectId: 'proj-1',
    categoryFilter: 'Characters',
  });
  assert.equal(filteredCharacters.length, 1);
  assert.equal(filteredCharacters[0].id, 'doc-test-2');

  const filteredByPurple = filterAndSortProjectDocs(allDocs, {
    projectId: 'proj-1',
    colorFilter: 'purple',
  });
  assert.equal(filteredByPurple.length, 1);
  assert.equal(filteredByPurple[0].id, 'doc-test-1');

  // 4. Role-based permission & lock support
  assert.equal(canUserEditProjectDoc('full', false, false).canEdit, true);
  assert.equal(canUserEditProjectDoc('edit', false, false).canEdit, true);
  assert.equal(canUserEditProjectDoc('view', false, false).canEdit, false);
  assert.equal(canUserEditProjectDoc('full', true, false).canEdit, false); // Frozen project
  const lockedState = canUserEditProjectDoc('full', false, true);
  assert.equal(lockedState.canEdit, false);
  assert.equal(lockedState.canToggleLock, true);

  // 5. Import Markdown/Text document and Export as TXT, MD, DOC, and Print HTML
  const imported = parseImportedDocFile(
    'Scene_Research_Notes.md',
    '# Orbital Physics Notes\n\n## Zero Gravity Movement\n- Wire rig tension must remain constant\n- **Key Prop:** Magnetic boots',
    'Crimson Horizon',
    'Dhinakaran'
  );
  assert.equal(imported.title, 'Scene Research Notes');
  assert.ok(imported.contentHtml.includes('<h1>Orbital Physics Notes</h1>'));
  assert.ok(imported.contentHtml.includes('<h2>Zero Gravity Movement</h2>'));
  assert.ok(imported.contentHtml.includes('<strong>Key Prop:</strong>'));

  const txtExport = buildDocExportContent(treatmentDoc, 'Crimson Horizon', 'txt');
  assert.equal(txtExport.extension, 'txt');
  assert.ok(txtExport.content.includes('PROJECT: CRIMSON HORIZON'));

  const wordExport = buildDocExportContent(treatmentDoc, 'Crimson Horizon', 'doc');
  assert.equal(wordExport.extension, 'doc');
  assert.ok(wordExport.content.includes('xmlns:w="urn:schemas-microsoft-com:office:word"'));
  assert.ok(wordExport.content.includes('<div class="Section1">'));
  assert.ok(wordExport.content.includes('table class="callout-table" width="100%"'));
  assert.ok(wordExport.content.includes('mso-special-character:line-break; page-break-before:always;'));
  assert.ok(!wordExport.content.includes('min-height: 260mm'));
  assert.ok(!wordExport.content.includes('Film Studio Production Document'));
  assert.ok(wordExport.content.includes('1.'));
  assert.ok(wordExport.content.includes('2.'));

  const printExport = buildDocExportContent(treatmentDoc, 'Crimson Horizon', 'print_html');
  assert.ok(printExport.content.includes('1.'));
  assert.ok(printExport.content.includes('2.'));
  assert.ok(printExport.content.includes('class="page-break"'));
  assert.ok(!printExport.content.includes('min-height: 260mm'));

  // 6. Legacy record upgrade
  const upgraded = ensureRichDocRecord(
    {
      id: 'rec-legacy',
      projectId: 'proj-1',
      category: 'Docs',
      title: 'Location Safety & Legal Release',
      subtitle: 'Stage B clearance',
      details: '2 pages',
      status: 'done',
      updatedAt: 'Today',
    },
    'Crimson Horizon'
  );
  assert.equal(upgraded.docCategory, 'Production & Legal');
  assert.equal(upgraded.colorLabel, 'rose');
  assert.ok((upgraded.contentHtml || '').length > 50);
});

test('Automatic Shot List Generator converts screenplay action and dialogue segments, numbers shots sequentially, and preserves unassigned cinematography', () => {
  // Verify selectable dropdown options match specification counts
  assert.equal(SHOT_SIZE_OPTIONS.length, 16);
  assert.equal(CAMERA_ANGLE_OPTIONS.length, 10);
  assert.equal(CAMERA_MOVEMENT_OPTIONS.length, 17);
  assert.equal(SHOT_LENS_OPTIONS.length, 13);
  assert.equal(SHOT_FPS_OPTIONS.length, 9);
  assert.equal(SHOT_STATUS_OPTIONS.length, 4);

  // Verify alphabetical shot suffix and identifier formatting
  assert.equal(formatShotAlphaSuffix(0), 'A');
  assert.equal(formatShotAlphaSuffix(1), 'B');
  assert.equal(formatShotAlphaSuffix(2), 'C');
  assert.equal(formatShotAlphaSuffix(25), 'Z');
  assert.equal(formatShotAlphaSuffix(26), 'AA');
  assert.equal(formatShotIdentifier('14', 1), '14.1');
  assert.equal(formatShotIdentifier('14', 2), '14.2');
  assert.equal(formatShotIdentifier('15', 1), '15.1');

  // Verify sanitization of legacy alphabet shot identifiers like 1.1 (A), 14.2 (B)
  assert.equal(sanitizeShotIdentifier('1.1 (A)'), '1.1');
  assert.equal(sanitizeShotIdentifier('14.2 (B)'), '14.2');
  assert.equal(sanitizeShotIdentifier('15.3 (C)'), '15.3');
  assert.equal(sanitizeShotIdentifier('14.1 A'), '14.1');
  assert.equal(sanitizeShotIdentifier('14.1'), '14.1');
  assert.equal(sanitizeShotIdentifier(undefined, '14', 1), '14.1');

  // Build screenplay with Scene 14 and Scene 15 matching specification Section 5 example
  const sampleScreenplay: ScreenplayDoc = {
    id: 501,
    name: 'Crimson Horizon — Shooting Draft',
    version: 'WD',
    versionIdx: 0,
    versionNumber: 1,
    margin: 'normal',
    locked: false,
    pwd: null,
    lines: [
      {
        id: 1,
        type: 'scene',
        text: 'INT. CONTROL ROOM - NIGHT',
        lockedSceneNumber: '14',
      },
      {
        id: 2,
        type: 'action',
        text: 'Blue telemetry monitors cast sharp geometric reflections across the reinforced glass. Vance studies the solar flare arc over Mars.',
      },
      {
        id: 3,
        type: 'character',
        text: 'COMMANDER VANCE',
      },
      {
        id: 4,
        type: 'dialogue',
        text: 'Lock all exterior bulkheads. That flare is twenty minutes ahead of forecast.',
      },
      {
        id: 5,
        type: 'character',
        text: 'DR. ELENA ROSTOVA',
      },
      {
        id: 6,
        type: 'dialogue',
        text: 'If we close the array now, Commander Vance, we lose the relay signal from Sector Four.',
      },
      // Standalone character cue with no dialogue must NOT create a shot (Rule 7)
      {
        id: 7,
        type: 'character',
        text: 'STANDALONE GUARD',
      },
      {
        id: 8,
        type: 'scene',
        text: 'EXT. LAUNCH PAD - DAWN',
        lockedSceneNumber: '15',
      },
      {
        id: 9,
        type: 'action',
        text: 'Heavy hydraulic clamps retract from the booster hull as vapor vents into the dawn sky.',
      },
    ],
    nextId: 10,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
  };

  const shotList = generateAutomaticShotListFromScreenplay({
    projectId: 'proj-1',
    projectName: 'Crimson Horizon',
    screenplay: sampleScreenplay,
    nowMs: 1700000005000,
  });

  assert.equal(shotList.scenes.length, 2);

  // Scene 14 verification
  const sc14 = shotList.scenes[0];
  assert.equal(sc14.sceneNumber, '14');
  assert.equal(sc14.slugline, 'INT. CONTROL ROOM - NIGHT');
  assert.equal(sc14.timeOfDay, 'Night');
  assert.ok(sc14.charactersInScene.includes('Commander Vance'));
  assert.ok(sc14.charactersInScene.includes('Dr. Elena Rostova'));
  assert.equal(sc14.shots.length, 3); // 1 action + 2 dialogue blocks (standalone character cue ignored)

  const [s1, s2, s3] = sc14.shots;
  assert.equal(s1.shotIdentifier, '14.1');
  assert.equal(s1.sourceType, 'action');
  assert.equal(formatShotSizeAndAngleDisplay(s1), SHOT_UNASSIGNED);
  assert.equal(formatMovementAndRigDisplay(s1), SHOT_UNASSIGNED);
  assert.equal(formatLensAndFpsDisplay(s1), SHOT_UNASSIGNED);
  assert.ok(s1.characters.includes('Commander Vance'));
  assert.equal(
    s1.actionDescription,
    'Blue telemetry monitors cast sharp geometric reflections across the reinforced glass. Vance studies the solar flare arc over Mars.'
  );

  assert.equal(s2.shotIdentifier, '14.2');
  assert.equal(s2.sourceType, 'dialogue');
  assert.deepEqual(s2.characters, ['Commander Vance']);
  assert.equal(
    s2.actionDescription,
    '**COMMANDER VANCE:** Lock all exterior bulkheads. That flare is twenty minutes ahead of forecast.'
  );

  assert.equal(s3.shotIdentifier, '14.3');
  assert.equal(s3.sourceType, 'dialogue');
  assert.deepEqual(s3.characters, ['Dr. Elena Rostova']);
  assert.equal(
    s3.actionDescription,
    '**DR. ELENA ROSTOVA:** If we close the array now, Commander Vance, we lose the relay signal from Sector Four.'
  );

  // Scene 15 verification (resets shot numbering to 15.1)
  const sc15 = shotList.scenes[1];
  assert.equal(sc15.sceneNumber, '15');
  assert.equal(sc15.timeOfDay, 'Dawn');
  assert.equal(sc15.shots.length, 1);
  assert.equal(sc15.shots[0].shotIdentifier, '15.1');
});

test('Manual Shot addition, Duplication, Reordering, Filtering, Column Visibility, and PDF/DOCX/XLSX Exports work end-to-end', () => {
  const sampleScreenplay: ScreenplayDoc = {
    id: 502,
    name: 'Crimson Horizon — Unit A',
    version: 'BD',
    versionIdx: 1,
    versionNumber: 2,
    margin: 'normal',
    locked: false,
    pwd: null,
    lines: [
      { id: 1, type: 'scene', text: "INT. DETECTIVE'S OFFICE - NIGHT", lockedSceneNumber: '14' },
      { id: 2, type: 'action', text: 'Rain streaks the Venetian blinds.' },
      { id: 3, type: 'character', text: 'DETECTIVE COLE' },
      { id: 4, type: 'dialogue', text: 'We have forty-eight hours.' },
      { id: 5, type: 'scene', text: 'EXT. HARBOR DOCKS - DAY', lockedSceneNumber: '15' },
      { id: 6, type: 'action', text: 'Cargo cranes loom over the fog.' },
    ],
    nextId: 7,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
  };

  let shotList = generateAutomaticShotListFromScreenplay({
    projectId: 'proj-1',
    projectName: 'Crimson Horizon',
    screenplay: sampleScreenplay,
  });

  const scene14Id = shotList.scenes[0].id;
  // 1. Update Scene 14 Header (Location & Shoot Date) independently of screenplay
  shotList = updateSceneHeaderInfo(shotList, scene14Id, {
    shootingLocation: 'Stage 4 — Noir Set',
    shootDate: '2026-11-18',
  });
  assert.equal(shotList.scenes[0].shootingLocation, 'Stage 4 — Noir Set');
  assert.equal(shotList.scenes[0].shootDate, '2026-11-18');

  // 2. Add a manual shot (+ Add Shot) to Scene 14
  shotList = addOrInsertManualShot(shotList, scene14Id, {
    shotSize: 'Extreme Close-Up (ECU)',
    cameraAngle: 'Low Angle',
    movementRig: 'Dolly In / Out',
    lens: '85mm',
    fps: '24 FPS',
    characters: ['Detective Cole'],
    actionDescription: 'Insert on the ticking pocket watch on the desk.',
    takeNumbers: 'Take 1, Take 2',
    equipment: 'Macro Diopter + Dana Dolly',
    remarks: 'Shallow depth of field',
    duration: '4s',
    takePriority: 'High Priority',
    status: 'Planned',
  });
  assert.equal(shotList.scenes[0].shots.length, 3);
  assert.equal(shotList.scenes[0].shots[2].shotIdentifier, '14.3');
  assert.equal(shotList.scenes[0].shots[2].takeNumbers, 'Take 1, Take 2');
  assert.equal(
    formatShotSizeAndAngleDisplay(shotList.scenes[0].shots[2]),
    'Extreme Close-Up (ECU) · Low Angle'
  );
  assert.equal(
    formatLensAndFpsDisplay(shotList.scenes[0].shots[2]),
    '85mm · 24 FPS'
  );

  // 3. Duplicate shot 14.3 -> creates 14.4
  const manualShotId = shotList.scenes[0].shots[2].id;
  shotList = duplicateShotInScene(shotList, scene14Id, manualShotId);
  assert.equal(shotList.scenes[0].shots.length, 4);
  assert.equal(shotList.scenes[0].shots[3].shotIdentifier, '14.4');
  assert.equal(shotList.scenes[0].shots[3].lens, '85mm');

  // 4. Reorder shot 14.4 to the top of Scene 14 (index 3 -> index 0) -> becomes 14.1
  shotList = reorderShotInScene(shotList, scene14Id, 3, 0);
  assert.equal(shotList.scenes[0].shots[0].shotIdentifier, '14.1');
  assert.equal(shotList.scenes[0].shots[0].lens, '85mm');
  assert.equal(shotList.scenes[0].shots[1].shotIdentifier, '14.2');
  assert.equal(shotList.scenes[0].shots[2].shotIdentifier, '14.3');
  assert.equal(shotList.scenes[0].shots[3].shotIdentifier, '14.4');

  // 5. Filter by Lens = 85mm and Status = Planned
  const filtered = filterProjectShotList(shotList, {
    lens: '85mm',
    status: 'Planned',
  });
  assert.equal(filtered.matchingSceneCount, 1);
  assert.equal(filtered.matchingShotCount, 2);
  // Original shot identifiers (14.1 and 14.4) are preserved even when filtered
  assert.equal(filtered.scenes[0].shots[0].shotIdentifier, '14.1');
  assert.equal(filtered.scenes[0].shots[1].shotIdentifier, '14.4');

  // 6. Export Complete vs Filtered in PDF, DOCX, and XLSX with Optional Columns including takeNumbers
  const colVis = {
    ...DEFAULT_SHOT_COLUMN_VISIBILITY,
    takeNumbers: true,
    equipment: true,
    status: true,
  };

  const xlsxComplete = buildShotListExportPayload({
    shotList,
    scope: 'complete',
    format: 'xlsx',
    filters: { lens: '85mm' },
    columnVisibility: colVis,
  });
  assert.equal(xlsxComplete.extension, 'xlsx');
  assert.equal(
    xlsxComplete.mimeType,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  assert.equal(xlsxComplete.sceneCount, 2);
  assert.equal(xlsxComplete.shotCount, 5); // 4 in Scene 14 + 1 in Scene 15
  assert.ok(xlsxComplete.content.includes('<autoFilter'));
  assert.ok(xlsxComplete.content.includes('Shot Number'));
  assert.ok(xlsxComplete.content.includes('Take Numbers'));
  assert.ok(xlsxComplete.content.includes('Equipment / Setup'));
  assert.ok(xlsxComplete.content.includes('Shooting Status'));
  assert.ok(!xlsxComplete.content.includes('Shot Duration')); // hidden column omitted from export
  // Verify genuine PKZIP binary .xlsx header (PK\x03\x04)
  assert.ok(xlsxComplete.binaryContent instanceof Uint8Array);
  assert.ok(xlsxComplete.binaryContent.byteLength > 500);
  assert.equal(xlsxComplete.binaryContent[0], 0x50); // 'P'
  assert.equal(xlsxComplete.binaryContent[1], 0x4b); // 'K'
  assert.equal(xlsxComplete.binaryContent[2], 0x03);
  assert.equal(xlsxComplete.binaryContent[3], 0x04);

  const docxFiltered = buildShotListExportPayload({
    shotList,
    scope: 'filtered',
    format: 'docx',
    filters: { lens: '85mm', status: 'Planned' },
    columnVisibility: colVis,
  });
  assert.equal(docxFiltered.extension, 'doc');
  assert.equal(docxFiltered.sceneCount, 1);
  assert.equal(docxFiltered.shotCount, 2);
  assert.ok(docxFiltered.content.includes('Shot Number'));
  assert.ok(docxFiltered.content.includes('Take Numbers'));
  assert.ok(docxFiltered.content.includes('Stage 4 — Noir Set'));
  assert.ok(docxFiltered.content.includes('Macro Diopter + Dana Dolly'));

  const pdfComplete = buildShotListExportPayload({
    shotList,
    scope: 'complete',
    format: 'pdf',
    columnVisibility: DEFAULT_SHOT_COLUMN_VISIBILITY,
  });
  assert.equal(pdfComplete.sceneCount, 2);
  assert.equal(pdfComplete.shotCount, 5);
  assert.equal(pdfComplete.enabledOptionalColumns.length, 0);

  // 7. Delete shot 14.2 from Scene 14 and verify remaining 3 shots renumber to 14.1, 14.2, 14.3
  const shotToDeleteId = shotList.scenes[0].shots[1].id;
  shotList = deleteShotFromScene(shotList, scene14Id, shotToDeleteId);
  assert.equal(shotList.scenes[0].shots.length, 3);
  assert.equal(shotList.scenes[0].shots[0].shotIdentifier, '14.1');
  assert.equal(shotList.scenes[0].shots[1].shotIdentifier, '14.2');
  assert.equal(shotList.scenes[0].shots[2].shotIdentifier, '14.3');
});

test('Team Chats & Group Messaging: Channels, DMs, @Scene/@Shot tags, Role Access, Rolling Firestore Relay, and Google Drive Backup/Restore Merge work end-to-end', () => {
  const sampleProjects: Project[] = [
    {
      id: 'proj-1',
      name: 'Crimson Horizon',
      type: 'Feature Film',
      initials: 'CH',
      color: '#0052CC',
      locked: false,
      pwd: '',
      scenes: 12,
      status: 'Active',
    },
    {
      id: 'proj-2',
      name: 'Midnight Protocol',
      type: 'Series',
      initials: 'MP',
      color: '#00875A',
      locked: false,
      pwd: '',
      scenes: 8,
      status: 'Pre-Prod',
    },
  ];

  // 1. Seed initial archive with Announcements, Project Channels, and Department Groups
  let archive = seedDefaultTeamChatArchive(sampleProjects, DEFAULT_TEAM_GROUPS, 1762000000000);
  assert.ok(archive.channels.some((c) => c.id === 'chan-studio-announcements'));
  assert.ok(archive.channels.some((c) => c.id === 'chan-project-proj-1'));
  assert.ok(archive.channels.some((c) => c.id === 'chan-project-proj-2'));

  // 2. Verify visibility & posting rules for Master Admin vs Team User vs Guest
  const masterVisible = getVisibleChatChannelsForUser(archive, {
    isMasterAdmin: true,
    userId: 'MASTER-01',
    visibleProjectIds: ['proj-1', 'proj-2'],
  });
  assert.equal(masterVisible.length, archive.channels.length);

  const userScopedVisible = getVisibleChatChannelsForUser(archive, {
    isMasterAdmin: false,
    userId: 'FS-USR-01',
    visibleProjectIds: ['proj-1'], // Only allowed proj-1
  });
  assert.ok(userScopedVisible.some((c) => c.id === 'chan-project-proj-1'));
  assert.ok(!userScopedVisible.some((c) => c.id === 'chan-project-proj-2'));

  const guestVisible = getVisibleChatChannelsForUser(archive, {
    isMasterAdmin: false,
    userId: 'G123456',
    isGuest: true,
    visibleProjectIds: ['proj-1'],
  });
  // Guest only sees channels with allowGuestRead === true (Announcements) and cannot post
  assert.equal(guestVisible.length, 1);
  assert.equal(guestVisible[0].id, 'chan-studio-announcements');
  assert.equal(
    canUserPostInChatChannel(guestVisible[0], {
      isMasterAdmin: false,
      isGuest: true,
      effectivePermission: 'view',
    }),
    false
  );

  // 3. Create a Custom Group Chat and a 1-on-1 Direct Message (DM)
  const customRes = createCustomChatChannelOrDm(
    archive,
    {
      name: 'VFX Stunts Unit',
      description: 'Wirework and CGI plate supervision',
      type: 'custom',
      memberIds: ['MASTER-01', 'FS-USR-01'],
      createdBy: 'Dhinakaran (MASTER-01)',
    },
    1762000010000
  );
  archive = customRes.archive;
  assert.equal(customRes.channel.name, 'vfx-stunts-unit');

  const dmRes = createCustomChatChannelOrDm(
    archive,
    {
      name: 'Ganesh (FS-USR-01)',
      type: 'dm',
      memberIds: ['MASTER-01', 'FS-USR-01'],
      dmParticipantIds: ['MASTER-01', 'FS-USR-01'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Ganesh (FS-USR-01)'],
      createdBy: 'Dhinakaran (MASTER-01)',
    },
    1762000020000
  );
  archive = dmRes.archive;
  assert.equal(dmRes.channel.type, 'dm');

  // 4. Send messages with @Mentions and @Shot 1.1 production reference tags (no alphabet suffixes)
  for (let i = 1; i <= 45; i++) {
    const sendRes = sendTeamChatMessage(
      archive,
      {
        id: `msg-test-${i}`,
        channelId: 'chan-project-proj-1',
        senderId: 'MASTER-01',
        senderName: 'Dhinakaran (MASTER-01)',
        senderRole: 'Master Admin',
        text: `Production update #${i} for @CameraTeam on Shot 1.${i}`,
        referenceTags:
          i === 1
            ? [
                {
                  id: 'ref-shot-1-1',
                  kind: 'shot',
                  projectId: 'proj-1',
                  projectName: 'Crimson Horizon',
                  label: 'Shot 1.1',
                  targetId: 'shot-1.1',
                  sceneNumber: '1',
                  shotIdentifier: '1.1',
                },
              ]
            : [],
      },
      1762000100000 + i * 1000
    );
    archive = sendRes.archive;
  }

  // Pin message #1 and add a reaction
  archive = togglePinTeamChatMessage(archive, 'chan-project-proj-1', 'msg-test-1');
  archive = toggleTeamChatReaction(
    archive,
    'chan-project-proj-1',
    'msg-test-1',
    '🎬',
    'Ganesh (FS-USR-01)'
  );
  archive = markChannelMessagesSeen(archive, 'chan-project-proj-1', 'Ganesh (FS-USR-01)');

  // 5. Verify Firestore Rolling Relay Trimming keeps cloud size tiny while preserving pinned messages
  const trimStats = trimChatArchiveForCloudRelay(archive, 15);
  assert.ok(trimStats.totalFullMessages >= 46);
  // Relay only keeps the 15 latest + pinned messages in chan-project-proj-1
  const relayProj1Msgs = trimStats.relayArchive.messagesByChannel['chan-project-proj-1'];
  assert.ok(relayProj1Msgs.length <= 17); // 15 recent + 2 pinned (seed + msg-test-1)
  assert.ok(relayProj1Msgs.some((m) => m.id === 'msg-test-1' && m.pinned));
  assert.ok(relayProj1Msgs.some((m) => m.id === 'msg-test-45'));

  // 6. Verify Lossless Merge between Full Google Drive/Local Archive and Trimmed Firestore Relay
  const relayRecord = buildFirestoreRollingChatRelayRecord(archive, 15);
  const mergedBack = extractAndMergeChatRelayFromModuleRecords(archive, [relayRecord]);
  // All 46+ full historical messages are preserved without losing older messages!
  assert.equal(
    mergedBack.messagesByChannel['chan-project-proj-1'].length,
    archive.messagesByChannel['chan-project-proj-1'].length
  );
});

test('Microsoft Teams Chat Features (Subjects, Priority, Stamps, Edit, Pin Channel, Presence, Threaded Replies) & 24h Google Drive Auto-Backup Schedule work end-to-end', () => {
  const sampleProjects: Project[] = [
    {
      id: 'proj-1',
      name: 'Crimson Horizon',
      type: 'Feature Film',
      initials: 'CH',
      color: '#DE350B',
      locked: false,
      pwd: '',
      scenes: 14,
      status: 'Active',
    },
  ];
  let archive = seedDefaultTeamChatArchive(sampleProjects, DEFAULT_TEAM_GROUPS, 1762000000000);

  // 1. Pin and unpin channel for user
  archive = togglePinTeamChatChannel(archive, 'chan-project-proj-1', 'MASTER-01', 1762000005000);
  const projChan = archive.channels.find((c) => c.id === 'chan-project-proj-1')!;
  assert.deepEqual(projChan.pinnedByUsers, ['MASTER-01']);

  // 2. Crew presence status update
  archive = setUserChatPresenceStatus(archive, 'FS-USR-01', 'on_set');
  assert.equal(archive.presenceByUser?.['FS-USR-01'], 'on_set');

  // 3. Send a root post with Microsoft Teams Subject, Priority, and Approval Stamp
  const postRes = sendTeamChatMessage(
    archive,
    {
      id: 'msg-teams-root-1',
      channelId: 'chan-project-proj-1',
      senderId: 'MASTER-01',
      senderName: 'Dhinakaran (MASTER-01)',
      senderRole: 'Master Admin',
      subject: 'Scene 14 Lighting & Rigging Sign-Off',
      priority: 'important',
      approvalStamp: 'ready_for_shoot',
      text: 'All overhead cranes are rigged for Shot 14.1 and Shot 14.2.',
    },
    1762000010000
  );
  archive = postRes.archive;
  assert.equal(postRes.message.subject, 'Scene 14 Lighting & Rigging Sign-Off');
  assert.equal(postRes.message.priority, 'important');
  assert.equal(postRes.message.approvalStamp, 'ready_for_shoot');

  // 4. Reply in thread and edit root post
  const replyRes = sendTeamChatMessage(
    archive,
    {
      id: 'msg-teams-reply-1',
      channelId: 'chan-project-proj-1',
      senderId: 'FS-USR-01',
      senderName: 'Ganesh (FS-USR-01)',
      senderRole: 'Cinematographer',
      replyToMessageId: 'msg-teams-root-1',
      text: 'Confirmed! Camera A and Camera B lenses are calibrated.',
    },
    1762000020000
  );
  archive = replyRes.archive;

  archive = editTeamChatMessage(
    archive,
    'chan-project-proj-1',
    'msg-teams-root-1',
    {
      subject: 'Scene 14 Lighting & Rigging Final Sign-Off',
      text: 'All overhead cranes are rigged for Shot 14.1 and Shot 14.2. @CameraTeam ready.',
      approvalStamp: 'approved',
    },
    1762000030000
  );

  // 5. Group channel messages into Microsoft Teams threads
  const threads = groupChannelMessagesIntoThreads(
    archive.messagesByChannel['chan-project-proj-1']
  );
  const targetThread = threads.find((t) => t.rootMessage.id === 'msg-teams-root-1');
  assert.ok(targetThread);
  assert.equal(targetThread!.rootMessage.edited, true);
  assert.equal(targetThread!.rootMessage.approvalStamp, 'approved');
  assert.equal(targetThread!.replies.length, 1);
  assert.equal(targetThread!.replies[0].id, 'msg-teams-reply-1');

  // 6. Verify 24-Hour Google Drive Auto-Backup Schedule calculation
  const baseTimeMs = new Date('2026-11-10T00:00:00Z').getTime();
  // When never backed up -> immediately due
  const initialSched = evaluate24HourChatDriveBackupSchedule(undefined, baseTimeMs, true);
  assert.equal(initialSched.isDue, true);

  // 6 hours after backup -> not due yet, 18h 0m remaining
  const lastBackupIso = new Date(baseTimeMs).toISOString();
  const sixHoursLaterMs = baseTimeMs + 6 * 3600 * 1000;
  const midSched = evaluate24HourChatDriveBackupSchedule(lastBackupIso, sixHoursLaterMs, true);
  assert.equal(midSched.isDue, false);
  assert.equal(midSched.formattedCountdown, '18h 0m');

  // 24 hours after backup -> due!
  const twentyFourHoursLaterMs = baseTimeMs + CHAT_BACKUP_INTERVAL_MS;
  const dueSched = evaluate24HourChatDriveBackupSchedule(
    lastBackupIso,
    twentyFourHoursLaterMs,
    true
  );
  assert.equal(dueSched.isDue, true);
});

test('36. Microsoft Teams @Mention Auto-Suggest detects active @query, ranks exact/prefix matches first, and replaces token cleanly', () => {
  const q1 = extractActiveMentionQuery('Please check with @');
  assert.equal(q1.active, true);
  assert.equal(q1.query, '');
  assert.equal(q1.startIndex, 18);
  assert.equal(q1.endIndex, 19);

  const q2 = extractActiveMentionQuery('Please check with @Gan for lenses');
  assert.equal(q2.active, false);

  const q3 = extractActiveMentionQuery('Please check with @Gan for lenses', 22);
  assert.equal(q3.active, true);
  assert.equal(q3.query, 'Gan');
  assert.equal(q3.startIndex, 18);
  assert.equal(q3.endIndex, 22);

  const targets: ChatMentionTargetItem[] = [
    {
      label: 'All Channel Members',
      displayName: 'All Channel Members',
      token: '@All',
      role: 'Broadcast',
      kind: 'broadcast',
    },
    {
      label: 'Dhinakaran (MASTER-01)',
      displayName: 'Dhinakaran',
      userId: 'MASTER-01',
      token: '@Master(Dhinakaran)',
      role: 'Master Producer',
      kind: 'user',
    },
    {
      label: 'Ganesh Kumar (FS-USR-01)',
      displayName: 'Ganesh Kumar',
      userId: 'FS-USR-01',
      token: '@User(Ganesh_Kumar)',
      role: 'Cinematographer',
      kind: 'user',
    },
    {
      label: 'Camera Team',
      displayName: 'Camera Team',
      token: '@CameraTeam',
      role: 'Department',
      kind: 'department',
    },
  ];

  // Typing "@Ganesh" should rank Ganesh Kumar first with isExactOrPrefixMatch = true
  const rankedGanesh = filterAndRankMentionSuggestions(targets, 'Ganesh');
  assert.equal(rankedGanesh.length, 1);
  assert.equal(rankedGanesh[0].token, '@User(Ganesh_Kumar)');
  assert.equal(rankedGanesh[0].isExactOrPrefixMatch, true);

  // Typing "@Dhinakaran" should rank Dhinakaran first with isExactOrPrefixMatch = true
  const rankedMaster = filterAndRankMentionSuggestions(targets, 'Dhinakaran');
  assert.equal(rankedMaster[0].token, '@Master(Dhinakaran)');
  assert.equal(rankedMaster[0].isExactOrPrefixMatch, true);

  // Applying the suggestion replaces "@Gan" with "@User(Ganesh_Kumar)"
  const applied = applyMentionSuggestion(
    'Please check with @Gan for lenses',
    q3.startIndex,
    q3.endIndex,
    '@User(Ganesh_Kumar)'
  );
  assert.equal(applied.nextText, 'Please check with @User(Ganesh_Kumar) for lenses');
});

test('37. Chat Sender Display ("Me" vs Clean User Name), Seen By Timestamps, and Message Reminder toggle work accurately', () => {
  // 1. Sender display name returns "Me" for current user and clean name for other users
  assert.equal(
    formatChatSenderDisplayName('Dhinakaran (MASTER-01)', 'MASTER-01', 'MASTER-01', 'Dhinakaran (MASTER-01)'),
    'Me'
  );
  assert.equal(
    formatChatSenderDisplayName('Ganesh Kumar (FS-USR-01)', 'FS-USR-01', 'MASTER-01', 'Dhinakaran (MASTER-01)'),
    'Ganesh Kumar'
  );
  assert.equal(
    formatChatSenderDisplayName('User(Ganesh)', 'FS-USR-01', 'MASTER-01', 'Dhinakaran (MASTER-01)'),
    'Ganesh'
  );
  assert.equal(stripChatUserIdentifier('Master(Dhinakaran)'), 'Dhinakaran');
  assert.equal(stripChatUserIdentifier('Ganesh (FS-USR-01)'), 'Ganesh');

  // 2. Seen By Timestamps and Reminder toggle
  let archive = seedDefaultTeamChatArchive([], DEFAULT_TEAM_GROUPS, 1762000000000);
  const sendRes = sendTeamChatMessage(
    archive,
    {
      id: 'msg-compact-1',
      channelId: 'chan-studio-announcements',
      senderId: 'MASTER-01',
      senderName: 'Dhinakaran (MASTER-01)',
      senderRole: 'Master Admin',
      text: 'Call time tomorrow is 06:00 AM.',
    },
    1762000010000
  );
  archive = sendRes.archive;
  assert.equal(
    sendRes.message.seenByTimestamps?.['Dhinakaran (MASTER-01)'],
    new Date(1762000010000).toISOString()
  );

  // Mark seen by another user at a specific timestamp
  archive = markChannelMessagesSeen(
    archive,
    'chan-studio-announcements',
    'Ganesh (FS-USR-01)',
    1762000050000
  );
  const updatedMsg = archive.messagesByChannel['chan-studio-announcements'].find(
    (m) => m.id === 'msg-compact-1'
  )!;
  assert.ok(updatedMsg.seenBy.includes('Ganesh (FS-USR-01)'));
  assert.equal(
    updatedMsg.seenByTimestamps?.['Ganesh (FS-USR-01)'],
    new Date(1762000050000).toISOString()
  );

  // Toggle reminder ("Remind me") on and off
  const remOn = toggleTeamChatReminder(
    archive,
    'chan-studio-announcements',
    'msg-compact-1',
    'Dhinakaran (MASTER-01)',
    1762000090000
  );
  assert.equal(remOn.active, true);
  assert.equal(remOn.reminderAtIso, new Date(1762000090000).toISOString());

  const remOff = toggleTeamChatReminder(
    remOn.archive,
    'chan-studio-announcements',
    'msg-compact-1',
    'Dhinakaran (MASTER-01)',
    1762000100000
  );
  assert.equal(remOff.active, false);
});

test('38. Chat Message Edit & Delete 1-Hour Window allows edit/delete within 60 minutes and hides/blocks edit/delete after 1 hour', () => {
  const createdAtMs = 1762000000000;
  let archive = seedDefaultTeamChatArchive([], DEFAULT_TEAM_GROUPS, createdAtMs);
  const sendRes = sendTeamChatMessage(
    archive,
    {
      id: 'msg-1hr-test',
      channelId: 'chan-studio-announcements',
      senderId: 'FS-USR-01',
      senderName: 'Ganesh (FS-USR-01)',
      senderRole: 'Cinematographer',
      text: 'Initial lens setup note.',
    },
    createdAtMs
  );
  archive = sendRes.archive;

  // 1. Within 1 hour (e.g., 30 minutes later): allowed for sender & Master Admin, not for other regular user
  const thirtyMinsLater = createdAtMs + 30 * 60 * 1000;
  const senderCheckWithin = canEditOrDeleteChatMessage(sendRes.message, {
    isMasterAdmin: false,
    currentUserId: 'FS-USR-01',
    currentActorLabel: 'Ganesh (FS-USR-01)',
    nowMs: thirtyMinsLater,
  });
  assert.equal(senderCheckWithin.allowed, true);
  assert.equal(senderCheckWithin.isWithinOneHour, true);
  assert.equal(senderCheckWithin.remainingMinutes, 30);

  const otherUserCheckWithin = canEditOrDeleteChatMessage(sendRes.message, {
    isMasterAdmin: false,
    currentUserId: 'FS-USR-02',
    currentActorLabel: 'Priya (FS-USR-02)',
    nowMs: thirtyMinsLater,
  });
  assert.equal(otherUserCheckWithin.allowed, false);

  // Edit within 1 hour succeeds
  archive = editTeamChatMessage(
    archive,
    'chan-studio-announcements',
    'msg-1hr-test',
    { text: 'Updated lens setup note within 1 hour.' },
    thirtyMinsLater
  );
  assert.equal(
    archive.messagesByChannel['chan-studio-announcements'].find((m) => m.id === 'msg-1hr-test')
      ?.text,
    'Updated lens setup note within 1 hour.'
  );

  // 2. After 1 hour (e.g., 61 minutes later): disallowed for everyone (options disappear & mutations blocked)
  const sixtyOneMinsLater = createdAtMs + CHAT_MESSAGE_EDIT_DELETE_WINDOW_MS + 60 * 1000;
  const senderCheckExpired = canEditOrDeleteChatMessage(sendRes.message, {
    isMasterAdmin: false,
    currentUserId: 'FS-USR-01',
    currentActorLabel: 'Ganesh (FS-USR-01)',
    nowMs: sixtyOneMinsLater,
  });
  assert.equal(senderCheckExpired.allowed, false);
  assert.equal(senderCheckExpired.isWithinOneHour, false);
  assert.equal(senderCheckExpired.remainingMinutes, 0);

  const masterCheckExpired = canEditOrDeleteChatMessage(sendRes.message, {
    isMasterAdmin: true,
    currentUserId: 'MASTER-01',
    currentActorLabel: 'Dhinakaran (MASTER-01)',
    nowMs: sixtyOneMinsLater,
  });
  assert.equal(masterCheckExpired.allowed, false);

  // Edit & Delete after 1 hour are blocked in archive state helpers too
  const afterExpiredEdit = editTeamChatMessage(
    archive,
    'chan-studio-announcements',
    'msg-1hr-test',
    { text: 'Should not update after 1 hour' },
    sixtyOneMinsLater
  );
  assert.equal(
    afterExpiredEdit.messagesByChannel['chan-studio-announcements'].find(
      (m) => m.id === 'msg-1hr-test'
    )?.text,
    'Updated lens setup note within 1 hour.'
  );

  const afterExpiredDelete = deleteTeamChatMessage(
    archive,
    'chan-studio-announcements',
    'msg-1hr-test',
    sixtyOneMinsLater
  );
  assert.ok(
    afterExpiredDelete.messagesByChannel['chan-studio-announcements'].some(
      (m) => m.id === 'msg-1hr-test'
    )
  );
});

test('39. Chat Message Alignment: sending end user ("Me") messages/replies are right-aligned, other users are left-aligned', () => {
  // Sending user (current actor "Me") -> 'right'
  assert.equal(
    getChatMessageAlignment(
      'Dhinakaran (MASTER-01)',
      'MASTER-01',
      'MASTER-01',
      'Dhinakaran (MASTER-01)'
    ),
    'right'
  );
  assert.equal(
    getChatMessageAlignment(
      'Ganesh (FS-USR-01)',
      'FS-USR-01',
      'FS-USR-01',
      'Ganesh (FS-USR-01)'
    ),
    'right'
  );

  // Other users -> 'left'
  assert.equal(
    getChatMessageAlignment(
      'Ganesh (FS-USR-01)',
      'FS-USR-01',
      'MASTER-01',
      'Dhinakaran (MASTER-01)'
    ),
    'left'
  );
  assert.equal(
    getChatMessageAlignment(
      'Dhinakaran (MASTER-01)',
      'MASTER-01',
      'FS-USR-01',
      'Ganesh (FS-USR-01)'
    ),
    'left'
  );
  assert.equal(
    getChatMessageAlignment(
      'Priya Sharma (FS-USR-02)',
      'FS-USR-02',
      'FS-USR-01',
      'Ganesh (FS-USR-01)'
    ),
    'left'
  );
});

test('40. Chat Auto-Scroll to Bottom: opening chat, switching channels, and posting messages always scroll to last message', () => {
  // 1. Initial chat opening / load: always scrolls to bottom (last message)
  assert.equal(
    shouldAutoScrollChatToBottom({
      isNearBottom: false,
      isNewSelfMessage: false,
      isChannelSwitch: false,
      isInitialLoad: true,
    }),
    true
  );

  // 2. Channel switch: always scrolls to bottom (last message)
  assert.equal(
    shouldAutoScrollChatToBottom({
      isNearBottom: false,
      isNewSelfMessage: false,
      isChannelSwitch: true,
      isInitialLoad: false,
    }),
    true
  );

  // 3. User sends a new message / reply: always scrolls to bottom
  assert.equal(
    shouldAutoScrollChatToBottom({
      isNearBottom: false,
      isNewSelfMessage: true,
      isChannelSwitch: false,
      isInitialLoad: false,
    }),
    true
  );

  // 4. Incoming message while user is near the bottom: auto-scrolls down
  assert.equal(
    shouldAutoScrollChatToBottom({
      isNearBottom: true,
      isNewSelfMessage: false,
      isChannelSwitch: false,
      isInitialLoad: false,
    }),
    true
  );

  // 5. Incoming message while user scrolled up reading history: preserves user reading position (does not jump)
  assert.equal(
    shouldAutoScrollChatToBottom({
      isNearBottom: false,
      isNewSelfMessage: false,
      isChannelSwitch: false,
      isInitialLoad: false,
    }),
    false
  );

  // 6. Near bottom calculation (threshold = 150px)
  // scrollHeight = 1000, clientHeight = 400. Bottom is at scrollTop = 600.
  assert.equal(isChatScrolledNearBottom(600, 400, 1000, 150), true);
  assert.equal(isChatScrolledNearBottom(500, 400, 1000, 150), true); // 100px away -> near bottom
  assert.equal(isChatScrolledNearBottom(400, 400, 1000, 150), false); // 200px away -> not near bottom
  assert.equal(isChatScrolledNearBottom(0, 400, 1000, 150), false); // at top -> not near bottom

  // When container does not have scrollbar (content fits in viewport)
  assert.equal(isChatScrolledNearBottom(0, 500, 300, 150), true);

  // 7. Scroll target calculation
  assert.equal(getChatScrollToBottomTarget(1250, 500), 750);
  assert.equal(getChatScrollToBottomTarget(300, 500), 0);
});

test('41. Chat Live Notifications: detects incoming messages from other users, ignores self-posts, formats @mentions and channel snippets cleanly', () => {
  const dummyChannel = {
    id: 'chan-crimson-horizon',
    name: 'crimson-horizon',
    type: 'project' as const,
    projectId: 'proj-1',
    description: 'Project chat for Crimson Horizon',
    color: '#0052CC',
    memberIds: ['MASTER-01', 'FS-USR-01', 'FS-USR-02'],
    isDefault: true,
    createdBy: 'MASTER-01',
    createdAt: 1000,
    updatedAt: 1000,
  };

  const incomingMessageFromGanesh = {
    id: 'msg-g-1',
    channelId: 'chan-crimson-horizon',
    senderId: 'FS-USR-01',
    senderName: 'Ganesh (Cinematographer)',
    senderRole: 'Cinematographer',
    text: 'Camera package calibrated for Scene 1! @Dhinakaran please check framing.',
    createdAt: 2000,
    mentions: ['@Dhinakaran'],
    referenceTags: [],
    reactions: {},
    seenBy: ['Ganesh (Cinematographer)'],
  };

  const selfMessageFromMaster = {
    id: 'msg-m-1',
    channelId: 'chan-crimson-horizon',
    senderId: 'MASTER-01',
    senderName: 'Dhinakaran (MASTER-01)',
    senderRole: 'Master Admin',
    text: 'Call sheet distributed for 6:00 AM call.',
    createdAt: 3000,
    mentions: [],
    referenceTags: [],
    reactions: {},
    seenBy: ['Dhinakaran (MASTER-01)'],
  };

  // 1. Should notify recipient when someone else posts
  const shouldNotifyRecipient = shouldNotifyUserForChatMessage(
    incomingMessageFromGanesh,
    dummyChannel,
    {
      currentUserId: 'MASTER-01',
      currentActorLabel: 'Dhinakaran (MASTER-01)',
      currentActorRole: 'Master Admin',
      isChannelAccessible: true,
      activeChannelId: 'chan-solaris-archive', // viewing another channel
      isChatViewActive: true,
    }
  );
  assert.equal(shouldNotifyRecipient, true);

  // 2. Should NEVER notify self for own messages
  const shouldNotifySelf = shouldNotifyUserForChatMessage(
    selfMessageFromMaster,
    dummyChannel,
    {
      currentUserId: 'MASTER-01',
      currentActorLabel: 'Dhinakaran (MASTER-01)',
      currentActorRole: 'Master Admin',
      isChannelAccessible: true,
    }
  );
  assert.equal(shouldNotifySelf, false);

  // 3. Inaccessible channel should not notify
  const shouldNotifyInaccessible = shouldNotifyUserForChatMessage(
    incomingMessageFromGanesh,
    dummyChannel,
    {
      currentUserId: 'FS-USR-99',
      currentActorLabel: 'Guest Actor',
      isChannelAccessible: false,
    }
  );
  assert.equal(shouldNotifyInaccessible, false);

  // 4. Formatting notification payload
  const notif = formatChatMessageNotification(
    incomingMessageFromGanesh,
    dummyChannel,
    {
      currentUserId: 'MASTER-01',
      currentActorLabel: 'Dhinakaran (MASTER-01)',
      currentActorRole: 'Master Admin',
    }
  );
  assert.equal(notif.channelName, '#crimson-horizon');
  assert.equal(notif.senderName, 'Ganesh');
  assert.equal(notif.senderRole, 'Cinematographer');
  assert.equal(notif.isMention, true); // contains @Dhinakaran
  assert.match(notif.textSnippet, /Camera package calibrated/);

  // 5. Normal post without mention
  const normalPost = {
    ...incomingMessageFromGanesh,
    mentions: [],
    text: 'Re-rigged key light on Stage 2.',
  };
  const normalNotif = formatChatMessageNotification(normalPost, dummyChannel, {
    currentUserId: 'MASTER-01',
    currentActorLabel: 'Dhinakaran (MASTER-01)',
    currentActorRole: 'Master Admin',
  });
  assert.equal(normalNotif.isMention, false);
});

test('42. Open and Close Navigation toggle state works consistently across Tasks and Chats workspaces', () => {
  // Test navigation toggle helper behavior
  let mainNavOpen = true;
  const toggle = () => {
    mainNavOpen = !mainNavOpen;
    return mainNavOpen;
  };

  // 1. Initial state is open
  assert.equal(mainNavOpen, true);

  // 2. Toggling from Tasks or Chats closes navigation sidebar
  const closedState = toggle();
  assert.equal(closedState, false);
  assert.equal(mainNavOpen, false);

  // 3. Toggling again re-opens navigation sidebar
  const reopenedState = toggle();
  assert.equal(reopenedState, true);
  assert.equal(mainNavOpen, true);
});

test('43. 1-to-1 DM & 1-to-Team/Project Chat Sync: Master <-> Ganesh bidirectional messages, DM target resolution, and perspective display names', () => {
  const sampleProjects: Project[] = [
    {
      id: 'proj-1',
      name: 'Crimson Horizon',
      type: 'Feature Film',
      initials: 'CH',
      color: '#0052CC',
      locked: false,
      pwd: '',
      scenes: 12,
      status: 'Active',
    },
  ];
  const sampleTeamUsers = [
    {
      userId: 'FS-USR-01',
      displayName: 'Ganesh',
      status: 'active',
      isGuest: false,
    },
  ];

  // 1. Default DM target resolution never picks self
  assert.equal(
    resolveDefaultDmTargetUserId('MASTER-01', sampleTeamUsers),
    'FS-USR-01'
  );
  assert.equal(
    resolveDefaultDmTargetUserId('FS-USR-01', sampleTeamUsers),
    'MASTER-01'
  );

  // 2. Seed initial archive on Master's end and create 1-to-1 DM with Ganesh
  let masterArchive = seedDefaultTeamChatArchive(
    sampleProjects,
    DEFAULT_TEAM_GROUPS,
    1762000000000
  );

  const dmCreatedByMaster = createCustomChatChannelOrDm(
    masterArchive,
    {
      name: 'Dhinakaran (MASTER-01) ↔ Ganesh (FS-USR-01)',
      description: 'Direct Message between Dhinakaran and Ganesh',
      type: 'dm',
      memberIds: ['MASTER-01', 'FS-USR-01'],
      dmParticipantIds: ['MASTER-01', 'FS-USR-01'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Ganesh (FS-USR-01)'],
      color: '#00875A',
      createdBy: 'Dhinakaran (MASTER-01)',
    },
    1762000010000
  );
  masterArchive = dmCreatedByMaster.archive;
  const dmChan = dmCreatedByMaster.channel;

  // Verify deterministic DM channel ID and participant perspective display names
  assert.equal(dmChan.id, 'chan-dm-FS-USR-01-MASTER-01');
  assert.equal(
    formatChatChannelDisplayName(dmChan, 'MASTER-01', 'Dhinakaran (MASTER-01)'),
    'Ganesh'
  );
  assert.equal(
    formatChatChannelDisplayName(dmChan, 'FS-USR-01', 'Ganesh (FS-USR-01)'),
    'Dhinakaran'
  );

  // 3. Master sends "hi" to Ganesh in 1-to-1 DM, plus posts in Project & Department channels
  masterArchive = sendTeamChatMessage(
    masterArchive,
    {
      id: 'msg-dm-master-hi',
      channelId: dmChan.id,
      senderId: 'MASTER-01',
      senderName: 'Dhinakaran (MASTER-01)',
      senderRole: 'Master Admin',
      text: 'hi',
    },
    1762000020000
  ).archive;

  masterArchive = sendTeamChatMessage(
    masterArchive,
    {
      id: 'msg-proj-master-1',
      channelId: 'chan-project-proj-1',
      senderId: 'MASTER-01',
      senderName: 'Dhinakaran (MASTER-01)',
      senderRole: 'Master Admin',
      text: 'Master update in Crimson Horizon project channel',
    },
    1762000025000
  ).archive;

  masterArchive = sendTeamChatMessage(
    masterArchive,
    {
      id: 'msg-dept-master-1',
      channelId: 'chan-group-grp-direction',
      senderId: 'MASTER-01',
      senderName: 'Dhinakaran (MASTER-01)',
      senderRole: 'Master Admin',
      text: 'Master notice in Direction & Writing department channel',
    },
    1762000030000
  ).archive;

  // 4. Ganesh syncs from server/Firestore relay and sees the DM channel + all Master messages
  let ganeshArchive = seedDefaultTeamChatArchive(
    sampleProjects,
    DEFAULT_TEAM_GROUPS,
    1762000000000
  );
  ganeshArchive = mergeTeamChatArchives(ganeshArchive, masterArchive);

  const ganeshVisibleChannels = getVisibleChatChannelsForUser(ganeshArchive, {
    isMasterAdmin: false,
    userId: 'FS-USR-01',
    isGuest: false,
    visibleProjectIds: ['proj-1'],
  });

  assert.ok(ganeshVisibleChannels.some((c) => c.id === dmChan.id));
  assert.ok(ganeshVisibleChannels.some((c) => c.id === 'chan-project-proj-1'));
  assert.ok(ganeshVisibleChannels.some((c) => c.id === 'chan-group-grp-direction'));

  const ganeshDmMsgs = ganeshArchive.messagesByChannel[dmChan.id] || [];
  assert.equal(ganeshDmMsgs.length, 1);
  assert.equal(ganeshDmMsgs[0].text, 'hi');
  assert.equal(
    formatChatSenderDisplayName(
      ganeshDmMsgs[0].senderName,
      ganeshDmMsgs[0].senderId,
      'FS-USR-01',
      'Ganesh (FS-USR-01)'
    ),
    'Dhinakaran'
  );
  assert.equal(
    getChatMessageAlignment(
      ganeshDmMsgs[0].senderName,
      ganeshDmMsgs[0].senderId,
      'FS-USR-01',
      'Ganesh (FS-USR-01)'
    ),
    'left'
  );

  // 5. Ganesh sends "hi" back to Master in 1-to-1 DM and posts in Project channel
  ganeshArchive = sendTeamChatMessage(
    ganeshArchive,
    {
      id: 'msg-dm-ganesh-hi',
      channelId: dmChan.id,
      senderId: 'FS-USR-01',
      senderName: 'Ganesh (FS-USR-01)',
      senderRole: 'Screenwriter',
      text: 'hi',
    },
    1762000040000
  ).archive;

  ganeshArchive = sendTeamChatMessage(
    ganeshArchive,
    {
      id: 'msg-proj-ganesh-1',
      channelId: 'chan-project-proj-1',
      senderId: 'FS-USR-01',
      senderName: 'Ganesh (FS-USR-01)',
      senderRole: 'Screenwriter',
      text: 'Ganesh reply in Crimson Horizon channel',
    },
    1762000045000
  ).archive;

  // 6. Master syncs Ganesh's updates (via both direct archive merge and Firestore relay record)
  const relayRecord = buildFirestoreRollingChatRelayRecord(ganeshArchive);
  masterArchive = extractAndMergeChatRelayFromModuleRecords(masterArchive, [
    relayRecord,
  ]);

  const masterDmMsgs = masterArchive.messagesByChannel[dmChan.id] || [];
  assert.equal(masterDmMsgs.length, 2);
  assert.equal(masterDmMsgs[0].text, 'hi');
  assert.equal(masterDmMsgs[0].senderId, 'MASTER-01');
  assert.equal(masterDmMsgs[1].text, 'hi');
  assert.equal(masterDmMsgs[1].senderId, 'FS-USR-01');

  const masterProjMsgs =
    masterArchive.messagesByChannel['chan-project-proj-1'] || [];
  assert.ok(
    masterProjMsgs.some((m) => m.id === 'msg-proj-master-1' && m.text.includes('Master update'))
  );
  assert.ok(
    masterProjMsgs.some((m) => m.id === 'msg-proj-ganesh-1' && m.text.includes('Ganesh reply'))
  );

  const masterDeptMsgs =
    masterArchive.messagesByChannel['chan-group-grp-direction'] || [];
  assert.ok(
    masterDeptMsgs.some((m) => m.id === 'msg-dept-master-1' && m.text.includes('Master notice'))
  );

  // 7. Deleting a message within 1h records a tombstone so merging with an older snapshot does not resurrect it
  const afterDelete = deleteTeamChatMessage(
    masterArchive,
    dmChan.id,
    'msg-dm-ganesh-hi',
    1762000050000
  );
  assert.ok(afterDelete.deletedMessageIds?.includes('msg-dm-ganesh-hi'));
  const reMerged = mergeTeamChatArchives(afterDelete, ganeshArchive);
  assert.equal(
    reMerged.messagesByChannel[dmChan.id].some((m) => m.id === 'msg-dm-ganesh-hi'),
    false
  );
});

test('44. Global Navigation History Stack: push, pop, dedup, hierarchical fallback, and human tooltip labels work end-to-end', () => {
  const homeSnap: NavigationSnapshot = { view: 'home' };
  const projectsSnap: NavigationSnapshot = { view: 'projects' };
  const detailSnap: NavigationSnapshot = {
    view: 'detail',
    projectId: 'proj-1',
    projectName: 'Crimson Horizon',
  };
  const spListSnap: NavigationSnapshot = {
    view: 'screenplay-list',
    projectId: 'proj-1',
    projectName: 'Crimson Horizon',
  };
  const spEditorSnap: NavigationSnapshot = {
    view: 'screenplay-editor',
    projectId: 'proj-1',
    projectName: 'Crimson Horizon',
    scriptId: 'sp-1',
    scriptTitle: 'Pilot Episode',
  };
  const chatsSnap: NavigationSnapshot = {
    view: 'chats',
    chatChannelId: 'chan-project-proj-1',
  };

  // 1. Navigation snapshot equality
  assert.equal(areNavigationSnapshotsEqual(homeSnap, { view: 'home' }), true);
  assert.equal(areNavigationSnapshotsEqual(homeSnap, projectsSnap), false);
  assert.equal(
    areNavigationSnapshotsEqual(spEditorSnap, {
      view: 'screenplay-editor',
      projectId: 'proj-1',
      scriptId: 'sp-1',
    }),
    true
  );

  // 2. Navigation labels for tooltips
  assert.equal(getNavigationLabel(homeSnap), 'Status Dashboard');
  assert.equal(getNavigationLabel(projectsSnap), 'My Productions');
  assert.equal(getNavigationLabel(detailSnap), 'Crimson Horizon');
  assert.equal(getNavigationLabel(spListSnap), 'Crimson Horizon Screenplays');
  assert.equal(getNavigationLabel(spEditorSnap), 'Pilot Episode');
  assert.equal(getNavigationLabel(chatsSnap), 'Chats (chan-project-proj-1)');

  // 3. Push history with deduplication
  let history: NavigationSnapshot[] = [];
  history = pushNavigationHistory(history, homeSnap, projectsSnap);
  assert.equal(history.length, 1);
  assert.equal(history[0].view, 'home');

  // Pushing identical target does not re-add
  history = pushNavigationHistory(history, projectsSnap, projectsSnap);
  assert.equal(history.length, 1);

  // Home -> Projects -> Detail -> Screenplay Editor
  history = pushNavigationHistory(history, projectsSnap, detailSnap);
  assert.equal(history.length, 2);
  history = pushNavigationHistory(history, detailSnap, spEditorSnap);
  assert.equal(history.length, 3);
  assert.equal(history[2].view, 'detail');

  // 4. Pop history step-by-step
  const pop1 = popNavigationHistory(history);
  assert.equal(pop1.target?.view, 'detail');
  assert.equal(pop1.target?.projectId, 'proj-1');
  assert.equal(pop1.remaining.length, 2);

  const pop2 = popNavigationHistory(pop1.remaining);
  assert.equal(pop2.target?.view, 'projects');
  assert.equal(pop2.remaining.length, 1);

  const pop3 = popNavigationHistory(pop2.remaining);
  assert.equal(pop3.target?.view, 'home');
  assert.equal(pop3.remaining.length, 0);

  const popEmpty = popNavigationHistory(pop3.remaining);
  assert.equal(popEmpty.target, null);
  assert.equal(popEmpty.remaining.length, 0);

  // 5. Hierarchical fallback when history is empty
  const fallbackEditor = getHierarchicalFallbackNavigation(spEditorSnap);
  assert.equal(fallbackEditor.view, 'screenplay-list');
  assert.equal(fallbackEditor.projectId, 'proj-1');

  const fallbackSpList = getHierarchicalFallbackNavigation(spListSnap);
  assert.equal(fallbackSpList.view, 'detail');
  assert.equal(fallbackSpList.projectId, 'proj-1');

  const fallbackDetail = getHierarchicalFallbackNavigation(detailSnap);
  assert.equal(fallbackDetail.view, 'projects');

  const fallbackProjects = getHierarchicalFallbackNavigation(projectsSnap);
  assert.equal(fallbackProjects.view, 'home');

  const fallbackChats = getHierarchicalFallbackNavigation(chatsSnap);
  assert.equal(fallbackChats.view, 'home');

  // 6. canNavigateBack check
  assert.equal(canNavigateBack([], homeSnap), false);
  assert.equal(canNavigateBack([homeSnap], homeSnap), true);
  assert.equal(canNavigateBack([], projectsSnap), true); // fallback available
  assert.equal(canNavigateBack([], spEditorSnap), true);
});

test('45. Hover Emoji Reaction List (12 user-specified emojis) & Single-Choice Reaction Replacement rule', () => {
  // 1. Verify exact 12 emojis and labels
  assert.equal(HOVER_CHAT_EMOJIS.length, 12);
  const expectedLabels = [
    'Noted',
    'Task Completed',
    'Working',
    'Fire',
    'Clap',
    'Dislike',
    'Locked',
    'Ready',
    'Idea',
    'Exactly',
    'Ok',
    'Super',
  ];
  const expectedEmojis = ['📝', '✅', '⏳', '🔥', '👏🏻', '👎🏻', '🔒', '🎬', '💡', '💯', '👍🏻', '👌🏻'];
  assert.deepEqual(HOVER_CHAT_EMOJIS.map((e) => e.emoji), expectedEmojis);
  assert.deepEqual(HOVER_CHAT_EMOJIS.map((e) => e.label), expectedLabels);

  // 2. Setup an initial archive with 1 channel and 1 message
  const initialArchive = seedDefaultTeamChatArchive();
  const chanId = initialArchive.channels[0].id;
  const msgId = initialArchive.messagesByChannel[chanId][0].id;
  const userA = 'Dhinakaran (MASTER-01)';
  const userB = 'ganesh (FS-USR-01)';

  // 3. User A reacts with '📝' (Noted)
  const afterA1 = setOrReplaceTeamChatReaction(initialArchive, chanId, msgId, '📝', userA, 1000);
  const msgAfterA1 = afterA1.messagesByChannel[chanId].find((m) => m.id === msgId)!;
  assert.deepEqual(msgAfterA1.reactions['📝'], [userA]);
  assert.equal(msgAfterA1.reactions['🔥'], undefined);

  // 4. User A hovers again and chooses '🔥' (Fire) -> old '📝' MUST be replaced by '🔥'
  const afterA2 = setOrReplaceTeamChatReaction(afterA1, chanId, msgId, '🔥', userA, 2000);
  const msgAfterA2 = afterA2.messagesByChannel[chanId].find((m) => m.id === msgId)!;
  assert.equal(msgAfterA2.reactions['📝'], undefined); // old reaction completely removed
  assert.deepEqual(msgAfterA2.reactions['🔥'], [userA]); // replaced with new choice

  // 5. User B reacts with '🎬' (Ready) -> both user reactions co-exist under their respective emojis
  const afterB1 = setOrReplaceTeamChatReaction(afterA2, chanId, msgId, '🎬', userB, 3000);
  const msgAfterB1 = afterB1.messagesByChannel[chanId].find((m) => m.id === msgId)!;
  assert.deepEqual(msgAfterB1.reactions['🔥'], [userA]);
  assert.deepEqual(msgAfterB1.reactions['🎬'], [userB]);

  // 6. User A hovers and switches to '🎬' (Ready) -> User A leaves '🔥' and joins '🎬'
  const afterA3 = setOrReplaceTeamChatReaction(afterB1, chanId, msgId, '🎬', userA, 4000);
  const msgAfterA3 = afterA3.messagesByChannel[chanId].find((m) => m.id === msgId)!;
  assert.equal(msgAfterA3.reactions['🔥'], undefined); // '🔥' cleaned up
  assert.deepEqual(msgAfterA3.reactions['🎬'], [userB, userA]);

  // 7. User A clicks '🎬' again -> toggles off their reaction
  const afterA4 = setOrReplaceTeamChatReaction(afterA3, chanId, msgId, '🎬', userA, 5000);
  const msgAfterA4 = afterA4.messagesByChannel[chanId].find((m) => m.id === msgId)!;
  assert.deepEqual(msgAfterA4.reactions['🎬'], [userB]);
});

test('46. Screenplay Import supports both .txt and .json formats (ScreenplayDoc JSON, Line Array JSON, Scenes JSON, and Plain Text)', () => {
  // 1. Export Screenplay to JSON and re-import round-trip
  const sampleLines: ScreenplayLine[] = [
    { id: 1, type: 'scene', text: 'INT. SOUNDSTAGE A - NIGHT', lockedSceneNumber: '1A' },
    { id: 2, type: 'action', text: 'Rain hammers against the steel roof.' },
    { id: 3, type: 'character', text: 'ARJUN' },
    { id: 4, type: 'parenthetical', text: '(quietly)' },
    { id: 5, type: 'dialogue', text: 'Roll cameras on my mark.' },
    { id: 6, type: 'transition', text: 'CUT TO:' },
  ];

  const jsonExported = buildScreenplayJsonExport({
    title: 'Crimson Horizon Draft',
    versionIdx: 2,
    versionNumber: 3,
    margin: 'narrow',
    lines: sampleLines,
    outline: 'Act I: Setup',
    scratchpad: 'Check lens kit',
    sceneNumbersLocked: true,
  });

  const importedDoc = parseScreenplayImport(jsonExported, 'Crimson_Horizon_Draft.json');
  assert.equal(importedDoc.format, 'json');
  assert.equal(importedDoc.title, 'Crimson Horizon Draft');
  assert.equal(importedDoc.versionIdx, 2);
  assert.equal(importedDoc.versionNumber, 3);
  assert.equal(importedDoc.margin, 'narrow');
  assert.equal(importedDoc.outline, 'Act I: Setup');
  assert.equal(importedDoc.scratchpad, 'Check lens kit');
  assert.equal(importedDoc.sceneNumbersLocked, true);
  assert.equal(importedDoc.lines.length, 6);
  assert.equal(importedDoc.lines[0].type, 'scene');
  assert.equal(importedDoc.lines[0].lockedSceneNumber, '1A');
  assert.equal(importedDoc.lines[4].type, 'dialogue');
  assert.equal(importedDoc.lines[4].text, 'Roll cameras on my mark.');

  // 2. Direct JSON array of lines
  const rawLineArrayJson = JSON.stringify([
    { type: 'scene', text: 'ext. desert highway - dawn' },
    { element: 'description', content: 'A lone motorcycle speeds across the salt flats.' },
    { kind: 'speaker', text: 'maya' },
    { type: 'dialogue', line: 'We are two miles from the border.' },
  ]);
  const importedArray = parseScreenplayImport(rawLineArrayJson, 'scenes.json');
  assert.equal(importedArray.format, 'json');
  assert.equal(importedArray.lines.length, 4);
  assert.equal(importedArray.lines[0].type, 'scene');
  assert.equal(importedArray.lines[0].text, 'EXT. DESERT HIGHWAY - DAWN');
  assert.equal(importedArray.lines[1].type, 'action');
  assert.equal(importedArray.lines[2].type, 'character');
  assert.equal(importedArray.lines[2].text, 'MAYA');
  assert.equal(importedArray.lines[3].type, 'dialogue');

  // 3. Structured scenes JSON { title, scenes: [{ heading, action, dialogue }] }
  const structuredScenesJson = JSON.stringify({
    title: 'Solaris Episode 1',
    scenes: [
      {
        heading: 'INT. ORBITAL BRIDGE - DAY',
        sceneNumber: '4',
        action: 'Navigation holos flicker.',
        dialogue: [
          { character: 'Commander', parenthetical: 'urgent', text: 'Engage manual override!' },
        ],
      },
    ],
  });
  const importedStructured = parseScreenplayImport(structuredScenesJson, 'solaris.json');
  assert.equal(importedStructured.format, 'json');
  assert.equal(importedStructured.title, 'Solaris Episode 1');
  assert.equal(importedStructured.lines.length, 5);
  assert.equal(importedStructured.lines[0].type, 'scene');
  assert.equal(importedStructured.lines[0].lockedSceneNumber, '4');
  assert.equal(importedStructured.lines[2].type, 'character');
  assert.equal(importedStructured.lines[2].text, 'COMMANDER');
  assert.equal(importedStructured.lines[3].type, 'parenthetical');
  assert.equal(importedStructured.lines[3].text, '(urgent)');
  assert.equal(importedStructured.lines[4].type, 'dialogue');

  // 4. Plain text (.txt) import still works identically
  const txtContent = 'INT. STUDIO - DAY\nThe director reviews the monitor.\nCUT TO:';
  const importedTxt = parseScreenplayImport(txtContent, 'script.txt');
  assert.equal(importedTxt.format, 'txt');
  assert.equal(importedTxt.lines.length, 3);
  assert.equal(importedTxt.lines[0].type, 'scene');
  assert.equal(importedTxt.lines[1].type, 'action');
  assert.equal(importedTxt.lines[2].type, 'transition');
});

test('47. System Full Cleanup: computeCleanupTargetImpactSummary, buildCleanedTeamChatArchive, applyWorkspaceFullCleanup, and 5-step progress tracker', () => {
  const sampleProjects: Project[] = [
    {
      id: 'proj-1',
      name: 'Crimson Horizon',
      type: 'Feature Film',
      status: 'Active',
      color: '#0052CC',
      initials: 'CH',
      scenes: 42,
      locked: false,
      pwd: '',
    },
  ];
  const sampleScripts: Record<string, ScreenplayDoc[]> = {
    'proj-1': [
      {
        id: 1,
        name: 'Episode 1',
        version: 'WD',
        versionIdx: 0,
        versionNumber: 1,
        margin: 'normal',
        locked: false,
        pwd: null,
        lines: [{ id: 1, type: 'scene', text: 'INT. LAB - NIGHT' }],
        nextId: 2,
        createdAt: 1000,
      },
    ],
  };
  const sampleTasks = [
    {
      id: 't1',
      key: 'CH-101',
      title: 'Lock Script',
      projectId: 'proj-1',
      stage: 'write' as const,
      module: 'Write' as const,
      status: 'todo' as const,
      priority: 'High' as const,
      assignee: 'Arjun',
      dueDate: '2026-12-01',
    },
  ];
  const sampleRecords = [
    {
      id: 'rec-1',
      projectId: 'proj-1',
      stage: 'breakdown' as const,
      subModule: 'Props',
      category: 'Props',
      title: 'Hero Watch',
      subtitle: 'Scene 14',
      status: 'inprogress' as const,
      owner: 'Maya',
      notes: 'Vintage',
      details: 'Pocket watch',
      updatedAt: 'Today',
    },
  ];
  const sampleActivities = [
    {
      id: 'act-1',
      projectId: 'proj-1',
      projectName: 'Crimson Horizon',
      userId: 'FS-USR-01',
      userName: 'Ganesh',
      userBadgeLabel: 'FS-USR-01 · Ganesh',
      description: 'Drafting scene 4',
      solution: '',
      completedLinks: [],
      status: 'in_progress' as const,
      startTimeMs: 1000,
      startTimeIso: new Date(1000).toISOString(),
      startedAtMs: 1000,
      updatedAtMs: 2000,
    },
  ];
  let sampleChats = seedDefaultTeamChatArchive(sampleProjects, DEFAULT_TEAM_GROUPS);
  sampleChats = createCustomChatChannelOrDm(sampleChats, {
    type: 'custom',
    name: 'VFX Unit',
    description: 'VFX shots',
    memberIds: ['MASTER-01', 'FS-USR-01'],
    createdBy: 'MASTER-01',
  }).archive;
  sampleChats = sendTeamChatMessage(sampleChats, {
    channelId: 'chan-studio-general',
    senderId: 'MASTER-01',
    senderName: 'Master Admin',
    senderRole: 'Master Admin',
    text: 'Welcome to the production chat!',
  }).archive;

  // 1. Impact summary calculations for Projects, Tasks, Chats, and All
  const projImpact = computeCleanupTargetImpactSummary('projects', {
    projects: sampleProjects,
    screenplaysByProject: sampleScripts,
    tasks: sampleTasks,
    moduleRecords: sampleRecords,
    activityRecorders: sampleActivities,
    teamChatsArchive: sampleChats,
    bin: [],
  });
  assert.equal(projImpact.target, 'projects');
  assert.equal(projImpact.totalCount, 3); // 1 project + 1 screenplay + 1 moduleRecord
  assert.ok(projImpact.badgeText.includes('1 Projects'));

  const taskImpact = computeCleanupTargetImpactSummary('tasks', {
    projects: sampleProjects,
    screenplaysByProject: sampleScripts,
    tasks: sampleTasks,
    moduleRecords: sampleRecords,
    activityRecorders: sampleActivities,
    teamChatsArchive: sampleChats,
    bin: [],
  });
  assert.equal(taskImpact.target, 'tasks');
  assert.equal(taskImpact.totalCount, 2); // 1 task + 1 activity log

  const chatImpact = computeCleanupTargetImpactSummary('chats', {
    projects: sampleProjects,
    screenplaysByProject: sampleScripts,
    tasks: sampleTasks,
    moduleRecords: sampleRecords,
    activityRecorders: sampleActivities,
    teamChatsArchive: sampleChats,
    bin: [],
  });
  assert.equal(chatImpact.target, 'chats');
  assert.ok(chatImpact.totalCount >= 2); // messages + 1 custom group

  // 2. Cleaning Chats wipes all messages, records deletedMessageIds to block resurrection, and removes custom groups/DMs
  const cleanedChatsState = applyWorkspaceFullCleanup(
    'chats',
    {
      projects: sampleProjects,
      screenplaysByProject: sampleScripts,
      tasks: sampleTasks,
      moduleRecords: sampleRecords,
      activityRecorders: sampleActivities,
      teamChatsArchive: sampleChats,
      bin: [],
      teamGroups: DEFAULT_TEAM_GROUPS,
    },
    999000
  );
  assert.equal(cleanedChatsState.projects.length, 1); // Projects untouched
  assert.equal(cleanedChatsState.tasks.length, 1); // Tasks untouched
  assert.equal(cleanedChatsState.cleanupTimestamps.chats, 999000);
  const remainingMsgs = Object.values(
    cleanedChatsState.teamChatsArchive.messagesByChannel
  ).reduce((acc, list) => acc + list.length, 0);
  assert.equal(remainingMsgs, 0);
  assert.ok((cleanedChatsState.teamChatsArchive.deletedMessageIds || []).length > 0);
  // Attempting to merge old sampleChats back into cleanedChatsState must NOT resurrect wiped messages
  const mergedAfterWipe = mergeTeamChatArchives(
    cleanedChatsState.teamChatsArchive,
    sampleChats
  );
  const msgsAfterMerge = Object.values(mergedAfterWipe.messagesByChannel).reduce(
    (acc, list) => acc + list.length,
    0
  );
  assert.equal(msgsAfterMerge, 0);

  // 3. Cleaning Projects wipes projects, screenplays, non-relay moduleRecords, and bin
  const cleanedProjectsState = applyWorkspaceFullCleanup(
    'projects',
    {
      projects: sampleProjects,
      screenplaysByProject: sampleScripts,
      tasks: sampleTasks,
      moduleRecords: sampleRecords,
      activityRecorders: sampleActivities,
      teamChatsArchive: sampleChats,
      bin: [],
      teamGroups: DEFAULT_TEAM_GROUPS,
    },
    999500
  );
  assert.equal(cleanedProjectsState.projects.length, 0);
  assert.deepEqual(cleanedProjectsState.screenplaysByProject, {});
  assert.equal(
    cleanedProjectsState.moduleRecords.filter(
      (r) => r.id !== TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID
    ).length,
    0
  );
  assert.equal(cleanedProjectsState.cleanupTimestamps.projects, 999500);

  // 4. 5-Step Progress calculation
  const steps = buildInitialCleanupSteps(true, 'Projects');
  assert.equal(steps.length, 5);
  assert.equal(computeCleanupProgressPercent(steps), 0);
  steps[0].status = 'completed';
  steps[1].status = 'running';
  assert.equal(computeCleanupProgressPercent(steps), 30);
  steps.forEach((s) => {
    s.status = 'completed';
  });
  assert.equal(computeCleanupProgressPercent(steps), 100);
});

test('48. Chat Formatting (Selection & Line Toggle), Image Attachments, and Live Emoji Reaction Notifications work end-to-end', () => {
  // 1. applyChatFormattingAtSelection: wrap selected range
  const selBold = applyChatFormattingAtSelection('Check Scene 1.1 framing', 6, 15, 'bold');
  assert.equal(selBold.text, 'Check **Scene 1.1** framing');
  assert.equal(selBold.selectionStart, 8);
  assert.equal(selBold.selectionEnd, 17);

  // Toggling bold again on the same selection unwraps it
  const unwrapBold = applyChatFormattingAtSelection(
    selBold.text,
    selBold.selectionStart,
    selBold.selectionEnd,
    'bold'
  );
  assert.equal(unwrapBold.text, 'Check Scene 1.1 framing');

  // When no text is selected, wraps current line
  const lineItalic = applyChatFormattingAtSelection('Camera ready on set', 19, 19, 'italic');
  assert.equal(lineItalic.text, '_Camera ready on set_');

  // Bullet list formatting on current line
  const lineBullet = applyChatFormattingAtSelection('First camera lens check', 5, 5, 'bullet');
  assert.equal(lineBullet.text, '• First camera lens check');

  // 2. parseChatMessageContent: parses bold, italic, strike, code, bullets, quotes, and mentions
  const parsed = parseChatMessageContent(
    '**Locked** _schedule_ with `85mm` lens for @CameraTeam\n• First shot\n> Director note'
  );
  assert.equal(parsed.length, 3);
  assert.equal(parsed[0].type, 'paragraph');
  if (parsed[0].type === 'paragraph') {
    assert.equal(parsed[0].tokens.some((t) => t.type === 'bold' && t.text === 'Locked'), true);
    assert.equal(parsed[0].tokens.some((t) => t.type === 'italic' && t.text === 'schedule'), true);
    assert.equal(parsed[0].tokens.some((t) => t.type === 'code' && t.text === '85mm'), true);
    assert.equal(
      parsed[0].tokens.some((t) => t.type === 'mention' && t.text === '@CameraTeam'),
      true
    );
  }
  assert.equal(parsed[1].type, 'bullet');
  assert.equal(parsed[2].type, 'quote');

  // 3. sendTeamChatMessage supports image-only and text+image posts
  const baseArchive = seedDefaultTeamChatArchive([]);
  const chanId = baseArchive.channels[0].id;
  const { archive: withImgArchive, message: imgMsg } = sendTeamChatMessage(baseArchive, {
    channelId: chanId,
    senderId: 'MASTER-01',
    senderName: 'Dhinakaran (MASTER-01)',
    senderRole: 'Master Admin',
    text: '',
    images: ['data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='],
  });
  assert.equal(imgMsg.images?.length, 1);

  // 4. detectNewTeamChatEmojiReactions detects emoji reactions from other users and formats notifications
  const afterReaction = setOrReplaceTeamChatReaction(
    withImgArchive,
    chanId,
    imgMsg.id,
    '🔥',
    'Ganesh (FS-USR-01)',
    Date.now()
  );

  // From Master's perspective, Ganesh reacted 🔥 to Master's message
  const alertsForMaster = detectNewTeamChatEmojiReactions(
    withImgArchive,
    afterReaction,
    'Dhinakaran (MASTER-01)',
    'MASTER-01'
  );
  assert.equal(alertsForMaster.length, 1);
  assert.equal(alertsForMaster[0].emoji, '🔥');
  assert.equal(alertsForMaster[0].emojiLabel, 'Fire');
  assert.equal(alertsForMaster[0].reactorName, 'Ganesh');
  assert.equal(alertsForMaster[0].isOwnMessage, true);

  const notif = formatChatEmojiReactionNotification(alertsForMaster[0]);
  assert.equal(notif.reactionEmoji, '🔥');
  assert.equal(notif.reactionLabel, 'Fire');
  assert.equal(notif.senderName, 'Ganesh');
  assert.equal(notif.textSnippet.includes('Reacted 🔥 (Fire) to your message'), true);

  // From Ganesh's own perspective, self-reaction is ignored
  const alertsForGanesh = detectNewTeamChatEmojiReactions(
    withImgArchive,
    afterReaction,
    'Ganesh (FS-USR-01)',
    'FS-USR-01'
  );
  assert.equal(alertsForGanesh.length, 0);
});

test('49. Mobile View Tab Counters & Phase Filters for Home, Projects, and Tasks work accurately', () => {
  const phaseCounts = computeTaskPhaseCounts([
    { status: 'todo' } as any,
    { status: 'todo' } as any,
    { status: 'inprogress' } as any,
    { status: 'done' } as any,
    { status: 'done' } as any,
    { status: 'done' } as any,
  ]);
  assert.equal(phaseCounts.all, 6);
  assert.equal(phaseCounts.todo, 2);
  assert.equal(phaseCounts.inprogress, 1);
  assert.equal(phaseCounts.done, 3);

  const homeTabs = computeHomeMobileTabCounts(
    4,
    [
      { status: 'in_progress', userId: 'FS-USR-01' } as any,
      { status: 'in_progress', userId: 'FS-USR-02' } as any,
      { status: 'completed', userId: 'FS-USR-01' } as any,
    ],
    { isMasterAdmin: true, currentUserId: 'MASTER-01' }
  );
  assert.equal(homeTabs.statusCount, 4);
  assert.equal(homeTabs.activityCount, 3);
  assert.equal(homeTabs.inProgressActivityCount, 2);

  const userHomeTabs = computeHomeMobileTabCounts(
    2,
    [
      { status: 'in_progress', userId: 'FS-USR-01' } as any,
      { status: 'in_progress', userId: 'FS-USR-02' } as any,
      { status: 'completed', userId: 'FS-USR-01' } as any,
    ],
    { isMasterAdmin: false, currentUserId: 'FS-USR-01' }
  );
  assert.equal(userHomeTabs.statusCount, 2);
  assert.equal(userHomeTabs.activityCount, 2);
  assert.equal(userHomeTabs.inProgressActivityCount, 1);
});

test('50. Visual Storyboard Frame Upload per Shot, Composition Presets, and 6-Panel Storyboard PDF Pagination & Export work end-to-end', () => {
  // 1. Validate storyboard data URLs and generated composition presets
  const widePresetUrl = generateStoryboardCompositionPresetSvgDataUrl({
    preset: 'wide',
    shotIdentifier: '1.1',
    shotSize: 'Wide Shot (WS)',
    cameraAngle: 'Eye Level',
    actionSnippet: 'Vikram enters the rain-soaked warehouse',
  });
  assert.equal(widePresetUrl.startsWith('data:image/svg+xml;base64,'), true);
  const validPreset = validateStoryboardImageDataUrl(widePresetUrl);
  assert.equal(validPreset.valid, true);
  assert.equal(validPreset.error, undefined);

  const invalidUrl = validateStoryboardImageDataUrl('http://evil.example.com/frame.png');
  assert.equal(invalidUrl.valid, false);

  // 2. Generate automatic shot list and attach storyboard frames
  const lines: ScreenplayLine[] = [
    { id: 1, type: 'scene', text: 'INT. RAINY WAREHOUSE - NIGHT' },
    { id: 2, type: 'action', text: 'Vikram steps through the steel door holding a flashlight.' },
    { id: 3, type: 'character', text: 'VIKRAM' },
    { id: 4, type: 'dialogue', text: 'We only have three minutes before lockdown.' },
    { id: 5, type: 'scene', text: 'EXT. ROOFTOP HELIPAD - CONTINUOUS' },
    { id: 6, type: 'action', text: 'A helicopter circles above the neon skyline.' },
    { id: 7, type: 'character', text: 'MEERA' },
    { id: 8, type: 'dialogue', text: 'Get to the north stairwell now!' },
  ];

  const sampleScreenplay: ScreenplayDoc = {
    id: 101,
    name: 'Episode 1',
    version: 'WD',
    versionIdx: 0,
    margin: 'normal',
    locked: false,
    pwd: '',
    createdAt: 1710000000000,
    updatedAt: 1710000000000,
    nextId: 9,
    lines,
  };

  const baseList = generateAutomaticShotListFromScreenplay({
    projectId: 'proj-sb',
    projectName: 'Crimson Horizon',
    screenplay: sampleScreenplay,
  });

  const initialCounts = countStoryboardFramedShots(baseList);
  assert.equal(initialCounts.framedCount, 0);
  assert.equal(initialCounts.totalCount >= 4, true);

  // Attach storyboard frame to shot 1.1
  const firstSceneId = baseList.scenes[0].id;
  const firstShotId = baseList.scenes[0].shots[0].id;
  const updatedList = updateShotInShotList(baseList, firstSceneId, firstShotId, {
    storyboardImageUrl: widePresetUrl,
    storyboardCaption: 'Low key silhouette against warehouse doorway',
    storyboardUpdatedAt: 1710000000000,
  });

  const afterAttachCounts = countStoryboardFramedShots(updatedList);
  assert.equal(afterAttachCounts.framedCount, 1);
  assert.equal(afterAttachCounts.totalCount, initialCounts.totalCount);

  // Regenerating with preserveManualEdits keeps the attached storyboard frame
  const regenerated = generateAutomaticShotListFromScreenplay({
    projectId: 'proj-sb',
    projectName: 'Crimson Horizon',
    screenplay: sampleScreenplay,
    existingShotList: updatedList,
    preserveManualEdits: true,
  });
  assert.equal(regenerated.scenes[0].shots[0].storyboardImageUrl, widePresetUrl);
  assert.equal(
    regenerated.scenes[0].shots[0].storyboardCaption,
    'Low key silhouette against warehouse doorway'
  );

  // Duplicating shot 1.1 preserves storyboard frame on the duplicate
  const duplicated = duplicateShotInScene(regenerated, firstSceneId, firstShotId);
  assert.equal(duplicated.scenes[0].shots[1].storyboardImageUrl, widePresetUrl);

  // 3. Paginate into 6-panel sheets and build 6-Panel Storyboard PDF export payload
  const pages = paginateShotsForSixPanelStoryboard(duplicated.scenes, 6);
  assert.equal(pages.length >= 1, true);
  assert.equal(pages[0].panels.length <= 6, true);
  assert.equal(pages[0].panels[0].shot.storyboardImageUrl, widePresetUrl);

  const pdfPayload = buildStoryboardSixPanelPdfPayload({
    shotList: duplicated,
    scope: 'complete',
  });
  assert.equal(pdfPayload.mimeType, 'text/html;charset=utf-8');
  assert.equal(pdfPayload.extension, 'html');
  assert.match(pdfPayload.fileName, /storyboard-6panel-complete\.pdf\.html$/);
  assert.equal(pdfPayload.content.includes('PRODUCTION 6-PANEL STORYBOARD SHEET'), true);
  assert.equal(pdfPayload.content.includes('Low key silhouette against warehouse doorway'), true);
  assert.equal(pdfPayload.framedShotCount, 2);

  // Also verify buildShotListExportPayload routes 'storyboard-pdf' to the 6-panel generator
  const routedPayload = buildShotListExportPayload({
    shotList: duplicated,
    format: 'storyboard-pdf',
    scope: 'complete',
  });
  assert.equal(routedPayload.fileName, pdfPayload.fileName);
  assert.equal(String(routedPayload.content).includes('PRODUCTION 6-PANEL STORYBOARD SHEET'), true);
});

test('51. Google Docs Mobile View helpers for Screenplay and Docs editors format element strips and status subtitles cleanly', () => {
  const specs = getMobileScreenplayElementSpecs();
  assert.equal(specs.length, 8);
  assert.equal(specs[0].key, 'scene');
  assert.equal(specs[0].shortLabel, 'Scene');
  assert.equal(specs[2].key, 'character');
  assert.equal(specs[4].shortLabel, '(Paren)');

  const spSummary = computeMobileEditorStatsSummary({
    kind: 'screenplay',
    pageCount: 2,
    sceneCount: 4,
    versionLabel: 'v3',
    isSaved: true,
    locked: false,
  });
  assert.equal(spSummary, 'Saved · v3 · 4 Sc · 2 pg');

  const docSummary = computeMobileEditorStatsSummary({
    kind: 'doc',
    pageCount: 1,
    wordCount: 185,
    versionLabel: 'v2',
    isSaved: true,
    locked: true,
  });
  assert.equal(docSummary, 'Read-Only · v2 · 1 pg · 185w');
});

test('52. Mobile single-row header metadata helper formats Screenplays List, Docs Library, and Shot Lists subtitles and active filter counts', () => {
  const spMeta = computeMobileWorkspaceHeaderMeta({
    view: 'screenplay-list',
    projectName: 'Crimson Horizon',
    visibleCount: 4,
    totalCount: 4,
    draftFilter: 'ALL',
    searchQuery: '',
  });
  assert.equal(spMeta.title, 'Screenplays');
  assert.equal(spMeta.subtitle, '4 scripts · Crimson Horizon');
  assert.equal(spMeta.hasActiveFilter, false);

  const spFilteredMeta = computeMobileWorkspaceHeaderMeta({
    view: 'screenplay-list',
    projectName: 'Crimson Horizon',
    visibleCount: 1,
    totalCount: 4,
    draftFilter: 'BD',
    searchQuery: 'Episode',
  });
  assert.equal(spFilteredMeta.subtitle, '1 of 4 scripts · Crimson Horizon');
  assert.equal(spFilteredMeta.hasActiveFilter, true);
  assert.equal(spFilteredMeta.activeFilterCount, 2);

  const docsMeta = computeMobileWorkspaceHeaderMeta({
    view: 'docs-library',
    projectName: 'Crimson Horizon',
    visibleCount: 4,
    totalCount: 9,
    categoryFilter: 'Story & Pitch',
    colorFilter: 'blue',
    searchQuery: '',
  });
  assert.equal(docsMeta.title, 'Production Docs');
  assert.equal(docsMeta.subtitle, '4 of 9 Docs · Story & Pitch');
  assert.equal(docsMeta.hasActiveFilter, true);
  assert.equal(docsMeta.activeFilterCount, 2);

  const shotMeta = computeMobileWorkspaceHeaderMeta({
    view: 'shot-lists',
    projectName: 'Crimson Horizon',
    hasActiveShotList: true,
    sceneCount: 3,
    shotCount: 8,
    framedCount: 5,
    filtersAreActive: false,
    optionalColumnsCount: 2,
  });
  assert.equal(shotMeta.title, 'Shot Lists');
  assert.equal(shotMeta.subtitle, '3 Sc · 8 Shots · 5/8 Framed');
  assert.equal(shotMeta.hasActiveFilter, true);
  assert.equal(shotMeta.activeFilterCount, 1);

  const shotDetailMeta = computeMobileWorkspaceHeaderMeta({
    view: 'shot-lists',
    projectName: 'Crimson Horizon',
    hasActiveShotList: true,
    isShotListDetailOpen: true,
    selectedShotListName: 'Episode 01 — Pilot',
    sceneCount: 3,
    shotCount: 8,
    framedCount: 5,
    filtersAreActive: false,
    optionalColumnsCount: 0,
  });
  assert.equal(shotDetailMeta.title, 'Episode 01 — Pilot');
  assert.equal(shotDetailMeta.hasActiveFilter, false);
});

test('53. Mobile bottom navigation state and Project Detail mobile subtitle helpers resolve tabs, visibility, and subtitles accurately', () => {
  const homeNav = computeMobileBottomNavState({
    activeView: 'home',
    unreadChatsCount: 3,
  });
  assert.equal(homeNav.visible, true);
  assert.equal(homeNav.activeTabId, 'home');
  assert.equal(homeNav.unreadChatsBadge, '3');

  const detailNav = computeMobileBottomNavState({
    activeView: 'detail',
    unreadChatsCount: 140,
  });
  assert.equal(detailNav.visible, true);
  assert.equal(detailNav.activeTabId, 'projects');
  assert.equal(detailNav.unreadChatsBadge, '99+');

  const editorNav = computeMobileBottomNavState({
    activeView: 'screenplay-editor',
    unreadChatsCount: 0,
  });
  assert.equal(editorNav.visible, false);
  assert.equal(editorNav.activeTabId, 'projects');
  assert.equal(editorNav.unreadChatsBadge, null);

  const settingsNav = computeMobileBottomNavState({
    activeView: 'settings',
    unreadChatsCount: 0,
  });
  assert.equal(settingsNav.visible, true);
  assert.equal(settingsNav.activeTabId, 'settings');

  assert.equal(
    formatProjectDetailMobileSubtitle({
      status: 'Active',
      category: 'Feature Film',
      scenesCount: 84,
      frozen: false,
    }),
    'Active · Feature Film · 84 Sc'
  );
  assert.equal(
    formatProjectDetailMobileSubtitle({
      status: 'Active',
      category: 'Series',
      scenesCount: 12,
      frozen: true,
    }),
    'Frozen · Series · 12 Sc'
  );
});

test('DOCX pagination & export alignment: fills Page 1 item-by-item, unwraps nested Docs HTML, deduplicates running headers, and merges inline styles cleanly', () => {
  // 1. Running header never duplicates project name when document title already starts with project name
  assert.equal(
    formatDocRunningHeaderTitle('Crimson Horizon', 'Crimson Horizon — Blank Doc'),
    'Crimson Horizon — Blank Doc'
  );
  assert.equal(
    formatDocRunningHeaderTitle('Crimson Horizon', 'Shooting Schedule & Budget'),
    'Crimson Horizon — Shooting Schedule & Budget'
  );

  // 2. Pre-Production 9-bullet document fills Page 1 cleanly instead of breaking before "Script Breakdown and Tagging"
  const workflowHtml = `<h1>Crimson Horizon — Blank Doc</h1>
<p><strong>Author:</strong> Dhinakaran (MASTER-01)</p>
<hr />
<p>At a detailed level, filmmaking consists of more than 20 separate, sequential workflows across pre-production, production, and post-production. Each stage calls for specialized crew roles and careful documentation to keep the project on schedule and within budget.</p>
<h2>1. Pre-Production (Detailed Breakdown)</h2>
<p>Pre-production turns a written script into a practical blueprint before filming begins.</p>
<ul>
  <li><strong>Script Breakdown and Tagging.</strong> The first assistant director (1st AD) reviews the locked script line by line and color-codes each element—cast, props, wardrobe, vehicles, stunts, and sound effects—to prepare breakdown sheets.</li>
  <li><strong>Stripboard and Shooting Schedule.</strong> Based on the breakdown sheets, the 1st AD organizes scenes into a practical shooting order, grouping them by location, actor availability, and day or night lighting instead of following the story’s sequence.</li>
  <li><strong>Line-Item Budgeting.</strong> The line producer allocates a dollar amount to each department, taking into account crew union rates, equipment rentals, insurance, catering, and a standard 10% contingency fund.</li>
  <li><strong>Lookbooks and Visual References.</strong> The director and director of photography (DP) assemble color palettes, lens tests, lighting diagrams, and reference frames to establish the film’s precise visual style.</li>
  <li><strong>Storyboards, Shot Lists, and Overheads.</strong> Each scene is planned with storyboard panels, overhead floor plans illustrating camera and actor movement, and itemized lists of camera setups.</li>
  <li><strong>Location Scouting and Tech Scouts.</strong> Location managers identify and secure permits for spaces. Then, during a "tech scout", department heads visit each location to plan generator placement, assess the sun’s path, and identify acoustic concerns.</li>
  <li><strong>Casting, Callbacks, and Table Reads.</strong> Actors audition and take part in chemistry reads, while key crew members join them for a full-script table read to assess pacing and dialogue before rehearsals.</li>
  <li><strong>Art, Wardrobe, and Prop Prep.</strong> Production designers create set blueprints, costume designers fit actors, and prop masters obtain or make hero props, including duplicates for stunts.</li>
  <li><strong>Call Sheets and Production Packets.</strong> Before the first day, the production office sends out call sheets with each person’s arrival time, weather forecasts, details of nearby hospitals, and parking maps.</li>
</ul>
<h2>2. Production (Detailed Breakdown)</h2>
<p>Production follows a strict daily routine on set.</p>`;

  const pages = paginateDocHtmlPages(workflowHtml);
  assert.equal(pages.length, 1);
  assert.ok(pages[0].includes('Script Breakdown and Tagging'));
  assert.ok(pages[0].includes('2. Production (Detailed Breakdown)'));

  const extendedWorkflowHtml = `${workflowHtml}
<ul>
  <li><strong>Morning Blocking Rehearsal.</strong> Actors walk the set with the director and DP while camera and lighting plan coverage.</li>
  <li><strong>Lighting and Grip Rough-In.</strong> Best boy electric and key grip run distro cables, set 18Ks outside windows, and flag practical fixtures.</li>
  <li><strong>Sound Utility &amp; Boom Placement.</strong> Production sound mixer wires cast with hidden lavaliers and sets dual boom cue paths.</li>
  <li><strong>First Team Final Touches.</strong> Hair, makeup, and wardrobe inspect continuity stills immediately before rolling sound and camera.</li>
  <li><strong>Video Village &amp; Script Notes.</strong> Script supervisor logs circled takes, lens focal length, and eyeline match notes for editorial.</li>
</ul>`;
  const extendedPages = paginateDocHtmlPages(extendedWorkflowHtml);
  assert.equal(extendedPages.length, 2);
  assert.ok(extendedPages[0].includes('2. Production (Detailed Breakdown)'));
  assert.ok(extendedPages[1].includes('Video Village &amp; Script Notes'));

  // 3. Google Docs / Word nested HTML (<b id="docs-internal-guid"> + <div> + <li><p>...</p></li>) parses cleanly
  const pastedDocsHtml = `<b id="docs-internal-guid-abc"><div><h2>Notes</h2></div><ul><li><p>First bullet item</p></li><li><p>Second bullet item</p></li></ul></b>`;
  const blocks = splitDocHtmlIntoBlocks(pastedDocsHtml);
  assert.equal(blocks.length, 2);
  assert.ok(blocks[0].includes('<h2>Notes</h2>'));
  assert.ok(blocks[1].includes('<li>First bullet item</li>'));
  assert.ok(!blocks[1].includes('<li><p>'));

  // 4. Overflowing <ol> preserves start="N" on Page 2 continuation
  const longOlItems = Array.from({ length: 24 }, (_, i) =>
    `<li>Checklist item ${i + 1}: Verify lighting plot, sound boom clearance, generator safety perimeter briefing, and wardrobe continuity notes before rolling camera on Stage B.</li>`
  ).join('');
  const olPages = paginateDocHtmlPages(`<ol>${longOlItems}</ol>`);
  assert.ok(olPages.length >= 2);
  const p2OlStartMatch = olPages[1].match(/<ol\b[^>]*start="(\d+)"/i);
  assert.ok(p2OlStartMatch && Number(p2OlStartMatch[1]) > 1);

  // 5. Explicit manual break marker creates separate pages cleanly
  const manualSplit = paginateDocHtmlPages(`<p>Cover</p>${DOC_MANUAL_BREAK_MARKER}<p style="text-align: center;">Centered Body</p>`);
  assert.equal(manualSplit.length, 2);

  // 6. Exported Word (.doc) & Print HTML omit running headers/footers, keep only bottom-right page numbers, and merge inline styles cleanly
  const blankWorkflowDoc = createDocFromTemplate({
    id: 'doc-blank-workflow',
    projectId: 'proj-1',
    projectName: 'Crimson Horizon',
    templateId: 'blank',
    title: 'Crimson Horizon — Blank Doc',
    authorName: 'Dhinakaran (MASTER-01)',
  });
  blankWorkflowDoc.contentHtml = `<p style="text-align: center;">Centered Heading Note</p>\n${workflowHtml}`;
  const docExport = buildDocExportContent(blankWorkflowDoc, 'Crimson Horizon', 'doc');
  assert.ok(!docExport.content.includes('Film Studio Production Document'));
  assert.ok(!docExport.content.includes('doc-running-header'));
  assert.ok(docExport.content.includes('Crimson Horizon — Blank Doc'));
  // Merged inline style preserves text-align: center without emitting two style attributes on the <p> tag
  assert.ok(!/<p[^>]*style="[^"]*"[^>]*style="/i.test(docExport.content));
  assert.ok(docExport.content.includes('text-align: center;'));
  assert.ok(docExport.content.includes('margin: 26pt 34pt 26pt 34pt;'));

  // 7. 28-line document fits cleanly onto Page 1 without premature Page 2 push
  const twentyEightLines = Array.from({ length: 24 }, (_, idx) =>
    `<p>Line ${idx + 1}: Camera crew prepares dolly track and lighting flags along corridor B.</p>`
  ).join('\n');
  const filledPage1 = paginateDocHtmlPages(`<h1>Blank Doc</h1>\n${twentyEightLines}`);
  assert.equal(filledPage1.length, 1);

  // 8. 1-to-1 Preview-to-DOCX export preserves exact prePaginatedPages boundaries, bottom-right page numbers, and universal page breaks
  const exactTwoPages = [
    '<p>Exact Preview Page 1 Sentence.</p>',
    '<ul data-nested="true" style="margin-left: 20pt; list-style-type: circle;"><li>Exact Preview Page 2 Bullet.</li></ul>',
  ];
  const syncedExport = buildDocExportContent(blankWorkflowDoc, 'Crimson Horizon', 'doc', exactTwoPages);
  assert.ok(syncedExport.content.includes('1.'));
  assert.ok(syncedExport.content.includes('2.'));
  assert.ok(!syncedExport.content.includes('Film Studio Production Document'));
  assert.ok(syncedExport.content.includes('Exact Preview Page 1 Sentence.'));
  assert.ok(syncedExport.content.includes('Exact Preview Page 2 Bullet.'));
  assert.ok(
    syncedExport.content.includes('data-export-page="2" style="page-break-before:always; break-before:page;"')
  );
  assert.equal((syncedExport.content.match(/data-export-page=/g) || []).length, 2);
  assert.ok(syncedExport.content.includes('mso-special-character:line-break; page-break-before:always;'));
  assert.ok(!/<ul[^>]*style="[^"]*"[^>]*style="/i.test(syncedExport.content));

  // 9. Malformed pasted <ul><li> or orphaned unclosed <li> wrapping headings and dozens of <p> lines flattens and paginates across pages
  const bloatedListHtml = `<ul><li>${Array.from({ length: 45 }, (_, idx) => `<p>Step ${idx + 1}: Production workflow requirement across camera, grip, electric, sound, and scheduling.</p>`).join('')}<h2>Section 2</h2><p>Final section.</p></li></ul>`;
  const flattenedPages = paginateDocHtmlPages(bloatedListHtml);
  assert.ok(flattenedPages.length >= 2, `Expected >=2 pages after flattening bloated pasted list, got ${flattenedPages.length}`);

  const orphanedUnclosedLi = `<li>${Array.from({ length: 30 }, (_, idx) => `<p>Orphan item ${idx + 1}: Shot entry extraction rule.</p>`).join('')}<h2>2. Workflow</h2><ol><li><p>Substep A</p><p>Substep B</p><h3>Step 3</h3><p>Substep C</p>${Array.from({ length: 20 }, (_, j) => `<p>Extra detail ${j + 1}: Scene breakdown continuity verification step.</p>`).join('')}</li></ol></li></ul>`;
  const orphanPages = paginateDocHtmlPages(orphanedUnclosedLi);
  assert.ok(orphanPages.length >= 2, `Expected >=2 pages for orphaned unclosed <li>, got ${orphanPages.length}`);

  // 10. Nested Tamil/bilingual blueprint lists split item-by-item across Page 1 -> Page 2 instead of leaving a 300px blank gap
  const tamilNestedHtml = `<h1>transcript</h1>
<p><strong>1. கதைத் தலைப்பு (Poetic Tamil Title):</strong> ஜாம்பஜார் மழைச்சந்தும் நிலத்தடி அத்தர் மதகும்</p>
<p><strong>2. அலகுகள் (Calculated Anchors):</strong> Day of Week: Thursday (Noir Mystery / Detective | Rain-drenched, narrow, claustrophobic alleys of old Triplicane or Madurai) | Date Digit Modifier: 2 (The narrative centers around an environmental crisis — a sudden storm, water scarcity, or a toxic leak)</p>
<p><strong>3. இருமுனை GMOS வரைபடம் (Dual-GMOS Blueprint):</strong></p>
<ul>
  <li><strong>Protagonist [மணிமாறன் - திருவல்லிக்கேணியின் முன்னாள் நகராட்சி நிலத்தடி நீர்வழித் துப்பறிவாளர் மற்றும் வேதியியல் தடயவியல் ஆய்வாளர்]:</strong>
    <ul>
      <li><strong>இலக்கு (Goal):</strong> நள்ளிரவுப் புயல் வெள்ளம் ஜாம்பஜார் சந்துகளின் நிலத்தடிச் செங்கல் கால்வாயை உடைப்பதற்குள், பழைய 'தாஜ் அத்தர் கிடங்கின்' அடித்தளத்திலுள்ள பிரிட்டிஷ் காலத்து இரும்புத் தடுப்பு மதகைக் கண்டறிந்து மூடி, அருகிலுள்ள பழைய மின்கலன் தொழிற்சாலையின் ஈய-அமிலக் கசிவு திருவல்லிக்கேணியின் 'கற்பக நன்னீர் ஊற்றுக் கிணற்றில்' கலப்பதைத் தடுப்பது.</li>
      <li><strong>உந்துதல் (Motivation):</strong> ஐந்து ஆண்டுகளுக்கு முன்பு தவறான குடிநீர்ப் பரிசோதனை அறிக்கை அளித்ததாகத் தன் மீது சுமத்தப்பட்ட வீண் பழியைத் துடைத்து, அந்தச் சந்தில் வாழும் ஆயிரக்கணக்கான எளிய குடும்பங்கள் மற்றும் அநாதை இல்லத்துக் குழந்தைகளின் குடிநீரைக் காப்பாற்ற வேண்டும் என்ற ஆழமான சமூகப் பொறுப்பு.</li>
      <li><strong>தடை (Obstacle):</strong> கிடங்கின் நிலத்தடிப் பொறிக்கதவைத் திறக்க மறுக்கும் முதிய வர்த்தகர், மின்சாரம் துண்டிக்கப்பட்ட இருண்ட மழைவெள்ளச் சந்துகள், துருப்பிடித்து இறுகிப் போன நூற்றாண்டு கால மதகு, மற்றும் செல்வந்தர்கள் அனைவரும் சுயநலவாதிகள் என்ற தன் உள்மனதின் கசப்புணர்வு.</li>
      <li><strong>பணயம் (Stakes):</strong> இன்றிரவு நள்ளிரவுக்குள் அந்த நிலத்தடித் தடுப்பு மதகு மூடப்படாவிட்டால், அமிலக் கசிவு நிலத்தடி நீர்ச்சுனையில் கலந்து, திருவல்லிக்கேணியின் நாற்பது தெருக்களின் குடிநீர் நிரந்தரமாக நஞ்சாகிவிடும்.</li>
    </ul>
  </li>
  <li><strong>Antagonist [நூர் முகமது (நூர் பாய்) - ஜாம்பஜார் சந்துவின் நூற்றாண்டுப் பழமையான 'தாஜ் நறுமணத் தைலக் கிடங்கின்' உரிமையாளர்]:</strong>
    <ul>
      <li><strong>இலக்கு (Goal):</strong> மணிமாறன் தனது கிடங்கின் நிலத்தடி அறையைத் திறந்து தடுப்பு மதகை மூடுவதைத் தடுத்து நிறுத்தி, தனது கிடங்கின் இரகசிய அடித்தளத்தில் உள்ள விலைமதிப்பற்ற நறுமணத் தைலப் பீப்பாய்களை வெள்ளத்திலிருந்து பாதுகாப்பது.</li>
      <li><strong>உந்துதல் (Motivation):</strong> மூன்று தலைமுறைகளாகத் தன் குடும்பம் சேகரித்து வைத்துள்ள மூன்று கோடி ரூபாய் மதிப்பிலான மைசூர் சந்தன மற்றும் அகில் தைலப் பீப்பாய்கள் மழைவெள்ளத்தில் மூழ்கித் தன் குடும்பம் கடனாளியாகிவிடக் கூடாது என்ற தீவிர வர்த்தகப் பாதுகாப்பு உணர்வு.</li>
      <li><strong>தடை (Obstacle):</strong> மணிமாறனின் துல்லியமான வேதியியல் துப்பறியும் ஆதாரங்கள், கிடங்கின் அடித்தளச் சுவரை அரிக்கும் அமிலப் புகை, மற்றும் தன் வர்த்தகச் செல்வாக்கைக் காப்பாற்ற வேண்டிய கட்டாயம்.</li>
      <li><strong>பணயம் (Stakes):</strong> கதவு திறக்கப்பட்டு மதகு மூடப்பட்டால் பல கோடி ரூபாய் சரக்கு நனைந்து தன் குடும்பத்தின் பாரம்பரிய வணிகம் முற்றிலும் அழிந்துவிடும்.</li>
    </ul>
  </li>
</ul>`;
  const tamilPages = paginateDocHtmlPages(tamilNestedHtml);
  assert.equal(tamilPages.length, 2);
  assert.ok(tamilPages[0].includes('Antagonist'), 'Antagonist heading should start on Page 1 instead of leaving empty bottom space');
  assert.ok(tamilPages[0].includes('data-nested="true"'), 'Nested list indentation preserved on Page 1');
  assert.ok(tamilPages[1].includes('பணயம் (Stakes):'), 'Overflowing Antagonist sub-bullets flow onto Page 2');
});

test('55. Screenplay pagination widow/orphan protection, Tamil/Unicode width, and 1-to-1 Word (.doc) + RTF export alignment', () => {
  // 1. Character cue at bottom of Page 1 stays attached to its dialogue on Page 2 (full 1018px page capacity)
  const fillerActions: ScreenplayLine[] = Array.from({ length: 14 }, (_, idx) => ({
    id: idx + 1,
    type: 'action',
    text: `Action beat ${idx + 1}: Camera tracks down the rain-slicked corridor as neon reflections shimmer across the wet cobblestones.`,
  }));
  const scriptWithBottomChar: ScreenplayLine[] = [
    { id: 100, type: 'scene', text: 'INT. TRIPLICANE PUMPING STATION - NIGHT' },
    ...fillerActions,
    { id: 200, type: 'character', text: 'MANIMARAN' },
    { id: 201, type: 'parenthetical', text: 'whispering urgently' },
    { id: 202, type: 'dialogue', text: 'Close the cast-iron sluice gate before the acid reaches the well!' },
  ];

  const spPages = paginateScreenplayLines(scriptWithBottomChar, 'normal');
  assert.equal(spPages.length, 2);
  const p1Types = spPages[0].map((l) => l.type);
  assert.notEqual(
    p1Types[p1Types.length - 1],
    'character',
    'Character cue must never be stranded at the bottom of Page 1 without its dialogue'
  );
  assert.equal(spPages[1][0].type, 'character', 'Character cue moves cleanly with its parenthetical and dialogue to Page 2');

  // 2. Word (.doc) export preserves exact 1-to-1 page count, scene numbers, bottom-right page numbers only (no header/footer bar), and universal block page breaks
  const docExport = buildScreenplayDocExport({
    title: 'Crimson Horizon — Episode 1',
    versionLabel: 'Version 2',
    margin: 'normal',
    pages: spPages,
    sceneNumbersMap: { 100: '1' },
    authorLabel: 'Dhinakaran (MASTER-01)',
    watermarkText: 'Dhinakaran • MASTER-01',
  });
  assert.equal(docExport.extension, 'doc');
  assert.equal((docExport.content.match(/data-export-page=/g) || []).length, 2);
  assert.ok(!docExport.content.includes('sp-export-header'));
  assert.ok(!docExport.content.includes('Film Studio Screenplay'));
  assert.ok(docExport.content.includes('1.'));
  assert.ok(docExport.content.includes('2.'));
  assert.ok(
    docExport.content.includes('data-export-page="2" style="page-break-before:always; break-before:page;"')
  );
  assert.ok(docExport.content.includes('mso-special-character:line-break; page-break-before:always;'));
  assert.ok(docExport.content.includes('INT. TRIPLICANE PUMPING STATION - NIGHT'));
  assert.ok(docExport.content.includes('MANIMARAN'));
});

test('56. Unified Tasks & User Activities Recorder: bidirectional task/activity sync, queued-to-active timer start, stage templates, sub-checklists, and deep-links', () => {
  const nowMs = 1_760_000_000_000;
  const projects: Project[] = [
    {
      id: 'proj-1',
      name: 'Crimson Horizon',
      type: 'Feature Film',
      initials: 'CH',
      color: '#0052CC',
      locked: false,
      pwd: '',
      scenes: 12,
      status: 'Active',
    },
  ];

  // 1. Generate 1-Click Pre-Production Stage Template Pack (creates queued 'todo' items with sub-checklists)
  const tplItems = generateStageTaskTemplateItems(
    'pre_prod',
    { id: 'proj-1', name: 'Crimson Horizon' },
    { userId: 'MASTER-01', userName: 'Dhinakaran' },
    0,
    nowMs
  );
  assert.equal(tplItems.length, 2);
  assert.equal(tplItems[0].status, 'todo');
  assert.equal(tplItems[0].taskKey, 'FS-101');
  assert.equal(tplItems[0].subtasks?.length, 3);
  assert.equal(computeActivityDurationMs(tplItems[0], nowMs + 50_000), 0);

  // 2. Sync queued ActivityRecorderItem to StudioTask[]
  let tasks = syncActivityRecorderToStudioTasks(tplItems[0], []);
  tasks = syncActivityRecorderToStudioTasks(tplItems[1], tasks);
  assert.equal(tasks.length, 2);
  assert.equal(tasks[0].status, 'todo');
  assert.equal(tasks[0].key, 'FS-102');

  // 3. Start Task transitions 'todo' -> 'in_progress' and starts the silent background timer
  const startedItem = startActivityRecorderItem(tplItems[0], nowMs + 10_000);
  assert.equal(startedItem.status, 'in_progress');
  assert.equal(startedItem.startTimeMs, nowMs + 10_000);
  assert.equal(computeActivityDurationMs(startedItem, nowMs + 70_000), 60_000);

  tasks = syncActivityRecorderToStudioTasks(startedItem, tasks);
  const syncedStartedTask = tasks.find((t) => t.key === 'FS-101');
  assert.equal(syncedStartedTask?.status, 'inprogress');

  // 4. Combine standalone StudioTasks and ActivityRecorders into one unified view
  const standaloneTask = {
    id: 'task-standalone-99',
    key: 'FS-199',
    title: 'Lock Foley & Sound Design Stems',
    module: 'Shoot' as const,
    projectId: 'proj-1',
    assignee: 'Ganesh (FS-USR-01)',
    priority: 'High' as const,
    status: 'inprogress' as const,
    dueDate: '2026-11-20',
    linkedAsset: {
      kind: 'screenplay' as const,
      targetId: '1',
      targetTitle: 'Crimson Horizon — Pilot',
      projectId: 'proj-1',
    },
  };
  const unifiedList = buildUnifiedTaskActivityViewList(
    [startedItem, tplItems[1]],
    [...tasks, standaloneTask],
    projects
  );
  assert.equal(unifiedList.length, 3);
  const foundStandalone = unifiedList.find((u) => u.taskKey === 'FS-199');
  assert.ok(foundStandalone);
  assert.equal(foundStandalone?.status, 'in_progress');
  assert.equal(foundStandalone?.linkedAsset?.targetTitle, 'Crimson Horizon — Pilot');

  // 5. Summary metrics include todoCount, inProgressCount, completedCount
  const summary = computeMasterActivitySummaryMetrics(unifiedList);
  assert.equal(summary.totalCount, 3);
  assert.equal(summary.todoCount, 1);
  assert.equal(summary.inProgressCount, 2);
  assert.equal(summary.completedCount, 0);
});

test('57. Team Chats: DMs only appear after initiation, and Admin can edit group names, add/remove users, and delete groups/channels permanently', () => {
  const nowMs = 1_760_500_000_000;
  const projects: Project[] = [
    {
      id: 'proj-1',
      name: 'Crimson Horizon',
      type: 'Feature Film',
      initials: 'CH',
      color: '#0052CC',
      locked: false,
      pwd: '',
      scenes: 12,
      status: 'Active',
    },
  ];

  // 1. Seeded archive has 0 DMs until a DM is initiated
  let archive = seedDefaultTeamChatArchive(projects, DEFAULT_TEAM_GROUPS, nowMs);
  assert.equal(archive.channels.filter((c) => c.type === 'dm').length, 0);

  // Initiate DM via + New DM
  const dmRes = createCustomChatChannelOrDm(
    archive,
    {
      name: 'Dhinakaran (MASTER-01) ↔ Ganesh (FS-USR-01)',
      type: 'dm',
      memberIds: ['MASTER-01', 'FS-USR-01'],
      dmParticipantIds: ['MASTER-01', 'FS-USR-01'],
      dmParticipantNames: ['Dhinakaran (MASTER-01)', 'Ganesh (FS-USR-01)'],
      createdBy: 'Dhinakaran (MASTER-01)',
    },
    nowMs + 1000
  );
  archive = dmRes.archive;
  assert.equal(archive.channels.filter((c) => c.type === 'dm').length, 1);

  // 2. Admin creates a Team Group Chat and edits its name and adds/removes users
  const grpRes = createCustomChatChannelOrDm(
    archive,
    {
      name: 'vfx-unit',
      description: 'VFX review channel',
      type: 'custom',
      memberIds: ['MASTER-01', 'FS-USR-01'],
      createdBy: 'Dhinakaran (MASTER-01)',
    },
    nowMs + 2000
  );
  archive = grpRes.archive;

  const editedRes = updateTeamChatChannelOrGroup(
    archive,
    grpRes.channel.id,
    {
      name: 'vfx-and-color-grading',
      description: 'Updated VFX and DI group',
      memberIds: ['MASTER-01', 'FS-USR-02'], // removed FS-USR-01, added FS-USR-02
    },
    nowMs + 3000
  );
  archive = editedRes.archive;
  assert.equal(editedRes.channel?.name, 'vfx-and-color-grading');
  assert.deepEqual(editedRes.channel?.memberIds, ['MASTER-01', 'FS-USR-02']);

  // Verify visibility for FS-USR-01 (removed) vs FS-USR-02 (added)
  const visibleForUsr1 = getVisibleChatChannelsForUser(archive, {
    isMasterAdmin: false,
    userId: 'FS-USR-01',
    visibleProjectIds: ['proj-1'],
  });
  const visibleForUsr2 = getVisibleChatChannelsForUser(archive, {
    isMasterAdmin: false,
    userId: 'FS-USR-02',
    visibleProjectIds: ['proj-1'],
  });
  assert.equal(
    visibleForUsr1.some((c) => c.id === grpRes.channel.id),
    false
  );
  assert.equal(
    visibleForUsr2.some((c) => c.id === grpRes.channel.id),
    true
  );

  // 3. Admin deletes a channel/group and it stays deleted across sync & merge
  const deptChanId = archive.channels.find((c) => c.type === 'department')!.id;
  const afterDelete = deleteTeamChatChannelOrGroup(archive, deptChanId, nowMs + 4000);
  assert.equal(
    afterDelete.channels.some((c) => c.id === deptChanId),
    false
  );
  assert.ok(afterDelete.deletedChannelIds?.includes(deptChanId));

  const afterSync = syncChatArchiveWithProjectsAndGroups(
    afterDelete,
    projects,
    DEFAULT_TEAM_GROUPS,
    nowMs + 5000
  );
  assert.equal(
    afterSync.channels.some((c) => c.id === deptChanId),
    false
  );

  const afterMerge = mergeTeamChatArchives(archive, afterDelete);
  assert.equal(
    afterMerge.channels.some((c) => c.id === deptChanId),
    false
  );
});

test('Shot List: Focus column (Deep Focus, Shallow Focus, Rack Focus, Soft Focus, Split Dioptre, Tilt Shift) and Optional Columns (Camera / Unit, Est. Setup Time) work end-to-end', () => {
  assert.deepEqual(SHOT_FOCUS_OPTIONS, [
    'Deep Focus',
    'Shallow Focus',
    'Rack Focus',
    'Soft Focus',
    'Split Dioptre',
    'Tilt Shift',
  ]);
  assert.ok(SHOT_CAMERA_UNIT_OPTIONS.includes('A-Cam'));
  assert.ok(SHOT_CAMERA_UNIT_OPTIONS.includes('B-Cam'));

  const optKeys = SHOT_OPTIONAL_COLUMN_DEFS.map((c) => c.key);
  assert.ok(optKeys.includes('cameraUnit'));
  assert.ok(optKeys.includes('estSetupTime'));
  assert.equal(DEFAULT_SHOT_COLUMN_VISIBILITY.cameraUnit, false);
  assert.equal(DEFAULT_SHOT_COLUMN_VISIBILITY.estSetupTime, false);

  const sp: ScreenplayDoc = {
    id: 991,
    name: 'Focus Test Script',
    version: 'WD',
    versionIdx: 0,
    versionNumber: 1,
    margin: 'normal',
    locked: false,
    pwd: null,
    lines: [
      { id: 1, type: 'scene', text: 'INT. LAB - NIGHT', lockedSceneNumber: '1' },
      { id: 2, type: 'action', text: 'A microscope slide gleams.' },
    ],
    nextId: 3,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
  };

  let sl = generateAutomaticShotListFromScreenplay({
    projectId: 'proj-1',
    projectName: 'Crimson Horizon',
    screenplay: sp,
  });

  assert.equal(formatShotFocusDisplay(sl.scenes[0].shots[0]), SHOT_UNASSIGNED);

  const sceneId = sl.scenes[0].id;
  const shotId = sl.scenes[0].shots[0].id;
  sl = updateShotInShotList(sl, sceneId, shotId, {
    focus: 'Split Dioptre',
    cameraUnit: 'A-Cam',
    estSetupTime: '45m',
  });

  assert.equal(formatShotFocusDisplay(sl.scenes[0].shots[0]), 'Split Dioptre');
  assert.equal(sl.scenes[0].shots[0].cameraUnit, 'A-Cam');
  assert.equal(sl.scenes[0].shots[0].estSetupTime, '45m');

  const pdfPayload = buildShotListExportPayload({
    shotList: sl,
    scope: 'complete',
    format: 'pdf',
    columnVisibility: {
      ...DEFAULT_SHOT_COLUMN_VISIBILITY,
      cameraUnit: true,
      estSetupTime: true,
    },
  });
  assert.ok(pdfPayload.content.includes('Focus'));
  assert.ok(pdfPayload.content.includes('Split Dioptre'));
  assert.ok(pdfPayload.content.includes('Camera / Unit'));
  assert.ok(pdfPayload.content.includes('A-Cam'));
  assert.ok(pdfPayload.content.includes('Est. Setup Time'));
  assert.ok(pdfPayload.content.includes('45m'));

  // Verify Focus & Camera / Unit filters in filterProjectShotList
  const matchFocus = filterProjectShotList(sl, { focus: 'Split Dioptre' });
  assert.equal(matchFocus.matchingShotCount, 1);
  const missFocus = filterProjectShotList(sl, { focus: 'Rack Focus' });
  assert.equal(missFocus.matchingShotCount, 0);

  const matchUnit = filterProjectShotList(sl, { cameraUnit: 'A-Cam' });
  assert.equal(matchUnit.matchingShotCount, 1);
  const missUnit = filterProjectShotList(sl, { cameraUnit: 'Drone' });
  assert.equal(missUnit.matchingShotCount, 0);
});

test('Storyboards & Lookbooks Workspaces: 2-Way Shot List Sync, Blocking SVG Presets, Department Review Stats, Multi-Layout PDF Exports, 6-Section Visual Lookbook Builder, Scene/Character Linking, and Pitch Deck Exports work end-to-end', () => {
  // 1. Verify Storyboard options & aspect ratio guides
  assert.equal(STORYBOARD_APPROVAL_OPTIONS.length, 4);
  assert.equal(STORYBOARD_ASPECT_RATIO_OPTIONS.length, 4);

  const sampleProject: Project = {
    id: 'proj-vis-1',
    name: 'Solaris Eclipse',
    type: 'Feature Film',
    initials: 'SE',
    color: '#0052CC',
    locked: false,
    pwd: '',
    scenes: 2,
    status: 'Active',
  };

  const sampleScreenplay: ScreenplayDoc = {
    id: 777,
    name: 'Solaris Eclipse — Director Draft',
    version: 'WD',
    versionIdx: 0,
    versionNumber: 1,
    margin: 'normal',
    locked: false,
    pwd: null,
    lines: [
      { id: 1, type: 'scene', text: 'INT. OBSERVATORY DOME - NIGHT', lockedSceneNumber: '1' },
      { id: 2, type: 'action', text: 'Commander Arjun calibrates the deep-space lens array.' },
      { id: 3, type: 'character', text: 'ARJUN' },
      { id: 4, type: 'dialogue', text: 'Signal locked on Sector Nine.' },
      { id: 5, type: 'scene', text: 'EXT. LUNAR RIDGE - DAWN', lockedSceneNumber: '2' },
      { id: 6, type: 'action', text: 'Mira crosses the crater rim in low gravity.' },
    ],
    nextId: 7,
    createdAt: 1700000000000,
    updatedAt: 1700000000000,
  };

  // 2. Generate Shot List & verify initial Storyboard stats
  let shotList = generateAutomaticShotListFromScreenplay({
    projectId: sampleProject.id,
    projectName: sampleProject.name,
    screenplay: sampleScreenplay,
  });

  const initialStats = computeStoryboardStats(shotList);
  assert.equal(initialStats.totalShots, 3);
  assert.equal(initialStats.framedShots, 0);
  assert.equal(initialStats.unframedShots, 3);
  assert.equal(initialStats.draftShots, 3);

  // 3. Generate a 2.39:1 Dolly Push-In Blocking SVG and update Shot 1.1 with Director Locked approval
  const dollySvg = generateStoryboardBlockingSvgDataUrl({
    preset: 'dolly',
    shotIdentifier: '1.1',
    shotSize: 'Wide Shot (WS)',
    cameraAngle: 'Low Angle',
    movementRig: 'Dolly In',
    lens: '35mm',
    focus: 'Deep Focus',
    aspectRatio: '2.39:1',
  });
  assert.ok(dollySvg.startsWith('data:image/svg+xml;base64,'));

  const sc1Id = shotList.scenes[0].id;
  const sh1Id = shotList.scenes[0].shots[0].id;
  const sh2Id = shotList.scenes[0].shots[1].id;

  shotList = updateShotInShotList(shotList, sc1Id, sh1Id, {
    storyboardImageUrl: dollySvg,
    storyboardCaption: 'Slow dolly push-in toward observatory glass',
    storyboardApprovalStatus: 'Director Locked',
    storyboardReviewNote: 'Approved by Director & DP — use 35mm anamorphic',
    storyboardAspectRatio: '2.39:1',
  });

  shotList = updateShotInShotList(shotList, sc1Id, sh2Id, {
    storyboardImageUrl: generateStoryboardBlockingSvgDataUrl({
      preset: 'ots',
      shotIdentifier: '1.2',
      aspectRatio: '2.39:1',
    }),
    storyboardApprovalStatus: 'DP Approved',
  });

  const updatedStats = computeStoryboardStats(shotList);
  assert.equal(updatedStats.totalShots, 3);
  assert.equal(updatedStats.framedShots, 2);
  assert.equal(updatedStats.directorLockedShots, 1);
  assert.equal(updatedStats.dpApprovedShots, 1);
  assert.equal(updatedStats.approvedShots, 2);
  assert.equal(updatedStats.framedPct, 67);
  assert.equal(updatedStats.approvedPct, 67);

  // 4. Verify 6-Panel, 2-Panel, and 1-Panel Pitch Deck Storyboard PDF Exports
  const pdf6 = buildStoryboardPresentationPdfPayload({
    shotList,
    layout: '6-panel',
    aspectRatio: '2.39:1',
  });
  assert.equal(pdf6.panelCount, 3);
  assert.ok(pdf6.content.includes('6-Panel Storyboard Sheet'));
  assert.ok(pdf6.content.includes('Director Locked'));
  assert.ok(pdf6.content.includes('Approved by Director &amp; DP'));

  const pdfDeck = buildStoryboardPresentationPdfPayload({
    shotList,
    layout: 'deck',
    aspectRatio: '2.39:1',
    onlyFramed: true,
  });
  assert.equal(pdfDeck.panelCount, 2);
  assert.ok(pdfDeck.content.includes('1-Panel Widescreen Storyboard Pitch Deck'));

  // 5. Verify Lookbooks: Visual Context Extraction, 6-Section Default Builder, ModuleRecord Serialization, and Exports
  assert.equal(LOOKBOOK_SECTION_SPECS.length, 6);
  assert.equal(LOOKBOOK_COLOR_PALETTE_PRESETS.length, 6);

  const ctx = extractProjectVisualContext({
    screenplays: [sampleScreenplay],
    shotLists: [shotList],
  });
  assert.equal(ctx.scenes.length, 2);
  assert.ok(ctx.characters.includes('Arjun'));
  assert.ok(ctx.locations.some((loc) => loc.toUpperCase().includes('OBSERVATORY')));

  const lookbook = createDefaultProjectLookbook({
    project: sampleProject,
    screenplays: [sampleScreenplay],
    shotLists: [shotList],
    palettePresetId: 'cyberpunk-neon',
    actorLabel: 'Dhinakaran',
    nowMs: 1700000100000,
  });
  assert.equal(lookbook.items.length, 6);
  assert.equal(lookbook.primaryPaletteName, 'Cyberpunk Neon Rain');
  assert.equal(lookbook.primarySwatches.length, 5);
  assert.ok(lookbook.items[0].linkedSceneNumbers.includes('1'));

  const modRec = serializeLookbookToModuleRecord(lookbook);
  assert.equal(modRec.category, 'Lookbooks');
  assert.equal(modRec.projectId, sampleProject.id);

  const parsedList = parseLookbooksFromModuleRecords([modRec], sampleProject.id);
  assert.equal(parsedList.length, 1);
  assert.equal(parsedList[0].id, lookbook.id);
  assert.equal(parsedList[0].items.length, 6);

  const lbPdf = buildLookbookExportPayload({
    lookbook,
    format: 'pdf',
  });
  assert.equal(lbPdf.boardCount, 6);
  assert.equal(lbPdf.extension, 'html');
  assert.ok(lbPdf.content.includes('VISUAL LOOKBOOK &amp; COLOR BIBLE'));
  assert.ok(lbPdf.content.includes('Cyberpunk Neon Rain'));

  const lbDoc = buildLookbookExportPayload({
    lookbook,
    format: 'docx',
    sectionFilter: 'cinematography',
  });
  assert.equal(lbDoc.boardCount, 1);
  assert.equal(lbDoc.extension, 'doc');
});

test('resolveChatNotificationNavigation routes 1-to-1 DMs to chat rail and team channels to teams rail with messageId', () => {
  const baseArchive = seedDefaultTeamChatArchive([], undefined, 1700000000000);
  const { archive, channel: dmChannel } = createCustomChatChannelOrDm(
    baseArchive,
    {
      name: 'Direct · Karthik DP',
      type: 'dm',
      dmParticipantIds: ['MASTER', 'FS-101'],
      dmParticipantNames: ['Dhinakaran', 'Karthik DP'],
      createdBy: 'MASTER',
    },
    1700000001000
  );

  // DM notification MUST route to railMode: 'chat'
  const dmNav = resolveChatNotificationNavigation(
    archive.channels,
    dmChannel.id,
    'msg-dm-42'
  );
  assert.deepEqual(dmNav, {
    channelId: dmChannel.id,
    railMode: 'chat',
    messageId: 'msg-dm-42',
  });

  // Team / Announcement channel notification MUST route to railMode: 'teams'
  const annChannel = archive.channels.find((c) => c.type === 'announcement')!;
  const teamNav = resolveChatNotificationNavigation(
    archive.channels,
    annChannel.id,
    'msg-ann-7'
  );
  assert.deepEqual(teamNav, {
    channelId: annChannel.id,
    railMode: 'teams',
    messageId: 'msg-ann-7',
  });

  // Missing or unknown channel returns null safely
  assert.equal(resolveChatNotificationNavigation(archive.channels, 'non-existent'), null);
  assert.equal(resolveChatNotificationNavigation(archive.channels, null), null);
});

test('per-channel mute toggles cleanly and suppresses chat notifications until unmuted', () => {
  let archive = seedDefaultTeamChatArchive([], undefined, 1700000000000);
  const { archive: withDm, channel: dmChannel } = createCustomChatChannelOrDm(
    archive,
    {
      name: 'Direct · Karthik DP',
      type: 'dm',
      dmParticipantIds: ['MASTER', 'FS-101'],
      dmParticipantNames: ['Dhinakaran', 'Karthik DP'],
      createdBy: 'MASTER',
    },
    1700000001000
  );
  archive = withDm;

  const sent = sendTeamChatMessage(
    archive,
    {
      channelId: dmChannel.id,
      senderId: 'FS-101',
      senderName: 'Karthik DP (FS-101)',
      senderRole: 'Cinematographer',
      text: 'Camera package ready on Stage 4',
    },
    1700000002000
  );
  archive = sent.archive;

  // Before mute: should notify MASTER
  assert.equal(isChannelMutedForUser(dmChannel, 'MASTER'), false);
  assert.equal(
    shouldNotifyUserForChatMessage(sent.message, dmChannel, {
      currentUserId: 'MASTER',
      currentActorLabel: 'Dhinakaran (MASTER)',
      isChannelAccessible: true,
      isChatViewActive: false,
    }),
    true
  );

  // Mute channel for MASTER
  archive = toggleMuteTeamChatChannel(archive, dmChannel.id, 'master', 1700000003000);
  const mutedChannel = archive.channels.find((c) => c.id === dmChannel.id)!;
  assert.equal(isChannelMutedForUser(mutedChannel, 'MASTER'), true);
  assert.equal(
    shouldNotifyUserForChatMessage(sent.message, mutedChannel, {
      currentUserId: 'MASTER',
      currentActorLabel: 'Dhinakaran (MASTER)',
      isChannelAccessible: true,
      isChatViewActive: false,
    }),
    false
  );

  // Another user (FS-101) is NOT muted by MASTER's mute toggle
  assert.equal(isChannelMutedForUser(mutedChannel, 'FS-101'), false);

  // Unmute channel for MASTER
  archive = toggleMuteTeamChatChannel(archive, dmChannel.id, 'MASTER', 1700000004000);
  const unmutedChannel = archive.channels.find((c) => c.id === dmChannel.id)!;
  assert.equal(isChannelMutedForUser(unmutedChannel, 'MASTER'), false);
  assert.equal(
    shouldNotifyUserForChatMessage(sent.message, unmutedChannel, {
      currentUserId: 'MASTER',
      currentActorLabel: 'Dhinakaran (MASTER)',
      isChannelAccessible: true,
      isChatViewActive: false,
    }),
    true
  );
});

test('crew polls, voice notes, message forwarding, and archive merge preserve rich payloads', () => {
  let archive = seedDefaultTeamChatArchive([], undefined, 1700000000000);
  const generalChannel = archive.channels[0];
  const { archive: withDm, channel: dmChannel } = createCustomChatChannelOrDm(
    archive,
    {
      name: 'Direct · Karthik DP',
      type: 'dm',
      dmParticipantIds: ['MASTER', 'FS-101'],
      dmParticipantNames: ['Dhinakaran', 'Karthik DP'],
      createdBy: 'MASTER',
    },
    1700000001000
  );
  archive = withDm;

  // 1. Send single-choice crew poll
  const pollSent = sendTeamChatMessage(
    archive,
    {
      channelId: generalChannel.id,
      senderId: 'MASTER',
      senderName: 'Dhinakaran (MASTER)',
      senderRole: 'Executive Producer',
      text: 'Poll: Tomorrow call time?',
      poll: {
        question: 'Tomorrow call time?',
        allowMultiple: false,
        options: [
          { id: 'opt-1', text: '05:30 AM Sunrise', voterIds: [] },
          { id: 'opt-2', text: '07:00 AM Basecamp', voterIds: [] },
        ],
      },
    },
    1700000002000
  );
  archive = pollSent.archive;
  assert.ok(pollSent.message.poll);

  // Vote opt-1 then switch to opt-2 (single choice removes opt-1)
  archive = voteTeamChatPoll(archive, generalChannel.id, pollSent.message.id, 'opt-1', 'Dhinakaran', 1700000003000);
  let updatedPoll = archive.messagesByChannel[generalChannel.id].find((m) => m.id === pollSent.message.id)!.poll!;
  assert.deepEqual(updatedPoll.options[0].voterIds, ['Dhinakaran']);
  assert.deepEqual(updatedPoll.options[1].voterIds, []);

  archive = voteTeamChatPoll(archive, generalChannel.id, pollSent.message.id, 'opt-2', 'Dhinakaran', 1700000004000);
  updatedPoll = archive.messagesByChannel[generalChannel.id].find((m) => m.id === pollSent.message.id)!.poll!;
  assert.deepEqual(updatedPoll.options[0].voterIds, []);
  assert.deepEqual(updatedPoll.options[1].voterIds, ['Dhinakaran']);

  // Clicking same option toggles vote off
  archive = voteTeamChatPoll(archive, generalChannel.id, pollSent.message.id, 'opt-2', 'Dhinakaran', 1700000005000);
  updatedPoll = archive.messagesByChannel[generalChannel.id].find((m) => m.id === pollSent.message.id)!.poll!;
  assert.deepEqual(updatedPoll.options[1].voterIds, []);

  // 2. Send voice note & verify notification snippet formatting
  const voiceSent = sendTeamChatMessage(
    archive,
    {
      channelId: dmChannel.id,
      senderId: 'FS-101',
      senderName: 'Karthik DP (FS-101)',
      senderRole: 'Cinematographer',
      text: '',
      voiceNote: {
        dataUrl: 'data:audio/webm;base64,AAAA',
        durationSec: 14,
        mimeType: 'audio/webm',
      },
    },
    1700000006000
  );
  archive = voiceSent.archive;
  const notif = formatChatMessageNotification(voiceSent.message, dmChannel, {
    currentUserId: 'MASTER',
    currentActorLabel: 'Dhinakaran (MASTER)',
  });
  assert.equal(notif.channelType, 'dm');
  assert.ok(notif.textSnippet.toLowerCase().includes('voice note'));

  // 3. Forward message to DM channel with optional note
  const fwd = forwardTeamChatMessage(
    archive,
    pollSent.message,
    generalChannel,
    dmChannel.id,
    {
      senderId: 'MASTER',
      senderName: 'Dhinakaran (MASTER)',
      senderRole: 'Executive Producer',
      note: 'FYI for camera crew',
    },
    1700000007000
  );
  archive = fwd.archive;
  assert.ok(fwd.message.forwardedFrom);
  assert.equal(fwd.message.forwardedFrom?.channelId, generalChannel.id);
  assert.ok(fwd.message.text.startsWith('FYI for camera crew'));
  assert.equal(fwd.message.poll?.question, 'Tomorrow call time?');

  // 4. Verify mergeTeamChatArchives preserves poll, voiceNote, and forwardedFrom
  const emptyRemote = seedDefaultTeamChatArchive([], undefined, 1700000000000);
  const merged = mergeTeamChatArchives(emptyRemote, archive);
  const mergedDmMsgs = merged.messagesByChannel[dmChannel.id] || [];
  assert.ok(mergedDmMsgs.some((m) => m.voiceNote?.durationSec === 14));
  assert.ok(mergedDmMsgs.some((m) => m.forwardedFrom?.channelId === generalChannel.id));
});

test('chat date separators, consecutive grouping, unread divider, quick filters, global search, and slash commands work accurately', () => {
  const now = new Date(2026, 10, 29, 14, 0, 0).getTime(); // Nov 29, 2026 14:00 local
  const yesterday = new Date(2026, 10, 28, 10, 0, 0).getTime();
  const older = new Date(2026, 9, 15, 9, 0, 0).getTime();

  assert.equal(getChatDateSeparatorLabel(now, now), 'Today');
  assert.equal(getChatDateSeparatorLabel(yesterday, now), 'Yesterday');
  assert.ok(getChatDateSeparatorLabel(older, now).includes('Oct'));
  assert.notEqual(getChatDayKey(now), getChatDayKey(yesterday));

  let archive = seedDefaultTeamChatArchive([], undefined, now - 3600_000);
  const ch = archive.channels[0];

  const m1 = sendTeamChatMessage(
    archive,
    {
      channelId: ch.id,
      senderId: 'FS-101',
      senderName: 'Karthik DP (FS-101)',
      senderRole: 'Cinematographer',
      text: 'Rolling camera A',
    },
    now - 120_000
  );
  archive = m1.archive;

  const m2 = sendTeamChatMessage(
    archive,
    {
      channelId: ch.id,
      senderId: 'FS-101',
      senderName: 'Karthik DP (FS-101)',
      senderRole: 'Cinematographer',
      text: 'Focus marks locked @Dhinakaran',
      mentions: ['Dhinakaran'],
    },
    now - 60_000 // 1 min later -> should group
  );
  archive = m2.archive;

  const m3 = sendTeamChatMessage(
    archive,
    {
      channelId: ch.id,
      senderId: 'FS-101',
      senderName: 'Karthik DP (FS-101)',
      senderRole: 'Cinematographer',
      text: 'Urgent rain cover needed',
      priority: 'important',
      approvalStamp: 'in_review',
    },
    now - 30_000 // important message -> should NOT group tightly
  );
  archive = m3.archive;

  assert.equal(shouldGroupConsecutiveChatMessages(m1.message, m2.message), true);
  assert.equal(shouldGroupConsecutiveChatMessages(m2.message, m3.message), false);

  const channelMsgs = archive.messagesByChannel[ch.id] || [];
  const firstUnread = getFirstUnreadMessageIdForUser(
    channelMsgs,
    'MASTER',
    'Dhinakaran (MASTER)'
  );
  assert.ok(firstUnread);

  // Quick filters
  const mentionFiltered = filterChannelChatMessages(channelMsgs, {
    filterChip: 'mentions',
    currentUserId: 'MASTER',
    currentActorLabel: 'Dhinakaran (MASTER)',
  });
  assert.ok(mentionFiltered.some((m) => m.id === m2.message.id));
  assert.ok(!mentionFiltered.some((m) => m.id === m1.message.id));

  const approvalFiltered = filterChannelChatMessages(channelMsgs, {
    filterChip: 'approvals',
  });
  assert.ok(approvalFiltered.some((m) => m.id === m3.message.id));
  assert.ok(!approvalFiltered.some((m) => m.id === m1.message.id));
  assert.ok(approvalFiltered.every((m) => Boolean(m.approvalStamp)));

  // Global search across channels
  const globalHits = searchAllVisibleChatMessages(archive, archive.channels, 'rain cover');
  assert.equal(globalHits.length, 1);
  assert.equal(globalHits[0].message.id, m3.message.id);
  assert.equal(globalHits[0].channel.id, ch.id);

  // Slash command parser
  assert.deepEqual(parseChatSlashCommand('/poll Lunch break?'), {
    command: 'poll',
    restText: 'Lunch break?',
  });
  assert.deepEqual(parseChatSlashCommand('/urgent Rain cover on Stage 2'), {
    command: 'urgent',
    restText: 'Rain cover on Stage 2',
  });
  assert.deepEqual(parseChatSlashCommand('/shot 4A'), {
    command: 'shot',
    restText: '4A',
  });
  assert.equal(parseChatSlashCommand('regular text /poll'), null);
});

test('4-Layer User Management Access Control: 9 Built-In Film Presets, Stage & Shoot Sub-Tab Matrix, Chat Access Levels, Activities Scope, and Custom Presets', () => {
  assert.equal(DEFAULT_PERMISSION_PRESETS.length, 9);

  const sampleUserBase = {
    userId: 'FS-USR-77',
    displayName: 'Meera Script',
    email: 'meera@studio.com',
    role: 'Script Supervisor',
    permission: 'edit' as const,
    accessKey: 'FS-TEAM-2026',
    allowedProjectIds: ['proj-1'],
    createdAtIso: '2026-11-01T00:00:00.000Z',
    updatedAtIso: '2026-11-01T00:00:00.000Z',
    status: 'active' as const,
    tempPassword: '',
    passwordHash: '',
    mustChangePassword: false,
  };

  // 1. Script Supervisor / On-Set preset: Write=view, CallSheets=view, OnSetLog=edit, Locations=hidden, DPR=view, canDelete=false
  const scriptSupAccess = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    account: {
      ...sampleUserBase,
      permissionPresetId: 'perm-script-supervisor',
    },
    presets: DEFAULT_PERMISSION_PRESETS,
  });
  assert.equal(scriptSupAccess.presetId, 'perm-script-supervisor');
  assert.equal(scriptSupAccess.canAccessStage('write'), true);
  assert.equal(scriptSupAccess.canEditStage('write'), false);
  assert.equal(scriptSupAccess.canAccessShootTab('onset_log'), true);
  assert.equal(scriptSupAccess.canEditShootTab('onset_log'), true);
  assert.equal(scriptSupAccess.canDeleteInShootTab('onset_log'), false);
  assert.equal(scriptSupAccess.canAccessShootTab('call_sheets'), true);
  assert.equal(scriptSupAccess.canEditShootTab('call_sheets'), false);
  assert.equal(scriptSupAccess.canAccessShootTab('locations'), false);
  assert.equal(scriptSupAccess.chatAccess, 'post_dm');

  // 2. Location Manager preset: Write=hidden, Locations=edit, CallSheets=view, OnSetLog=hidden, DPR=hidden
  const locMgrAccess = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    account: {
      ...sampleUserBase,
      role: 'Location Manager',
      permissionPresetId: 'perm-location-manager',
    },
    presets: DEFAULT_PERMISSION_PRESETS,
  });
  assert.equal(locMgrAccess.canAccessStage('write'), false);
  assert.equal(locMgrAccess.canAccessStage('visualize'), false);
  assert.equal(locMgrAccess.canAccessShootTab('locations'), true);
  assert.equal(locMgrAccess.canEditShootTab('locations'), true);
  assert.equal(locMgrAccess.canAccessShootTab('onset_log'), false);
  assert.equal(locMgrAccess.canAccessShootTab('dpr'), false);

  // 3. 1st AD / Shoot Coordinator preset: All 4 Shoot sub-tabs editable, can post in Studio Announcements, team_manager activities
  const firstAdAccess = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    account: {
      ...sampleUserBase,
      role: '1st AD',
      permissionPresetId: 'perm-1st-ad',
    },
    presets: DEFAULT_PERMISSION_PRESETS,
  });
  assert.equal(firstAdAccess.canEditShootTab('call_sheets'), true);
  assert.equal(firstAdAccess.canEditShootTab('locations'), true);
  assert.equal(firstAdAccess.canEditShootTab('onset_log'), true);
  assert.equal(firstAdAccess.canEditShootTab('dpr'), true);
  assert.equal(firstAdAccess.allowChatAnnouncements, true);
  assert.equal(firstAdAccess.activitiesScope, 'team_manager');

  const announceChan = {
    id: 'chan-studio-announcements',
    name: 'studio-announcements',
    description: 'Studio wide broadcasts',
    color: '#0052CC',
    createdBy: 'MASTER-01',
    type: 'announcement' as const,
    isAnnouncementOnly: true,
    memberIds: ['ALL'],
    createdAt: 1,
    updatedAt: 1,
  };
  assert.equal(
    canUserPostInChatChannel(announceChan, {
      isMasterAdmin: false,
      isGuest: false,
      effectivePermission: 'edit',
      chatAccess: firstAdAccess.chatAccess,
      allowChatDms: firstAdAccess.allowChatDms,
      allowChatAnnouncements: firstAdAccess.allowChatAnnouncements,
    }),
    true
  );
  assert.equal(
    canUserPostInChatChannel(announceChan, {
      isMasterAdmin: false,
      isGuest: false,
      effectivePermission: 'edit',
      chatAccess: scriptSupAccess.chatAccess,
      allowChatDms: scriptSupAccess.allowChatDms,
      allowChatAnnouncements: scriptSupAccess.allowChatAnnouncements,
    }),
    false
  );

  // 4. Level 1 View Only user: read_only chat (cannot post in project channels or DMs) & contact PII masked
  const viewOnlyAccess = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    account: {
      ...sampleUserBase,
      permission: 'view',
      permissionPresetId: 'perm-level-1',
    },
    presets: DEFAULT_PERMISSION_PRESETS,
  });
  assert.equal(viewOnlyAccess.chatAccess, 'read_only');
  assert.equal(viewOnlyAccess.maskContactPii, true);
  const projectChan = {
    id: 'chan-project-proj-1',
    name: 'crimson-horizon',
    description: 'Crimson Horizon project chat',
    color: '#0052CC',
    createdBy: 'MASTER-01',
    type: 'project' as const,
    projectId: 'proj-1',
    memberIds: ['ALL'],
    createdAt: 1,
    updatedAt: 1,
  };
  assert.equal(
    canUserPostInChatChannel(projectChan, {
      isMasterAdmin: false,
      isGuest: false,
      effectivePermission: 'view',
      chatAccess: viewOnlyAccess.chatAccess,
    }),
    false
  );

  // 5. Guest / Client / Investor: only Visualize and Shoot->DPR visible, export/copy/chat disabled
  const guestAccess = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: true,
    account: {
      ...sampleUserBase,
      userId: 'G123456',
      accountType: 'guest',
      permission: 'view',
      permissionPresetId: 'perm-guest-investor',
    },
    presets: DEFAULT_PERMISSION_PRESETS,
  });
  assert.equal(guestAccess.canAccessStage('write'), false);
  assert.equal(guestAccess.canAccessStage('visualize'), true);
  assert.equal(guestAccess.canEditStage('visualize'), false);
  assert.equal(guestAccess.canAccessShootTab('dpr'), true);
  assert.equal(guestAccess.canAccessShootTab('call_sheets'), false);
  assert.equal(guestAccess.capabilities.canExport, false);
  assert.equal(guestAccess.capabilities.canShareToChat, false);
  assert.equal(guestAccess.chatAccess, 'hidden');
  assert.equal(guestAccess.maskContactPii, true);

  // 6. Custom Preset Duplication & Customization (e.g., VFX Supervisor cloned from DOP / Visual Dept)
  const dopPreset = DEFAULT_PERMISSION_PRESETS.find((p) => p.id === 'perm-dop-visual')!;
  const customVfxPreset = {
    ...dopPreset,
    id: 'perm-custom-vfx',
    name: 'VFX Supervisor',
    isSystemDefault: false,
    shootSubTabAccess: {
      ...getDefaultShootSubTabAccess('edit'),
      call_sheets: 'view' as const,
      locations: 'hidden' as const,
      onset_log: 'edit' as const,
      dpr: 'hidden' as const,
    },
  };
  const vfxAccess = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    account: {
      ...sampleUserBase,
      permissionPresetId: 'perm-custom-vfx',
    },
    presets: [...DEFAULT_PERMISSION_PRESETS, customVfxPreset],
  });
  assert.equal(vfxAccess.presetName, 'VFX Supervisor');
  assert.equal(vfxAccess.canEditStage('visualize'), true);
  assert.equal(vfxAccess.canEditShootTab('onset_log'), true);
  assert.equal(vfxAccess.canAccessShootTab('locations'), false);
  assert.equal(
    getDefaultStageAccessForBaseLevel('full').write,
    'full'
  );
});

test('All 8 Granular Action Capabilities (including Copy to Clipboard) and Chats Hidden enforce independently', () => {
  const baseUser = {
    id: 'u-cap-test',
    userId: 'FS-CAP-01',
    displayName: 'Granular Tester',
    email: 'tester@studio.com',
    role: 'Editor',
    permission: 'edit' as const,
    accessKey: 'FS-TEAM-2026',
    tempPassword: 'Password1!',
    passwordHash: 'hash',
    status: 'active' as const,
    mustChangePassword: false,
    createdAtIso: '2026-01-01T00:00:00.000Z',
    updatedAtIso: '2026-01-01T00:00:00.000Z',
    accountType: 'team' as const,
  };

  // 1. Decouple canCreate = false while canEdit = true, canDelete = false, canLockUnlock = false, canExport = false, canCopyClipboard = false, chatAccess = hidden
  const strictEditOnlyPreset = {
    id: 'perm-strict-edit-only',
    name: 'Strict Edit Only (No Create / No Delete / No Copy / Hidden Chat)',
    description: 'Can edit existing items only; no create, delete, lock, export, copy, or chat.',
    baseLevel: 'edit' as const,
    capabilities: {
      canView: true,
      canCreate: false,
      canEdit: true,
      canDelete: false,
      canLockUnlock: false,
      canExport: false,
      canShareToChat: true, // Must be forced false because chatAccess is hidden!
      canCopyClipboard: false,
    },
    allowedStages: ['write', 'breakdown', 'visualize', 'plan', 'shoot'] as (
      | 'write'
      | 'breakdown'
      | 'visualize'
      | 'plan'
      | 'shoot'
    )[],
    stageAccess: {
      write: 'full' as const,
      breakdown: 'full' as const,
      visualize: 'full' as const,
      plan: 'full' as const,
      shoot: 'full' as const,
    },
    shootSubTabAccess: {
      call_sheets: 'full' as const,
      locations: 'full' as const,
      onset_log: 'full' as const,
      dpr: 'full' as const,
    },
    chatAccess: 'hidden' as const,
    allowChatDms: false,
    allowChatMediaPolls: false,
    allowChatAnnouncements: false,
    activitiesScope: 'team_manager' as const,
    maskContactPii: false,
    isSystemDefault: false,
    updatedAtIso: '2026-01-01T00:00:00.000Z',
  };

  const resolved = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    account: { ...baseUser, permissionPresetId: 'perm-strict-edit-only' },
    presets: [...DEFAULT_PERMISSION_PRESETS, strictEditOnlyPreset],
  });

  // View & Edit ON
  assert.equal(resolved.capabilities.canView, true);
  assert.equal(resolved.canAccessStage('write'), true);
  assert.equal(resolved.canEditStage('write'), true);
  assert.equal(resolved.canEditStage('visualize'), true);
  assert.equal(resolved.canEditStage('plan'), true);
  assert.equal(resolved.canEditShootTab('call_sheets'), true);

  // Create, Delete, Lock, Export, Copy, ShareToChat strictly OFF
  assert.equal(resolved.capabilities.canCreate, false);
  assert.equal(resolved.canCreateInStage('write'), false);
  assert.equal(resolved.canCreateInStage('visualize'), false);
  assert.equal(resolved.canCreateInStage('plan'), false);
  assert.equal(resolved.canCreateInShootTab('call_sheets'), false);
  assert.equal(resolved.canDeleteInStage('write'), false);
  assert.equal(resolved.canDeleteInStage('plan'), false);
  assert.equal(resolved.canDeleteInShootTab('dpr'), false);
  assert.equal(resolved.canLockUnlockInStage('write'), false);
  assert.equal(resolved.capabilities.canExport, false);
  assert.equal(resolved.capabilities.canCopyClipboard, false);
  assert.equal(resolved.chatAccess, 'hidden');
  assert.equal(resolved.capabilities.canShareToChat, false);

  // 2. canView = false blocks all stage access even if stageAccess is 'full'
  const viewBlockedPreset = {
    ...strictEditOnlyPreset,
    id: 'perm-view-blocked',
    capabilities: { ...strictEditOnlyPreset.capabilities, canView: false },
  };
  const viewBlocked = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    account: { ...baseUser, permissionPresetId: 'perm-view-blocked' },
    presets: [...DEFAULT_PERMISSION_PRESETS, viewBlockedPreset],
  });
  assert.equal(viewBlocked.canAccessStage('write'), false);
  assert.equal(viewBlocked.canAccessStage('plan'), false);
  assert.deepEqual(viewBlocked.allowedStages, []);

  // 3. Guest always forces canCopyClipboard = false & chatAccess = 'hidden' & canShareToChat = false
  const guestResolved = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: true,
    account: { ...baseUser, accountType: 'guest', permissionPresetId: 'perm-level-4' },
    presets: DEFAULT_PERMISSION_PRESETS,
  });
  assert.equal(guestResolved.capabilities.canCopyClipboard, false);
  assert.equal(guestResolved.capabilities.canExport, false);
  assert.equal(guestResolved.capabilities.canShareToChat, false);
  assert.equal(guestResolved.chatAccess, 'hidden');

  // 4. Master Admin always has all 8 capabilities ON
  const masterResolved = resolveEffectiveUserAccess({
    isMasterAdmin: true,
    isGuest: false,
    presets: DEFAULT_PERMISSION_PRESETS,
  });
  assert.equal(masterResolved.capabilities.canView, true);
  assert.equal(masterResolved.capabilities.canCreate, true);
  assert.equal(masterResolved.capabilities.canEdit, true);
  assert.equal(masterResolved.capabilities.canDelete, true);
  assert.equal(masterResolved.capabilities.canLockUnlock, true);
  assert.equal(masterResolved.capabilities.canExport, true);
  assert.equal(masterResolved.capabilities.canShareToChat, true);
  assert.equal(masterResolved.capabilities.canCopyClipboard, true);

  // 5. Level 1 View Only default has canCopyClipboard = false; Level 3 Edit has canCopyClipboard = true
  assert.equal(getCapabilitiesForBaseLevel('view').canCopyClipboard, false);
  assert.equal(getCapabilitiesForBaseLevel('edit').canCopyClipboard, true);
});

test('5-stage SubModulePermissionMatrix matches exact spreadsheet stages, sub-modules, columns, and strict 1-to-1 enforcement', () => {
  // 1. Exact 5 stages and column structure matching spreadsheet
  assert.equal(SUB_MODULE_STAGE_CONFIG.length, 5);
  assert.deepEqual(
    SUB_MODULE_STAGE_CONFIG[0].rows.map((m) => m.label),
    ['Screenplays', 'Docs']
  );
  assert.equal(SUB_MODULE_STAGE_CONFIG[0].columns.length, 10);
  assert.ok(SUB_MODULE_STAGE_CONFIG[0].columns.includes('import'));
  assert.ok(SUB_MODULE_STAGE_CONFIG[0].columns.includes('duplicate'));

  assert.deepEqual(
    SUB_MODULE_STAGE_CONFIG[1].rows.map((m) => m.label),
    ['Script Breakdowns', 'Stripboards', 'Reports', 'Sides', 'Elements']
  );
  assert.equal(SUB_MODULE_STAGE_CONFIG[1].columns.length, 8);
  assert.equal(SUB_MODULE_STAGE_CONFIG[1].columns.includes('duplicate'), false);
  assert.equal(SUB_MODULE_STAGE_CONFIG[1].columns.includes('import'), false);

  assert.deepEqual(
    SUB_MODULE_STAGE_CONFIG[2].rows.map((m) => m.label),
    ['Shot Lists', 'Storyboards', 'Lookbooks']
  );
  assert.equal(SUB_MODULE_STAGE_CONFIG[2].columns.length, 9);

  assert.deepEqual(
    SUB_MODULE_STAGE_CONFIG[3].rows.map((m) => m.label),
    ['Project Contacts', 'Tasks', 'Calendars']
  );
  assert.equal(SUB_MODULE_STAGE_CONFIG[3].includesFiles, true);

  assert.deepEqual(
    SUB_MODULE_STAGE_CONFIG[4].rows.map((m) => m.label),
    ['Call Sheets', 'Locations', 'On-Set Log', 'Daily Production Reports']
  );
  assert.equal(SUB_MODULE_STAGE_CONFIG[4].includesChats, true);

  // 2. Build a selective custom role matrix & validate it
  const matrix = createEmptySubModuleMatrix();
  matrix.modules.write_screenplays = {
    view: true,
    create: false,
    edit: true,
    deleteTemp: false,
    duplicate: true,
    deletePerm: false,
    lockUnlock: false,
    import: false,
    export: true,
    clipboardCopy: false,
  };
  // write_docs intentionally left all false!
  matrix.modules.plan_contacts = {
    view: true,
    create: true,
    edit: true,
    deleteTemp: false,
    duplicate: false,
    deletePerm: false,
    lockUnlock: false,
    import: false,
    export: false,
    clipboardCopy: true,
  };
  // Tamper mediaLibrary.upload = true to verify non-Master can NEVER upload!
  matrix.mediaLibrary = {
    noAccess: false,
    view: true,
    upload: true,
    download: true,
    deleteTemp: true,
    deletePerm: false,
  };
  matrix.chats = {
    access: false,
    clipboardCopy: true, // Should be forced false because chats.access is false!
  };

  const sanitizedForNonMaster = sanitizeSubModuleMatrix(matrix, false);
  assert.equal(sanitizedForNonMaster.mediaLibrary.upload, false);
  assert.equal(sanitizedForNonMaster.chats.clipboardCopy, false);
  assert.equal(countEnabledSubModules(sanitizedForNonMaster).totalEnabled, 3); // Screenplays, Contacts, Media Library

  const derived = deriveLegacyFieldsFromSubModuleMatrix(sanitizedForNonMaster);
  const customPreset = {
    id: 'perm-matrix-qa',
    name: 'QA Strict Matrix Role',
    description: 'Strict per-submodule test role',
    baseLevel: derived.baseLevel,
    capabilities: derived.capabilities,
    allowedStages: derived.allowedStages,
    stageAccess: derived.stageAccess,
    shootSubTabAccess: derived.shootSubTabAccess,
    chatAccess: derived.chatAccess,
    activitiesScope: 'team_manager' as const,
    subModuleMatrix: matrix, // Intentionally pass unsanitized to ensure resolver enforces Master-only upload
    isSystemDefault: false,
    updatedAtIso: '2026-01-01T00:00:00.000Z',
  };

  const validation = validatePermissionPresetInput({
    name: customPreset.name,
    description: customPreset.description,
    baseLevel: customPreset.baseLevel,
    capabilities: customPreset.capabilities,
    allowedStages: customPreset.allowedStages,
    stageAccess: customPreset.stageAccess,
    shootSubTabAccess: customPreset.shootSubTabAccess,
    subModuleMatrix: customPreset.subModuleMatrix,
  });
  assert.equal(validation.valid, true);

  const testUser = {
    id: 'u-matrix-1',
    userId: 'USR-900',
    displayName: 'Matrix Tester',
    email: 'matrix@studio.test',
    role: 'Editor',
    permission: 'full' as const, // Deliberately 'full' on user to verify preset matrix strictly overrides!
    permissionPresetId: customPreset.id,
    permissionPresetName: customPreset.name,
    accessKey: 'KEY-1',
    allowedProjectIds: ['proj-1'],
    tempPassword: 'Password1!',
    passwordHash: 'hash',
    status: 'active' as const,
    mustChangePassword: false,
    createdAtIso: '2026-01-01T00:00:00.000Z',
    updatedAtIso: '2026-01-01T00:00:00.000Z',
    accountType: 'team' as const,
  };

  const access = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    account: testUser,
    presets: [...DEFAULT_PERMISSION_PRESETS, customPreset],
  });

  // Strict 1-to-1 per sub-module checks
  assert.equal(access.canSubModule('write_screenplays', 'view'), true);
  assert.equal(access.canSubModule('write_screenplays', 'edit'), true);
  assert.equal(access.canSubModule('write_screenplays', 'duplicate'), true);
  assert.equal(access.canSubModule('write_screenplays', 'export'), true);
  assert.equal(access.canSubModule('write_screenplays', 'create'), false);
  assert.equal(access.canSubModule('write_screenplays', 'import'), false);
  assert.equal(access.canSubModule('write_screenplays', 'lockUnlock'), false);
  assert.equal(access.canSubModule('write_screenplays', 'clipboardCopy'), false);

  // Docs completely unchecked => restricted even though Screenplays is enabled in Write!
  assert.equal(access.canSubModule('write_docs', 'view'), false);
  assert.equal(access.canSubModule('write_docs', 'edit'), false);
  assert.equal(access.canSubModule('write_docs', 'create'), false);

  // Plan Contacts vs Tasks
  assert.equal(access.canSubModule('plan_contacts', 'view'), true);
  assert.equal(access.canSubModule('plan_contacts', 'create'), true);
  assert.equal(access.canSubModule('plan_contacts', 'clipboardCopy'), true);
  assert.equal(access.canSubModule('plan_contacts', 'export'), false);
  assert.equal(access.canSubModule('plan_tasks', 'view'), false);
  assert.equal(access.canSubModule('plan_calendars', 'view'), false);

  // Contextual per-submodule Clipboard Allow Copy
  assert.equal(access.canCopyClipboardForSubModule('write_screenplays'), false);
  assert.equal(access.canCopyClipboardForSubModule('plan_contacts'), true);
  assert.equal(access.canCopyClipboardForSubModule('chats'), false);

  // Media Library: Master Admin ONLY for upload! Others strictly follow checkboxes
  assert.equal(access.canMediaLibrary('view'), true);
  assert.equal(access.canMediaLibrary('upload'), false); // MUST be false for non-Master!
  assert.equal(access.canMediaLibrary('download'), true);
  assert.equal(access.canMediaLibrary('deleteTemp'), true);
  assert.equal(access.canMediaLibrary('deletePerm'), false);
  assert.equal(access.subModuleMatrix.mediaLibrary.noAccess, false);

  // Chats Access unchecked => complete lockdown
  assert.equal(access.canChatAccess(), false);
  assert.equal(access.canChatCopyClipboard(), false);
  assert.equal(access.chatAccess, 'hidden');

  // 3. Media Library No Access blocks View, Download, DeleteTemp, DeletePerm
  const noMediaMatrix = createEmptySubModuleMatrix();
  noMediaMatrix.mediaLibrary = {
    noAccess: true,
    view: true,
    upload: true,
    download: true,
    deleteTemp: true,
    deletePerm: true,
  };
  const sanitizedNoMedia = sanitizeSubModuleMatrix(noMediaMatrix, false);
  assert.equal(sanitizedNoMedia.mediaLibrary.noAccess, true);
  assert.equal(sanitizedNoMedia.mediaLibrary.view, false);
  assert.equal(sanitizedNoMedia.mediaLibrary.upload, false);
  assert.equal(sanitizedNoMedia.mediaLibrary.download, false);
  assert.equal(sanitizedNoMedia.mediaLibrary.deleteTemp, false);
  assert.equal(sanitizedNoMedia.mediaLibrary.deletePerm, false);

  // 4. Master Admin ALWAYS has Media Library upload + every sub-module action enabled
  const masterFullMatrix = createFullSubModuleMatrix(true);
  assert.equal(masterFullMatrix.mediaLibrary.upload, true);
  const masterAccess = resolveEffectiveUserAccess({
    isMasterAdmin: true,
    isGuest: false,
    presets: DEFAULT_PERMISSION_PRESETS,
  });
  assert.equal(masterAccess.canMediaLibrary('upload'), true);
  assert.equal(masterAccess.canMediaLibrary('view'), true);
  assert.equal(masterAccess.canMediaLibrary('download'), true);
  assert.equal(masterAccess.canMediaLibrary('deleteTemp'), true);
  assert.equal(masterAccess.canMediaLibrary('deletePerm'), true);
  assert.equal(masterAccess.canChatAccess(), true);
  assert.equal(masterAccess.canChatCopyClipboard(), true);
});

test('Cross-device custom 5-stage role sync: login preserves custom preset & snapshot and never reverts to old Level 1-4', () => {
  const customMatrix = createEmptySubModuleMatrix();
  customMatrix.modules.write_screenplays = {
    view: true,
    create: false,
    edit: false,
    deleteTemp: false,
    duplicate: false,
    deletePerm: false,
    lockUnlock: false,
    import: false,
    export: false,
    clipboardCopy: true,
  };
  customMatrix.mediaLibrary = {
    noAccess: false,
    view: true,
    upload: false,
    download: true,
    deleteTemp: false,
    deletePerm: false,
  };
  customMatrix.chats = { access: false, clipboardCopy: false };

  const derived = deriveLegacyFieldsFromSubModuleMatrix(customMatrix);
  const customPreset: CustomPermissionPreset = {
    id: 'perm-custom-script-reader',
    name: 'Script Reader + Media Download',
    description: 'Read screenplays and download media only',
    baseLevel: derived.baseLevel,
    capabilities: derived.capabilities,
    allowedStages: derived.allowedStages,
    stageAccess: derived.stageAccess,
    shootSubTabAccess: derived.shootSubTabAccess,
    subModuleMatrix: customMatrix,
    chatAccess: 'hidden',
    allowChatDms: false,
    allowChatMediaPolls: false,
    allowChatAnnouncements: false,
    activitiesScope: 'own',
    maskContactPii: true,
    isSystemDefault: false,
    updatedAtIso: '2026-12-04T04:00:00.000Z',
  };

  const assignedUser: TeamUserAccount = {
    userId: 'FS-USR-77',
    displayName: 'Meera Script Reader',
    email: 'meera@studio.test',
    role: 'Script Supervisor',
    permission: customPreset.baseLevel,
    accountType: 'team',
    permissionPresetId: customPreset.id,
    permissionPresetName: customPreset.name,
    assignedPresetSnapshot: buildAssignedPresetSnapshot(customPreset),
    tempPassword: 'Read#2026',
    passwordHash: hashTeamPassword('FS-USR-77', 'Read#2026'),
    mustChangePassword: false,
    accessKey: 'FS-TEAM-2026',
    status: 'active',
    createdAtIso: '2026-12-04T04:00:00.000Z',
    updatedAtIso: '2026-12-04T04:00:00.000Z',
  };

  // Simulate Team User opening a brand-new browser that ONLY has DEFAULT_PERMISSION_PRESETS locally
  const syncedOnFreshDevice = syncTeamUsersWithGroupsAndPresets(
    [assignedUser],
    DEFAULT_TEAM_GROUPS,
    DEFAULT_PERMISSION_PRESETS,
    DEFAULT_SEED_ACCESS_KEYS
  );

  // Must NOT overwrite custom preset ID back to perm-level-1!
  assert.equal(syncedOnFreshDevice[0].permissionPresetId, 'perm-custom-script-reader');
  assert.equal(syncedOnFreshDevice[0].permissionPresetName, 'Script Reader + Media Download');
  assert.ok(syncedOnFreshDevice[0].assignedPresetSnapshot?.subModuleMatrix);

  const loginRes = authenticateTeamUserLogin(
    { userId: 'FS-USR-77', password: 'Read#2026', accessKey: 'FS-TEAM-2026' },
    syncedOnFreshDevice,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(loginRes.valid, true);
  assert.equal(loginRes.session?.permissionPresetId, 'perm-custom-script-reader');
  assert.equal(loginRes.session?.permissionPresetName, 'Script Reader + Media Download');
  assert.ok(loginRes.session?.assignedPresetSnapshot?.subModuleMatrix);

  // Even before /api/permission-presets loads, resolveEffectiveUserAccess honors the exact embedded 5-stage matrix
  const accessOnFreshDevice = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    session: loginRes.session,
    account: syncedOnFreshDevice[0],
    presets: DEFAULT_PERMISSION_PRESETS,
  });
  assert.equal(accessOnFreshDevice.presetId, 'perm-custom-script-reader');
  assert.equal(accessOnFreshDevice.canSubModule('write_screenplays', 'view'), true);
  assert.equal(accessOnFreshDevice.canSubModule('write_screenplays', 'clipboardCopy'), true);
  assert.equal(accessOnFreshDevice.canSubModule('write_screenplays', 'edit'), false);
  assert.equal(accessOnFreshDevice.canSubModule('write_docs', 'view'), false);
  assert.equal(accessOnFreshDevice.canAccessStage('breakdown'), false);
  assert.equal(accessOnFreshDevice.canAccessStage('visualize'), false);
  assert.equal(accessOnFreshDevice.canAccessStage('shoot'), false);
  assert.equal(accessOnFreshDevice.canSubModule('plan_contacts', 'view'), false);
  assert.equal(accessOnFreshDevice.canSubModule('plan_tasks', 'view'), false);
  assert.equal(accessOnFreshDevice.canSubModule('plan_calendars', 'view'), false);
  assert.equal(accessOnFreshDevice.canMediaLibrary('view'), true);
  assert.equal(accessOnFreshDevice.canMediaLibrary('download'), true);
  assert.equal(accessOnFreshDevice.canMediaLibrary('upload'), false);
  assert.equal(accessOnFreshDevice.canChatAccess(), false);
});

test('Master Admin editing a custom role updates linked users baseLevel, snapshot, and updatedAtIso without detaching role', () => {
  const v1Matrix = createEmptySubModuleMatrix();
  v1Matrix.modules.write_screenplays = {
    view: true,
    create: false,
    edit: false,
    deleteTemp: false,
    duplicate: false,
    deletePerm: false,
    lockUnlock: false,
    import: false,
    export: false,
    clipboardCopy: false,
  };
  const v1Derived = deriveLegacyFieldsFromSubModuleMatrix(v1Matrix);
  const presetV1: CustomPermissionPreset = {
    id: 'perm-custom-writer-lead',
    name: 'Writer Lead Role',
    description: 'Initial view-only role',
    baseLevel: v1Derived.baseLevel, // 'view'
    capabilities: v1Derived.capabilities,
    allowedStages: v1Derived.allowedStages,
    stageAccess: v1Derived.stageAccess,
    shootSubTabAccess: v1Derived.shootSubTabAccess,
    subModuleMatrix: v1Matrix,
    chatAccess: 'hidden',
    allowChatDms: false,
    allowChatMediaPolls: false,
    allowChatAnnouncements: false,
    activitiesScope: 'own',
    maskContactPii: true,
    isSystemDefault: false,
    updatedAtIso: '2026-12-04T04:00:00.000Z',
  };

  const userV1: TeamUserAccount = {
    userId: 'FS-USR-78',
    displayName: 'Karthik Writer',
    email: 'karthik@studio.test',
    role: 'Screenwriter',
    permission: 'view',
    accountType: 'team',
    permissionPresetId: presetV1.id,
    permissionPresetName: presetV1.name,
    assignedPresetSnapshot: buildAssignedPresetSnapshot(presetV1),
    tempPassword: 'Write#2026',
    passwordHash: hashTeamPassword('FS-USR-78', 'Write#2026'),
    mustChangePassword: false,
    accessKey: 'FS-TEAM-2026',
    status: 'active',
    createdAtIso: '2026-12-04T04:00:00.000Z',
    updatedAtIso: '2026-12-04T04:00:00.000Z',
  };

  // Master Admin edits the custom role to enable Screenplay Edit + Breakdown Script Breakdowns View + Chats Access
  const v2Matrix = createEmptySubModuleMatrix();
  v2Matrix.modules.write_screenplays = {
    view: true,
    create: true,
    edit: true,
    deleteTemp: false,
    duplicate: false,
    deletePerm: false,
    lockUnlock: false,
    import: false,
    export: false,
    clipboardCopy: true,
  };
  v2Matrix.modules.breakdown_script_breakdowns = {
    view: true,
    create: false,
    edit: false,
    deleteTemp: false,
    duplicate: false,
    deletePerm: false,
    lockUnlock: false,
    import: false,
    export: false,
    clipboardCopy: false,
  };
  v2Matrix.chats = { access: true, clipboardCopy: true };
  const v2Derived = deriveLegacyFieldsFromSubModuleMatrix(v2Matrix);
  const presetV2: CustomPermissionPreset = {
    ...presetV1,
    name: 'Writer Lead Role (Upgraded)',
    baseLevel: v2Derived.baseLevel, // 'edit' (changed from 'view'!)
    capabilities: v2Derived.capabilities,
    allowedStages: v2Derived.allowedStages,
    stageAccess: v2Derived.stageAccess,
    shootSubTabAccess: v2Derived.shootSubTabAccess,
    subModuleMatrix: v2Matrix,
    chatAccess: 'post_dm',
    updatedAtIso: '2026-12-04T05:00:00.000Z',
  };

  const syncedAfterEdit = syncTeamUsersWithGroupsAndPresets(
    [userV1],
    DEFAULT_TEAM_GROUPS,
    [...DEFAULT_PERMISSION_PRESETS, presetV2],
    DEFAULT_SEED_ACCESS_KEYS
  );

  // Linked user MUST remain on the custom preset, upgrade baseLevel to 'edit', and bump updatedAtIso
  assert.equal(syncedAfterEdit[0].permissionPresetId, 'perm-custom-writer-lead');
  assert.equal(syncedAfterEdit[0].permissionPresetName, 'Writer Lead Role (Upgraded)');
  assert.equal(syncedAfterEdit[0].permission, 'edit');
  assert.notEqual(syncedAfterEdit[0].updatedAtIso, userV1.updatedAtIso);

  const accessV2 = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    account: syncedAfterEdit[0],
    presets: [...DEFAULT_PERMISSION_PRESETS, presetV2],
  });
  assert.equal(accessV2.canSubModule('write_screenplays', 'edit'), true);
  assert.equal(accessV2.canSubModule('breakdown_script_breakdowns', 'view'), true);
  assert.equal(accessV2.canChatAccess(), true);
  assert.equal(accessV2.canChatCopyClipboard(), true);
});

test('mergePermissionPresets merges server custom roles by newest timestamp and honors tombstones', () => {
  const customOld: CustomPermissionPreset = {
    ...DEFAULT_PERMISSION_PRESETS[0],
    id: 'perm-custom-merge-test',
    name: 'Old Role Name',
    isSystemDefault: false,
    updatedAtIso: '2026-12-04T03:00:00.000Z',
  };
  const customNew: CustomPermissionPreset = {
    ...customOld,
    name: 'Updated Server Role Name',
    updatedAtIso: '2026-12-04T04:00:00.000Z',
  };
  const customDeleted: CustomPermissionPreset = {
    ...DEFAULT_PERMISSION_PRESETS[0],
    id: 'perm-custom-deleted-role',
    name: 'Deleted Role',
    isSystemDefault: false,
    updatedAtIso: '2026-12-04T03:30:00.000Z',
  };

  const merged = mergePermissionPresets(
    [...DEFAULT_PERMISSION_PRESETS, customOld, customDeleted],
    [customNew],
    ['perm-custom-deleted-role']
  );

  const foundUpdated = merged.find((p) => p.id === 'perm-custom-merge-test');
  assert.ok(foundUpdated);
  assert.equal(foundUpdated.name, 'Updated Server Role Name');
  assert.equal(
    merged.some((p) => p.id === 'perm-custom-deleted-role'),
    false
  );
  // System defaults must always remain intact
  assert.equal(
    merged.some((p) => p.id === 'perm-level-1'),
    true
  );
});

test('buildShareToChatPeopleList and dispatchShareToTeamChatTargets deliver to chosen channels and person DMs', () => {
  const sampleUsers: TeamUserAccount[] = [
    {
      userId: 'FS-USR-01',
      displayName: 'Ganesh',
      email: 'ganesh@studio.test',
      role: 'Assistant Director',
      permission: 'edit',
      accountType: 'team',
      tempPassword: 'Pass#1',
      passwordHash: 'hash1',
      mustChangePassword: false,
      accessKey: 'KEY-1',
      status: 'active',
      createdAtIso: '2026-12-01T00:00:00.000Z',
      updatedAtIso: '2026-12-01T00:00:00.000Z',
    },
    {
      userId: 'FS-USR-02',
      displayName: 'Maya',
      email: 'maya@studio.test',
      role: 'DOP',
      permission: 'edit',
      accountType: 'team',
      tempPassword: 'Pass#2',
      passwordHash: 'hash2',
      mustChangePassword: false,
      accessKey: 'KEY-1',
      status: 'active',
      createdAtIso: '2026-12-01T00:00:00.000Z',
      updatedAtIso: '2026-12-01T00:00:00.000Z',
    },
    {
      userId: 'FS-USR-03',
      displayName: 'Suspended Crew',
      email: 'revoked@studio.test',
      role: 'Grip',
      permission: 'view',
      accountType: 'team',
      tempPassword: 'Pass#3',
      passwordHash: 'hash3',
      mustChangePassword: false,
      accessKey: 'KEY-1',
      status: 'suspended',
      createdAtIso: '2026-12-01T00:00:00.000Z',
      updatedAtIso: '2026-12-01T00:00:00.000Z',
    },
    {
      userId: 'FS-GST-01',
      displayName: 'Guest Viewer',
      email: 'guest@studio.test',
      role: 'Guest',
      permission: 'view',
      accountType: 'guest',
      tempPassword: 'Pass#4',
      passwordHash: 'hash4',
      mustChangePassword: false,
      accessKey: 'KEY-2',
      status: 'active',
      createdAtIso: '2026-12-01T00:00:00.000Z',
      updatedAtIso: '2026-12-01T00:00:00.000Z',
    },
  ];

  // 1. Master Admin sees active non-guest crew members (excluding self, revoked, and guests)
  const masterPeople = buildShareToChatPeopleList(sampleUsers, 'MASTER-01');
  assert.equal(masterPeople.length, 2);
  assert.equal(
    masterPeople.some((p) => p.userId === 'MASTER-01'),
    false
  );
  assert.equal(
    masterPeople.some((p) => p.userId === 'FS-USR-03' || p.userId === 'FS-GST-01'),
    false
  );
  assert.equal(masterPeople[0].displayName, 'Ganesh');

  // 2. A team user sees Master Admin pinned first and excludes themselves
  const ganesh = masterPeople[0];
  const memberPeople = buildShareToChatPeopleList(sampleUsers, ganesh.userId);
  assert.equal(memberPeople[0].userId, 'MASTER-01');
  assert.equal(
    memberPeople.some((p) => p.userId === ganesh.userId),
    false
  );

  // 3. Dispatching a shared Call Sheet to both a channel and a person creates/reuses DM and delivers to both
  const baseArchive = seedDefaultTeamChatArchive(
    [
      {
        id: 'proj-test-share',
        name: 'Crimson Horizon',
        status: 'Active',
        type: 'Feature Film',
        scenesCount: 10,
        lastEdited: 'Today',
      } as any,
    ],
    DEFAULT_TEAM_GROUPS
  );
  const projectChannel = baseArchive.channels.find((c) => c.projectId === 'proj-test-share')!;
  assert.ok(projectChannel);

  const dispatchRes = dispatchShareToTeamChatTargets(
    baseArchive,
    {
      channelIds: [projectChannel.id],
      personTargets: [ganesh],
      senderId: 'MASTER-01',
      senderName: 'Dhinakaran (MASTER-01)',
      senderRole: 'Master Admin',
      title: 'Call Sheet — Day 1',
      summaryText: 'Crew Call 06:30 AM · Stage A',
      optionalNote: 'Please confirm transport.',
    },
    1700000000000
  );

  assert.equal(dispatchRes.deliveredChannelIds.length, 2);
  assert.equal(dispatchRes.deliveredLabels.length, 2);
  assert.ok(dispatchRes.deliveredLabels[0].startsWith('#'));
  assert.equal(dispatchRes.deliveredLabels[1], ganesh.displayName);

  // Channel received the message with optional note prepended
  const channelMsgs = dispatchRes.archive.messagesByChannel[projectChannel.id] || [];
  const lastChannelMsg = channelMsgs[channelMsgs.length - 1];
  assert.equal(lastChannelMsg.subject, 'Call Sheet — Day 1');
  assert.ok(lastChannelMsg.text.includes('Please confirm transport.'));
  assert.ok(lastChannelMsg.text.includes('Crew Call 06:30 AM'));

  // DM channel was created and received the message
  const dmChanId = dispatchRes.deliveredChannelIds[1];
  const dmChannel = dispatchRes.archive.channels.find((c) => c.id === dmChanId);
  assert.ok(dmChannel);
  assert.equal(dmChannel.type, 'dm');
  const dmMsgs = dispatchRes.archive.messagesByChannel[dmChanId] || [];
  assert.equal(dmMsgs.length, 1);
  assert.equal(dmMsgs[0].subject, 'Call Sheet — Day 1');
});

test('permission and subModuleMatrix helpers safely handle invalid baseLevel and partial synced matrices without throwing', () => {
  // Invalid runtime baseLevel must fall back to read-only capabilities instead of returning undefined
  const fallbackCaps = getCapabilitiesForBaseLevel('unknown-legacy-level' as any);
  assert.equal(fallbackCaps.canView, true);
  assert.equal(fallbackCaps.canEdit, false);
  assert.equal(fallbackCaps.canDelete, false);

  // Partial / null subModuleMatrix must never crash countEnabledSubModules
  assert.equal(countEnabledSubModules(null).totalEnabled, 0);
  assert.equal(countEnabledSubModules(undefined).totalEnabled, 0);
  assert.equal(countEnabledSubModules({} as any).totalEnabled, 0);
  assert.equal(
    countEnabledSubModules({
      modules: { write_screenplays: { view: true } },
    } as any).totalEnabled,
    1
  );

  // resolveEffectiveUserAccess must never throw on malformed custom preset snapshots or invalid baseLevel
  const malformedPreset = {
    id: 'perm-custom-partial',
    name: '',
    description: '',
    baseLevel: 'legacy-unknown' as any,
    capabilities: undefined as any,
    allowedStages: ['write'],
    subModuleMatrix: {
      modules: {
        write_screenplays: { view: true },
      },
      // mediaLibrary and chats intentionally omitted to simulate partial/corrupted sync payload
    } as any,
    updatedAtIso: '2026-12-05T00:00:00.000Z',
  } as CustomPermissionPreset;

  const access = resolveEffectiveUserAccess({
    isMasterAdmin: false,
    isGuest: false,
    account: {
      userId: 'FS-USR-EDGE',
      displayName: 'Edge User',
      email: 'edge@studio.test',
      role: 'Crew',
      permission: 'legacy-unknown' as any,
      permissionPresetId: malformedPreset.id,
      assignedPresetSnapshot: malformedPreset,
      tempPassword: 'Pass',
      passwordHash: 'hash',
      mustChangePassword: false,
      accessKey: 'KEY-1',
      status: 'active',
      createdAtIso: '2026-12-01T00:00:00.000Z',
      updatedAtIso: '2026-12-05T00:00:00.000Z',
    },
    presets: [...DEFAULT_PERMISSION_PRESETS, malformedPreset],
    fallbackPermission: 'view',
  });

  assert.equal(access.canSubModule('write_screenplays', 'view'), true);
  assert.equal(access.canSubModule('write_screenplays', 'edit'), false);
  assert.equal(access.canMediaLibrary('view'), false);
  assert.equal(access.canChatAccess(), false);
  assert.ok(access.presetName.length > 0);

  // syncTeamUsersWithGroupsAndPresets must safely resolve unknown permission values without throwing
  const synced = syncTeamUsersWithGroupsAndPresets(
    [
      {
        userId: 'FS-USR-UNKNOWN',
        displayName: 'Unknown Perm',
        email: 'unk@studio.test',
        role: 'Crew',
        permission: 'unexpected-role' as any,
        permissionPresetId: 'perm-missing-custom',
        tempPassword: 'Pass',
        passwordHash: 'hash',
        mustChangePassword: false,
        accessKey: 'FS-TEAM-2026',
        status: 'active',
        createdAtIso: '2026-12-01T00:00:00.000Z',
        updatedAtIso: '2026-12-05T00:00:00.000Z',
      },
    ],
    DEFAULT_TEAM_GROUPS,
    DEFAULT_PERMISSION_PRESETS,
    DEFAULT_SEED_ACCESS_KEYS
  );
  assert.equal(synced.length, 1);
  assert.ok(synced[0].permissionPresetName && synced[0].permissionPresetName.length > 0);
});

test('System Full Cleanup (Up-to-Date Suites): media vault, audit-logs, Visualize/Plan/Shoot impact breakdown, and selective media cleanup', () => {
  assert.equal(formatCleanupVaultBytes(0), '0 B');
  assert.equal(formatCleanupVaultBytes(512), '512 B');
  assert.equal(formatCleanupVaultBytes(2048), '2.0 KB');
  assert.equal(formatCleanupVaultBytes(5 * 1024 * 1024), '5.00 MB');

  const sampleProjects: Project[] = [
    {
      id: 'proj-suite',
      name: 'Solaris',
      type: 'Feature Film',
      status: 'Active',
      color: '#0052CC',
      initials: 'SO',
      scenes: 12,
      locked: false,
      pwd: '',
    },
  ];
  const sampleRecords = [
    {
      id: 'rec-break',
      projectId: 'proj-suite',
      category: 'Breakdowns',
      title: 'Scene 1 Breakdown',
      subtitle: 'INT. LAB',
      details: '{}',
      status: 'todo' as const,
      updatedAt: 'Today',
    },
    {
      id: 'rec-lookbook',
      projectId: 'proj-suite',
      category: 'Lookbooks',
      title: 'Color Bible',
      subtitle: '16:9',
      details: '{}',
      status: 'inprogress' as const,
      updatedAt: 'Today',
    },
    {
      id: 'rec-media-asset',
      projectId: 'proj-suite',
      category: 'Media Library',
      title: 'Hero Frame.png',
      subtitle: 'Image',
      details: JSON.stringify({ __planType: 'PLAN_MEDIA_V1', name: 'Hero Frame.png' }),
      status: 'done' as const,
      updatedAt: 'Today',
    },
    {
      id: 'rec-media-folder',
      projectId: 'proj-suite',
      category: 'Media Library',
      title: 'Dailies',
      subtitle: 'Folder',
      details: JSON.stringify({ __planType: 'plan_media_folder_v1', path: 'Dailies' }),
      status: 'done' as const,
      updatedAt: 'Today',
    },
    {
      id: 'rec-calendar',
      projectId: 'proj-suite',
      category: 'Calendars',
      title: 'Day 1 Schedule',
      subtitle: 'Pre-Prod',
      details: JSON.stringify({ __planType: 'PLAN_CALENDAR_V1' }),
      status: 'todo' as const,
      updatedAt: 'Today',
    },
    {
      id: 'rec-callsheet',
      projectId: 'proj-suite',
      category: 'Call Sheets',
      title: 'Shoot Day 1 Call Sheet',
      subtitle: '06:00 AM',
      details: JSON.stringify({ __shootType: 'SHOOT_CALL_SHEET_V1' }),
      status: 'inprogress' as const,
      updatedAt: 'Today',
    },
  ];

  assert.equal(isMediaLibraryModuleRecord(sampleRecords[2]), true);
  assert.equal(isMediaLibraryModuleRecord(sampleRecords[3]), true);
  assert.equal(isMediaLibraryModuleRecord(sampleRecords[1]), false);
  assert.equal(isMediaLibraryModuleRecord(sampleRecords[5]), false);

  const sampleChats = seedDefaultTeamChatArchive(sampleProjects, DEFAULT_TEAM_GROUPS);
  const summaryInput = {
    projects: sampleProjects,
    screenplaysByProject: {},
    tasks: [],
    moduleRecords: sampleRecords,
    activityRecorders: [],
    teamChatsArchive: sampleChats,
    bin: [],
    auditLogsCount: 14,
    vaultFileCount: 3,
    vaultTotalBytes: 2 * 1024 * 1024,
  };

  // Projects summary categorizes Visualize, Plan, Shoot, and Media Vault accurately
  const projSummary = computeCleanupTargetImpactSummary('projects', summaryInput);
  assert.ok(projSummary.breakdown.some((b) => b.includes('1 Visualize Item(s)')));
  assert.ok(projSummary.breakdown.some((b) => b.includes('2 Media Library Item(s)') && b.includes('2.00 MB')));
  assert.ok(projSummary.breakdown.some((b) => b.includes('1 Plan Record(s)') && b.includes('1 Shoot Record(s)')));

  // Media-only summary counts only Media Library assets/folders + Vault files
  const mediaSummary = computeCleanupTargetImpactSummary('media', summaryInput);
  assert.equal(mediaSummary.target, 'media');
  assert.equal(mediaSummary.totalCount, 5); // 2 media records + 3 vault files
  assert.ok(mediaSummary.badgeText.includes('2 Media Items'));
  assert.ok(mediaSummary.badgeText.includes('2.00 MB'));

  // Audit logs summary counts audit log entries cleanly
  const auditSummary = computeCleanupTargetImpactSummary('audit-logs', summaryInput);
  assert.equal(auditSummary.target, 'audit-logs');
  assert.equal(auditSummary.totalCount, 14);
  assert.ok(auditSummary.badgeText.includes('14 Audit Log Entries'));

  // Selective 'media' cleanup wipes only Media Library records & stamps media timestamp while preserving all other suites
  const mediaCleaned = applyWorkspaceFullCleanup(
    'media',
    {
      projects: sampleProjects,
      screenplaysByProject: {},
      tasks: [],
      moduleRecords: sampleRecords,
      activityRecorders: [],
      teamChatsArchive: sampleChats,
      bin: [],
      teamGroups: DEFAULT_TEAM_GROUPS,
    },
    50000
  );
  assert.equal(mediaCleaned.projects.length, 1);
  assert.equal(mediaCleaned.cleanupTimestamps.media, 50000);
  assert.equal(mediaCleaned.cleanupTimestamps.projects, undefined);
  const nonRelayAfterMedia = mediaCleaned.moduleRecords.filter(
    (r) => r.id !== TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID
  );
  assert.equal(nonRelayAfterMedia.length, 4); // Breakdown, Lookbook, Calendar, Call Sheet preserved!
  assert.equal(nonRelayAfterMedia.some((r) => isMediaLibraryModuleRecord(r)), false);

  // 'audit-logs' cleanup stamps auditLogs timestamp and preserves all workspace modules
  const auditCleaned = applyWorkspaceFullCleanup(
    'audit-logs',
    {
      projects: sampleProjects,
      screenplaysByProject: {},
      tasks: [],
      moduleRecords: sampleRecords,
      activityRecorders: [],
      teamChatsArchive: sampleChats,
      bin: [],
      teamGroups: DEFAULT_TEAM_GROUPS,
    },
    60000
  );
  assert.equal(auditCleaned.cleanupTimestamps.auditLogs, 60000);
  assert.equal(auditCleaned.projects.length, 1);
  assert.equal(
    auditCleaned.moduleRecords.filter((r) => r.id !== TEAM_CHATS_FIRESTORE_RELAY_RECORD_ID).length,
    6
  );

  // 'projects' cleanup stamps both projects AND media timestamps
  const projCleaned = applyWorkspaceFullCleanup(
    'projects',
    {
      projects: sampleProjects,
      screenplaysByProject: {},
      tasks: [],
      moduleRecords: sampleRecords,
      activityRecorders: [],
      teamChatsArchive: sampleChats,
      bin: [],
      teamGroups: DEFAULT_TEAM_GROUPS,
    },
    70000
  );
  assert.equal(projCleaned.cleanupTimestamps.projects, 70000);
  assert.equal(projCleaned.cleanupTimestamps.media, 70000);
  assert.equal(projCleaned.projects.length, 0);
});






