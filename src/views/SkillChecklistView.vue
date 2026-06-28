<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import EmptyState from '../components/EmptyState.vue';
import MarkdownEditor from '../components/MarkdownEditor.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import {
  CONFIDENCE_VALUES,
  SKILL_LEVELS,
  SKILL_STATUSES,
  createSkill,
  deleteSkill,
  listSkills,
  updateSkill,
} from '../services/skillService';

const skills = ref([]);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const showCreate = ref(false);
const editingId = ref(null);
const filters = reactive({ q: '', level: '', status: '', confidence: '' });
const form = reactive(blankForm());

const total = computed(() => skills.value.length);
const done = computed(() => skills.value.filter((skill) => skill.status === 'DONE').length);
const weakSkills = computed(() =>
  skills.value.filter((skill) => skill.status !== 'DONE' || Number(skill.confidence || 0) <= 2),
);
const grouped = computed(() => {
  const groups = new Map();
  for (const skill of skills.value) {
    const category = skill.category || 'Uncategorized';
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(skill);
  }
  return [...groups.entries()].map(([category, items]) => {
    const sortedItems = [...items].sort((a, b) => a.name.localeCompare(b.name));
    const doneCount = sortedItems.filter((skill) => skill.status === 'DONE').length;
    const lowConfidence = sortedItems.filter((skill) => Number(skill.confidence || 0) <= 2).length;
    return {
      category,
      items: sortedItems,
      doneCount,
      total: sortedItems.length,
      lowConfidence,
      progress: sortedItems.length ? Math.round((doneCount / sortedItems.length) * 100) : 0,
    };
  });
});

function blankForm() {
  return {
    name: '',
    category: '',
    description: '',
    level: 'BEGINNER',
    status: 'TODO',
    proofQuestion: '',
    proofAnswer: '',
    confidence: 1,
  };
}

function resetForm() {
  Object.assign(form, blankForm());
  editingId.value = null;
}

function toggleCreate() {
  showCreate.value = !showCreate.value;
  if (!showCreate.value) resetForm();
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await listSkills({
      page: 0,
      size: 200,
      q: filters.q || undefined,
      level: filters.level || undefined,
      status: filters.status || undefined,
      confidence: filters.confidence || undefined,
    });
    skills.value = data.content || [];
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot load skills.';
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (form.status === 'DONE' && !form.proofAnswer.trim()) {
    error.value = 'Proof answer is required when status is DONE.';
    return;
  }
  saving.value = true;
  error.value = '';
  const payload = {
    ...form,
    confidence: Number(form.confidence),
    category: form.category || null,
    description: form.description || null,
    proofQuestion: form.proofQuestion || null,
    proofAnswer: form.proofAnswer || null,
  };
  try {
    if (editingId.value) await updateSkill(editingId.value, payload);
    else await createSkill(payload);
    resetForm();
    showCreate.value = false;
    await load();
  } catch (e) {
    error.value =
      e.response?.data?.errors?.doneProofValid ||
      e.response?.data?.errors?.name ||
      e.response?.data?.message ||
      'Cannot save skill.';
  } finally {
    saving.value = false;
  }
}

function edit(skill) {
  showCreate.value = true;
  editingId.value = skill.id;
  Object.assign(form, {
    name: skill.name,
    category: skill.category || '',
    description: skill.description || '',
    level: skill.level,
    status: skill.status,
    proofQuestion: skill.proofQuestion || '',
    proofAnswer: skill.proofAnswer || '',
    confidence: skill.confidence || 1,
  });
}

async function quickUpdate(skill, patch) {
  const next = { ...skill, ...patch };
  if (next.status === 'DONE' && !String(next.proofAnswer || '').trim()) {
    edit(next);
    error.value = 'Add a proof answer before marking this skill DONE.';
    return;
  }
  await updateSkill(skill.id, {
    name: next.name,
    category: next.category,
    description: next.description,
    level: next.level,
    status: next.status,
    proofQuestion: next.proofQuestion,
    proofAnswer: next.proofAnswer,
    confidence: Number(next.confidence),
  });
  await load();
}

async function remove(skill) {
  if (!confirm(`Delete skill "${skill.name}"?`)) return;
  await deleteSkill(skill.id);
  await load();
}

function applyFilters() {
  load();
}

function progressClass(progress) {
  if (progress >= 80) return 'good';
  if (progress >= 40) return 'medium';
  return 'weak';
}

onMounted(load);
</script>

<template>
  <main class="content skill-page">
    <header class="page-header">
      <div>
        <h1>Skill Checklist</h1>
        <p>Track proof, confidence, and category progress so weak areas are visible.</p>
      </div>
      <button @click="toggleCreate">
        {{ showCreate ? 'Close form' : 'Add skill' }}
      </button>
    </header>

    <section class="stats skill-stats">
      <article><b>{{ total }}</b><span>Total skills</span></article>
      <article><b>{{ done }}</b><span>Done with proof</span></article>
      <article><b>{{ total ? Math.round((done / total) * 100) : 0 }}%</b><span>Overall progress</span></article>
      <article><b>{{ weakSkills.length }}</b><span>Needs attention</span></article>
    </section>

    <section class="panel filters skill-filters" @submit.prevent>
      <input v-model="filters.q" placeholder="Search name or category..." @keyup.enter="applyFilters" />
      <select v-model="filters.level">
        <option value="">All levels</option>
        <option v-for="level in SKILL_LEVELS" :key="level" :value="level">{{ level }}</option>
      </select>
      <select v-model="filters.status">
        <option value="">All statuses</option>
        <option v-for="status in SKILL_STATUSES" :key="status" :value="status">{{ status }}</option>
      </select>
      <select v-model="filters.confidence">
        <option value="">All confidence</option>
        <option v-for="value in CONFIDENCE_VALUES" :key="value" :value="value">{{ value }}/5</option>
      </select>
      <button @click="applyFilters">Filter</button>
    </section>

    <section v-if="showCreate" class="panel skill-form-panel">
      <h2>{{ editingId ? 'Edit skill' : 'Add skill' }}</h2>
      <form class="skill-form" @submit.prevent="save">
        <label>
          Name
          <input v-model="form.name" required maxlength="150" placeholder="HashMap hoat dong nhu the nao?" />
        </label>
        <label>
          Category
          <input v-model="form.category" maxlength="100" placeholder="Java, Spring, Database..." />
        </label>
        <label>
          Level
          <select v-model="form.level">
            <option v-for="level in SKILL_LEVELS" :key="level" :value="level">{{ level }}</option>
          </select>
        </label>
        <label>
          Status
          <select v-model="form.status">
            <option v-for="status in SKILL_STATUSES" :key="status" :value="status">{{ status }}</option>
          </select>
        </label>
        <label>
          Confidence
          <select v-model="form.confidence">
            <option v-for="value in CONFIDENCE_VALUES" :key="value" :value="value">{{ value }}/5</option>
          </select>
        </label>
        <label class="wide">
          Description
          <MarkdownEditor v-model="form.description" height="180px" placeholder="What should be understood for this skill?" />
        </label>
        <label class="wide">
          Proof question
          <MarkdownEditor v-model="form.proofQuestion" height="180px" placeholder="Question you must answer to prove this skill" />
        </label>
        <label class="wide">
          Proof answer
          <MarkdownEditor v-model="form.proofAnswer" height="240px" placeholder="Write your answer before marking DONE" />
        </label>
        <div class="form-actions wide">
          <button type="button" class="secondary" @click="resetForm(); showCreate = false">Cancel</button>
          <button :disabled="saving">{{ saving ? 'Saving...' : 'Save skill' }}</button>
        </div>
      </form>
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Loading...</p>

    <EmptyState
      v-else-if="skills.length === 0"
      title="No skills found"
      description="Adjust filters or add your first skill checklist item."
    >
      <button @click="showCreate = true">Add skill</button>
    </EmptyState>

    <section v-else class="skill-groups">
      <article v-for="group in grouped" :key="group.category" class="skill-category">
        <div class="skill-category-header">
          <div>
            <h2>{{ group.category }}</h2>
            <p>{{ group.doneCount }}/{{ group.total }} done, {{ group.lowConfidence }} low confidence</p>
          </div>
          <div class="category-progress">
            <span>{{ group.progress }}%</span>
            <div class="progress-track">
              <i :class="progressClass(group.progress)" :style="{ width: `${group.progress}%` }"></i>
            </div>
          </div>
        </div>

        <div class="skill-list">
          <article v-for="skill in group.items" :key="skill.id" class="skill-card" :class="{ weak: skill.status !== 'DONE' || Number(skill.confidence || 0) <= 2 }">
            <div class="skill-main">
              <div class="skill-title-row">
                <h3>{{ skill.name }}</h3>
                <span class="status-badge" :class="`status-${skill.status.toLowerCase().replace('_', '-')}`">{{ skill.status }}</span>
              </div>
              <MarkdownViewer class="markdown-compact" :value="skill.description" fallback="No description." />
              <div class="skill-meta">
                <span class="level">{{ skill.level }}</span>
                <span :class="['confidence', Number(skill.confidence || 0) <= 2 ? 'low' : '']">
                  Confidence {{ skill.confidence || 0 }}/5
                </span>
              </div>
              <div v-if="skill.proofQuestion || skill.proofAnswer" class="proof-box">
                <MarkdownViewer v-if="skill.proofQuestion" class="question-title-preview" :value="skill.proofQuestion" />
                <MarkdownViewer v-if="skill.proofAnswer" :value="skill.proofAnswer" />
                <p v-else class="missing-proof">Proof answer missing.</p>
              </div>
            </div>

            <div class="skill-actions">
              <select :value="skill.status" @change="quickUpdate(skill, { status: $event.target.value })">
                <option v-for="status in SKILL_STATUSES" :key="status" :value="status">{{ status }}</option>
              </select>
              <select :value="skill.confidence || 1" @change="quickUpdate(skill, { confidence: Number($event.target.value) })">
                <option v-for="value in CONFIDENCE_VALUES" :key="value" :value="value">{{ value }}/5</option>
              </select>
              <button class="secondary" @click="edit(skill)">Proof/Edit</button>
              <button class="danger" @click="remove(skill)">Delete</button>
            </div>
          </article>
        </div>
      </article>
    </section>
  </main>
</template>
