<script setup>
import { onMounted, ref } from 'vue';
import { errorMessage } from '../api';
import EmptyState from '../components/EmptyState.vue';
import { deleteTest, listTests } from '../services/testService';

const tests = ref([]);
const loading = ref(true);
const error = ref('');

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
        <h1>Tests</h1>
        <p>Create tests from your question bank and track self-assessment history.</p>
      </div>
      <RouterLink class="button-link" :to="{ name: 'test-create' }">Create test</RouterLink>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="loading">Loading...</p>
    <EmptyState v-else-if="!tests.length" title="No tests yet" description="Create a test from active topic questions." />
    <section v-else class="question-table-wrap">
      <table class="question-table">
        <thead>
          <tr>
            <th>Title</th>
            <th>Topic</th>
            <th>Mode</th>
            <th>Status</th>
            <th>Score</th>
            <th>Created</th>
            <th>Submitted</th>
            <th></th>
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
                  {{ test.status === 'SUBMITTED' ? 'Result' : 'Open' }}
                </RouterLink>
                <button v-if="test.status !== 'SUBMITTED'" class="danger" @click="remove(test)">Delete</button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </main>
</template>
