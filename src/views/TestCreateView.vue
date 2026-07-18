<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { errorMessage } from '../api';
import { QUESTION_DIFFICULTIES, QUESTION_TYPES } from '../services/questionService';
import { listTopics } from '../services/topicService';
import { createTest, TEST_MODES } from '../services/testService';
import { useI18n } from '../i18n';

const router = useRouter();
const { t } = useI18n();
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
    error.value = errorMessage(e, t('test.cannotCreate'));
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
      <h1>{{ t('test.create') }}</h1>
      <p>{{ t('test.createSubtitle') }}</p>
    </header>
    <p v-if="error" class="error">{{ error }}</p>
    <form class="panel test-create-form" @submit.prevent="submit">
      <label>
        {{ t('notes.topic') }}
        <select v-model="form.topicId" required>
          <option value="">{{ t('question.selectTopic') }}</option>
          <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
        </select>
      </label>
      <label>
        {{ t('test.testTitle') }}
        <input v-model="form.title" placeholder="Java Core - HashMap Test" />
      </label>
      <label>
        {{ t('test.testMode') }}
        <select v-model="form.testMode">
          <option v-for="mode in TEST_MODES" :key="mode" :value="mode">{{ t(`enum.testMode.${mode}`) }}</option>
        </select>
      </label>
      <label>
        {{ t('test.numberOfQuestions') }}
        <input v-model.number="form.numberOfQuestions" type="number" min="1" max="100" />
      </label>
      <label>
        {{ t('test.timeLimit') }}
        <input v-model.number="form.timeLimitMinutes" type="number" min="0" :placeholder="t('test.noLimit')" />
      </label>
      <fieldset>
        <legend>{{ t('test.questionTypes') }}</legend>
        <label v-for="type in QUESTION_TYPES" :key="type" class="check-row">
          <input type="checkbox" :checked="form.questionTypes.includes(type)" @change="toggle('questionTypes', type)" />
          {{ t(`enum.questionType.${type}`) }}
        </label>
      </fieldset>
      <fieldset>
        <legend>{{ t('test.difficulty') }}</legend>
        <label v-for="difficulty in QUESTION_DIFFICULTIES" :key="difficulty" class="check-row">
          <input type="checkbox" :checked="form.difficulties.includes(difficulty)" @change="toggle('difficulties', difficulty)" />
          {{ t(`enum.difficulty.${difficulty}`) }}
        </label>
      </fieldset>
      <div class="test-options">
        <label class="check-row"><input v-model="form.randomOrder" type="checkbox" /> {{ t('test.randomOrder') }}</label>
        <label class="check-row"><input v-model="form.allowHint" type="checkbox" /> {{ t('test.allowHint') }}</label>
      </div>
      <div class="form-actions wide">
        <RouterLink class="button-link secondary-link" :to="{ name: 'tests' }">{{ t('common.cancel') }}</RouterLink>
        <button :disabled="saving || !form.questionTypes.length || !form.difficulties.length">{{ saving ? t('common.creating') : t('test.create') }}</button>
      </div>
    </form>
  </main>
</template>
