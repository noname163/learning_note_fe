<script setup>
import { computed, onBeforeUnmount, watch } from 'vue';
import { EditorContent, useEditor } from '@tiptap/vue-3';
import { createTiptapExtensions } from '../../editor/tiptapExtensions';
import { emptyTiptapDocument } from '../../editor/editorContentConverter';
import { useI18n } from '../../i18n';

const props = defineProps({ modelValue: { type: String, default: '' }, placeholder: { type: String, default: '' }, readOnly: Boolean, minHeight: { type: String, default: '220px' } });
const emit = defineEmits(['update:modelValue']);
const { t } = useI18n();

function parseContent(value) {
  try { return JSON.parse(value || emptyTiptapDocument); } catch { return JSON.parse(emptyTiptapDocument); }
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

watch(() => props.modelValue, (value) => {
  if (!editor.value) return;
  const current = JSON.stringify(editor.value.getJSON());
  if ((value || emptyTiptapDocument) !== current) editor.value.commands.setContent(parseContent(value), false);
});
watch(() => props.readOnly, (value) => editor.value?.setEditable(!value));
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
    <div v-if="editor && !readOnly" class="tiptap-toolbar">
      <button type="button" :class="{ active: isBold }" :title="t('editor.actions.bold')" @click="editor.chain().focus().toggleBold().run()"><b>B</b></button>
      <button type="button" :class="{ active: isItalic }" :title="t('editor.actions.italic')" @click="editor.chain().focus().toggleItalic().run()"><i>I</i></button>
      <button type="button" :class="{ active: isUnderline }" :title="t('editor.actions.underline')" @click="editor.chain().focus().toggleUnderline().run()"><u>U</u></button>
      <button type="button" :title="t('editor.actions.strike')" @click="editor.chain().focus().toggleStrike().run()">S</button>
      <button type="button" :title="t('editor.actions.heading')" @click="editor.chain().focus().toggleHeading({ level: 2 }).run()">H2</button>
      <button type="button" :title="t('editor.actions.bulletList')" @click="editor.chain().focus().toggleBulletList().run()">•</button>
      <button type="button" :title="t('editor.actions.orderedList')" @click="editor.chain().focus().toggleOrderedList().run()">1.</button>
      <button type="button" :title="t('editor.actions.taskList')" @click="editor.chain().focus().toggleTaskList().run()">☑</button>
      <button type="button" :title="t('editor.actions.blockquote')" @click="editor.chain().focus().toggleBlockquote().run()">"</button>
      <button type="button" :title="t('editor.actions.inlineCode')" @click="editor.chain().focus().toggleCode().run()">&lt;/&gt;</button>
      <button type="button" :title="t('editor.actions.codeBlock')" @click="editor.chain().focus().toggleCodeBlock().run()">{}</button>
      <button type="button" :title="t('editor.actions.link')" @click="setLink">Link</button>
      <button type="button" :title="t('editor.actions.image')" @click="setImage">Img</button>
      <button type="button" :title="t('editor.actions.table')" @click="editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()">Tbl</button>
      <button type="button" :title="t('editor.actions.horizontalRule')" @click="editor.chain().focus().setHorizontalRule().run()">HR</button>
      <button type="button" :title="t('editor.actions.undo')" @click="editor.chain().focus().undo().run()">Undo</button>
      <button type="button" :title="t('editor.actions.redo')" @click="editor.chain().focus().redo().run()">Redo</button>
      <button type="button" :title="t('editor.actions.clearFormatting')" @click="editor.chain().focus().clearNodes().unsetAllMarks().run()">Tx</button>
    </div>
    <EditorContent class="tiptap-surface" :editor="editor" :style="{ minHeight }" />
  </div>
</template>
