export const EDITOR_TYPES = ['MARKDOWN', 'RICH_TEXT', 'PLAIN_TEXT'];

export function normalizeEditorType(value) {
  return EDITOR_TYPES.includes(value) ? value : 'MARKDOWN';
}

export function editorTypeLabelKey(type) {
  return {
    MARKDOWN: 'editor.type.markdown',
    RICH_TEXT: 'editor.type.richText',
    PLAIN_TEXT: 'editor.type.plainText',
  }[normalizeEditorType(type)];
}
