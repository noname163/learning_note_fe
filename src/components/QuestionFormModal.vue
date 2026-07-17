<script setup>
import { computed, ref, watch } from 'vue';
import MarkdownEditor from './MarkdownEditor.vue';
import { QUESTION_DIFFICULTIES, QUESTION_TYPES } from '../services/questionService';

const props = defineProps({
  open: { type: Boolean, default: false },
  initialValue: { type: Object, default: null },
  topicId: { type: [Number, String], default: null },
  noteId: { type: [Number, String], default: null },
  topics: { type: Array, default: () => [] },
  notes: { type: Array, default: () => [] },
  requireTopicSelect: { type: Boolean, default: false },
  busy: { type: Boolean, default: false },
});
const emit = defineEmits(['cancel', 'submit']);

const emptyForm = () => ({
  topicId: props.topicId || '',
  noteId: props.noteId || '',
  referenceNoteId: props.noteId || '',
  sourceType: props.topicId && !props.noteId ? 'TOPIC' : 'MANUAL',
  questionType: 'FLASHCARD',
  questionText: '',
  answer: '',
  options: ['', ''],
  correctAnswer: '',
  sampleAnswer: '',
  explanation: '',
  gradingCriteria: [''],
  keyPoints: [''],
  commonMistakes: [''],
  relatedTopics: [''],
  interviewTips: [''],
  frontText: '',
  backText: '',
  hint: '',
  difficulty: 'MEDIUM',
});

const form = ref(emptyForm());
const error = ref('');

const filteredNotes = computed(() => {
  if (!form.value.topicId) return props.notes;
  return props.notes.filter((note) => String(note.topicId) === String(form.value.topicId));
});

watch(() => props.open, (open) => {
  if (!open) return;
  const question = props.initialValue;
  if (question) {
    form.value = {
      topicId: question.topicId || props.topicId || '',
      noteId: question.referenceNoteId || props.noteId || '',
      referenceNoteId: question.referenceNoteId || props.noteId || '',
      sourceType: question.sourceType || 'MANUAL',
      questionType: question.questionType || 'FLASHCARD',
      questionText: question.questionText || '',
      answer: question.answer || '',
      options: question.options?.length ? [...question.options] : ['', ''],
      correctAnswer: question.correctAnswer || '',
      sampleAnswer: question.sampleAnswer || '',
      explanation: question.explanation || '',
      gradingCriteria: question.gradingCriteria?.length ? [...question.gradingCriteria] : [''],
      keyPoints: question.keyPoints?.length ? [...question.keyPoints] : question.gradingCriteria?.length ? [...question.gradingCriteria] : [''],
      commonMistakes: question.commonMistakes?.length ? [...question.commonMistakes] : [''],
      relatedTopics: question.relatedTopics?.length ? [...question.relatedTopics] : [''],
      interviewTips: question.interviewTips?.length ? [...question.interviewTips] : [''],
      frontText: question.frontText || '',
      backText: question.backText || '',
      hint: question.hint || '',
      difficulty: question.difficulty || 'MEDIUM',
    };
  } else {
    form.value = emptyForm();
  }
  error.value = '';
});

function cleanList(values) {
  return values.map((value) => value.trim()).filter(Boolean);
}

function addOption() {
  form.value.options.push('');
}

function removeOption(index) {
  if (form.value.options.length > 2) form.value.options.splice(index, 1);
}

function addListItem(field) {
  form.value[field].push('');
}

function removeListItem(field, index) {
  if (form.value[field].length > 1) form.value[field].splice(index, 1);
}

function validate() {
  if (!form.value.topicId && props.requireTopicSelect) return 'Topic is required.';
  if (form.value.questionType === 'MULTIPLE_CHOICE') {
    const options = cleanList(form.value.options);
    if (!form.value.questionText.trim()) return 'Question text is required.';
    if (options.length < 2) return 'At least two options are required.';
    if (!form.value.correctAnswer.trim()) return 'Correct answer is required.';
    if (!options.includes(form.value.correctAnswer.trim())) return 'Correct answer must be one of the options.';
  }
  if (form.value.questionType === 'ESSAY' && !form.value.questionText.trim()) return 'Question text is required.';
  if (form.value.questionType === 'FLASHCARD') {
    if (!form.value.frontText.trim()) return 'Front text is required.';
    if (!form.value.backText.trim()) return 'Back text is required.';
  }
  return '';
}

function submit() {
  const validationError = validate();
  if (validationError) {
    error.value = validationError;
    return;
  }
  emit('submit', {
    topicId: Number(form.value.topicId) || null,
    noteId: form.value.noteId ? Number(form.value.noteId) : null,
    referenceNoteId: form.value.referenceNoteId ? Number(form.value.referenceNoteId) : null,
    sourceType: form.value.sourceType,
    questionType: form.value.questionType,
    questionText: form.value.questionText,
    answer: form.value.answer,
    options: cleanList(form.value.options),
    correctAnswer: form.value.correctAnswer,
    sampleAnswer: form.value.sampleAnswer,
    explanation: form.value.explanation,
    gradingCriteria: cleanList(form.value.gradingCriteria),
    keyPoints: cleanList(form.value.keyPoints),
    commonMistakes: cleanList(form.value.commonMistakes),
    relatedTopics: cleanList(form.value.relatedTopics),
    interviewTips: cleanList(form.value.interviewTips),
    frontText: form.value.frontText,
    backText: form.value.backText,
    hint: form.value.hint,
    difficulty: form.value.difficulty,
  });
}
</script>

<template>
  <div v-if="open" class="modal-backdrop">
    <section class="question-modal">
      <header class="section-header">
        <div>
          <h2>{{ initialValue ? 'Edit question' : 'Create question' }}</h2>
          <p>{{ form.questionType.replace('_', ' ') }}</p>
        </div>
        <button class="secondary" type="button" @click="emit('cancel')">Close</button>
      </header>
      <p v-if="error" class="error">{{ error }}</p>
      <form class="question-form" @submit.prevent="submit">
        <label v-if="requireTopicSelect">
          Topic
          <select v-model="form.topicId">
            <option value="">Select topic</option>
            <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
          </select>
        </label>
        <label v-if="notes.length">
          Reference note
          <select v-model="form.referenceNoteId">
            <option value="">None</option>
            <option v-for="note in filteredNotes" :key="note.id" :value="note.id">{{ note.title }}</option>
          </select>
        </label>
        <label>
          Type
          <select v-model="form.questionType">
            <option v-for="type in QUESTION_TYPES" :key="type" :value="type">{{ type.replace('_', ' ') }}</option>
          </select>
        </label>

        <template v-if="form.questionType === 'MULTIPLE_CHOICE'">
          <label class="wide">
            Question
            <MarkdownEditor v-model="form.questionText" height="130px" />
          </label>
          <div class="wide dynamic-list">
            <span class="field-label">Options</span>
            <div v-for="(_, index) in form.options" :key="index" class="inline-row">
              <button type="button" class="danger ghost" :disabled="form.options.length <= 2" @click="removeOption(index)">Remove</button>
              <input v-model="form.options[index]" :placeholder="`Option ${index + 1}`" />
            </div>
            <button type="button" class="secondary" @click="addOption">Add option</button>
          </div>
          <label>
            Correct answer
            <select v-model="form.correctAnswer">
              <option value="">Select answer</option>
              <option v-for="option in cleanList(form.options)" :key="option" :value="option">{{ option }}</option>
            </select>
          </label>
          <label class="wide">
            Explanation
            <MarkdownEditor v-model="form.explanation" height="120px" editor-context="QUESTION_EXPLANATION" templates-enabled />
          </label>
        </template>

        <template v-else-if="form.questionType === 'ESSAY'">
          <label class="wide">
            Question
            <MarkdownEditor v-model="form.questionText" height="130px" />
          </label>
          <label class="wide">
            Sample answer
            <MarkdownEditor v-model="form.sampleAnswer" height="150px" editor-context="QUESTION_SAMPLE_ANSWER" templates-enabled />
          </label>
          <div class="wide dynamic-list">
            <span class="field-label">Key points</span>
            <div v-for="(_, index) in form.keyPoints" :key="index" class="inline-row">
              <button type="button" class="danger ghost" :disabled="form.keyPoints.length <= 1" @click="removeListItem('keyPoints', index)">Remove</button>
              <input v-model="form.keyPoints[index]" :placeholder="`hashCode() is called first`" />
            </div>
            <button type="button" class="secondary" @click="addListItem('keyPoints')">Add key point</button>
          </div>
          <div class="wide dynamic-list">
            <span class="field-label">Common mistakes</span>
            <div v-for="(_, index) in form.commonMistakes" :key="index" class="inline-row">
              <button type="button" class="danger ghost" :disabled="form.commonMistakes.length <= 1" @click="removeListItem('commonMistakes', index)">Remove</button>
              <input v-model="form.commonMistakes[index]" :placeholder="`Thinking hashCode() alone proves equality`" />
            </div>
            <button type="button" class="secondary" @click="addListItem('commonMistakes')">Add mistake</button>
          </div>
          <div class="wide dynamic-list">
            <span class="field-label">Related topics</span>
            <div v-for="(_, index) in form.relatedTopics" :key="index" class="inline-row">
              <button type="button" class="danger ghost" :disabled="form.relatedTopics.length <= 1" @click="removeListItem('relatedTopics', index)">Remove</button>
              <input v-model="form.relatedTopics[index]" :placeholder="`equals/hashCode contract`" />
            </div>
            <button type="button" class="secondary" @click="addListItem('relatedTopics')">Add topic</button>
          </div>
          <div class="wide dynamic-list">
            <span class="field-label">Interview tips</span>
            <div v-for="(_, index) in form.interviewTips" :key="index" class="inline-row">
              <button type="button" class="danger ghost" :disabled="form.interviewTips.length <= 1" @click="removeListItem('interviewTips', index)">Remove</button>
              <input v-model="form.interviewTips[index]" :placeholder="`Explain that hash narrows, equals confirms`" />
            </div>
            <button type="button" class="secondary" @click="addListItem('interviewTips')">Add tip</button>
          </div>
        </template>

        <template v-else>
          <label class="wide">
            Front text
            <MarkdownEditor v-model="form.frontText" height="130px" />
          </label>
          <label class="wide">
            Back text
            <MarkdownEditor v-model="form.backText" height="150px" />
          </label>
        </template>

        <label class="wide">
          Hint
          <input v-model="form.hint" />
        </label>
        <label>
          Difficulty
          <select v-model="form.difficulty">
            <option v-for="difficulty in QUESTION_DIFFICULTIES" :key="difficulty" :value="difficulty">{{ difficulty }}</option>
          </select>
        </label>
        <div class="form-actions">
          <button :disabled="busy">{{ initialValue ? 'Save' : 'Create' }}</button>
        </div>
      </form>
    </section>
  </div>
</template>
