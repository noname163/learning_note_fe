<script setup>
import { useI18n } from '../i18n';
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
const { t } = useI18n();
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
  choiceMode: 'SINGLE',
  correctAnswer: '',
  correctAnswers: [],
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
      choiceMode: question.choiceMode || 'SINGLE',
      correctAnswer: question.correctAnswer || '',
      correctAnswers: question.correctAnswers?.length ? [...question.correctAnswers] : question.correctAnswer ? [question.correctAnswer] : [],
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
  if (form.value.options.length > 2) {
    const [removed] = form.value.options.splice(index, 1);
    form.value.correctAnswers = form.value.correctAnswers.filter((answer) => answer !== removed);
    if (form.value.correctAnswer === removed) form.value.correctAnswer = '';
  }
}

function toggleCorrectAnswer(option) {
  if (form.value.choiceMode === 'SINGLE') {
    form.value.correctAnswer = option;
    form.value.correctAnswers = option ? [option] : [];
    return;
  }
  const current = new Set(form.value.correctAnswers);
  if (current.has(option)) current.delete(option);
  else current.add(option);
  form.value.correctAnswers = [...current];
  form.value.correctAnswer = form.value.correctAnswers[0] || '';
}

watch(() => form.value.choiceMode, (mode) => {
  if (mode === 'SINGLE' && form.value.correctAnswers.length === 1) {
    form.value.correctAnswer = form.value.correctAnswers[0];
  }
});

function addListItem(field) {
  form.value[field].push('');
}

function removeListItem(field, index) {
  if (form.value[field].length > 1) form.value[field].splice(index, 1);
}

function validate() {
  if (!form.value.topicId && props.requireTopicSelect) return t('question.topicRequired');
  if (form.value.questionType === 'MULTIPLE_CHOICE') {
    const options = cleanList(form.value.options);
    if (!form.value.questionText.trim()) return t('question.textRequired');
    if (options.length < 2) return t('question.twoOptionsRequired');
    const answers = cleanList(form.value.choiceMode === 'SINGLE' ? [form.value.correctAnswer] : form.value.correctAnswers);
    if (!answers.length) return t('question.correctAnswerRequired');
    if (form.value.choiceMode === 'SINGLE' && answers.length !== 1) return t('questions.validation.singleChoiceRequiresOneAnswer');
    if (form.value.choiceMode === 'MULTIPLE' && answers.length < 2) return t('questions.validation.multipleChoiceRequiresMultipleAnswers');
    if (answers.some((answer) => !options.includes(answer))) return t('question.correctAnswerMustMatchOption');
  }
  if (form.value.questionType === 'ESSAY' && !form.value.questionText.trim()) return t('question.textRequired');
  if (form.value.questionType === 'FLASHCARD') {
    if (!form.value.frontText.trim()) return t('question.frontTextRequired');
    if (!form.value.backText.trim()) return t('question.backTextRequired');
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
    choiceMode: form.value.questionType === 'MULTIPLE_CHOICE' ? form.value.choiceMode : null,
    correctAnswer: form.value.correctAnswer,
    correctAnswers: cleanList(form.value.choiceMode === 'SINGLE' ? [form.value.correctAnswer] : form.value.correctAnswers),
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
  <Teleport to="body">
  <div v-if="open" class="modal-backdrop">
    <section class="question-modal" role="dialog" aria-modal="true" :aria-label="initialValue ? t('question.editQuestion') : t('question.createQuestion')" @keydown.esc="emit('cancel')">
      <header class="section-header">
        <div>
          <h2>{{ initialValue ? t('question.editQuestion') : t('question.createQuestion') }}</h2>
          <p>{{ t(`enum.questionType.${form.questionType}`) }}</p>
        </div>
        <button class="secondary" type="button" @click="emit('cancel')">{{ t('common.close') }}</button>
      </header>
      <p v-if="error" class="error">{{ error }}</p>
      <form class="question-form" @submit.prevent="submit">
        <label v-if="requireTopicSelect">
          {{ t('notes.topic') }}
          <select v-model="form.topicId">
            <option value="">{{ t('question.selectTopic') }}</option>
            <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
          </select>
        </label>
        <label v-if="notes.length">
          {{ t('question.referenceNote') }}
          <select v-model="form.referenceNoteId">
            <option value="">{{ t('common.none') }}</option>
            <option v-for="note in filteredNotes" :key="note.id" :value="note.id">{{ note.title }}</option>
          </select>
        </label>
        <label>
          {{ t('question.type') }}
          <select v-model="form.questionType">
            <option v-for="type in QUESTION_TYPES" :key="type" :value="type">{{ t(`enum.questionType.${type}`) }}</option>
          </select>
        </label>

        <template v-if="form.questionType === 'MULTIPLE_CHOICE'">
          <label class="wide">
            {{ t('notes.question') }}
            <MarkdownEditor v-model="form.questionText" height="130px" />
          </label>
          <div class="wide dynamic-list">
            <span class="field-label">{{ t('question.options') }}</span>
            <div v-for="(_, index) in form.options" :key="index" class="inline-row">
              <button type="button" class="danger ghost" :disabled="form.options.length <= 2" @click="removeOption(index)">{{ t('question.remove') }}</button>
              <input v-model="form.options[index]" :placeholder="t('question.optionPlaceholder', { number: index + 1 })" />
            </div>
            <button type="button" class="secondary" @click="addOption">{{ t('question.addOption') }}</button>
          </div>
          <label>
            {{ t('questions.choiceMode.label') }}
            <select v-model="form.choiceMode">
              <option value="SINGLE">{{ t('questions.choiceMode.single') }}</option>
              <option value="MULTIPLE">{{ t('questions.choiceMode.multiple') }}</option>
            </select>
          </label>
          <div class="wide dynamic-list">
            <span class="field-label">{{ t('question.correctAnswer') }}</span>
            <label v-for="option in cleanList(form.options)" :key="option" class="check-row">
              <input
                :type="form.choiceMode === 'SINGLE' ? 'radio' : 'checkbox'"
                :name="`correct-${option}`"
                :checked="form.choiceMode === 'SINGLE' ? form.correctAnswer === option : form.correctAnswers.includes(option)"
                @change="toggleCorrectAnswer(option)"
              />
              {{ option }}
            </label>
          </div>
          <label class="wide">
            {{ t('question.explanation') }}
            <MarkdownEditor v-model="form.explanation" height="120px" editor-context="QUESTION_EXPLANATION" templates-enabled />
          </label>
        </template>

        <template v-else-if="form.questionType === 'ESSAY'">
          <label class="wide">
            {{ t('notes.question') }}
            <MarkdownEditor v-model="form.questionText" height="130px" />
          </label>
          <label class="wide">
            {{ t('question.sampleAnswer') }}
            <MarkdownEditor v-model="form.sampleAnswer" height="150px" editor-context="QUESTION_SAMPLE_ANSWER" templates-enabled />
          </label>
          <div class="wide dynamic-list">
            <span class="field-label">{{ t('question.keyPoints') }}</span>
            <div v-for="(_, index) in form.keyPoints" :key="index" class="inline-row">
              <button type="button" class="danger ghost" :disabled="form.keyPoints.length <= 1" @click="removeListItem('keyPoints', index)">{{ t('question.remove') }}</button>
              <input v-model="form.keyPoints[index]" :placeholder="t('question.keyPointExample')" />
            </div>
            <button type="button" class="secondary" @click="addListItem('keyPoints')">{{ t('question.addKeyPoint') }}</button>
          </div>
          <div class="wide dynamic-list">
            <span class="field-label">{{ t('question.commonMistakes') }}</span>
            <div v-for="(_, index) in form.commonMistakes" :key="index" class="inline-row">
              <button type="button" class="danger ghost" :disabled="form.commonMistakes.length <= 1" @click="removeListItem('commonMistakes', index)">{{ t('question.remove') }}</button>
              <input v-model="form.commonMistakes[index]" :placeholder="t('question.commonMistakeExample')" />
            </div>
            <button type="button" class="secondary" @click="addListItem('commonMistakes')">{{ t('question.addMistake') }}</button>
          </div>
          <div class="wide dynamic-list">
            <span class="field-label">{{ t('question.relatedTopics') }}</span>
            <div v-for="(_, index) in form.relatedTopics" :key="index" class="inline-row">
              <button type="button" class="danger ghost" :disabled="form.relatedTopics.length <= 1" @click="removeListItem('relatedTopics', index)">{{ t('question.remove') }}</button>
              <input v-model="form.relatedTopics[index]" :placeholder="t('question.relatedTopicExample')" />
            </div>
            <button type="button" class="secondary" @click="addListItem('relatedTopics')">{{ t('question.addTopic') }}</button>
          </div>
          <div class="wide dynamic-list">
            <span class="field-label">{{ t('question.interviewTips') }}</span>
            <div v-for="(_, index) in form.interviewTips" :key="index" class="inline-row">
              <button type="button" class="danger ghost" :disabled="form.interviewTips.length <= 1" @click="removeListItem('interviewTips', index)">{{ t('question.remove') }}</button>
              <input v-model="form.interviewTips[index]" :placeholder="t('question.interviewTipExample')" />
            </div>
            <button type="button" class="secondary" @click="addListItem('interviewTips')">{{ t('question.addTip') }}</button>
          </div>
        </template>

        <template v-else>
          <label class="wide">
            {{ t('question.frontText') }}
            <MarkdownEditor v-model="form.frontText" height="130px" />
          </label>
          <label class="wide">
            {{ t('question.backText') }}
            <MarkdownEditor v-model="form.backText" height="150px" />
          </label>
        </template>

        <label class="wide">
          {{ t('notes.hint') }}
          <input v-model="form.hint" />
        </label>
        <label>
          {{ t('question.difficulty') }}
          <select v-model="form.difficulty">
            <option v-for="difficulty in QUESTION_DIFFICULTIES" :key="difficulty" :value="difficulty">{{ t(`enum.difficulty.${difficulty}`) }}</option>
          </select>
        </label>
        <div class="form-actions">
          <button :disabled="busy">{{ initialValue ? t('common.save') : t('common.createQuestion') }}</button>
        </div>
      </form>
    </section>  </div>
  </Teleport>
</template>
