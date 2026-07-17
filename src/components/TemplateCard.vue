<script setup>
defineProps({ template: { type: Object, required: true }, selected: Boolean });
defineEmits(['select', 'preview', 'edit', 'duplicate', 'archive', 'restore', 'default']);
</script>

<template>
  <article class="template-card" :class="{ selected }" @click="$emit('select', template)">
    <div class="template-card-head">
      <span class="template-scope">{{ template.scope }}</span>
      <span v-if="template.isDefault" class="default-badge">Default</span>
    </div>
    <h3>{{ template.name }}</h3>
    <p>{{ template.description || 'No description' }}</p>
    <div class="template-meta">
      <span>{{ template.editorContext }}</span>
      <span>{{ template.usageCount }} uses</span>
    </div>
    <div class="template-actions" @click.stop>
      <button class="secondary" @click="$emit('preview', template)">Preview</button>
      <button class="secondary" @click="$emit('duplicate', template)">Duplicate</button>
      <template v-if="template.scope === 'USER'">
        <button class="secondary" @click="$emit('edit', template)">Edit</button>
        <button v-if="!template.isDefault && template.status === 'ACTIVE'" class="secondary" @click="$emit('default', template)">Set default</button>
        <button v-if="template.status === 'ACTIVE'" class="danger" @click="$emit('archive', template)">Archive</button>
        <button v-else class="success" @click="$emit('restore', template)">Restore</button>
      </template>
    </div>
  </article>
</template>
