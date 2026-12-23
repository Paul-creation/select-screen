import test from 'node:test';
import assert from 'node:assert/strict';
import { startLevelFor } from './hlsPlay.ts';

test('시작 화질: 칸 폭을 채우는 가장 낮은 화질, 창보다 큰 것보다 작은 걸 먼저', () => {
  const widths = [426, 640, 854, 1280, 1920];
  assert.equal(startLevelFor(widths, 600), 1);   // 640
  assert.equal(startLevelFor(widths, 1000), 3);  // 1280 (1920은 창보다 훨씬 큼)
  assert.equal(startLevelFor(widths, 640), 1);   // 딱 맞으면 그 화질
  assert.equal(startLevelFor(widths, 5000), 4);  // 어떤 화질도 모자라면 가장 큰 것
});

test('시작 화질: 순서가 섞여 있어도 폭으로 고른다', () => {
  assert.equal(startLevelFor([1280, 426, 854], 800), 2);
});

test('시작 화질: 폭 정보가 없거나 칸 크기를 모르면 자동(-1)', () => {
  assert.equal(startLevelFor([], 600), -1);
  assert.equal(startLevelFor([0, 640], 600), -1);
  assert.equal(startLevelFor([640, 1280], 0), -1);
});
