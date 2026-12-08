import { expect, test } from 'bun:test';
import { syncEditorValue } from '../src/lib/editor-value';
import type { SlateNode } from '../src/lib/content';
test('external article value replaces widget content without echo resets', () => {
  const first: SlateNode[] = [{ type: 'p', children: [{ text: 'First entry' }] }];
  const second: SlateNode[] = [{ type: 'p', children: [{ text: 'Second entry' }] }];
  let current = first;
  let assignments = 0;
  const widget = { get value() { return current; }, set value(v: SlateNode[]) { assignments++; current = v; } };
  let last = JSON.stringify(first);
  last = syncEditorValue(widget, second, last);
  expect(current).toEqual(second);
  expect(assignments).toBe(1);
  syncEditorValue(widget, JSON.parse(JSON.stringify(second)), last);
  expect(assignments).toBe(1);
  expect(syncEditorValue(null, first, last)).toBe(JSON.stringify(first));
});
