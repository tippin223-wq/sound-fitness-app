import test from 'node:test';
import assert from 'node:assert/strict';
import { dialAngle, dialAngleDelta, dialDragValue, dialPointValue } from '../lib/profileDial.ts';

test('dragging through the top seam remains continuous in both directions', () => {
  assert.equal(dialAngleDelta(358, 2), 4);
  assert.equal(dialAngleDelta(2, 358), -4);
  assert.equal(dialDragValue(5, dialAngleDelta(358, 2), 1, 10), 5);
});

test('long drags stop at endpoints rather than wrapping to the opposite extreme', () => {
  assert.equal(dialDragValue(9, 160, 1, 10), 10);
  assert.equal(dialDragValue(2, -160, 1, 10), 1);
  assert.equal(dialDragValue(0, -100, 0, 10), 0);
});

test('small pointer jitter stays on the same numbered segment', () => {
  assert.equal(dialDragValue(5, 8, 1, 10), 5);
  assert.equal(dialDragValue(5, -8, 1, 10), 5);
  assert.equal(dialDragValue(5, 36, 1, 10), 6);
  assert.equal(dialDragValue(5, -36, 1, 10), 4);
});

test('clicking numbered segment centers selects every value on both scales', () => {
  for (const min of [0, 1]) {
    const count = 11 - min;
    for (let index = 0; index < count; index++) {
      assert.equal(dialPointValue((index + .5) * 360 / count, min, 10), min + index);
    }
  }
  assert.equal(dialAngle(0, -1), 0);
  assert.equal(dialAngle(1, 0), 90);
});
