import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHOOT_SUBMODULE_TITLES,
  mapSubModuleTitleToShootTab,
  mapShootTabToSubModuleTitle,
  parseCallSheetsFromModuleRecords,
  serializeCallSheetToModuleRecord,
  parseLocationsFromModuleRecords,
  serializeLocationToModuleRecord,
  parseOnSetDayLogsFromModuleRecords,
  serializeOnSetDayLogToModuleRecord,
  parseDprsFromModuleRecords,
  serializeDprToModuleRecord,
  buildCallSheetFromStripboardDay,
  extractLocationsFromBreakdowns,
  buildOnSetDayLogFromProject,
  compileDprFromDayData,
  computeOnSetProgressStats,
  computeTechScoutScore,
  buildGoogleMapsDirectionsUrl,
  buildCallSheetPrintHtml,
  buildDprPrintHtml,
  buildCallSheetChatSummary,
  buildDprChatSummary,
  isPermitExpiringSoon,
  formatEighthsLabel,
  type ShootCallSheet,
  type ShootLocationItem,
} from './shootLogic';
import type { ModuleRecord, Project, ProjectShotList } from './studioLogic';
import type { ProjectBreakdownDocument } from './breakdownLogic';
import type { PlanContactItem } from './planLogic';

const sampleProject: Project = {
  id: 'proj-1',
  name: 'Crimson Horizon',
  type: 'Feature Film',
  initials: 'CH',
  color: '#0052CC',
  locked: false,
  pwd: '',
  scenes: 24,
  status: 'Active',
};

test('Shoot tab mapping covers all 4 Shoot sub-modules cleanly', () => {
  assert.deepEqual(Array.from(SHOOT_SUBMODULE_TITLES), [
    'Call Sheets',
    'Locations',
    'On-Set Log',
    'Daily Production Reports',
  ]);
  assert.equal(mapSubModuleTitleToShootTab('Call Sheets'), 'call-sheets');
  assert.equal(mapSubModuleTitleToShootTab('Locations'), 'locations');
  assert.equal(mapSubModuleTitleToShootTab('On-Set Log'), 'on-set-log');
  assert.equal(mapSubModuleTitleToShootTab('Daily Production Reports'), 'dpr');
  assert.equal(mapShootTabToSubModuleTitle('on-set-log'), 'On-Set Log');
  assert.equal(mapShootTabToSubModuleTitle('dpr'), 'Daily Production Reports');
});

test('Backward-compatible parsing upgrades legacy Call Sheets and Locations records cleanly', () => {
  const legacyRecords: ModuleRecord[] = [
    {
      id: 'rec-17',
      projectId: 'proj-1',
      category: 'Call Sheets',
      title: 'Call Sheet #01 — Wednesday, Oct 21',
      subtitle: 'General Crew Call: 06:30 AM · Shooting Call: 07:30 AM · Stage A',
      details: 'Weather: Clear · 28°C',
      status: 'inprogress',
      updatedAt: 'Sent to 42 crew',
    },
    {
      id: 'rec-18',
      projectId: 'proj-1',
      category: 'Locations',
      title: 'Pinnacle Studios — Stage A (Orbital Set)',
      subtitle: 'Chennai Film City, Sector 4 · Full power & HVAC grid available',
      details: 'Permit #CH-8841 Verified',
      status: 'done',
      updatedAt: 'Confirmed',
    },
  ];

  const sheets = parseCallSheetsFromModuleRecords(legacyRecords, 'proj-1');
  assert.equal(sheets.length, 1);
  assert.equal(sheets[0].dayNumber, 1);
  assert.equal(sheets[0].generalCrewCall, '06:30 AM');
  assert.equal(sheets[0].shootCall, '07:30 AM');
  assert.equal(sheets[0].primaryLocationName, 'Stage A');

  const locs = parseLocationsFromModuleRecords(legacyRecords, 'proj-1');
  assert.equal(locs.length, 1);
  assert.equal(locs[0].permitStatus, 'Locked');
  assert.equal(locs[0].permitNumber, 'CH-8841');
  assert.equal(locs[0].techScout.electricity, true);
});

test('Stripboard Call Sheet generator pulls scenes, contacts, locations, and round-trips serialization', () => {
  const breakdownDoc: ProjectBreakdownDocument = {
    id: 'bd-1',
    projectId: 'proj-1',
    projectName: 'Crimson Horizon',
    screenplayId: 1,
    screenplayName: 'Draft 1',
    title: 'Main Breakdown',
    scenes: [
      {
        id: 'sc-1',
        sceneNumber: '12',
        heading: 'EXT. NIGHT BRIDGE - NIGHT',
        intExt: 'EXT',
        location: 'Night Bridge',
        timeOfDay: 'NIGHT',
        synopsis: 'Hero crosses rainy suspension bridge.',
        pageEighths: 10,
        estShootMinutes: 90,
        scriptDay: '1',
        unit: 'Main Unit',
        status: 'Locked',
        elements: [
          { id: 'el-1', name: 'ARJUN', category: 'cast', quantity: 1 },
          { id: 'el-2', name: 'RAIN TOWER', category: 'sfx', quantity: 1 },
        ],
        lines: [],
      },
    ],
    shootDays: [
      {
        id: 'day-1',
        dayNumber: 1,
        label: 'Shoot Day 1',
        shootDate: '2026-12-10',
        locationHeader: 'Night Bridge',
        sceneIds: ['sc-1'],
      },
    ],
    unscheduledSceneIds: [],
    castIdMap: { ARJUN: 1 },
    elementMetaByKey: {},
    targetPagesPerDayEighths: 48,
    lastSyncedAt: Date.now(),
    updatedAt: Date.now(),
    lastEditedBy: 'Master',
  };

  const contacts: PlanContactItem[] = [
    {
      id: 'c-1',
      projectId: 'proj-1',
      name: 'Vikram Rao',
      role: 'Lead Actor',
      department: 'Cast',
      characterName: 'ARJUN',
      phone: '+91 98400 11111',
      email: 'vikram@studio.test',
      availability: 'Confirmed',
      updatedAt: 'Today',
    },
    {
      id: 'c-2',
      projectId: 'proj-1',
      name: 'Priya Menon',
      role: '1st AD',
      department: 'Direction',
      phone: '+91 98400 22222',
      email: 'priya@studio.test',
      availability: 'Confirmed',
      updatedAt: 'Today',
    },
  ];

  const existingLocations: ShootLocationItem[] = [
    {
      id: 'loc-1',
      projectId: 'proj-1',
      name: 'Night Bridge',
      address: 'Napier Bridge Approach, Chennai',
      mapsQuery: 'Napier Bridge Chennai',
      permitStatus: 'Locked',
      parkingBasecamp: 'North Pier Basecamp',
      powerAccess: '125kVA Silent Genny',
      soundNotes: 'Traffic lockup needed between takes',
      generalNotes: '',
      linkedScenes: ['12'],
      linkedShootDays: [1],
      linkedMediaIds: [],
      techScout: {
        electricity: true,
        soundChecked: true,
        sunPath: true,
        parkingVerified: true,
        washrooms: false,
        cellSignal: true,
      },
      updatedAt: 'Today',
    },
  ];

  const generated: ShootCallSheet = buildCallSheetFromStripboardDay({
    project: sampleProject,
    breakdownDoc,
    shootDay: breakdownDoc.shootDays[0],
    contacts,
    locations: existingLocations,
    actorLabel: 'Master Admin',
  });

  assert.equal(generated.dayNumber, 1);
  assert.equal(generated.shootDate, '2026-12-10');
  assert.equal(generated.scenes.length, 1);
  assert.equal(generated.castCalls.length, 1);
  assert.equal(generated.crewCalls.length, 1);
  assert.equal(generated.primaryLocationAddress, 'Napier Bridge Approach, Chennai');
  assert.equal(generated.basecampParking, 'North Pier Basecamp');

  // Round-trip serialize -> parse
  const rec = serializeCallSheetToModuleRecord(generated, 'Master Admin');
  const parsed = parseCallSheetsFromModuleRecords([rec], 'proj-1');
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].scenes[0].sceneNumber, '12');
  assert.equal(parsed[0].castCalls[0].name, 'Vikram Rao (ARJUN)');

  // HTML print & chat summary
  const html = buildCallSheetPrintHtml(sampleProject, generated);
  assert.ok(html.includes('Crimson Horizon'));
  assert.ok(html.includes('Napier Bridge Approach'));
  const chatSummary = buildCallSheetChatSummary(sampleProject, generated);
  assert.ok(chatSummary.includes('CALL SHEET'));
  assert.ok(chatSummary.includes('Sc 12'));

  // Extract locations skips already-present Night Bridge
  const newLocs = extractLocationsFromBreakdowns({
    breakdowns: [breakdownDoc],
    existingLocations,
    projectId: 'proj-1',
    actorLabel: 'Master',
  });
  assert.equal(newLocs.length, 0);
});

test('On-Set Log progress stats, DPR auto-compilation, tech scout & maps helpers work accurately', () => {
  const shotLists: ProjectShotList[] = [
    {
      id: 'sl-1',
      projectId: 'proj-1',
      projectName: 'Crimson Horizon',
      screenplayId: 'sp-1',
      screenplayName: 'Draft 1',
      screenplayVersion: 'v1',
      allCharacters: ['ARJUN'],
      scenes: [
        {
          id: 'sg-1',
          sceneNumber: '12',
          slugline: 'EXT. NIGHT BRIDGE - NIGHT',
          intExt: 'EXT',
          scriptLocation: 'NIGHT BRIDGE',
          timeOfDay: 'NIGHT',
          shootingLocation: 'Napier Bridge',
          shootDate: '2026-12-10',
          charactersInScene: ['ARJUN'],
          shots: [
            {
              id: 'sh-1',
              shotIdentifier: '12A',
              shotSize: 'WS',
              cameraAngle: 'Eye Level',
              movementRig: 'Static',
              lens: '24mm',
              actionDescription: 'Wide bridge establisher',
              status: 'Shot',
              characters: ['ARJUN'],
            } as any,
            {
              id: 'sh-2',
              shotIdentifier: '12B',
              shotSize: 'CU',
              cameraAngle: 'Eye Level',
              movementRig: 'Handheld',
              lens: '50mm',
              actionDescription: 'Arjun close-up',
              status: 'Planned',
              characters: ['ARJUN'],
            } as any,
          ],
        },
      ],
      createdAt: Date.now(),
      updatedAt: Date.now(),
    },
  ];

  const dayLog = buildOnSetDayLogFromProject({
    projectId: 'proj-1',
    dayNumber: 1,
    shootDate: '2026-12-10',
    shotLists,
    actorLabel: 'Script Sup',
  });
  assert.equal(dayLog.shotItems.length, 2);

  // Mark 2nd shot Pickup Needed & log 2 takes (1 circle take)
  dayLog.shotItems[1].status = 'Pickup Needed';
  dayLog.takes.push(
    {
      id: 'tk-1',
      slate: '12A-1',
      sceneNumber: '12',
      shotNumber: '12A',
      takeNumber: 1,
      lens: '24mm',
      cameraRoll: 'A001',
      soundRoll: 'S001',
      circleTake: true,
      continuityNote: 'Umbrella in left hand',
      loggedAt: '08:15 AM',
    },
    {
      id: 'tk-2',
      slate: '12B-1',
      sceneNumber: '12',
      shotNumber: '12B',
      takeNumber: 1,
      lens: '50mm',
      cameraRoll: 'A001',
      soundRoll: 'S002',
      circleTake: false,
      continuityNote: 'Rain blur on lens',
      loggedAt: '08:40 AM',
    }
  );

  const stats = computeOnSetProgressStats(dayLog);
  assert.equal(stats.totalShots, 2);
  assert.equal(stats.shotCount, 1);
  assert.equal(stats.pickupCount, 1);
  assert.equal(stats.completionPct, 50);
  assert.equal(stats.totalTakes, 2);
  assert.equal(stats.circleTakes, 1);

  // Round-trip On-Set Log serialization
  const onSetRec = serializeOnSetDayLogToModuleRecord(dayLog, 'Script Sup');
  const parsedLogs = parseOnSetDayLogsFromModuleRecords([onSetRec], 'proj-1');
  assert.equal(parsedLogs[0].takes.length, 2);

  // Auto-compile DPR
  const dpr = compileDprFromDayData({
    projectId: 'proj-1',
    dayNumber: 1,
    onSetLog: dayLog,
    actorLabel: '1st AD',
  });
  assert.equal(dpr.shotsScheduled, 2);
  assert.equal(dpr.shotsCompleted, 1);
  assert.equal(dpr.pickupsNeeded, 1);
  assert.equal(dpr.totalTakes, 2);
  assert.equal(dpr.circleTakes, 1);
  assert.equal(dpr.cameraRolls, 'A001');
  assert.equal(dpr.soundRolls, 'S001, S002');

  const dprRec = serializeDprToModuleRecord(dpr, '1st AD');
  const parsedDprs = parseDprsFromModuleRecords([dprRec], 'proj-1');
  assert.equal(parsedDprs[0].cameraRolls, 'A001');

  const dprHtml = buildDprPrintHtml(sampleProject, dpr);
  assert.ok(dprHtml.includes('Daily Production Report'));
  assert.ok(dprHtml.includes('A001'));
  assert.ok(buildDprChatSummary(sampleProject, dpr).includes('DAILY WRAP REPORT'));

  // Utility helpers
  assert.equal(formatEighthsLabel(10), '1 2/8 pgs');
  assert.equal(
    buildGoogleMapsDirectionsUrl('Napier Bridge Chennai'),
    'https://www.google.com/maps/search/?api=1&query=Napier%20Bridge%20Chennai'
  );
  assert.deepEqual(computeTechScoutScore({ electricity: true, soundChecked: true }), {
    completed: 2,
    total: 6,
  });

  const now = new Date('2026-12-02T12:00:00Z').getTime();
  assert.equal(isPermitExpiringSoon('2026-12-01', now), 'expired');
  assert.equal(isPermitExpiringSoon('2026-12-05', now), 'soon');
  assert.equal(isPermitExpiringSoon('2026-12-25', now), 'ok');
});
