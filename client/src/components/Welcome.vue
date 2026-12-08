<template>
  <div id="welcome_css">
    <div id="welcomeUser">
      <div id="websiteIcon">
        <AppLogo />
      </div>
      <div class="header-actions">
      <IconButton id="addDeckButton" label="Add deck" icon="add" @click="openCreateDeck" />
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
      <p v-if="emittedUser.userName" class="menu-user-name">{{ emittedUser.userName }}</p>
      <button v-on:click="returnToLoginPage()">Log Out</button>
      <button v-on:click="deleteAccountPressed()">Delete Account</button>
      <ThemeSelector v-model="selectedTheme" />
      <StorageInfo />
    </div>
      </div>
      </div>
    </div>
    <p v-if="deleteAccountButtonPressed">
      Are you sure that you want to delete your account?
    </p>
    <button
      v-if="deleteAccountButtonPressed"
      v-on:click="deleteAccountPressedTwice"
    >
      Yes, delete my account.
    </button>
    <br v-if="deleteAccountButtonPressed" /><br
      v-if="deleteAccountButtonPressed"
    />
    <button v-if="deleteAccountButtonPressed" v-on:click="doNotDeleteAccount">
      No, don't delete my account.
    </button>
    <p v-if="deleteAccountButtonPressedTwice">
      Are you REALLY sure that you want to delete your account?
    </p>
    <div v-if="deleteAccountButtonPressedTwice">
      <label for="deletePassword">Enter your password to confirm:</label>
      <input id="deletePassword" type="password" autocomplete="current-password" v-model="deletePassword" @keyup.enter="deleteAccount" />
      <p v-if="deleteAccountError" role="alert">{{ deleteAccountError }}</p>
    </div>
    <button v-if="deleteAccountButtonPressedTwice" :disabled="deletingAccount" v-on:click="deleteAccount">
      Yes, DELETE my account.
    </button>
    <br v-if="deleteAccountButtonPressedTwice" /><br
      v-if="deleteAccountButtonPressedTwice"
    />
    <button
      v-if="deleteAccountButtonPressedTwice"
      v-on:click="doNotDeleteAccount"
    >
      No, don't delete my account.
    </button>
    <br v-if="deleteAccountButtonPressed || deleteAccountButtonPressedTwice" />

    <h1 class="visually-hidden">Decks</h1>
    <p v-if="decksLoaded && !deckObjectList.length" class="empty-library">No decks yet. Use the plus button to add one.</p>
    <div class="flexContainer">
      <div
        id="notebookWhole"
        :class="{ 'deck-menu-open': openDeckMenuId === deck._id }"
        :key="deck._id"
        v-for="(deck, index) in deckObjectList"
      >
        <img src="../assets/notebookRingLeft.png" alt="" />
        <div
          data-testid="notebook-button"
          :style="{ backgroundColor: `color-mix(in srgb, ${deck.coverColor || coverColors[index % coverColors.length]} 80%, var(--primary-color))` }"
          id="notebookColorSection"
          v-on:click="goToDeck(deck)"
        >
          <img src="../assets/notebookRingRight.png" alt="" />
          <div id="notebookTape">
            <div id="notebookName">{{ deck.deckName }}</div>
          </div>
        </div>
        <div class="deck-actions" v-click-outside="() => closeDeckMenu(deck._id)" @keydown.esc.stop.prevent="dismissDeckMenu($event, deck._id)">
          <button type="button" class="deck-menu-trigger" :id="`deck-menu-${deck._id}`" :aria-label="`Actions for ${deck.deckName}`" :aria-expanded="openDeckMenuId === deck._id" :aria-controls="`deck-actions-${deck._id}`" @click="toggleDeckMenu(deck._id)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="12" cy="19" r="1.7"/></svg>
          </button>
          <div v-if="openDeckMenuId === deck._id" :id="`deck-actions-${deck._id}`" class="deck-action-menu">
            <button type="button" :aria-label="`Edit ${deck.deckName}`" @click="startDeckEdit(deck)"><ActionIcon name="edit" />Edit</button>
            <button type="button" :aria-label="`Delete ${deck.deckName}`" @click="startDeckDelete(deck)"><ActionIcon name="delete" />Delete</button>
          </div>
        </div>
      </div>
    </div>
    <dialog ref="createDeckDialog" class="deck-dialog" aria-labelledby="createDeckTitle" @cancel.prevent="cancelCreateDeck">
      <h2 id="createDeckTitle">Add deck</h2>
      <form @submit.prevent="submit">
        <label for="newDeckName">Deck name</label>
        <input id="newDeckName" ref="newDeckName" v-model="deckInput" maxlength="200" :disabled="creatingDeck" />
        <fieldset class="cover-picker" :disabled="creatingDeck">
          <legend>Cover color</legend>
          <div class="cover-options">
            <label v-for="(color, index) in coverColors" :key="color" class="cover-option" :style="{ '--cover-color': color }">
              <input v-model="newDeckColor" type="radio" name="coverColor" :value="color" :aria-label="coverColorNames[index]" />
              <span aria-hidden="true"></span>
            </label>
          </div>
        </fieldset>
        <p v-if="createDeckError" role="alert">{{ createDeckError }}</p>
        <div class="dialog-actions"><button type="button" :disabled="creatingDeck" @click="cancelCreateDeck">Cancel</button><button type="submit" :disabled="creatingDeck">{{ creatingDeck ? 'Creating…' : 'Create deck' }}</button></div>
      </form>
    </dialog>
    <dialog ref="deckDialog" class="deck-dialog" aria-labelledby="deckDialogTitle" @cancel.prevent="cancelDeckAction">
      <template v-if="selectedDeck && deckAction === 'edit'">
        <h2 id="deckDialogTitle">Edit deck</h2>
        <form @submit.prevent="saveDeckName">
          <label for="deckNameEdit">Deck name</label>
          <input id="deckNameEdit" v-model="deckNameEdit" maxlength="200" :disabled="savingDeck" />
          <p v-if="deckActionError" role="alert">{{ deckActionError }}</p>
          <div class="dialog-actions"><button type="button" :disabled="savingDeck" @click="cancelDeckAction">Cancel</button><button type="submit" :disabled="savingDeck">Save name</button></div>
        </form>
      </template>
      <template v-else-if="selectedDeck && deckAction === 'delete'">
        <h2 id="deckDialogTitle">Delete deck?</h2>
        <p>Delete “{{ selectedDeck.deckName }}” and all its cards?</p>
        <p v-if="deckActionError" role="alert">{{ deckActionError }}</p>
        <div class="dialog-actions"><button type="button" :disabled="savingDeck" @click="cancelDeckAction">Cancel</button><button type="button" :disabled="savingDeck" @click="deleteSelectedDeck">Delete deck</button></div>
      </template>
    </dialog>
    <br />
  </div>
</template>

<!-- <script setup lang="ts"></script> -->

<script lang="ts">
import axios from 'axios';
import ActionIcon from './ActionIcon.vue';
import IconButton from './IconButton.vue';
import StorageInfo from './StorageInfo.vue';
import ThemeSelector from './ThemeSelector.vue';
import AppLogo from './AppLogo.vue';
import { applyTheme, savedTheme } from '../themes';
const url = '/api/decks/';
const urlForUsers = '/api/users/';

interface Card {
  cardFront: string;
  cardBack: string;
}

interface Deck {
  _id: string;
  userId: string;
  deckName: string;
  coverColor?: string;
  cards: Card[];
}

interface Data {
  coverColors: string[];
  coverColorNames: string[];
  deckInput: string;
  newDeckColor: string;
  creatingDeck: boolean;
  createDeckError: string;
  deckObjectList: Deck[];
  decksLoaded: boolean;
  hamburgerClicked: boolean;
  selectedTheme: string;
  deleteAccountButtonPressed: boolean;
  deleteAccountButtonPressedTwice: boolean;
  deletePassword: string;
  deleteAccountError: string;
  deletingAccount: boolean;
  selectedDeck: Deck | null;
  deckAction: 'edit' | 'delete' | null;
  deckNameEdit: string;
  deckActionError: string;
  savingDeck: boolean;
  openDeckMenuId: string | null;
}

export default {
  name: 'Welcome',
  components: { ThemeSelector, AppLogo, ActionIcon, IconButton, StorageInfo },
  props: {
    emittedUser: {
      type: Object,
      required: true,
      validator: (value: any) => {
        return (
          typeof value._id === 'string' && typeof value.userName === 'string'
        );
      },
    },
  },
  directives: {
    'click-outside': {
      mounted(el, binding) {
        const onClick = (event: { target: any }) => {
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
      coverColors: ['#c05b68', '#527cb2', '#668e59', '#b37f3d', '#9270ab', '#3c9393', '#d0784f', '#b45b92', '#859a48', '#6975ac', '#b87e59', '#558b77'],
      coverColorNames: ['Rose', 'Blue', 'Green', 'Ochre', 'Purple', 'Teal', 'Orange', 'Pink', 'Olive', 'Indigo', 'Tan', 'Sea green'],
      deckInput: '',
      newDeckColor: '#c05b68',
      creatingDeck: false,
      createDeckError: '',
      deckObjectList: [],
      decksLoaded: false,
      hamburgerClicked: false,
      selectedTheme: savedTheme(),
      deleteAccountButtonPressed: false,
      deleteAccountButtonPressedTwice: false,
      deletePassword: '',
      deleteAccountError: '',
      deletingAccount: false,
      selectedDeck: null,
      deckAction: null,
      deckNameEdit: '',
      deckActionError: '',
      savingDeck: false,
      openDeckMenuId: null,
    };
  },
  methods: {
    toggleDeckMenu(id: string) { this.openDeckMenuId = this.openDeckMenuId === id ? null : id; },
    closeDeckMenu(id: string) { if (this.openDeckMenuId === id) this.openDeckMenuId = null; },
    dismissDeckMenu(event: KeyboardEvent, id: string) {
      if (this.openDeckMenuId !== id) return;
      this.openDeckMenuId = null;
      (event.currentTarget as HTMLElement).querySelector('button')?.focus();
    },
    async openDeckAction(deck: Deck, action: 'edit' | 'delete') {
      this.selectedDeck = deck;
      this.deckAction = action;
      this.deckNameEdit = deck.deckName;
      this.deckActionError = '';
      this.openDeckMenuId = null;
      await this.$nextTick();
      const dialog = this.$refs.deckDialog as HTMLDialogElement;
      dialog.showModal();
      if (action === 'edit') (document.getElementById('deckNameEdit') as HTMLInputElement | null)?.select();
    },
    startDeckEdit(deck: Deck) { void this.openDeckAction(deck, 'edit'); },
    startDeckDelete(deck: Deck) { void this.openDeckAction(deck, 'delete'); },
    cancelDeckAction() {
      if (this.savingDeck) return;
      const deckId = this.selectedDeck?._id;
      (this.$refs.deckDialog as HTMLDialogElement).close();
      this.selectedDeck = null;
      this.deckAction = null;
      this.deckActionError = '';
      if (deckId) this.$nextTick(() => document.getElementById(`deck-menu-${deckId}`)?.focus());
    },
    async saveDeckName() {
      const deck = this.selectedDeck;
      const name = this.deckNameEdit.trim();
      if (!deck || this.savingDeck) return;
      if (!name) { this.deckActionError = 'Enter a deck name.'; return; }
      this.savingDeck = true;
      this.deckActionError = '';
      try {
        await axios.put(url + deck._id + '/deckName', { deckName: name });
        deck.deckName = name;
        this.savingDeck = false;
        this.cancelDeckAction();
      } catch {
        this.deckActionError = 'Could not save the deck name. Please try again.';
      } finally { this.savingDeck = false; }
    },
    async deleteSelectedDeck() {
      const deck = this.selectedDeck;
      if (!deck || this.savingDeck) return;
      this.savingDeck = true;
      this.deckActionError = '';
      try {
        await axios.delete(url + deck._id + '/deckName');
        this.deckObjectList = this.deckObjectList.filter(item => item._id !== deck._id);
        this.savingDeck = false;
        this.cancelDeckAction();
      } catch {
        this.deckActionError = 'Could not delete the deck. Please try again.';
      } finally { this.savingDeck = false; }
    },
    openCreateDeck() {
      this.deckInput = '';
      this.newDeckColor = this.coverColors[this.deckObjectList.length % this.coverColors.length];
      this.createDeckError = '';
      (this.$refs.createDeckDialog as HTMLDialogElement).showModal();
      this.hamburgerClicked = false;
      this.$nextTick(() => (this.$refs.newDeckName as HTMLInputElement).focus());
    },
    cancelCreateDeck() {
      if (this.creatingDeck) return;
      (this.$refs.createDeckDialog as HTMLDialogElement).close();
      this.createDeckError = '';
      (document.getElementById('addDeckButton') as HTMLButtonElement | null)?.focus();
    },
    async submit() {
      if (this.creatingDeck) return;
      const name = this.deckInput.trim();
      if (!name) { this.createDeckError = 'Enter a deck name.'; return; }
      this.creatingDeck = true;
      this.createDeckError = '';
      try {
        const response = await axios.post(url, { deckName: name, coverColor: this.newDeckColor });
        this.deckObjectList.push(response.data);
        this.creatingDeck = false;
        this.cancelCreateDeck();
      } catch {
        this.createDeckError = 'Could not create the deck. Please try again.';
      } finally { this.creatingDeck = false; }
    },
    hamburgerWasClicked() {
      if (!this.hamburgerClicked) {
        this.hamburgerClicked = true;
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
    deleteAccountPressed() {
      this.deleteAccountButtonPressed = true;
      this.hamburgerClicked = false;
    },
    deleteAccountPressedTwice() {
      this.deleteAccountButtonPressed = false;
      this.deleteAccountButtonPressedTwice = true;
    },
    async deleteAccount() {
      if (this.deletingAccount) return;
      if (!this.deletePassword) {
        this.deleteAccountError = 'Enter your password.';
        return;
      }
      this.deletingAccount = true;
      this.deleteAccountError = '';
      try {
        await axios.delete(urlForUsers + this.emittedUser._id, { data: { password: this.deletePassword } });
        this.deletePassword = '';
        localStorage.removeItem('emittedUser._id');
        localStorage.removeItem('emittedObject._id');
        this.$router.push({ path: '/' });
      } catch (error) {
        const status = axios.isAxiosError(error) ? error.response?.status : undefined;
        this.deleteAccountError = status === 403 ? 'Incorrect password.' : status === 429
          ? 'Too many attempts. Please try again later.' : 'Could not delete the account. Please try again.';
        this.deletePassword = '';
      } finally {
        this.deletingAccount = false;
      }
    },
    async doNotDeleteAccount() {
      this.deleteAccountButtonPressed = false;
      this.deleteAccountButtonPressedTwice = false;
      this.deletePassword = '';
      this.deleteAccountError = '';
    },
    goToDeck(deckObj: Deck) {
      //emit deck
      this.$emit('emitDeck', deckObj);
      //advance route
      this.$router.push({ path: `/welcome/single-deck/${deckObj.deckName}` });
    },
    async returnToLoginPage() {
      await axios.post(urlForUsers + 'logout');
      localStorage.removeItem('emittedUser._id');
      localStorage.removeItem('emittedObject._id');
      this.$router.push({ path: `/` });
    },
  },
  async created() {
    applyTheme(this.selectedTheme);
    try {
      const currentUser = await axios.get(urlForUsers + 'me');
      this.$emit('emitUser', currentUser.data);
      localStorage.setItem('emittedUser._id', currentUser.data._id);
      const response = await axios.get(url + currentUser.data._id);
      this.deckObjectList = response.data;
      this.decksLoaded = true;
    } catch (error) {
      console.error('Could not load your decks:', error);
    }
  },
};
</script>

<!-- Add "scoped" attribute to limit CSS to this component only -->
<style scoped>
:root {
  --primary-color: #8c1a62;
  --secondary-color: #81175a;
  --tertiary-color: #eee1d6;
  --quaternary-color: #ddd1c7;
}
#welcome_css {
  background-color: var(--tertiary-color);
  color: var(--primary-color);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  min-height: 100vh;
  /* this extends the background color when you scroll */
  overflow-y: auto;
}

#welcomeUser {
  display: flex;
  justify-content: space-between;
}

#websiteIcon { padding: 0.5em; }

#hamburgerImage {
  display: block;
  width: 28px;
  height: 28px;
  fill: none;
  stroke: currentColor;
  stroke-width: 2.5;
  stroke-linecap: round;
}

.header-actions { display: flex; align-items: center; gap: 0.5rem; margin: 1em; }
#welcome_css #addDeckButton { margin: 0; }
.account-menu { position: relative; z-index: 5; }
#welcome_css #hamburgerMenu { margin: 0; padding: 0.5em; }

#hamburgerDropdown {
  position: absolute;
  top: calc(100% + 0.25rem);
  right: 0;
  box-shadow: 0 4px 8px 0 rgb(0 0 0 / 20%), 0 6px 20px 0 rgb(0 0 0 / 19%);
}

#notebookColorSection {
  display: inline-flex;
  color: black;
  background-color: var(--button-color);
  width: 10em;
  border-bottom: solid var(--quaternary-color);
  border-right: solid var(--quaternary-color);
  box-shadow: 0 4px 8px 0 rgb(0 0 0 / 20%), 0 6px 20px 0 rgb(0 0 0 / 19%);
}

#notebookTape {
  margin: auto;
  background: url('../assets/tape.png') no-repeat;
  background-size: cover;
}

#notebookName {
  margin: auto;
  padding: 0.4em;
  font-family: 'Permanent Marker', cursive;
  width: 150px;
  height: 50px;
  align-items: center;
  display: inline-flex;
  justify-content: center;
}

.visually-hidden { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
.menu-user-name { margin: 0 0 0.25rem; font-weight: 700; overflow-wrap: anywhere; }
.empty-library { margin: 1.5rem 1rem; }

.flexContainer {
  display: flex;
  justify-content: center;
  row-gap: 20px;
  column-gap: 20px;
  flex-flow: wrap;
}

#notebookWhole { position: relative; }
#notebookWhole.deck-menu-open { z-index: 3; }
.deck-actions { position: absolute; top: 0; right: 0; }
#welcome_css .deck-menu-trigger { display: grid; place-items: center; width: 44px; height: 44px; margin: 0; padding: 0.6rem; border-radius: 0 0 0 8px; }
.deck-menu-trigger svg { width: 22px; height: 22px; fill: currentColor; }
.deck-action-menu { position: absolute; top: 100%; right: 0; display: flex; flex-direction: column; width: 9rem; padding: 0.35rem; border: 1px solid var(--primary-color); border-radius: 8px; background: var(--tertiary-color); box-shadow: 0 4px 12px rgb(0 0 0 / 25%); }
#welcome_css .deck-action-menu button { margin: 0; padding: 0.55rem 0.7rem; text-align: left; }
#welcome_css .deck-action-menu button + button { margin-top: 0.3rem; }
.deck-dialog { box-sizing: border-box; width: min(28rem, calc(100% - 2rem)); border: 1px solid var(--primary-color); border-radius: 12px; background: var(--tertiary-color); color: var(--primary-color); padding: 1.5rem; }
.deck-dialog::backdrop { background: rgb(0 0 0 / 55%); }
.deck-dialog h2 { margin-top: 0; }
.deck-dialog label { display: block; margin-bottom: 0.4rem; }
.deck-dialog input { box-sizing: border-box; width: 100%; font: inherit; padding: 0.5rem; }
.cover-picker { border: 0; padding: 0; margin: 1rem 0 0; }
.cover-picker legend { margin-bottom: 0.4rem; }
.cover-options { display: flex; flex-wrap: wrap; gap: 0.35rem; }
.deck-dialog .cover-option { position: relative; display: grid; place-items: center; width: 44px; height: 44px; margin: 0; cursor: pointer; }
.cover-option input { position: absolute; width: 1px; height: 1px; opacity: 0; }
.cover-option span { box-sizing: border-box; width: 32px; height: 32px; border-radius: 50%; background: var(--cover-color); border: 2px solid var(--primary-color); }
.cover-option input:checked + span { outline: 3px solid var(--primary-color); outline-offset: 2px; }
.cover-option input:focus-visible + span { outline: 3px solid var(--primary-color); outline-offset: 4px; }
.dialog-actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 0.5rem; margin-top: 1rem; }
</style>
