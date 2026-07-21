<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { EditorContent, useEditor } from '@tiptap/vue-3';
import { createTiptapExtensions } from '../../editor/tiptapExtensions';
import { emptyTiptapDocument } from '../../editor/editorContentConverter';
import { useI18n } from '../../i18n';

const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  readOnly: Boolean,
  minHeight: { type: String, default: '220px' },
});

const emit = defineEmits(['update:modelValue']);

const { t } = useI18n();

function parseContent(value) {
  try {
    return JSON.parse(value || emptyTiptapDocument);
  } catch {
    return JSON.parse(emptyTiptapDocument);
  }
}

const editor = useEditor({
  content: parseContent(props.modelValue),
  editable: !props.readOnly,
  extensions: createTiptapExtensions(props.placeholder),
  onUpdate: ({ editor }) => emit('update:modelValue', JSON.stringify(editor.getJSON())),
});

const isBold = computed(() => editor.value?.isActive('bold') || false);
const isItalic = computed(() => editor.value?.isActive('italic') || false);
const isUnderline = computed(() => editor.value?.isActive('underline') || false);
const isStrike = computed(() => editor.value?.isActive('strike') || false);
const isHeading = computed(() => editor.value?.isActive('heading', { level: 2 }) || false);
const isBulletList = computed(() => editor.value?.isActive('bulletList') || false);
const isOrderedList = computed(() => editor.value?.isActive('orderedList') || false);
const isTaskList = computed(() => editor.value?.isActive('taskList') || false);
const isBlockquote = computed(() => editor.value?.isActive('blockquote') || false);
const isInlineCode = computed(() => editor.value?.isActive('code') || false);
const isCodeBlock = computed(() => editor.value?.isActive('codeBlock') || false);
const tableRows = ref(3);
const tableColumns = ref(3);
const tableError = ref('');
const tableFormOpen = ref(false);

function normalizeTableSize(value) {
  const parsed = Number.parseInt(String(value), 10);
  if (Number.isNaN(parsed)) return 0;
  return parsed;
}

function insertCustomTable() {
  const rows = normalizeTableSize(tableRows.value);
  const columns = normalizeTableSize(tableColumns.value);

  if (rows < 1 || columns < 1) {
    tableError.value = t('editor.table.error.minimum');
    return;
  }

  if (rows > 20 || columns > 12) {
    tableError.value = t('editor.table.error.maximum');
    return;
  }

  tableError.value = '';
  tableFormOpen.value = false;
  editor.value?.chain().focus().insertTable({ rows, cols: columns, withHeaderRow: true }).run();
}

watch(() => props.modelValue, (value) => {
  if (!editor.value) return;
  const current = JSON.stringify(editor.value.getJSON());
  if ((value || emptyTiptapDocument) !== current) editor.value.commands.setContent(parseContent(value), { emitUpdate: false });
});
watch(() => props.readOnly, (value) => editor.value?.setEditable(!value));
watch(tableFormOpen, (value) => {
  if (value) tableError.value = '';
});
onBeforeUnmount(() => editor.value?.destroy());

function setLink() {
  const href = window.prompt(t('editor.actions.linkUrl'));
  if (href) editor.value?.chain().focus().extendMarkRange('link').setLink({ href }).run();
}

function setImage() {
  const src = window.prompt(t('editor.actions.imageUrl'));
  if (src) editor.value?.chain().focus().setImage({ src }).run();
}
</script>

<template>
  <div class="tiptap-editor" :class="{ readonly: readOnly }">
    <div v-if="editor && !readOnly" class="tiptap-toolbar" role="toolbar" :aria-label="t('editor.type.richText')">
      <div class="tiptap-toolbar-group" aria-label="Text style">
        <button type="button" class="tiptap-tool-button" :class="{ active: isBold }" :aria-label="t('editor.actions.bold')" :aria-pressed="isBold" :title="t('editor.actions.bold')" @click="editor.chain().focus().toggleBold().run()"><b>B</b></button>
        <button type="button" class="tiptap-tool-button" :class="{ active: isItalic }" :aria-label="t('editor.actions.italic')" :aria-pressed="isItalic" :title="t('editor.actions.italic')" @click="editor.chain().focus().toggleItalic().run()"><i>I</i></button>
        <button type="button" class="tiptap-tool-button" :class="{ active: isUnderline }" :aria-label="t('editor.actions.underline')" :aria-pressed="isUnderline" :title="t('editor.actions.underline')" @click="editor.chain().focus().toggleUnderline().run()"><u>U</u></button>
        <button type="button" class="tiptap-tool-button" :class="{ active: isStrike }" :aria-label="t('editor.actions.strike')" :aria-pressed="isStrike" :title="t('editor.actions.strike')" @click="editor.chain().focus().toggleStrike().run()"><s>S</s></button>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :class="{ active: isHeading }" :aria-label="t('editor.actions.heading')" :aria-pressed="isHeading" :title="t('editor.actions.heading')" @click="editor.chain().focus().toggleHeading({ level: 2 }).run()">H2</button>
      </div>

      <div class="tiptap-toolbar-group" aria-label="Lists and blocks">
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :class="{ active: isBulletList }" :aria-label="t('editor.actions.bulletList')" :aria-pressed="isBulletList" :title="t('editor.actions.bulletList')" @click="editor.chain().focus().toggleBulletList().run()">List</button>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :class="{ active: isOrderedList }" :aria-label="t('editor.actions.orderedList')" :aria-pressed="isOrderedList" :title="t('editor.actions.orderedList')" @click="editor.chain().focus().toggleOrderedList().run()">1.</button>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :class="{ active: isTaskList }" :aria-label="t('editor.actions.taskList')" :aria-pressed="isTaskList" :title="t('editor.actions.taskList')" @click="editor.chain().focus().toggleTaskList().run()">Task</button>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :class="{ active: isBlockquote }" :aria-label="t('editor.actions.blockquote')" :aria-pressed="isBlockquote" :title="t('editor.actions.blockquote')" @click="editor.chain().focus().toggleBlockquote().run()">Quote</button>
      </div>

      <div class="tiptap-toolbar-group" aria-label="Insert content">
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :class="{ active: isInlineCode }" :aria-label="t('editor.actions.inlineCode')" :aria-pressed="isInlineCode" :title="t('editor.actions.inlineCode')" @click="editor.chain().focus().toggleCode().run()">Code</button>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :class="{ active: isCodeBlock }" :aria-label="t('editor.actions.codeBlock')" :aria-pressed="isCodeBlock" :title="t('editor.actions.codeBlock')" @click="editor.chain().focus().toggleCodeBlock().run()">Block</button>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :aria-label="t('editor.actions.link')" :title="t('editor.actions.link')" @click="setLink">Link</button>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :aria-label="t('editor.actions.image')" :title="t('editor.actions.image')" @click="setImage">Image</button>
        <div class="tiptap-table-control">
          <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :aria-expanded="tableFormOpen" :aria-label="t('editor.actions.table')" :title="t('editor.actions.table')" @click="tableFormOpen = !tableFormOpen">Table</button>
          <form v-if="tableFormOpen" class="tiptap-table-popover" @submit.prevent="insertCustomTable">
            <p class="tiptap-table-title">{{ t('editor.table.customSize') }}</p>
            <label class="tiptap-table-field">
              <span>{{ t('editor.table.rows') }}</span>
              <input v-model.number="tableRows" type="number" min="1" max="20" inputmode="numeric" required>
            </label>
            <label class="tiptap-table-field">
              <span>{{ t('editor.table.columns') }}</span>
              <input v-model.number="tableColumns" type="number" min="1" max="12" inputmode="numeric" required>
            </label>
            <p v-if="tableError" class="tiptap-table-error">{{ tableError }}</p>
            <div class="tiptap-table-actions">
              <button type="button" class="tiptap-table-secondary" @click="tableFormOpen = false">{{ t('common.cancel') }}</button>
              <button type="submit" class="tiptap-table-primary">{{ t('editor.table.insert') }}</button>
            </div>
          </form>
        </div>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :aria-label="t('editor.actions.table')" :title="t('editor.actions.table')" @click="editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()">Table</button>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :aria-label="t('editor.actions.horizontalRule')" :title="t('editor.actions.horizontalRule')" @click="editor.chain().focus().setHorizontalRule().run()">Rule</button>
      </div>

      <div class="tiptap-toolbar-group tiptap-toolbar-group--history" aria-label="History and cleanup">
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :aria-label="t('editor.actions.undo')" :title="t('editor.actions.undo')" @click="editor.chain().focus().undo().run()">Undo</button>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :aria-label="t('editor.actions.redo')" :title="t('editor.actions.redo')" @click="editor.chain().focus().redo().run()">Redo</button>
        <button type="button" class="tiptap-tool-button tiptap-tool-button--wide" :aria-label="t('editor.actions.clearFormatting')" :title="t('editor.actions.clearFormatting')" @click="editor.chain().focus().clearNodes().unsetAllMarks().run()">Clear</button>
      </div>
    </div>
    <EditorContent class="tiptap-surface" :editor="editor" :style="{ minHeight }" />
  </div>
</template>
