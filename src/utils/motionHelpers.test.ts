import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getDrillDirection,
  getRouteDepth,
  computeSlidingIndicator,
  getCappedStaggerDelayMs,
  shouldAnimate,
} from './motionHelpers';

test('getDrillDirection computes forward, back, and none accurately', () => {
  assert.equal(getDrillDirection(0, 1), 'forward');
  assert.equal(getDrillDirection(1, 2), 'forward');
  assert.equal(getDrillDirection(2, 1), 'back');
  assert.equal(getDrillDirection(1, 0), 'back');
  assert.equal(getDrillDirection(1, 1), 'none');
  assert.equal(getDrillDirection(Number.NaN, 1), 'none');
});

test('getRouteDepth reflects Film Studio navigation hierarchy', () => {
  assert.equal(getRouteDepth('home'), 0);
  assert.equal(getRouteDepth('projects'), 0);
  assert.equal(getRouteDepth('settings', null), 0);
  assert.equal(getRouteDepth('settings', 'team-users'), 1);
  assert.equal(getRouteDepth('detail'), 1);
  assert.equal(getRouteDepth('module-workspace'), 2);
  assert.equal(getRouteDepth('screenplay-list'), 2);
  assert.equal(getRouteDepth('screenplay-editor'), 3);
});

test('computeSlidingIndicator calculates x and width with scroll offset', () => {
  const res = computeSlidingIndicator(
    { left: 100, width: 500 },
    { left: 220, width: 96 },
    40
  );
  assert.deepEqual(res, { x: 160, width: 96, visible: true });

  const empty = computeSlidingIndicator(null, { left: 10, width: 80 }, 0);
  assert.deepEqual(empty, { x: 0, width: 0, visible: false });

  const zeroWidth = computeSlidingIndicator(
    { left: 10, width: 300 },
    { left: 10, width: 0 },
    0
  );
  assert.deepEqual(zeroWidth, { x: 0, width: 0, visible: false });
});

test('getCappedStaggerDelayMs caps stagger to keep content instant', () => {
  assert.equal(getCappedStaggerDelayMs(0), 0);
  assert.equal(getCappedStaggerDelayMs(1), 24);
  assert.equal(getCappedStaggerDelayMs(5), 120);
  assert.equal(getCappedStaggerDelayMs(6), 0);
  assert.equal(getCappedStaggerDelayMs(20), 0);
  assert.equal(getCappedStaggerDelayMs(-1), 0);
});

test('shouldAnimate respects both app setting and prefers-reduced-motion', () => {
  assert.equal(shouldAnimate(true, false), true);
  assert.equal(shouldAnimate(false, false), false);
  assert.equal(shouldAnimate(true, true), false);
  assert.equal(shouldAnimate(false, true), false);
});
