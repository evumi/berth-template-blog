import type { SlateNode } from './content';
export type EditorElement = HTMLElement & { value: SlateNode[] };
// Avoid resetting the widget selection when a change originated inside it.
export function syncEditorValue(element: { value: SlateNode[] } | null, value: SlateNode[], lastSerialized: string): string {
  const serialized = JSON.stringify(value);
  if (element && serialized !== lastSerialized) element.value = value;
  return serialized;
}
