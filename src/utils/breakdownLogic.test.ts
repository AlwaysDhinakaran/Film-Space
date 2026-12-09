import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BREAKDOWN_CATEGORIES,
  parseSceneHeadingMeta,
  estimateSceneEighths,
  formatPageEighths,
  getStripColorSpec,
  buildOrSyncBreakdownFromScreenplay,
  addBreakdownElementToScene,
  removeBreakdownElementFromScene,
  updateBreakdownSceneMeta,
  updateMasterElementMeta,
  addStripboardShootDay,
  updateStripboardShootDay,
  deleteStripboardShootDay,
  moveSceneStrip,
  autoSortStripboardScenes,
  computeShootDaySummary,
  aggregateMasterElements,
  computeDayOutOfDaysMatrix,
  buildDoodCsv,
  buildDoodReportPdfHtml,
  buildDepartmentSheetPdfHtml,
  buildShootingSchedulePdfHtml,
  buildShootSidesPdfHtml,
  serializeBreakdownToModuleRecord,
  parseBreakdownsFromModuleRecords,
} from './breakdownLogic';
import type { Project, ScreenplayDoc } from './studioLogic';

const sampleProject: Project = {
  id: 'proj-bd-test',
  name: 'Crimson Horizon',
  type: 'Feature Film',
  initials: 'CH',
  color: '#0052CC',
  locked: false,
  pwd: '',
  scenes: 4,
  status: 'Active',
};

const sampleScreenplay: ScreenplayDoc = {
  id: 101,
  name: 'Crimson Horizon Draft 3',
  version: 'Draft 3',
  versionIdx: 2,
  margin: 'normal',
  locked: false,
  pwd: null,
  createdAt: 1700000000000,
  updatedAt: 1700000000000,
  nextId: 20,
  lines: [
    { id: 1, type: 'scene', text: 'INT. OBSERVATORY DOME - NIGHT', lockedSceneNumber: '1' },
    { id: 2, type: 'action', text: 'Arjun holds a vintage revolver near the telescope console.' },
    { id: 3, type: 'character', text: 'ARJUN (V.O.)' },
    { id: 4, type: 'dialogue', text: 'Signal locked on Sector Nine.' },
    { id: 5, type: 'character', text: 'MIRA' },
    { id: 6, type: 'dialogue', text: 'Grab the vintage revolver and move!' },
    { id: 7, type: 'scene', text: 'EXT. HARBOR DOCKS - DAY', lockedSceneNumber: '2' },
    { id: 8, type: 'action', text: 'A police jeep screeches to a halt beside the cargo ship.' },
    { id: 9, type: 'character', text: 'ARJUN' },
    { id: 10, type: 'dialogue', text: 'Check the manifests now.' },
    { id: 11, type: 'scene', text: 'EXT. OBSERVATORY RIDGE - DAWN', lockedSceneNumber: '3' },
    { id: 12, type: 'action', text: 'Mira spots the vintage revolver glinting on the rocks.' },
    { id: 13, type: 'character', text: 'MIRA' },
    { id: 14, type: 'dialogue', text: 'He left it behind.' },
    { id: 15, type: 'scene', text: 'EXT. HARBOR DOCKS - NIGHT', lockedSceneNumber: '4' },
    { id: 16, type: 'action', text: 'Rain machine pours over the dock as Arjun sprints past.' },
    { id: 17, type: 'character', text: 'ARJUN' },
    { id: 18, type: 'dialogue', text: 'Roll camera on the stunt jump!' },
  ],
};

test('parseSceneHeadingMeta, film page eighths, and industry stripboard color specs', () => {
  assert.equal(BREAKDOWN_CATEGORIES.length, 14);

  assert.deepEqual(parseSceneHeadingMeta('INT. OBSERVATORY DOME - NIGHT'), {
    intExt: 'INT',
    location: 'OBSERVATORY DOME',
    timeOfDay: 'NIGHT',
  });
  assert.deepEqual(parseSceneHeadingMeta('EXT. HARBOR DOCKS - DAY'), {
    intExt: 'EXT',
    location: 'HARBOR DOCKS',
    timeOfDay: 'DAY',
  });
  assert.deepEqual(parseSceneHeadingMeta('INT/EXT. POLICE JEEP - DAWN'), {
    intExt: 'INT/EXT',
    location: 'POLICE JEEP',
    timeOfDay: 'DAWN',
  });
  // Tamil scene heading support
  const tamilMeta = parseSceneHeadingMeta('வெளி. மெரினா கடற்கரை - இரவு');
  assert.equal(tamilMeta.intExt, 'EXT');
  assert.equal(tamilMeta.timeOfDay, 'NIGHT');

  assert.equal(formatPageEighths(4), '4/8 pg');
  assert.equal(formatPageEighths(8), '1 pg');
  assert.equal(formatPageEighths(11), '1 3/8 pgs');
  assert.ok(estimateSceneEighths(sampleScreenplay.lines.slice(0, 6)) >= 1);

  assert.equal(getStripColorSpec('INT', 'DAY').key, 'INT_DAY');
  assert.equal(getStripColorSpec('EXT', 'DAY').key, 'EXT_DAY');
  assert.equal(getStripColorSpec('INT', 'NIGHT').key, 'INT_NIGHT');
  assert.equal(getStripColorSpec('EXT', 'NIGHT').key, 'EXT_NIGHT');
  assert.equal(getStripColorSpec('EXT', 'DAWN').key, 'MAGIC');
});

test('buildOrSyncBreakdownFromScreenplay auto-detects scenes & Cast IDs and re-syncs non-destructively', () => {
  let doc = buildOrSyncBreakdownFromScreenplay(null, {
    project: sampleProject,
    screenplay: sampleScreenplay,
    actorLabel: 'Dhinakaran',
    nowMs: 1700001000000,
  });

  assert.equal(doc.scenes.length, 4);
  assert.equal(doc.scenes[0].sceneNumber, '1');
  assert.equal(doc.scenes[0].location, 'OBSERVATORY DOME');
  assert.equal(doc.scenes[0].timeOfDay, 'NIGHT');

  // ARJUN (V.O.) cleaned to ARJUN, MIRA detected
  const sc1Cast = doc.scenes[0].elements.filter((e) => e.category === 'cast');
  assert.equal(sc1Cast.length, 2);
  assert.ok(sc1Cast.some((c) => c.name === 'ARJUN' && c.castId === 1));
  assert.ok(sc1Cast.some((c) => c.name === 'MIRA' && c.castId === 2));

  // Tag "Vintage Revolver" in ALL matching scenes (Scene 1 & Scene 3)
  doc = addBreakdownElementToScene(
    doc,
    doc.scenes[0].id,
    {
      name: 'Vintage Revolver',
      category: 'props',
      quantity: 1,
      matchedText: 'vintage revolver',
      tagInAllMatchingScenes: true,
      note: 'Rubber hero + practical replica',
    },
    1700001005000
  );

  assert.ok(doc.scenes[0].elements.some((e) => e.name === 'Vintage Revolver'));
  assert.ok(!doc.scenes[1].elements.some((e) => e.name === 'Vintage Revolver'));
  assert.ok(doc.scenes[2].elements.some((e) => e.name === 'Vintage Revolver'));

  // Non-destructive re-sync after screenplay edit keeps manual props intact
  const editedScript: ScreenplayDoc = {
    ...sampleScreenplay,
    lines: [
      ...sampleScreenplay.lines,
      { id: 19, type: 'scene', text: 'INT. HOSPITAL CORRIDOR - DAY', lockedSceneNumber: '5' },
      { id: 20, type: 'action', text: 'Doctors rush down the hall.' },
    ],
  };

  const resynced = buildOrSyncBreakdownFromScreenplay(doc, {
    project: sampleProject,
    screenplay: editedScript,
    nowMs: 1700001010000,
  });
  assert.equal(resynced.scenes.length, 5);
  assert.ok(resynced.scenes[0].elements.some((e) => e.name === 'Vintage Revolver'));
  // Brand new scene #5 goes to unscheduled tray when shootDays already exist
  assert.equal(resynced.unscheduledSceneIds.length, 1);
  assert.equal(resynced.unscheduledSceneIds[0], resynced.scenes[4].id);
});

test('Stripboard scheduling, auto-sort, DOOD matrix, exports, and ModuleRecord round-trip work end-to-end', () => {
  let doc = buildOrSyncBreakdownFromScreenplay(null, {
    project: sampleProject,
    screenplay: sampleScreenplay,
    nowMs: 1700002000000,
  });

  // Add a Prop and a Vehicle
  doc = addBreakdownElementToScene(doc, doc.scenes[1].id, {
    name: 'Police Jeep',
    category: 'vehicles',
    quantity: 1,
  });
  doc = updateMasterElementMeta(doc, 'vehicles', 'Police Jeep', {
    readiness: 'Confirmed',
    owner: 'Transport HOD',
  });
  doc = updateBreakdownSceneMeta(doc, doc.scenes[0].id, {
    status: 'Locked',
    estShootMinutes: 120,
  });

  // Create Day 2 and Day 3 and schedule: Day 1 = Sc 1 (ARJUN, MIRA), Day 2 = Sc 2 (ARJUN), Day 3 = Sc 3 (MIRA) & Sc 4 (ARJUN)
  doc = addStripboardShootDay(doc, { label: 'Shoot Day 2', shootDate: '2026-12-08' }, 1700002001000);
  doc = addStripboardShootDay(doc, { label: 'Shoot Day 3', shootDate: '2026-12-09' }, 1700002002000);
  const [d1, d2, d3] = doc.shootDays;

  doc = moveSceneStrip(doc, doc.scenes[0].id, d1.id, 0);
  doc = moveSceneStrip(doc, doc.scenes[1].id, d2.id, 0);
  doc = moveSceneStrip(doc, doc.scenes[2].id, d3.id, 0);
  doc = moveSceneStrip(doc, doc.scenes[3].id, d3.id, 1);

  // Verify DOOD Matrix:
  // ARJUN works Day 1 (SW), Day 2 (W), Day 3 (WF) => 3 workDays, 0 holdDays
  // MIRA works Day 1 (SW), Day 2 (H - Hold!), Day 3 (WF) => 2 workDays, 1 holdDay, span 3
  const dood = computeDayOutOfDaysMatrix(doc, 'cast');
  const arjunRow = dood.find((r) => r.name === 'ARJUN')!;
  const miraRow = dood.find((r) => r.name === 'MIRA')!;

  assert.equal(arjunRow.cellsByDayId[d1.id], 'SW');
  assert.equal(arjunRow.cellsByDayId[d2.id], 'W');
  assert.equal(arjunRow.cellsByDayId[d3.id], 'WF');
  assert.equal(arjunRow.workDays, 3);
  assert.equal(arjunRow.holdDays, 0);

  assert.equal(miraRow.cellsByDayId[d1.id], 'SW');
  assert.equal(miraRow.cellsByDayId[d2.id], 'H');
  assert.equal(miraRow.cellsByDayId[d3.id], 'WF');
  assert.equal(miraRow.workDays, 2);
  assert.equal(miraRow.holdDays, 1);
  assert.equal(miraRow.totalDaysSpan, 3);

  // Verify Day Summary warnings & Master Elements aggregation
  const d3Summary = computeShootDaySummary(doc, doc.shootDays[2]);
  assert.equal(d3Summary.sceneCount, 2);
  const master = aggregateMasterElements(doc);
  const jeep = master.find((m) => m.name === 'Police Jeep')!;
  assert.equal(jeep.readiness, 'Confirmed');
  assert.deepEqual(jeep.shootDayNumbers, [2]);

  // Verify Auto-Sort by Location groups both HARBOR DOCKS scenes consecutively
  const locSorted = autoSortStripboardScenes(doc, 'location');
  const flatSortedIds = locSorted.shootDays.flatMap((d) => d.sceneIds);
  const idxSc2 = flatSortedIds.indexOf(doc.scenes[1].id);
  const idxSc4 = flatSortedIds.indexOf(doc.scenes[3].id);
  assert.equal(Math.abs(idxSc2 - idxSc4), 1);

  // Verify remove element, update day, delete day moves scenes to unscheduled
  const jeepElId = doc.scenes[1].elements.find((e) => e.name === 'Police Jeep')!.id;
  doc = removeBreakdownElementFromScene(doc, doc.scenes[1].id, jeepElId);
  assert.ok(!doc.scenes[1].elements.some((e) => e.name === 'Police Jeep'));

  doc = updateStripboardShootDay(doc, d2.id, { locationHeader: 'Harbor Docks' });
  assert.equal(doc.shootDays[1].locationHeader, 'Harbor Docks');

  const deletedDayDoc = deleteStripboardShootDay(doc, d2.id);
  assert.equal(deletedDayDoc.shootDays.length, 2);
  assert.ok(deletedDayDoc.unscheduledSceneIds.includes(doc.scenes[1].id));

  // Verify Reports & Sides Exports
  const csv = buildDoodCsv(doc, 'cast');
  assert.ok(csv.includes('ARJUN') && csv.includes('SW') && csv.includes('WF'));
  assert.ok(buildDoodReportPdfHtml(doc, sampleProject, 'cast').includes('Day Out of Days'));
  assert.ok(buildDepartmentSheetPdfHtml(doc, sampleProject, 'all').includes('Department Breakdown'));
  assert.ok(buildShootingSchedulePdfHtml(doc, sampleProject).includes('Stripboard Shooting Schedule'));

  const sides = buildShootSidesPdfHtml(doc, sampleProject, {
    title: 'Shoot Day 1 Sides',
    sceneIds: [doc.scenes[0].id],
    includeCoverSheet: true,
    halfPageFormat: true,
  });
  assert.equal(sides.sceneCount, 1);
  assert.ok(sides.html.includes('PRODUCTION SIDES COVER SHEET'));
  assert.ok(sides.html.includes('Signal locked on Sector Nine.'));

  // Verify ModuleRecord serialization & parsing round-trip
  const rec = serializeBreakdownToModuleRecord(doc);
  assert.equal(rec.category, 'Script Breakdowns');
  assert.equal(rec.projectId, sampleProject.id);
  const parsed = parseBreakdownsFromModuleRecords([rec], sampleProject.id);
  assert.equal(parsed.length, 1);
  assert.equal(parsed[0].id, doc.id);
  assert.equal(parsed[0].scenes.length, 4);
});
