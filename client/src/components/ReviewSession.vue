<template>
  <section class="review" aria-labelledby="review-title">
    <h1 id="review-title">Review cards</h1>
    <div v-if="loading" role="status">Loading due cards...</div>
    <div v-else-if="loadError" role="alert">
      <p>Couldn't load the review. Please try again.</p>
      <button type="button" @click="loadCards">Try again</button>
      <button type="button" @click="$emit('exit')">Back to deck</button>
    </div>
    <div v-else-if="!queue.length" role="status">
      <h2>No cards due yet</h2>
      <p v-if="nextDue">Next card is due {{ nextDue }}.</p>
      <button type="button" @click="$emit('exit')">Back to deck</button>
    </div>
    <template v-else-if="currentCard">
      <p>Card {{ index + 1 }} of {{ queue.length }}</p>
      <div class="review-card" aria-live="polite">
        <p>{{ backFirst ? 'Back' : 'Front' }}</p>
        <p class="card-text">{{ backFirst ? currentCard.cardBack : currentCard.cardFront }}</p>
        <template v-if="currentCard.hint">
          <IconButton :label="hintRevealed ? 'Hide hint' : 'Show hint'" icon="hint" :aria-expanded="hintRevealed" aria-controls="reviewHint" @click="hintRevealed = !hintRevealed" />
          <p v-if="hintRevealed" id="reviewHint" class="review-hint" role="status">{{ currentCard.hint }}</p>
        </template>
        <template v-if="revealed">
          <hr />
          <p>{{ backFirst ? 'Front' : 'Back' }}</p>
          <p class="card-text">{{ backFirst ? currentCard.cardFront : currentCard.cardBack }}</p>
        </template>
      </div>
      <button v-if="!revealed" type="button" @click="revealed = true">Reveal answer</button>
      <div v-else class="review-actions" aria-label="Rate your recall">
        <p>How well did you remember the answer?</p>
        <button type="button" :disabled="saving" @click="rate('again')">Didn't remember</button>
        <button type="button" :disabled="saving" @click="rate('hard')">Remembered with difficulty</button>
        <button type="button" :disabled="saving" @click="rate('gotIt')">Remembered easily</button>
        <p>Cards you didn't remember will be available to retry at the end.</p>
        <p v-if="saving" role="status">Saving your rating...</p>
        <p v-if="saveError" role="alert">{{ saveError }}</p>
      </div>
      <button type="button" :disabled="saving" @click="$emit('exit')">Exit review</button>
    </template>
    <div v-else role="status">
      <h2>Review complete</h2>
      <p>Reviewed {{ queue.length }} {{ queue.length === 1 ? 'card' : 'cards' }}.</p>
      <p>Didn't remember: {{ counts.again }} · Remembered with difficulty: {{ counts.hard }} · Remembered easily: {{ counts.gotIt }}</p>
      <button v-if="missed.length" type="button" @click="retry">Retry missed cards ({{ missed.length }})</button>
      <button type="button" @click="$emit('exit')">Back to deck</button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import axios from 'axios';
import IconButton from './IconButton.vue';

type Card = { _id: string; cardFront: string; cardBack: string; hint?: string; reviewDueAt?: string; reviewRevision?: number };
type Rating = 'again' | 'hard' | 'gotIt';
const props = defineProps<{ deckId: string; backFirst: boolean }>();
defineEmits<{ exit: [] }>();

const queue = ref<Card[]>([]);
const index = ref(0);
const revealed = ref(false);
const hintRevealed = ref(false);
const missed = ref<Card[]>([]);
const counts = ref<Record<Rating, number>>({ again: 0, hard: 0, gotIt: 0 });
const currentCard = computed(() => queue.value[index.value]);
const loading = ref(true);
const loadError = ref(false);
const saving = ref(false);
const saveError = ref('');
const nextDue = ref('');

async function loadCards() {
  loading.value = true;
  loadError.value = false;
  try {
    const response = await axios.get(`/api/decks/deck/${props.deckId}`);
    const cards = response.data.cards as Card[];
    const now = Date.now();
    queue.value = cards.filter(card => !card.reviewDueAt || new Date(card.reviewDueAt).getTime() <= now);
    const futureDates = cards.map(card => card.reviewDueAt ? new Date(card.reviewDueAt).getTime() : NaN)
      .filter(date => Number.isFinite(date) && date > now);
    nextDue.value = futureDates.length ? new Date(Math.min(...futureDates)).toLocaleString() : '';
  } catch {
    loadError.value = true;
  } finally {
    loading.value = false;
  }
}
onMounted(loadCards);

async function rate(rating: Rating) {
  if (!revealed.value || !currentCard.value || saving.value) return;
  saving.value = true;
  saveError.value = '';
  try {
    const card = currentCard.value;
    const response = await axios.put(`/api/decks/${props.deckId}/cards/${card._id}/review`, {
      rating, expectedRevision: card.reviewRevision ?? 0,
    });
    counts.value[rating]++;
    if (rating === 'again') missed.value.push(response.data);
    index.value++;
    revealed.value = false;
    hintRevealed.value = false;
  } catch (error) {
    saveError.value = axios.isAxiosError(error) && error.response?.status === 409
      ? 'This card was reviewed elsewhere. Exit and start a new review to refresh it.'
      : "Couldn't save your rating. Please try again.";
  } finally {
    saving.value = false;
  }
}

function retry() {
  if (!missed.value.length) return;
  queue.value = missed.value;
  missed.value = [];
  counts.value = { again: 0, hard: 0, gotIt: 0 };
  index.value = 0;
  revealed.value = false;
  hintRevealed.value = false;
}
</script>

<style scoped>
.review { max-width: 40rem; margin: 2rem auto; padding: 1rem; text-align: center; }
.review-card { background: var(--tertiary-color); color: var(--primary-color); border: 1px solid var(--primary-color); border-radius: 0.5rem; padding: 1rem; margin: 1rem 0; overflow-wrap: anywhere; }
.card-text { font-size: 1.25rem; white-space: pre-wrap; }
.review-hint { white-space: pre-wrap; overflow-wrap: anywhere; }
.review :deep(.iconAction) { padding: 0.6rem; }
button { margin: 0.4rem; padding: 0.6rem 1rem; cursor: pointer; }
</style>
