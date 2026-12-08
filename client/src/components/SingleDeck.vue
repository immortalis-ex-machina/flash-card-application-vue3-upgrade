<template>
  <div id="singleDeck_css">
    <p v-if="reordering" role="status">Saving card order...</p>
    <ReviewSession v-if="reviewActive" :deck-id="emittedObject._id" :back-first="backModeOn" @exit="reviewActive = false" />
    <fieldset v-else class="deckContent" :disabled="reordering" :class="{ savingOrder: reordering }">
    <div id="welcomeUser">
      <div id="websiteIcon">
        <AppLogo />
      </div>
      <div id="welcomeWords">
        <h1 id="deckNameWelcome">
          {{ emittedObject.deckName ? emittedObject.deckName : '' }}
        </h1>
      </div>
      <div class="account-menu" v-click-outside="pageWasClicked" @keydown.esc.stop.prevent="closeAccountMenu">
      <button
        id="hamburgerMenu"
        type="button"
        aria-label="Menu"
        :aria-expanded="hamburgerClicked"
        aria-controls="hamburgerDropdown"
        v-on:click="hamburgerWasClicked"
      >
        <svg id="hamburgerImage" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
      </button>
    <div id="hamburgerDropdown" class="scheme-menu" v-if="hamburgerClicked">
      <p v-if="emittedUser.userName || menuUserName" class="menu-user-name">{{ emittedUser.userName || menuUserName }}</p>
      <div class="menu-actions">
        <button type="button" @click="returnToLoginPage"><ActionIcon name="logout" />Log out</button>
        <button type="button" @click="goBackToDecks"><ActionIcon name="decks" />Back to decks</button>
        <button v-if="!backModeOn" type="button" @click="enableBackMode"><ActionIcon name="backs" />Show backs first</button>
        <button v-else type="button" @click="disableBackMode"><ActionIcon name="fronts" />Show fronts first</button>
      </div>
      <ThemeSelector v-model="selectedTheme" />
      <StorageInfo />
    </div>
      </div>
    </div>

    <div>
      <IconButton v-if="emittedObject.cards?.length && !addCardFront && !addCardBack && !editCardButtonPressed && !deleteCardButtonPressed" class="decksReturnButton" label="Review cards" icon="review" @click="reviewActive = true" />
      <IconButton
        class="decksReturnButton"
        v-if="!deckIsShuffled"
        v-on:click="shuffleDeck"
        label="Shuffle" icon="shuffle"
      />
      <IconButton
        class="decksReturnButton"
        v-if="deckIsShuffled"
        v-on:click="unShuffleDeck"
        label="Restore original order" icon="unshuffle"
      />
      <IconButton v-if="!addCardFront && !addCardBack" class="addCardButton" label="Add card" icon="add" @click="addCard" />
      <IconButton label="Search deck" icon="search" @click="openSearchDialog" />
    </div>

    <p v-if="deleteCardButtonPressed">
      Are you sure that you want to delete this card?
    </p>
    <button
      class="decksReturnButton"
      v-if="deleteCardButtonPressed"
      v-on:click="deleteCard"
    >
      Yes, delete the card.
    </button>
    <button
      class="decksReturnButton"
      v-if="deleteCardButtonPressed"
      v-on:click="doNotDeleteCard"
    >
      No, don't delete the card.
    </button>

    <div class="card" v-bind:class="{ flipped: cardSide === 'Front' }">
      <div v-if="!addCardFront && !addCardBack && !editCardButtonPressed && !deleteCardButtonPressed" class="card-menu" v-click-outside="closeCardMenu" @keydown.esc.stop.prevent="dismissCardMenu">
        <button ref="cardMenuTrigger" type="button" class="card-menu-trigger" aria-label="Card actions" :aria-expanded="cardMenuOpen" aria-controls="card-action-menu" @click="cardMenuOpen = !cardMenuOpen">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>
        </button>
        <div v-if="cardMenuOpen" id="card-action-menu" class="card-action-menu">
          <button type="button" @click="cardMenuOpen = false; editCardPressed()"><ActionIcon name="edit" />Edit card</button>
          <button type="button" @click="cardMenuOpen = false; deleteCardPressed()"><ActionIcon name="delete" />Delete card</button>
          <button v-if="emittedObject.cards?.length > 1" type="button" @click="cardMenuOpen = false; openMoveDialog()"><ActionIcon name="move" />Move card</button>
        </div>
      </div>
      <p class="cardPromptClass1" v-if="!addCardFront && !addCardBack">
        {{ cardSide }}
        <input
          id="cardNumberBox"
          type="number"
          v-model="numberSearchInput"
          @keyup.enter="numberSearch"
        />/{{ emittedObject.cards ? emittedObject.cards.length : '' }}
      </p>
      <p
        class="cardPromptClass1"
        v-if="emittedObject.cards?.length == 0 && (addCardFront || addCardBack)"
      >
        New {{ cardSide }} at position 1
      </p>
      <p
        class="cardPromptClass1"
        v-if="emittedObject.cards?.length == 1 && (addCardFront || addCardBack)"
      >
        New {{ cardSide }} at position 2
      </p>
      <p
        class="cardPromptClass1"
        v-if="emittedObject.cards?.length > 1 && (addCardFront || addCardBack)"
      >
        New {{ cardSide }} at position {{ cardsListIndex + 2 }}
      </p>
      <p class="cardPromptClass2" v-if="!addCardFront && !addCardBack">
        {{ cardPrompt }}
      </p>

      <input
        type="text"
        ref="frontInput"
        class="cardInputBox"
        placeholder="Type front text"
        v-model="cardFrontInput"
        v-if="addCardFront && !backModeOn"
        v-focus
        @keyup.enter="flipCard"
      />
      <input
        type="text"
        ref="backInput"
        class="cardInputBox"
        placeholder="Type back text"
        v-model="cardBackInput"
        v-if="addCardBack && !backModeOn"
        v-focus
        @keyup.enter="submitCard"
      />
      <input
        type="text"
        ref="frontInput"
        class="cardInputBox"
        placeholder="Type front text"
        v-model="cardFrontInput"
        v-if="addCardFront && backModeOn"
        v-focus
        @keyup.enter="submitCard"
      />
      <input
        type="text"
        ref="backInput"
        class="cardInputBox"
        placeholder="Type back text"
        v-model="cardBackInput"
        v-if="addCardBack && backModeOn"
        v-focus
        @keyup.enter="flipCard"
      />

      <!-- edit card -->
      <input
        type="text"
        ref="frontInput"
        class="cardInputBox"
        placeholder="Type new front text"
        v-model="cardFrontInput"
        v-if="editCardButtonPressed && cardSide === 'Front'"
        v-focus
        @keyup.enter="submitEditedCardFront"
      />
      <input
        type="text"
        ref="backInput"
        class="cardInputBox"
        placeholder="Type new back text"
        v-model="cardBackInput"
        v-if="editCardButtonPressed && cardSide === 'Back'"
        v-focus
        @keyup.enter="submitEditedCardBack"
      />

      <div v-if="addCardFront || addCardBack || editCardButtonPressed" class="hintField">
        <label for="cardHintInput">Hint (optional)</label>
        <input id="cardHintInput" v-model="cardHintInput" type="text" maxlength="500" placeholder="Add a hint" />
      </div>

      <div id="cardButtonsDiv">
        <em v-if="!isListeningForSpeech && speechInputResult != ''"
          >{{ speechScore }}% Correct</em
        >
        <em v-if="isListeningForSpeech">Listening to you...</em>
        <em v-if="!isListeningForSpeech && speechInputResult != ''">{{
          speechInputResult
        }}</em>
        <div class="audioActions">
          <IconButton class="cardButton" label="Language settings" icon="language" @click="openLanguageDialog" />
          <IconButton class="cardButton" label="Computer voice" icon="computer-voice" @click="readCard" />
          <IconButton v-if="emittedObject.cards?.length && !addCardFront && !addCardBack" class="cardButton" :disabled="recordingLoading" label="Human recording" icon="sound" @click="playRecording" />
          <div class="speechActions">
            <IconButton class="cardButton" label="Speak" icon="speak" @click="getSpeechInput" />
            <IconButton v-if="!addCardFront && !addCardBack && !editCardButtonPressed && emittedObject.cards?.[cardsListIndex]?.hint" class="cardButton" :label="hintRevealed ? 'Hide hint' : 'Show hint'" icon="hint" :aria-expanded="hintRevealed" aria-controls="cardHint" @click="hintRevealed = !hintRevealed" />
          </div>
        </div>
        <p v-if="hintRevealed && !addCardFront && !addCardBack && !editCardButtonPressed && emittedObject.cards?.[cardsListIndex]?.hint" id="cardHint" class="cardHint" role="status">{{ emittedObject.cards[cardsListIndex].hint }}</p>
        <p v-if="recordingLoading" role="status">Finding recording...</p>
        <div v-if="recordingOptions.length > 1" class="voiceField recordingChoice">
          <label for="recordingChoice">Recording</label>
          <select id="recordingChoice" v-model="recordingIndex">
            <option v-for="(item, index) in recordingOptions" :key="item.url" :value="index">{{ item.author }} — region unknown</option>
          </select>
        </div>
        <p v-if="recording" class="recordingCredit">
          Recording by {{ recording.author }} · Region unknown ·
          <a :href="recording.page" target="_blank" rel="noopener noreferrer">Source and licence</a>
          <template v-if="recording.license"> · <a v-if="recording.licenseUrl" :href="recording.licenseUrl" target="_blank" rel="noopener noreferrer">{{ recording.license }}</a><template v-else>{{ recording.license }}</template></template>
        </p>
        <p v-if="recordingError" class="recordingCredit" role="status">{{ recordingError }}</p>
        <div id="arrowsDiv">
          <NavigationButton id="cardNavigationButton1" label="Previous card" direction="previous" @click="updateCardIndex(-1)" />

          <IconButton
            class="cardButton"
            v-on:click="flipCard"
            v-if="!addCardBack && !editCardButtonPressed && !backModeOn"
            label="Flip card" icon="flip"
          />
          <button
            class="cardButton"
            v-on:click="submitCard"
            v-if="addCardBack && !editCardButtonPressed && !backModeOn"
          >
            Submit Card
          </button>
          <IconButton
            class="cardButton"
            v-on:click="flipCard"
            v-if="!addCardFront && !editCardButtonPressed && backModeOn"
            label="Flip card" icon="flip"
          />
          <button
            class="cardButton"
            v-on:click="submitCard"
            v-if="addCardFront && !editCardButtonPressed && backModeOn"
          >
            Submit Card
          </button>

          <button
            class="cardButton"
            v-on:click="submitEditedCardFront"
            v-if="editCardFront && editCardButtonPressed"
          >
            Submit Edit
          </button>
          <button
            class="cardButton"
            v-on:click="submitEditedCardBack"
            v-if="editCardBack && editCardButtonPressed"
          >
            Submit Edit
          </button>

          <NavigationButton id="cardNavigationButton2" label="Next card" direction="next" @click="updateCardIndex(1)" />
        </div>
      </div>
    </div>
    <button
      class="decksReturnButton"
      v-if="addCardFront || addCardBack"
      v-on:click="abortAddCard"
    >
      Abort Add Card
    </button>
    <dialog ref="languageDialog" class="moveDialog languageDialog" aria-labelledby="languageDialogTitle">
      <h2 id="languageDialogTitle">Language settings</h2>
      <div class="voiceSettings">
        <div class="voiceField">
          <label for="languageSelect">Language</label>
          <select id="languageSelect" ref="languageSelect" v-model="recordingLanguage">
            <option value="">Select a language</option>
            <option v-for="language in availableLanguages" :key="language.code" :value="language.code">{{ language.name }}</option>
          </select>
        </div>
        <details class="voice-options">
          <summary>Voice settings</summary>
          <div class="voiceField">
            <label for="selectBlock">Computer voice</label>
            <select id="selectBlock" v-model="selectedLanguage" :disabled="!recordingLanguage" @change="saveVoicePreference">
              <option value="">{{ recordingLanguage ? 'Automatic voice' : 'Select a language first' }}</option>
              <option v-for="option in filteredVoices" :key="option.name" :value="option.name">{{ voiceLabel(option) }}</option>
            </select>
          </div>
        </details>
      </div>
      <div class="moveDialogActions"><button type="button" @click="closeLanguageDialog">Done</button></div>
    </dialog>
    <dialog ref="searchDialog" class="moveDialog" aria-labelledby="searchDialogTitle" @close="searchError = ''">
      <h2 id="searchDialogTitle">Search deck</h2>
      <form @submit.prevent="deckSearch">
        <label for="deckSearch">Search cards</label>
        <input id="deckSearch" ref="searchInput" type="search" v-model="deckSearchInput" @input="searchError = ''" />
        <p v-if="searchError" class="moveError" role="alert">{{ searchError }}</p>
        <div class="moveDialogActions"><button type="button" @click="closeSearchDialog">Cancel</button><button type="submit">Search</button></div>
      </form>
    </dialog>
    <dialog ref="moveDialog" class="moveDialog" aria-labelledby="moveDialogTitle" @cancel="cancelMoveDialog" @close="moveDialogOpen = false">
      <h2 id="moveDialogTitle">Move card</h2>
      <p v-if="deckIsShuffled">Un-shuffle the deck to move cards.</p>
      <form v-else @submit.prevent="moveCard" novalidate>
        <label for="movePosition">Move this card to position</label>
        <input id="movePosition" type="number" min="1" :max="emittedObject.cards?.length" v-model.number="movePosition" />
        <p v-if="reorderMessage && !reorderSuccess" class="moveError" role="status">{{ reorderMessage }}</p>
        <p v-if="reordering" role="status">Saving card order...</p>
        <div class="moveDialogActions">
          <button type="button" @click="closeMoveDialog">Cancel</button>
          <button type="submit"><ActionIcon name="move" />Move card</button>
        </div>
      </form>
      <button v-if="deckIsShuffled" type="button" @click="closeMoveDialog">Close</button>
    </dialog>
    <div v-if="reorderMessage && (reorderSuccess || !moveDialogOpen)" class="reorderNotification" :class="{ success: reorderSuccess }" role="status">
      <span class="notificationIcon" aria-hidden="true">{{ reorderSuccess ? '✓' : '!' }}</span>
      <span>{{ reorderMessage }}</span>
      <button type="button" class="notificationDismiss" aria-label="Dismiss notification" @click="reorderMessage = ''">×</button>
    </div>

    <div class="snackbar" id="snackbar1">
      There is only one card in the deck. Please add more cards.
    </div>
    <div class="snackbar" id="snackbar2">
      There is no card to flip. Please add a card.
    </div>
    <div class="snackbar" id="snackbar3">
      There are no cards in the deck. Please add a card.
    </div>
    <div class="snackbar" id="snackbar4">Please enter a valid deck name.</div>
    <div class="snackbar" id="snackbar5">
      Any card with blank front or back will not be submitted.
    </div>
    <div class="snackbar" id="snackbar6">
      There are no cards to delete in this deck.
    </div>
    <div class="snackbar" id="snackbar8">
      There are no cards to edit in this deck.
    </div>
    <div class="snackbar" id="snackbar9">
      Please unshuffle the deck before editing or deleting cards.
    </div>
    <div class="snackbar" id="snackbar10">
      Please enter a number greater than zero and try the search again.
    </div>
    </fieldset>
  </div>
</template>

<!-- <script setup lang="ts"></script> -->

<script lang="ts">
import axios from 'axios';
import ActionIcon from './ActionIcon.vue';
import IconButton from './IconButton.vue';
import StorageInfo from './StorageInfo.vue';
import { optionalStorageEnabled } from '../optionalStorage';
import NavigationButton from './NavigationButton.vue';
import ThemeSelector from './ThemeSelector.vue';
import AppLogo from './AppLogo.vue';
import { applyTheme, savedTheme } from '../themes';
import ReviewSession from './ReviewSession.vue';
const url = '/api/decks/';
type Recording = { url: string; page: string; license: string; licenseUrl: string; author: string };
const recordingCache = new Map<string, Recording[]>();
const recordingCacheStorageKey = 'flashcardRecordingCacheV1';
const recordingCacheLifetime = 7 * 24 * 60 * 60 * 1000;
function loadRecordingCache(key: string): Recording[] | undefined {
  if (recordingCache.has(key)) return recordingCache.get(key);
  if (!optionalStorageEnabled()) return undefined;
  try {
    const entries = JSON.parse(localStorage.getItem(recordingCacheStorageKey) ?? '{}');
    const entry = entries[key];
    if (entry && Date.now() - entry.savedAt < recordingCacheLifetime && Array.isArray(entry.recordings)) {
      const recordings = entry.recordings as Recording[];
      recordingCache.set(key, recordings);
      return recordings;
    }
  } catch { /* Continue without persistent storage. */ }
  return undefined;
}
function saveRecordingCache(key: string, recordings: Recording[]) {
  recordingCache.set(key, recordings);
  if (!optionalStorageEnabled()) return;
  try {
    const entries = JSON.parse(localStorage.getItem(recordingCacheStorageKey) ?? '{}');
    entries[key] = { savedAt: Date.now(), recordings };
    const recent = Object.entries(entries).sort((a, b) => (b[1] as { savedAt: number }).savedAt - (a[1] as { savedAt: number }).savedAt).slice(0, 100);
    localStorage.setItem(recordingCacheStorageKey, JSON.stringify(Object.fromEntries(recent)));
  } catch { /* Keep the in-memory cache if storage is unavailable. */ }
}
// Lingua Libre category codes for commonly supported browser voices.
const recordingLanguages: Record<string, string> = {
  fr: 'fra', en: 'eng', es: 'spa', de: 'deu', it: 'ita',
  pt: 'por', nl: 'nld', ja: 'jpn', ko: 'kor', ru: 'rus',
};

try {
  var speechSynthesis = window.speechSynthesis;
} catch (err) {
  console.log('Error with speechSynthesis initialization.\n');
}

declare global {
  interface Window {
    SpeechRecognition: any;
    webkitSpeechRecognition: any;
  }
}

interface Option {
  name: string;
  lang?: string;
}

interface Data {
  reviewActive: boolean;
  cardSide: string;
  cardPrompt: string;
  cardFrontInput: string;
  cardBackInput: string;
  cardHintInput: string;
  hintRevealed: boolean;
  addCardFront: boolean;
  addCardBack: boolean;
  editCardFront: boolean;
  editCardBack: boolean;
  cardsListIndex: number;
  numberSearchInput: number;
  cardId: string;
  deleteCardButtonPressed: boolean;
  editCardButtonPressed: boolean;
  optionList: Option[];
  selectedLanguage: string;
  recordingLanguage: string;
  isMobile: boolean;
  deckSearchInput: string;
  searchError: string;
  deckIsShuffled: boolean;
  hamburgerClicked: boolean;
  cardMenuOpen: boolean;
  menuUserName: string;
  selectedTheme: string;
  backModeOn: boolean;
  isListeningForSpeech: boolean;
  speechInputResult: string;
  speechScore: number;
  recordingOptions: Recording[];
  recordingIndex: number;
  recordingError: string;
  recordingLookupId: number;
  recordingAudio: HTMLAudioElement | null;
  recordingLoading: boolean;
  movePosition: number | null;
  moveDialogOpen: boolean;
  reordering: boolean;
  reorderMessage: string;
  reorderSuccess: boolean;
  reorderMessageTimer: ReturnType<typeof setTimeout> | null;
}

interface Card {
  cardFront: string;
  cardBack: string;
}

try {
  var SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
} catch (err) {
  console.log('Error with speechRecognition initialization.\n');
}

if (typeof navigator !== 'undefined') {
  var isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
}

export default {
  components: { ReviewSession, ThemeSelector, AppLogo, ActionIcon, IconButton, NavigationButton, StorageInfo },
  props: {
    emittedUser: { type: Object, default: () => ({}) },
    emittedObject: {
      type: Object,
      required: true,
      _id: {
        type: String,
        required: true,
      },
      cards: {
        type: Array,
        required: true,
      },
      deckName: {
        type: String,
        required: true,
      },
    },
  },
  directives: {
    focus: {
      mounted(el) {
        el.focus();
      },
    },
    'click-outside': {
      mounted(el, binding) {
        const onClick = (event: Event) => {
          if (!(el === event.target || el.contains(event.target))) {
            binding.value(event);
          }
        };
        document.body.addEventListener('click', onClick);
        el.clickOutsideEvent = onClick;
      },
      unmounted(el) {
        document.body.removeEventListener('click', el.clickOutsideEvent);
      },
    },
  },

  data(): Data {
    return {
      reviewActive: false,
      cardSide: 'Front',
      cardPrompt: 'No cards yet. Use the plus button to add one.',
      cardFrontInput: '',
      cardBackInput: '',
      cardHintInput: '',
      hintRevealed: false,
      addCardFront: false,
      addCardBack: false,
      editCardFront: false,
      editCardBack: false,
      cardsListIndex: 0,
      numberSearchInput: 1,
      cardId: '',
      deleteCardButtonPressed: false,
      editCardButtonPressed: false,
      optionList: [],
      selectedLanguage: '',
      recordingLanguage: '',
      isMobile: isMobile,
      deckSearchInput: '',
      searchError: '',
      deckIsShuffled: false,
      hamburgerClicked: false,
      cardMenuOpen: false,
      menuUserName: '',
      selectedTheme: savedTheme(),
      backModeOn: false,
      isListeningForSpeech: false,
      speechInputResult: '',
      speechScore: 0,
      recordingOptions: [],
      recordingIndex: 0,
      recordingError: '',
      recordingLookupId: 0,
      recordingAudio: null,
      recordingLoading: false,
      movePosition: null,
      moveDialogOpen: false,
      reordering: false,
      reorderMessage: '',
      reorderSuccess: false,
      reorderMessageTimer: null,
    };
  },
  computed: {
    availableLanguages(): Array<{ code: string; name: string }> {
      const codes = new Set(Object.keys(recordingLanguages));
      this.optionList.forEach((voice: Option) => {
        const code = voice.lang?.toLowerCase().split('-')[0];
        if (code) codes.add(code);
      });
      const names = new Intl.DisplayNames(['en'], { type: 'language' });
      return [...codes].map((code) => ({ code, name: names.of(code) ?? code }))
        .sort((a, b) => a.name.localeCompare(b.name));
    },
    filteredVoices(): Option[] {
      return this.optionList.filter((voice: Option) => voice.lang?.toLowerCase().split('-')[0] === this.recordingLanguage);
    },
    recording(): Recording | null {
      return this.recordingOptions[this.recordingIndex] ?? null;
    },
  },
  watch: {
    cardPrompt: {
      handler() {
        this.resetRecording();
        this.hintRevealed = false;
      },
    },
    cardsListIndex() { this.hintRevealed = false; },
    recordingLanguage() {
      this.resetRecording();
      try {
        if (!optionalStorageEnabled()) { this.selectedLanguage = ''; return; }
        localStorage.setItem('flashcardLanguage', this.recordingLanguage);
        const savedVoice = localStorage.getItem(`flashcardVoice:${this.recordingLanguage}`) ?? '';
        this.selectedLanguage = this.filteredVoices.some((voice: Option) => voice.name === savedVoice) ? savedVoice : '';
      } catch { this.selectedLanguage = ''; }
    },
    recordingIndex() {
      this.recordingAudio?.pause();
    },
  },
  beforeUnmount() {
    this.recordingLookupId++;
    this.recordingAudio?.pause();
    if (this.reorderMessageTimer !== null) clearTimeout(this.reorderMessageTimer);
  },
  methods: {
    openLanguageDialog() {
      (this.$refs.languageDialog as HTMLDialogElement).showModal();
      this.$nextTick(() => (this.$refs.languageSelect as HTMLSelectElement).focus());
    },
    closeLanguageDialog() { (this.$refs.languageDialog as HTMLDialogElement).close(); },
    closeCardMenu() { this.cardMenuOpen = false; },
    dismissCardMenu() {
      if (!this.cardMenuOpen) return;
      this.cardMenuOpen = false;
      (this.$refs.cardMenuTrigger as HTMLButtonElement | undefined)?.focus();
    },
    saveVoicePreference() {
      try {
        if (this.recordingLanguage && optionalStorageEnabled()) localStorage.setItem(`flashcardVoice:${this.recordingLanguage}`, this.selectedLanguage);
      } catch { /* Storage is optional. */ }
    },
    voiceLabel(option: Option) {
      if (!option.lang || !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Arabic}\p{Script=Cyrillic}]/u.test(option.name)) return option.name;
      try {
        const language = new Intl.DisplayNames(['en'], { type: 'language' }).of(option.lang);
        return language ? `${option.name} — ${language}` : option.name;
      } catch {
        return option.name;
      }
    },
    resetRecording() {
      this.recordingLookupId++;
      this.recordingAudio?.pause();
      this.recordingAudio = null;
      this.recordingOptions = [];
      this.recordingIndex = 0;
      this.recordingError = '';
      this.recordingLoading = false;
    },
    async findRecording() {
      const lookupId = ++this.recordingLookupId;
      this.recordingAudio?.pause();
      this.recordingAudio = null;
      this.recordingOptions = [];
      this.recordingIndex = 0;
      this.recordingError = '';
      const text = this.cardPrompt.trim();
      if (!text || text.length > 150 || !this.emittedObject.cards?.length) {
        this.recordingError = 'No recording is available for this card.';
        return null;
      }
      if (!this.recordingLanguage) {
        this.recordingError = 'Select a language first.';
        return null;
      }
      const language = recordingLanguages[this.recordingLanguage];
      if (!language) {
        this.recordingError = 'Recordings are not yet supported for this language.';
        return null;
      }
      const cacheKey = `${language}:${text}`;
      const cached = loadRecordingCache(cacheKey);
      if (cached !== undefined) {
        this.recordingOptions = cached;
        if (!this.recording) this.recordingError = 'No exact recording was found. Try the computer voice instead.';
        return this.recording;
      }

      this.recordingLoading = true;
      const params = new URLSearchParams({
        action: 'query', format: 'json', origin: '*', prop: 'imageinfo',
        iiprop: 'url|extmetadata', generator: 'search', gsrnamespace: '6', gsrlimit: '50',
        gsrsearch: `incategory:"Lingua Libre pronunciation-${language}" "${text.replace(/["\\]/g, ' ')}"`,
      });
      try {
        const response = await fetch(`https://commons.wikimedia.org/w/api.php?${params}`);
        if (!response.ok) throw new Error('Recording lookup failed');
        const result = await response.json();
        if (result.error) throw new Error('Recording lookup failed');
        if (lookupId !== this.recordingLookupId) return null;
        const pages = Object.values(result.query?.pages ?? {}) as Array<{
          title: string; index?: number;
          imageinfo?: Array<{ url: string; descriptionurl: string; extmetadata?: { LicenseShortName?: { value: string }; LicenseUrl?: { value: string }; Artist?: { value: string } } }>;
        }>;
        const normalizedText = text.replace(/_/g, ' ').normalize('NFC').toLocaleLowerCase();
        const matches = pages.sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).filter((page) => {
          const title = page.title.replace(/_/g, ' ').normalize('NFC');
          return title.startsWith('File:LL-') && title.includes(`(${language})-`) &&
            title.toLocaleLowerCase().endsWith(`-${normalizedText}.wav`) && page.imageinfo?.[0];
        });
        this.recordingOptions = matches.flatMap((match) => {
          const info = match.imageinfo?.[0];
          if (!info) return [];
          const authorElement = document.createElement('div');
          authorElement.innerHTML = info.extmetadata?.Artist?.value ?? '';
          const author = authorElement.textContent?.trim() || 'Wikimedia Commons contributor';
          const licenseUrl = info.extmetadata?.LicenseUrl?.value ?? '';
          return [{ url: info.url, page: info.descriptionurl, license: info.extmetadata?.LicenseShortName?.value ?? '', licenseUrl: /^https?:\/\//i.test(licenseUrl) ? licenseUrl : '', author }];
        });
        saveRecordingCache(cacheKey, this.recordingOptions);
        if (!this.recording) this.recordingError = 'No exact recording was found. Try the computer voice instead.';
        return this.recording;
      } catch {
        if (lookupId === this.recordingLookupId) this.recordingError = 'Recording lookup is unavailable.';
        return null;
      } finally {
        if (lookupId === this.recordingLookupId) this.recordingLoading = false;
      }
    },
    async playRecording() {
      const recording = this.recording ?? await this.findRecording();
      if (!recording) return;
      this.recordingAudio?.pause();
      const audio = new Audio(recording.url);
      this.recordingAudio = audio;
      this.recordingError = '';
      try {
        await audio.play();
      } catch {
        this.recordingError = 'Could not play the recording.';
      }
    },
    async returnToLoginPage() {
      await axios.post('/api/users/logout');
      localStorage.removeItem('emittedUser._id');
      localStorage.removeItem('emittedObject._id');
      this.$router.push({ path: `/` });
    },
    hamburgerWasClicked() {
      if (!this.hamburgerClicked) {
        this.hamburgerClicked = true;
        if (!this.emittedUser.userName && !this.menuUserName) {
          axios.get('/api/users/me').then(response => { this.menuUserName = response.data.userName || ''; }).catch(() => {});
        }
      } else {
        this.hamburgerClicked = false;
      }
    },
    pageWasClicked() { this.hamburgerClicked = false; },
    closeAccountMenu(event: KeyboardEvent) {
      if (!this.hamburgerClicked) return;
      this.hamburgerClicked = false;
      (event.currentTarget as HTMLElement).querySelector('button')?.focus();
    },
    disableBackMode() {
      this.backModeOn = false;
      this.cardSide = 'Front';
      if (this.emittedObject.cards?.length) this.cardPrompt = this.emittedObject.cards[this.cardsListIndex].cardFront;
    },
    enableBackMode() {
      this.backModeOn = true;
      this.cardSide = 'Back';
      if (this.emittedObject.cards?.length) this.cardPrompt = this.emittedObject.cards[this.cardsListIndex].cardBack;
    },
    openSearchDialog() {
      this.deckSearchInput = '';
      this.searchError = '';
      (this.$refs.searchDialog as HTMLDialogElement).showModal();
      this.$nextTick(() => (this.$refs.searchInput as HTMLInputElement).focus());
    },
    closeSearchDialog() { (this.$refs.searchDialog as HTMLDialogElement).close(); },
    async deckSearch() {
      this.deckSearchInput = this.deckSearchInput.trim();
      if (!this.deckSearchInput) { this.searchError = 'Enter a search term.'; return; }
      this.searchError = '';
      if (await this.checkForMatchRecursive(1)) this.closeSearchDialog();
      else this.searchError = 'No matching card found. Try another search.';
    },

    async checkForMatchRecursive(
      similarityRequirement: number
    ): Promise<boolean> {
      let cardFound = false;
      let indexVar = -1;
      let side = 'Front';
      // Search the card fronts for the search term
      [cardFound, indexVar] = await this.searchOneSideOfCardsForPartial(
        cardFound,
        indexVar,
        side,
        similarityRequirement
      );

      // if there was a match on the card fronts, show that card front
      if (cardFound === true) {
        await this.showFoundCardSide(indexVar, side);
        return true;
      }
      side = 'Back';
      // if the card still hasn't been found, check the backs of the cards
      if (cardFound === false) {
        [cardFound, indexVar] = await this.searchOneSideOfCardsForPartial(
          cardFound,
          indexVar,
          side,
          similarityRequirement
        );
      }
      // if there was a match on the card backs, show that card back
      if (cardFound === true) {
        await this.showFoundCardSide(indexVar, side);
        return true;
      }
      similarityRequirement -= 0.1;
      while (similarityRequirement > 0.3) {
        return this.checkForMatchRecursive(similarityRequirement);
      }

      return false;
    },

    async searchOneSideOfCardsForPartial(
      cardFound: boolean,
      indexVar: number,
      sideToSearch: string,
      similarityRequirement: number
    ): Promise<[boolean, number]> {
      let searchProperty = sideToSearch === 'Back' ? 'cardBack' : 'cardFront';
      for (let i = 0; i < this.emittedObject.cards?.length; i++) {
        if (
          this.calculateSimilarity(
            this.emittedObject.cards[i][searchProperty],
            this.deckSearchInput
          ) >= similarityRequirement
        ) {
          indexVar = i;
          cardFound = true;
          break;
        }
      }
      return [cardFound, indexVar];
    },

    async showFoundCardSide(indexVar: number, sideToDisplay: string) {
      let searchProperty = sideToDisplay === 'Back' ? 'cardBack' : 'cardFront';
      this.cardsListIndex = indexVar;
      this.cardSide = sideToDisplay;
      this.cardPrompt =
        this.emittedObject.cards[this.cardsListIndex][searchProperty];
      this.cardId = this.emittedObject.cards[this.cardsListIndex]._id;
      this.deckSearchInput = '';
      this.numberSearchInput = this.cardsListIndex + 1;
    },

    async numberSearch() {
      const numberInput = this.numberSearchInput;
      if (numberInput > 0 && numberInput <= this.emittedObject.cards?.length) {
        this.cardsListIndex = numberInput - 1;
        if (this.backModeOn) {
          this.cardSide = 'Back';
          this.cardPrompt =
            this.emittedObject.cards[this.cardsListIndex].cardBack;
        } else {
          this.cardSide = 'Front';
          this.cardPrompt =
            this.emittedObject.cards[this.cardsListIndex].cardFront;
        }
        return;
      } else {
        this.numberSearchInput = this.cardsListIndex + 1;
        this.showSnackBar('snackbar10');
        return;
      }
    },
    populateVoiceList() {
      try {
        this.optionList = speechSynthesis.getVoices();
        const savedVoice = optionalStorageEnabled() ? localStorage.getItem(`flashcardVoice:${this.recordingLanguage}`) : null;
        if (savedVoice && this.filteredVoices.some((voice: Option) => voice.name === savedVoice)) this.selectedLanguage = savedVoice;
      } catch (err) {
        console.log('Error with getVoices in populateVoiceList.\n');
      }
    },
    shuffleArray(array: Card[]) {
      for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
      }
    },
    focusOnCardFrontInput() {
      this.$nextTick(() => {
        (this.$refs.frontInput as HTMLInputElement).focus();
      });
    },
    focusOnCardBackInput() {
      this.$nextTick(() => {
        (this.$refs.backInput as HTMLInputElement).focus();
      });
    },
    readCard() {
      try {
        const language = this.optionList.filter(
          (item) => item.name === this.selectedLanguage
        );
        let utterance = new SpeechSynthesisUtterance(this.cardPrompt);
        if (language[0]) utterance.voice = language[0] as SpeechSynthesisVoice;
        else if (this.recordingLanguage) utterance.lang = this.recordingLanguage;
        speechSynthesis.speak(utterance);
      } catch (err) {
        console.log('Error with speechSynthesis for readCard.\n');
      }
    },
    resetSpeechInput() {
      this.isListeningForSpeech = false;
      this.speechInputResult = '';
      this.speechScore = 0;
    },
    editDistance(s1: string, s2: string) {
      s1 = s1.toLowerCase();
      s2 = s2.toLowerCase();

      var costs = new Array();
      for (var i = 0; i <= s1.length; i++) {
        var lastValue = i;
        for (var j = 0; j <= s2.length; j++) {
          if (i == 0) costs[j] = j;
          else {
            if (j > 0) {
              var newValue = costs[j - 1];
              if (s1.charAt(i - 1) != s2.charAt(j - 1))
                newValue =
                  Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
              costs[j - 1] = lastValue;
              lastValue = newValue;
            }
          }
        }
        if (i > 0) costs[s2.length] = lastValue;
      }
      return costs[s2.length];
    },
    calculateSimilarity(s1: string, s2: string) {
      var longer = s1;
      var shorter = s2;
      if (s1.length < s2.length) {
        longer = s2;
        shorter = s1;
      }
      var longerLength = longer.length;
      if (longerLength == 0) {
        return 1.0;
      }
      return (longerLength - this.editDistance(longer, shorter)) / longerLength;
    },
    calculateSpeechScore() {
      const similarityResult = this.calculateSimilarity(
        this.cardPrompt,
        this.speechInputResult
      );
      this.speechScore = similarityResult * 100;
    },
    getSpeechInput() {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;

      const language = this.optionList.filter(
        (item) => item.name === this.selectedLanguage
      );
      if (language[0]) {
        recognition.lang = language[0].lang ? language[0].lang : 'en-US';
      } else {
        recognition.lang = this.recordingLanguage || 'en-US';
      }
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.start();
      this.isListeningForSpeech = true;

      recognition.onspeechend = () => {
        recognition.stop();
        this.isListeningForSpeech = false;
      };

      recognition.onresult = (event: { results: any }) => {
        const speechInputResult = event.results[0][0].transcript;
        this.speechInputResult = speechInputResult;
        this.calculateSpeechScore();
        setTimeout(() => this.resetSpeechInput(), 2000);
      };
      recognition.onnomatch = (event: {}) => {
        console.log("I didn't recognize that word.");
        console.log('event: ', event);
        recognition.stop();
        this.resetSpeechInput();
      };
      recognition.onerror = (event: { error: any }) => {
        console.log(`Error occurred in recognition: ${event.error}`);
        recognition.stop();
        this.resetSpeechInput();
      };
    },
    flipCard() {
      if (
        this.emittedObject.cards?.length === 0 &&
        !this.addCardBack &&
        !this.addCardFront
      ) {
        this.showSnackBar('snackbar2');
        return;
      }
      if (this.addCardFront) {
        this.cardSide = 'Back';
        this.addCardBack = true;
        this.addCardFront = false;
        this.focusOnCardBackInput();
        return;
      }
      if (this.addCardBack) {
        this.cardSide = 'Front';
        this.addCardBack = false;
        this.addCardFront = true;
        this.focusOnCardFrontInput();
        return;
      }
      if (this.cardSide === 'Front') {
        this.cardSide = 'Back';
        this.cardPrompt =
          this.emittedObject.cards[this.cardsListIndex].cardBack;
      } else {
        this.cardSide = 'Front';
        this.cardPrompt =
          this.emittedObject.cards[this.cardsListIndex].cardFront;
      }
    },
    addCard() {
      this.cardHintInput = '';
      this.hintRevealed = false;
      if (this.backModeOn) {
        this.cardSide = 'Back';
        this.addCardBack = true;
      } else {
        this.cardSide = 'Front';
        this.addCardFront = true;
      }
    },
    abortAddCard() {
      this.addCardFront = false;
      this.addCardBack = false;
      if (this.backModeOn) {
        this.cardSide = 'Back';
      } else {
        this.cardSide = 'Front';
      }
      this.cardFrontInput = '';
      this.cardBackInput = '';
      this.cardHintInput = '';
      if (this.emittedObject.cards?.length === 0) {
        return;
      } else {
        if (this.backModeOn) {
          this.cardPrompt =
            this.emittedObject.cards[this.cardsListIndex].cardBack;
        } else {
          this.cardPrompt =
            this.emittedObject.cards[this.cardsListIndex].cardFront;
        }
        this.cardId = this.emittedObject.cards[this.cardsListIndex]._id;
        return;
      }
    },
    abortEditCard() {
      this.editCardButtonPressed = false;
      this.editCardFront = false;
      this.editCardBack = false;
      if (this.backModeOn) {
        this.cardSide = 'Back';
      } else {
        this.cardSide = 'Front';
      }
      this.cardFrontInput = '';
      this.cardBackInput = '';
      this.cardHintInput = '';
      if (this.emittedObject.cards?.length === 0) {
        return;
      } else {
        if (this.backModeOn) {
          this.cardPrompt =
            this.emittedObject.cards[this.cardsListIndex].cardBack;
        } else {
          this.cardPrompt =
            this.emittedObject.cards[this.cardsListIndex].cardFront;
        }
        this.cardId = this.emittedObject.cards[this.cardsListIndex]._id;
        return;
      }
    },
    async submitCard() {
      if (this.cardFrontInput == '' || this.cardBackInput == '') {
        this.abortAddCard();
        this.showSnackBar('snackbar5');
        return;
      }
      const response = await axios.post(
        url + this.emittedObject._id + '/cards/' + this.cardsListIndex,
        { cardFront: this.cardFrontInput, cardBack: this.cardBackInput, hint: this.cardHintInput.trim() }
      );
      if (response.status !== 201) {
        console.log('error: ', response);
      }
      // this.emittedObject.cards = response.data.cards;
      const updatedDeck = this.updateAndEmitDeck({
        cards: response.data.cards,
      });

      this.addCardFront = false;
      this.addCardBack = false;
      if (this.backModeOn) {
        this.cardSide = 'Back';
      } else {
        this.cardSide = 'Front';
      }
      this.cardFrontInput = '';
      this.cardBackInput = '';
      this.cardHintInput = '';
      if (updatedDeck.cards?.length - this.cardsListIndex > 1) {
        this.cardsListIndex += 1;
      }
      if (this.backModeOn) {
        this.cardPrompt = updatedDeck.cards[this.cardsListIndex].cardBack;
      } else {
        this.cardPrompt = updatedDeck.cards[this.cardsListIndex].cardFront;
      }
      this.cardId = updatedDeck.cards[this.cardsListIndex]._id;
      this.numberSearchInput = this.cardsListIndex + 1;
    },
    async submitEditedCardFront() {
      if (this.cardFrontInput == '') {
        this.abortEditCard();
        this.showSnackBar('snackbar5');
        return;
      }
      const response = await axios.put(
        url +
          this.emittedObject._id +
          '/cards/' +
          'front/' +
          this.cardId +
          '/' +
          this.cardsListIndex,
        {
          cardFront: this.cardFrontInput,
          cardBack: this.emittedObject.cards[this.cardsListIndex].cardBack,
          hint: this.cardHintInput.trim(),
        }
      );
      if (response.status !== 201) {
        console.log('error: ', response);
      }
      // this.emittedObject.cards = response.data.cards;
      const updatedDeck = this.updateAndEmitDeck({
        cards: response.data.cards,
      });

      this.editCardFront = false;
      this.editCardButtonPressed = false;
      this.cardFrontInput = '';
      this.cardHintInput = '';
      this.cardPrompt = updatedDeck.cards[this.cardsListIndex].cardFront;
    },
    updateAndEmitDeck({
      _id = null,
      deckName = null as string | null,
      cards = null,
    }) {
      const updatedDeckObject = JSON.parse(JSON.stringify(this.emittedObject));
      updatedDeckObject._id = _id === null ? updatedDeckObject._id : _id;
      updatedDeckObject.deckName =
        deckName === null ? updatedDeckObject.deckName : deckName;
      updatedDeckObject.cards =
        cards === null ? updatedDeckObject.cards : cards;
      this.$emit('emitDeck', updatedDeckObject);
      return updatedDeckObject;
    },
    async submitEditedCardBack() {
      if (this.cardBackInput == '') {
        this.abortEditCard();
        this.showSnackBar('snackbar5');
        return;
      }
      const response = await axios.put(
        url +
          this.emittedObject._id +
          '/cards/' +
          'back/' +
          this.cardId +
          '/' +
          this.cardsListIndex,
        {
          cardFront: this.emittedObject.cards[this.cardsListIndex].cardFront,
          cardBack: this.cardBackInput,
          hint: this.cardHintInput.trim(),
        }
      );
      if (response.status !== 201) {
        console.log('error: ', response);
      }
      // this.emittedObject.cards = response.data.cards;
      const updatedDeck = this.updateAndEmitDeck({
        cards: response.data.cards,
      });

      this.editCardBack = false;
      this.editCardButtonPressed = false;
      this.cardBackInput = '';
      this.cardHintInput = '';
      this.cardPrompt = updatedDeck.cards[this.cardsListIndex].cardBack;
    },
    updateCardIndex(indexToAdd: number) {
      if (this.emittedObject.cards?.length === 0) {
        this.showSnackBar('snackbar3');
        return;
      }
      if (this.emittedObject.cards?.length === 1) {
        this.showSnackBar('snackbar1');
        return;
      }
      if (indexToAdd + this.cardsListIndex < 0) {
        this.cardsListIndex = this.emittedObject.cards?.length - 1;
      } else if (
        indexToAdd + this.cardsListIndex >
        this.emittedObject.cards?.length - 1
      ) {
        this.cardsListIndex = 0;
      } else {
        this.cardsListIndex = indexToAdd + this.cardsListIndex;
      }
      if (this.backModeOn) {
        this.cardSide = 'Back';
        this.cardPrompt =
          this.emittedObject.cards[this.cardsListIndex].cardBack;
      } else {
        this.cardSide = 'Front';
        this.cardPrompt =
          this.emittedObject.cards[this.cardsListIndex].cardFront;
      }
      this.cardId = this.emittedObject.cards[this.cardsListIndex]._id;
      this.numberSearchInput = this.cardsListIndex + 1;
    },
    editCardPressed() {
      if (this.deckIsShuffled) {
        this.showSnackBar('snackbar9');
        return;
      }
      if (this.emittedObject.cards?.length === 0) {
        this.showSnackBar('snackbar8');
        return;
      } else {
        this.editCardButtonPressed = true;
        this.cardHintInput = this.emittedObject.cards[this.cardsListIndex].hint ?? '';
        this.cardFrontInput = this.emittedObject.cards[this.cardsListIndex].cardFront;
        this.cardBackInput = this.emittedObject.cards[this.cardsListIndex].cardBack;
        this.hintRevealed = false;
        if (this.cardSide === 'Front') {
          this.editCardFront = true;
        }
        if (this.cardSide === 'Back') {
          this.editCardBack = true;
        }
        return;
      }
    },
    deleteCardPressed() {
      if (this.deckIsShuffled) {
        this.showSnackBar('snackbar9');
        return;
      }
      if (this.emittedObject.cards?.length === 0) {
        this.showSnackBar('snackbar6');
        return;
      } else {
        this.deleteCardButtonPressed = true;
        return;
      }
    },
    async deleteCard() {
      this.deleteCardButtonPressed = false;
      await axios.delete(
        url + this.emittedObject._id + '/cards/' + this.cardId
      );
      // this.emittedObject.cards.splice(this.cardsListIndex, 1);
      const updatedDeckObject = JSON.parse(JSON.stringify(this.emittedObject));
      updatedDeckObject.cards.splice(this.cardsListIndex, 1);
      this.$emit('emitDeck', updatedDeckObject);

      if (updatedDeckObject.cards?.length - 1 >= 0) {
        this.cardsListIndex =
          this.cardsListIndex === 0 ? 0 : this.cardsListIndex - 1;
        this.cardId = updatedDeckObject.cards[this.cardsListIndex]._id;
        if (this.backModeOn) {
          this.cardSide = 'Back';
          this.cardPrompt =
            updatedDeckObject.cards[this.cardsListIndex].cardBack;
        } else {
          this.cardSide = 'Front';
          this.cardPrompt =
            updatedDeckObject.cards[this.cardsListIndex].cardFront;
        }
      } else {
        this.cardPrompt =
          'No cards yet. Use the plus button to add one.';
      }
      this.numberSearchInput = this.cardsListIndex + 1;
    },
    async doNotDeleteCard() {
      this.deleteCardButtonPressed = false;
    },
    goBackToDecks() {
      localStorage.removeItem('emittedObject._id');
      //advance route back to the Welcome Page
      this.$router.push({ path: '/welcome' });
    },
    openMoveDialog() {
      if (this.reorderMessageTimer !== null) {
        clearTimeout(this.reorderMessageTimer);
        this.reorderMessageTimer = null;
      }
      this.movePosition = null;
      this.reorderMessage = '';
      this.moveDialogOpen = true;
      (this.$refs.moveDialog as HTMLDialogElement).showModal();
    },
    closeMoveDialog() {
      if (this.reordering) return;
      (this.$refs.moveDialog as HTMLDialogElement).close();
      this.reorderMessage = '';
    },
    cancelMoveDialog(event: Event) {
      if (this.reordering) event.preventDefault();
      else this.reorderMessage = '';
    },
    async moveCard() {
      const cards = this.emittedObject.cards;
      const position = this.movePosition;
      if (this.reordering || this.deckIsShuffled || this.addCardFront || this.addCardBack || this.editCardButtonPressed) return;
      if (this.reorderMessageTimer !== null) {
        clearTimeout(this.reorderMessageTimer);
        this.reorderMessageTimer = null;
      }
      this.reorderSuccess = false;
      if (!Number.isInteger(position) || position === null || position < 1 || position > cards.length) {
        this.reorderMessage = `Enter a position between 1 and ${cards.length}.`;
        return;
      }
      if (position === this.cardsListIndex + 1) {
        this.reorderMessage = 'This card is already in that position.';
        return;
      }
      this.reordering = true;
      this.reorderMessage = '';
      try {
        const response = await axios.put(url + this.emittedObject._id + '/cards/order', {
          cardId: cards[this.cardsListIndex]._id,
          position,
          expectedOrder: cards.map((card: { _id: string }) => card._id),
        });
        const updatedDeck = this.updateAndEmitDeck({ cards: response.data.cards });
        this.cardsListIndex = position - 1;
        this.numberSearchInput = position;
        this.cardId = updatedDeck.cards[this.cardsListIndex]._id;
        this.movePosition = null;
        if (this.moveDialogOpen) (this.$refs.moveDialog as HTMLDialogElement).close();
        this.reorderSuccess = true;
        this.reorderMessage = `Card moved to position ${position}.`;
        this.reorderMessageTimer = setTimeout(() => {
          this.reorderMessage = '';
          this.reorderMessageTimer = null;
        }, 3000);
      } catch (error) {
        this.reorderMessage = axios.isAxiosError(error) && error.response?.status === 409
          ? 'The deck has changed. Return to your decks and reopen it before moving cards.'
          : 'Could not move the card. Please try again.';
      } finally {
        this.reordering = false;
      }
    },
    // because I am shuffling the emittedObject.cards array, the shuffling is only temporary. The database is not changed in any way.
    shuffleDeck() {
      if (this.emittedObject.cards?.length === 0) {
        this.showSnackBar('snackbar3');
        return;
      }
      if (this.emittedObject.cards?.length === 1) {
        this.showSnackBar('snackbar1');
        return;
      }
      this.shuffleArray(this.emittedObject.cards);
      if (this.backModeOn) {
        this.cardSide = 'Back';
        this.cardPrompt =
          this.emittedObject.cards[this.cardsListIndex].cardBack;
      } else {
        this.cardSide = 'Front';
        this.cardPrompt =
          this.emittedObject.cards[this.cardsListIndex].cardFront;
      }
      this.cardId = this.emittedObject.cards[this.cardsListIndex].cardId;
      this.deckIsShuffled = true;
    },
    async unShuffleDeck() {
      // this.emittedObject._id = localStorage.getItem("emittedObject._id");
      const localStorageId = localStorage.getItem('emittedObject._id');
      const responseFromDecks = await axios.get(
        url + '/deck/' + localStorageId
      );
      // this.emittedObject = responseFromDecks.data;
      const updatedDeck = this.updateAndEmitDeck(responseFromDecks.data);

      if (this.backModeOn) {
        this.cardSide = 'Back';
        this.cardPrompt = updatedDeck.cards[this.cardsListIndex].cardBack;
      } else {
        this.cardSide = 'Front';
        this.cardPrompt = updatedDeck.cards[this.cardsListIndex].cardFront;
      }
      this.cardId = updatedDeck.cards[this.cardsListIndex]._id;
      this.deckIsShuffled = false;
    },
    showSnackBar(snackBarNum: string) {
      // Get the snackbar DIV
      let snackBarElement = document.getElementById(snackBarNum);
      // Add the "show" class to DIV
      if (snackBarElement != null) {
        snackBarElement.classList.add('show');
      }
      // After 3 seconds, remove the show class from DIV
      setTimeout(function () {
        if (snackBarElement != null) {
          snackBarElement.classList.remove('show');
        }
      }, 3000);
    },
  },
  async created() {
    applyTheme(this.selectedTheme);
    try { if (optionalStorageEnabled()) this.recordingLanguage = localStorage.getItem('flashcardLanguage') ?? ''; } catch { /* Storage is optional. */ }
    this.populateVoiceList();
    try {
      if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = this.populateVoiceList;
      }
    } catch (err) {
      console.log('Error with speechSynthesis in created.\n');
    }

    if (this.emittedObject._id != undefined) {
      localStorage.setItem('emittedObject._id', this.emittedObject._id);
    }

    const objectId =
      this.emittedObject._id == undefined
        ? localStorage.getItem('emittedObject._id')
        : this.emittedObject._id;

    if (objectId == undefined) {
      this.goBackToDecks();
      return;
    }

    const responseFromDecks = await axios.get(url + '/deck/' + objectId);
    // this.emittedObject = responseFromDecks.data;
    const updatedDeck = this.updateAndEmitDeck(responseFromDecks.data);

    if (updatedDeck.cards != undefined && updatedDeck.cards != null) {
      if (updatedDeck.cards?.length != 0) {
        this.cardPrompt = updatedDeck.cards[0].cardFront;
        this.cardId = updatedDeck.cards[0]._id;
      }
    }
    this.deckIsShuffled = false;
  },
};
</script>

<style scoped>
.deckContent {
  border: 0;
  margin: 0;
  padding: 0;
  min-width: 0;
}
.savingOrder { pointer-events: none; }
.moveDialog {
  box-sizing: border-box;
  width: min(24rem, calc(100% - 2rem));
  padding: 1.5rem;
  border: 1px solid var(--primary-color);
  border-radius: 0.75rem;
  background: var(--tertiary-color);
  color: var(--primary-color);
  box-shadow: 0 8px 30px rgb(0 0 0 / 30%);
  text-align: left;
}
.moveDialog::backdrop { background: rgb(0 0 0 / 50%); }
.moveDialog h2 { margin: 0 0 1rem; }
.moveDialog label { display: block; margin-bottom: 0.5rem; }
.moveDialog input { box-sizing: border-box; width: 100%; padding: 0.5rem; font: inherit; }
.moveDialogActions { display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1.25rem; }
.moveDialog button { padding: 0.45rem 0.8rem; font: inherit; cursor: pointer; }
.moveError { color: var(--primary-color); font-weight: 700; }
.reorderNotification {
  position: fixed;
  z-index: 10;
  bottom: 1.5rem;
  left: 50%;
  transform: translateX(-50%);
  box-sizing: border-box;
  width: max-content;
  max-width: calc(100% - 2rem);
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.8rem 1rem;
  border: 1px solid var(--primary-color);
  border-radius: 0.65rem;
  background: var(--tertiary-color);
  color: var(--primary-color);
  box-shadow: 0 4px 16px rgb(0 0 0 / 25%);
  text-align: left;
}
.reorderNotification.success {
  border-color: var(--button-color);
  background: var(--tertiary-color);
  color: var(--primary-color);
}
.notificationIcon {
  flex: none;
  font-size: 1.2rem;
  font-weight: bold;
}
.notificationDismiss {
  flex: none;
  margin-left: auto;
  padding: 0 0.2rem;
  border: 0;
  background: transparent;
  color: inherit;
  font-size: 1.4rem;
  line-height: 1;
  cursor: pointer;
}
:root {
  --primary-color: #8c1a62;
  --secondary-color: #81175a;
  --tertiary-color: #eee1d6;
  --quaternary-color: #ddd1c7;
}

#cardButtonsDiv {
  width: 100%;
}

.voiceSettings {
  display: grid;
  gap: 0.75rem;
  margin-top: 1.25rem;
  text-align: left;
}

.voice-options summary { cursor: pointer; font-size: 0.85rem; font-weight: 600; }
.voice-options .voiceField { margin-top: 0.5rem; }
.languageDialog .voiceField select { border: 1px solid var(--primary-color); }

.voiceField {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
  text-align: left;
}

.voiceField label {
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.voiceField input,
.voiceField select {
  box-sizing: border-box;
  width: 100%;
  min-height: 2.6rem;
  margin: 0;
  padding: 0.5rem 0.65rem;
  border: 1px solid transparent;
  border-radius: 0.5rem;
  background: var(--tertiary-color);
  color: var(--primary-color);
  font: inherit;
  font-size: 0.95rem;
}

.audioActions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.5rem;
  margin-top: 1.15rem;
}

.speechActions { display: flex; gap: 0.5rem; }

.audioActions .cardButton {
  height: auto;
  min-height: 2.5rem;
  margin: 0;
  padding: 0.45rem 0.75rem;
  font-size: 0.9rem;
}

#singleDeck_css .iconAction {
  width: 44px;
  height: 44px;
  min-height: 44px;
  padding: 0.6rem;
}

.recordingChoice {
  margin-top: 0.9rem;
}

.recordingCredit {
  margin: 0.75rem 0 0;
  font-size: 0.8rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}

.recordingCredit a {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 0.15em;
}

#singleDeck_css {
  background-color: var(--tertiary-color);
  color: var(--primary-color);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  min-height: 100vh;
  overflow-y: auto;
}

#welcomeUser {
  display: flex;
  justify-content: space-between;
}

#websiteIcon { padding: 0.5em; }

#welcomeWords {
  display: flex;
  flex-direction: column;
  justify-content: center;
}

#deckNameWelcome {
  overflow-wrap: anywhere;
}

#hamburgerImage {
  display: block;
  width: 28px;
  height: 28px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.5;
  stroke-linecap: round;
}

.account-menu { position: relative; align-self: center; margin: 1em; z-index: 5; }
#singleDeck_css #hamburgerMenu { margin: 0; padding: 0.5em; }

#hamburgerDropdown {
  position: absolute;
  top: calc(100% + 0.25rem);
  right: 0;
  box-shadow: 0 4px 8px 0 rgb(0 0 0 / 20%), 0 6px 20px 0 rgb(0 0 0 / 19%);
}

.menu-actions { display: flex; flex-direction: column; gap: 0.5rem; }
.menu-user-name { margin: 0 0 0.25rem; font-weight: 700; overflow-wrap: anywhere; }
.menu-actions button { display: flex; align-items: center; gap: 0.35rem; width: 100%; margin: 0; padding: 0.65rem 0.8rem; text-align: left; }
.menu-actions :deep(.action-icon) { margin: 0; }

#selectBlock {
  border-radius: 8px;
}

.cardButton {
  width: fit-content;
  min-height: 44px;
  height: auto;
  font-size: large;
  margin-top: 0.75em;
}

.cardInputBox {
  width: 17em;
  max-width: 80%;
  margin: 0.5em auto;
  font-size: large;
}

#cardNumberBox {
  width: 4em;
}

.cardPromptClass1 {
  font-size: x-large;
  color: var(--tertiary-color);
  display: inline;
}

.cardPromptClass2 {
  font-size: x-large;
  margin: 1.5rem 0 0;
  overflow-wrap: anywhere;
}

.hintField { width: min(100%, 22rem); margin-top: 1rem; text-align: left; }
.hintField label { display: block; margin-bottom: 0.3rem; font-size: 0.85rem; font-weight: 600; }
.hintField input { box-sizing: border-box; width: 100%; min-height: 44px; padding: 0.5rem; font: inherit; }
.cardHint { max-width: 100%; margin: 0.5rem 0 0; overflow-wrap: anywhere; white-space: pre-wrap; }

.card {
  position: relative;
  box-sizing: border-box;
  border: 0.1em;
  border-radius: 0.5em;
  padding: 1.25rem;
  width: min(92%, 29rem);
  max-width: 29rem;
  height: auto;
  margin: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  background-color: var(--primary-color);
  color: var(--tertiary-color);
  box-shadow: 0 4px 8px 0 rgb(0 0 0 / 20%), 0 6px 20px 0 rgb(0 0 0 / 19%);
}

.card-menu { position: absolute; top: 0.5rem; right: 0.5rem; z-index: 3; }
#singleDeck_css .card-menu-trigger { display: grid; place-items: center; width: 44px; height: 44px; margin: 0; padding: 0.6rem; }
.card-menu-trigger svg { width: 22px; height: 22px; fill: currentColor; }
.card-action-menu { position: absolute; top: 100%; right: 0; display: flex; flex-direction: column; width: 10rem; padding: 0.35rem; border: 1px solid var(--primary-color); border-radius: 8px; background: var(--tertiary-color); box-shadow: 0 4px 12px rgb(0 0 0 / 25%); }
#singleDeck_css .card-action-menu button { margin: 0; padding: 0.55rem 0.7rem; text-align: left; }
#singleDeck_css .card-action-menu button + button { margin-top: 0.3rem; }

.flipped {
  background-color: var(--secondary-color);
}

.textBox input {
  font-size: 25px;
  border: 0.1em solid rgb(131, 131, 131);
  border-radius: 0.5em;
  margin: auto;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.cardNavigationButtons {
  width: fit-content;
  height: 2em;
}

#singleDeck_css .arrowNavigation {
  display: grid;
  place-items: center;
  flex: 0 0 3em;
  width: 3em;
  height: 3em;
  margin: 0;
  padding: 0.55em;
  border: 2px solid var(--tertiary-color);
  border-radius: 50%;
  background: var(--tertiary-color);
  color: var(--primary-color);
}
#singleDeck_css .arrowNavigation:hover {
  background: var(--tertiary-color);
  border-color: var(--tertiary-color);
  box-shadow: 0 0 0 3px var(--button-color);
}
#singleDeck_css .arrowNavigation:focus-visible { outline-color: var(--tertiary-color); }

#arrowsDiv {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 1.25rem;
}

#arrowsDiv .cardButton {
  margin-top: 0;
}

@media (max-width: 400px) {
  .voiceSettings {
    grid-template-columns: 1fr;
  }

}

select {
  width: 83%;
  display: block;
  margin: 0 auto;
  font-family: sans-serif;
  font-size: 16px;
  padding: 5px;
}
</style>
