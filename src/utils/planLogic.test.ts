import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLAN_SUBMODULE_TITLES,
  buildBreakdownTasksForProject,
  buildCalendarIcs,
  buildContactsCsv,
  buildContactsPrintHtml,
  buildMediaLibraryIndexText,
  buildMergedCalendarItems,
  buildTemplateTasksForProject,
  importCastFromBreakdowns,
  importTeamUsersToContacts,
  mapPlanTabToSubModuleTitle,
  mapSubModuleTitleToPlanTab,
  parseCalendarEventsFromModuleRecords,
  parseContactsFromModuleRecords,
  parseMediaAssetsFromModuleRecords,
  serializeCalendarEventToModuleRecord,
  serializeContactToModuleRecord,
  serializeMediaAssetToModuleRecord,
  type PlanCalendarEvent,
  type PlanContactItem,
  type PlanMediaAsset,
} from './planLogic';
import {
  buildOrSyncBreakdownFromScreenplay,
} from './breakdownLogic';
import type {
  ModuleRecord,
  Project,
  ScreenplayDoc,
  StudioTask,
  TeamUserAccount,
} from './studioLogic';

const sampleProject: Project = {
  id: 'proj-plan-1',
  name: 'Crimson Horizon',
  type: 'Feature Film',
  initials: 'CH',
  color: '#0052CC',
  locked: false,
  pwd: '',
  scenes: 2,
  status: 'Active',
};

const sampleScreenplay: ScreenplayDoc = {
  id: 501,
  name: 'Shooting Draft',
  version: 'v1',
  versionIdx: 0,
  versionNumber: 1,
  margin: 'normal',
  locked: false,
  pwd: null,
  nextId: 6,
  createdAt: Date.now(),
  updatedAt: Date.now(),
  lines: [
    { id: 1, type: 'scene', text: 'INT. BRIDGE - NIGHT' },
    { id: 2, type: 'action', text: 'COMMANDER VANCE checks the radar, holding a pistol in his heavy leather jacket as an explosion rocks the armored truck outside.' },
    { id: 3, type: 'character', text: 'COMMANDER VANCE' },
    { id: 4, type: 'dialogue', text: 'Prepare for impact.' },
    { id: 5, type: 'character', text: 'DR. ELENA' },
  ],
};

test('Plan submodule <-> tab mapping covers all 4 core Plan sub-topics', () => {
  assert.deepEqual(Array.from(PLAN_SUBMODULE_TITLES), [
    'Project Contacts',
    'Tasks',
    'Calendars',
    'Media Library',
  ]);
  assert.equal(mapSubModuleTitleToPlanTab('Project Contacts'), 'contacts');
  assert.equal(mapSubModuleTitleToPlanTab('Tasks'), 'tasks');
  assert.equal(mapSubModuleTitleToPlanTab('Calendars'), 'calendars');
  assert.equal(mapSubModuleTitleToPlanTab('Media Library'), 'media');
  assert.equal(mapPlanTabToSubModuleTitle('calendars'), 'Calendars');
});

test('Contacts: parses legacy plain-text records, serializes structured contacts, and auto-imports Cast & Studio Team without duplicates', () => {
  const legacyRecord: ModuleRecord = {
    id: 'rec-legacy-1',
    projectId: sampleProject.id,
    category: 'Project Contacts',
    title: 'Arjun Mehta — Director of Photography',
    subtitle: 'Camera Department · arjun.dp@filmstudio.io · +91 98400 11223',
    details: 'Call time: 06:00 AM',
    status: 'done',
    updatedAt: 'Active',
  };

  const structuredContact: PlanContactItem = {
    id: 'c-2',
    projectId: sampleProject.id,
    name: 'Priya Nair',
    role: 'Line Producer',
    department: 'Production',
    phone: '+91 98400 99887',
    email: 'priya@filmstudio.io',
    availability: 'Confirmed',
    dayRate: '₹25,000/day',
    dietaryNotes: 'Vegetarian',
    updatedAt: 'Today',
  };

  const records = [
    legacyRecord,
    serializeContactToModuleRecord(structuredContact, 'Master'),
  ];
  const parsed = parseContactsFromModuleRecords(records, sampleProject.id);

  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].name, 'Arjun Mehta');
  assert.equal(parsed[0].email, 'arjun.dp@filmstudio.io');
  assert.equal(parsed[0].department, 'Camera & Grip');
  assert.equal(parsed[1].dayRate, '₹25,000/day');
  assert.equal(parsed[1].dietaryNotes, 'Vegetarian');

  // Auto-import Cast from Breakdown
  const bd = buildOrSyncBreakdownFromScreenplay(null, {
    project: sampleProject,
    screenplay: sampleScreenplay,
    actorLabel: 'Master',
  });
  const importedCast = importCastFromBreakdowns([bd], parsed, sampleProject.id, 'Master');
  assert.ok(importedCast.length >= 2);
  assert.ok(importedCast.some((c) => c.characterName?.toUpperCase().includes('VANCE')));

  // Re-running importCastFromBreakdowns produces 0 duplicates
  const duplicateCheck = importCastFromBreakdowns(
    [bd],
    [...parsed, ...importedCast],
    sampleProject.id,
    'Master'
  );
  assert.equal(duplicateCheck.length, 0);

  // Import Studio Team members
  const teamUsers: TeamUserAccount[] = [
    {
      userId: 'FS-USR-01',
      displayName: 'Karthik DP',
      email: 'karthik@studio.io',
      role: 'Cinematographer',
      permission: 'edit',
      tempPassword: 'tmp',
      passwordHash: 'x',
      mustChangePassword: false,
      accessKey: 'KEY1',
      status: 'active',
      createdAtIso: '2026-01-01T00:00:00.000Z',
      updatedAtIso: '2026-01-01T00:00:00.000Z',
    },
    {
      userId: 'FS-USR-02',
      displayName: 'Priya Nair', // Already in contacts
      email: 'priya@filmstudio.io',
      role: 'Line Producer',
      permission: 'edit',
      tempPassword: 'tmp',
      passwordHash: 'x',
      mustChangePassword: false,
      accessKey: 'KEY1',
      status: 'active',
      createdAtIso: '2026-01-01T00:00:00.000Z',
      updatedAtIso: '2026-01-01T00:00:00.000Z',
    },
  ];
  const importedTeam = importTeamUsersToContacts(
    teamUsers,
    parsed,
    sampleProject.id,
    'Master'
  );
  assert.equal(importedTeam.length, 1);
  assert.equal(importedTeam[0].name, 'Karthik DP');
  assert.equal(importedTeam[0].department, 'Camera & Grip');

  // CSV & Print HTML exports
  const csv = buildContactsCsv([...parsed, ...importedTeam]);
  assert.ok(csv.includes('Arjun Mehta'));
  assert.ok(csv.includes('Karthik DP'));
  const html = buildContactsPrintHtml(sampleProject, parsed);
  assert.ok(html.includes('Crew &amp; Cast Contact Sheet'));
  assert.ok(html.includes('Arjun Mehta'));
});

test('Calendars: merges Stripboard Shoot Days, Task Deadlines, and Custom Events, detects Cast/Crew conflicts, and exports valid .ics', () => {
  const bd = buildOrSyncBreakdownFromScreenplay(null, {
    project: sampleProject,
    screenplay: sampleScreenplay,
    actorLabel: 'Master',
  });
  // Pin Day 1 to a specific date
  bd.shootDays[0].shootDate = '2026-12-10';

  const castContact: PlanContactItem = {
    id: 'contact-vance',
    projectId: sampleProject.id,
    name: 'Vikram Rao',
    role: 'Lead Actor',
    department: 'Cast',
    characterName: 'COMMANDER VANCE',
    phone: '+91 90000 11111',
    email: 'vikram@cast.io',
    availability: 'Confirmed',
    unavailableDates: ['2026-12-12'],
    updatedAt: 'Today',
  };

  const ev1: PlanCalendarEvent = {
    id: 'ev-1',
    projectId: sampleProject.id,
    title: 'Costume Fitting',
    eventType: 'Rehearsal',
    date: '2026-12-10', // Same date as Shoot Day 1!
    startTime: '10:00',
    endTime: '12:00',
    location: 'Studio B',
    assignedContactIds: ['contact-vance'],
    status: 'todo',
    updatedAt: 'Today',
  };

  const ev2: PlanCalendarEvent = {
    id: 'ev-2',
    projectId: sampleProject.id,
    title: 'Table Read',
    eventType: 'Table Read',
    date: '2026-12-12', // Blocked unavailable date for Vikram Rao!
    startTime: '14:00',
    assignedContactIds: ['contact-vance'],
    status: 'todo',
    updatedAt: 'Today',
  };

  const rec1 = serializeCalendarEventToModuleRecord(ev1, 'Master');
  const rec2 = serializeCalendarEventToModuleRecord(ev2, 'Master');
  const parsedEvents = parseCalendarEventsFromModuleRecords([rec1, rec2], sampleProject.id);
  assert.equal(parsedEvents.length, 2);

  const sampleTask: StudioTask = {
    id: 't-cal-1',
    key: 'CH-1',
    title: 'Lock space helmet prop',
    module: 'Plan',
    projectId: sampleProject.id,
    assignee: 'Art Dept',
    priority: 'High',
    status: 'inprogress',
    dueDate: '2026-12-11',
  };

  const { items, conflicts } = buildMergedCalendarItems({
    customEvents: parsedEvents,
    breakdowns: [bd],
    tasks: [sampleTask],
    contacts: [castContact],
    layers: {
      customMilestones: true,
      stripboardShootDays: true,
      taskDeadlines: true,
    },
    anchorTodayIso: '2026-12-01',
  });

  // Should contain 2 custom events + 1 stripboard shoot day + 1 task deadline
  assert.equal(items.length, 4);
  assert.ok(items.some((i) => i.source === 'stripboard' && i.date === '2026-12-10'));
  assert.ok(items.some((i) => i.source === 'task' && i.date === '2026-12-11'));

  // Conflicts: double-booked on 2026-12-10 AND unavailable_date on 2026-12-12
  assert.ok(conflicts.some((c) => c.reason === 'double_booked' && c.date === '2026-12-10'));
  assert.ok(conflicts.some((c) => c.reason === 'unavailable_date' && c.date === '2026-12-12'));

  const ics = buildCalendarIcs(sampleProject, items);
  assert.ok(ics.includes('BEGIN:VCALENDAR'));
  assert.ok(ics.includes('BEGIN:VEVENT'));
  assert.ok(ics.includes('Costume Fitting'));
  assert.ok(ics.includes('END:VCALENDAR'));
});

test('Tasks templates & Breakdown element tasks generate deduplicated tasks and Media Library round-trips cleanly', () => {
  const firstBatch = buildTemplateTasksForProject({
    templateId: 'preprod-essentials',
    project: sampleProject,
    existingTasks: [],
    defaultAssignee: 'Dhinakaran',
    actorLabel: 'Master',
    anchorDateIso: '2026-12-01',
  });
  assert.equal(firstBatch.length, 4);

  // Applying same pack again yields 0 duplicates
  const secondBatch = buildTemplateTasksForProject({
    templateId: 'preprod-essentials',
    project: sampleProject,
    existingTasks: firstBatch,
    defaultAssignee: 'Dhinakaran',
    actorLabel: 'Master',
    anchorDateIso: '2026-12-01',
  });
  assert.equal(secondBatch.length, 0);

  const bd = buildOrSyncBreakdownFromScreenplay(null, {
    project: sampleProject,
    screenplay: sampleScreenplay,
    actorLabel: 'Master',
  });
  bd.scenes[0].elements.push(
    { id: 'el-prop-1', name: 'Laser Pistol', category: 'props', quantity: 2 },
    { id: 'el-veh-1', name: 'Armored Truck', category: 'vehicles', quantity: 1 },
    { id: 'el-ward-1', name: 'Flight Jacket', category: 'wardrobe', quantity: 1 }
  );
  bd.elementMetaByKey['vehicles::ARMORED TRUCK'] = {
    key: 'vehicles::ARMORED TRUCK',
    readiness: 'Sourcing',
    owner: 'Transport Dept',
  };
  bd.elementMetaByKey['wardrobe::FLIGHT JACKET'] = {
    key: 'wardrobe::FLIGHT JACKET',
    readiness: 'Confirmed',
    owner: 'Costume Lead',
  };

  const bdTasks = buildBreakdownTasksForProject({
    breakdowns: [bd],
    project: sampleProject,
    existingTasks: firstBatch,
    actorLabel: 'Master',
    anchorDateIso: '2026-12-01',
  });
  assert.equal(bdTasks.length, 2);
  assert.ok(bdTasks.some((t) => t.title.includes('Laser Pistol') && t.status === 'todo'));
  assert.ok(bdTasks.some((t) => t.title.includes('Armored Truck') && t.status === 'inprogress'));
  assert.ok(!bdTasks.some((t) => t.title.includes('Flight Jacket')));

  // Media Library round-trip & index export
  const asset: PlanMediaAsset = {
    id: 'media-1',
    projectId: sampleProject.id,
    title: 'Warehouse Exterior Scout',
    category: 'Location Scouts',
    kind: 'image',
    url: 'https://drive.google.com/file/d/example/view',
    linkedScenes: ['1', '4'],
    tags: ['night', 'rain'],
    approvalStatus: 'Approved',
    notes: 'Good overhead rig points.',
    updatedAt: 'Today',
  };
  const parsedAssets = parseMediaAssetsFromModuleRecords(
    [serializeMediaAssetToModuleRecord(asset, 'Master')],
    sampleProject.id
  );
  assert.equal(parsedAssets.length, 1);
  assert.deepEqual(parsedAssets[0].linkedScenes, ['1', '4']);
  assert.equal(parsedAssets[0].approvalStatus, 'Approved');

  const indexText = buildMediaLibraryIndexText(sampleProject, parsedAssets);
  assert.ok(indexText.includes('Warehouse Exterior Scout'));
  assert.ok(indexText.includes('Sc 1, 4'));
});
