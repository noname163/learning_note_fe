<script setup>
import { onMounted, ref } from 'vue';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import EmptyState from '../components/EmptyState.vue';
import { deleteTest, listTests } from '../services/testService';

const tests = ref([]);
const loading = ref(true);
const error = ref('');
const { t } = useI18n();

async function load() {
  loading.value = true;
  error.value = '';
  try {
    tests.value = (await listTests()).data;
  } catch (e) {
    error.value = errorMessage(e, 'Cannot load tests.');
  } finally {
    loading.value = false;
  }
}

async function remove(test) {
  await deleteTest(test.id);
  await load();
}

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '-';
}

onMounted(load);
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>{{ t('test.listTitle') }}</h1>
        <p>{{ t('test.subtitle') }}</p>
      </div>
      <RouterLink class="button-link" :to="{ name: 'test-create' }">{{ t('test.create') }}</RouterLink>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="loading">{{ t('common.loading') }}</p>
    <EmptyState v-else-if="!tests.length" :title="t('test.noTests')" :description="t('test.noTestsDescription')" />
    <section v-else class="question-table-wrap">
      <table class="question-table">
        <caption class="sr-only">{{ t('test.listTitle') }}</caption>
        <thead>
          <tr>
            <th scope="col">{{ t('test.title') }}</th>
            <th scope="col">{{ t('notes.topic') }}</th>
            <th scope="col">{{ t('test.mode') }}</th>
            <th scope="col">{{ t('question.status') }}</th>
            <th scope="col">{{ t('test.score') }}</th>
            <th scope="col">{{ t('test.created') }}</th>
            <th scope="col">{{ t('test.submitted') }}</th>
            <th scope="col"><span class="sr-only">{{ t('common.actions') }}</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="test in tests" :key="test.id">
            <td><b>{{ test.title }}</b></td>
            <td>{{ test.topicTitle }}</td>
            <td>{{ test.testMode.replace('_', ' ') }}</td>
            <td><span :class="['status-badge', `status-${test.status.toLowerCase().replace('_', '-')}`]">{{ test.status }}</span></td>
            <td>{{ test.score == null ? '-' : `${test.score}%` }}</td>
            <td>{{ formatDate(test.createdAt) }}</td>
            <td>{{ formatDate(test.submittedAt) }}</td>
            <td>
              <div class="table-actions">
                <RouterLink class="button-link" :to="{ name: test.status === 'SUBMITTED' ? 'test-result' : 'test-taking', params: { id: test.id } }">
                  {{ test.status === 'SUBMITTED' ? t('test.result') : t('test.open') }}
                </RouterLink>
                <button v-if="test.status !== 'SUBMITTED'" class="danger" @click="remove(test)">{{ t('common.delete') }}</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </main>
</template>
