<script setup>
import { computed } from 'vue';
import { convertEditorContent } from '../../editor/editorContentConverter';
import { editorTypeLabelKey } from '../../editor/editorTypes';
import { useI18n } from '../../i18n';

const props = defineProps({ open: Boolean, content: { type: String, default: '' }, sourceType: { type: String, default: 'MARKDOWN' }, targetType: { type: String, default: 'MARKDOWN' } });
const emit = defineEmits(['confirm', 'clear', 'cancel']);
const { t } = useI18n();
const preview = computed(() => convertEditorContent(props.content, props.sourceType, props.targetType));
</script>

<template>
  <div v-if="open" class="modal-backdrop">
    <section class="modal-card editor-conversion-dialog">
      <h2>{{ t('editor.conversion.title') }}</h2>
      <p>{{ t('editor.conversion.warning') }}</p>
      <p>{{ t('editor.conversion.formattingMayBeLost') }}</p>
      <p class="field-label">{{ t(editorTypeLabelKey(sourceType)) }} -> {{ t(editorTypeLabelKey(targetType)) }}</p>
      <pre class="conversion-preview">{{ preview }}</pre>
      <div class="form-actions">
        <button type="button" class="secondary" @click="emit('cancel')">{{ t('common.cancel') }}</button>
        <button type="button" class="danger" @click="emit('clear')">{{ t('editor.actions.switchAndClear') }}</button>
        <button type="button" @click="emit('confirm', preview)">{{ t('editor.actions.convert') }}</button>
      </div>
    </section>
  </div>
</template>
