<script setup>
defineProps({ modelValue: { type: String, default: '' }, placeholder: { type: String, default: '' }, readOnly: Boolean, minHeight: { type: String, default: '220px' } });
const emit = defineEmits(['update:modelValue']);
</script>

<template>
  <textarea class="plain-content-editor" :value="modelValue" :placeholder="placeholder" :readonly="readOnly" :style="{ minHeight }" maxlength="50000" @input="emit('update:modelValue', $event.target.value)" />
</template>
