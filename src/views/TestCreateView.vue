<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { errorMessage } from '../api';
import { QUESTION_DIFFICULTIES, QUESTION_TYPES } from '../services/questionService';
import { listTopics } from '../services/topicService';
import { createTest, TEST_MODES } from '../services/testService';

const router = useRouter();
const topics = ref([]);
const error = ref('');
const saving = ref(false);
const form = ref({
  topicId: '',
  title: '',
  testMode: 'EXAM_TEST',
  questionTypes: ['MULTIPLE_CHOICE', 'ESSAY', 'FLASHCARD'],
  difficulties: ['EASY', 'MEDIUM', 'HARD'],
  numberOfQuestions: 20,
  timeLimitMinutes: 30,
  randomOrder: true,
  allowHint: false,
});

function toggle(listName, value) {
  const values = new Set(form.value[listName]);
  if (values.has(value)) values.delete(value);
  else values.add(value);
  form.value[listName] = [...values];
}

async function submit() {
  saving.value = true;
  error.value = '';
  try {
    const response = await createTest({
      ...form.value,
      topicId: Number(form.value.topicId),
      numberOfQuestions: Number(form.value.numberOfQuestions),
      timeLimitMinutes: form.value.timeLimitMinutes ? Number(form.value.timeLimitMinutes) : null,
    });
    router.push({ name: 'test-taking', params: { id: response.data.id } });
  } catch (e) {
    error.value = errorMessage(e, 'Cannot create test.');
  } finally {
    saving.value = false;
  }
}

onMounted(async () => {
  topics.value = (await listTopics({ size: 200 })).data.content || [];
});
</script>

<template>
  <main class="content">
    <header>
      <h1>Create Test</h1>
      <p>Select a topic, question mix, difficulty, and timing.</p>
    </header>
    <p v-if="error" class="error">{{ error }}</p>
    <form class="panel test-create-form" @submit.prevent="submit">
      <label>
        Topic
        <select v-model="form.topicId" required>
          <option value="">Select topic</option>
          <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
        </select>
      </label>
      <label>
        Test title
        <input v-model="form.title" placeholder="Java Core - HashMap Test" />
      </label>
      <label>
        Test mode
        <select v-model="form.testMode">
          <option v-for="mode in TEST_MODES" :key="mode" :value="mode">{{ mode.replace('_', ' ') }}</option>
        </select>
      </label>
      <label>
        Number of questions
        <input v-model.number="form.numberOfQuestions" type="number" min="1" max="100" />
      </label>
      <label>
        Time limit
        <input v-model.number="form.timeLimitMinutes" type="number" min="0" placeholder="No limit" />
      </label>
      <fieldset>
        <legend>Question types</legend>
        <label v-for="type in QUESTION_TYPES" :key="type" class="check-row">
          <input type="checkbox" :checked="form.questionTypes.includes(type)" @change="toggle('questionTypes', type)" />
          {{ type.replace('_', ' ') }}
        </label>
      </fieldset>
      <fieldset>
        <legend>Difficulty</legend>
        <label v-for="difficulty in QUESTION_DIFFICULTIES" :key="difficulty" class="check-row">
          <input type="checkbox" :checked="form.difficulties.includes(difficulty)" @change="toggle('difficulties', difficulty)" />
          {{ difficulty }}
        </label>
      </fieldset>
      <div class="test-options">
        <label class="check-row"><input v-model="form.randomOrder" type="checkbox" /> Random order</label>
        <label class="check-row"><input v-model="form.allowHint" type="checkbox" /> Allow hint</label>
      </div>
      <div class="form-actions wide">
        <RouterLink class="button-link secondary-link" :to="{ name: 'tests' }">Cancel</RouterLink>
        <button :disabled="saving || !form.questionTypes.length || !form.difficulties.length">{{ saving ? 'Creating...' : 'Create test' }}</button>
      </div>
    </form>
  </main>
</template>
