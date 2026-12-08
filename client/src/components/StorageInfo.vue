<script setup lang="ts">
import { ref } from 'vue';
import { optionalStorageEnabled, setOptionalStorageEnabled } from '../optionalStorage';

const dialog = ref<HTMLDialogElement | null>(null);
const saveOptional = ref(optionalStorageEnabled());
const storageError = ref('');
function open() { saveOptional.value = optionalStorageEnabled(); storageError.value = ''; dialog.value?.showModal(); }
function close() { dialog.value?.close(); }
function changeOptionalStorage(event: Event) {
  const enabled = (event.target as HTMLInputElement).checked;
  if (!setOptionalStorageEnabled(enabled)) {
    storageError.value = 'Could not update or clear browser storage. Check your browser settings and try again.';
  } else {
    storageError.value = '';
  }
  saveOptional.value = optionalStorageEnabled();
}
</script>

<template>
  <span class="storage-info">
    <button type="button" class="storage-link" @click="open">Storage details</button>
    <dialog ref="dialog" class="storage-dialog" aria-labelledby="storage-title">
      <h2 id="storage-title">Cookies and browser storage</h2>
      <p>The app uses a sign-in cookie and stores some information in this browser:</p>
      <ul>
        <li><strong>Sign-in:</strong> An HTTP-only session cookie keeps you signed in for up to seven days. Logging out ends the session.</li>
        <li><strong>Navigation:</strong> User and deck identifiers help restore your place. They are removed on logout or after a request reports that your session has expired.</li>
        <li><strong>Preferences:</strong> Your color scheme, language and chosen computer voice can be remembered on this browser.</li>
        <li><strong>Recordings:</strong> When you request a human recording, the card text is sent to Wikimedia Commons to search for a recording. The app may cache the search text and recording details on this browser. Stored results are eligible for reuse for seven days; older entries may remain until replaced or cleared. The cache holds up to 100 entries.</li>
        <li><strong>Notice:</strong> If you dismiss the storage notice, the app remembers that choice on this browser.</li>
      </ul>
      <label class="storage-choice"><input type="checkbox" :checked="saveOptional" @change="changeOptionalStorage" /> <span>Remember preferences and cache recordings on this browser</span></label>
      <p>Turn this off to remove saved preferences and recording-cache data and stop saving them. Your account, decks and cards are not deleted. Your current settings and recordings may still be used while the app is open.</p>
      <p v-if="storageError" role="alert">{{ storageError }}</p>
      <p>Browser storage remains until it is replaced or you clear this site's data in your browser. Clearing site data also removes your saved preferences and signs you out.</p>
      <div class="storage-actions"><button type="button" @click="close">Close</button></div>
    </dialog>
  </span>
</template>

<style scoped>
.storage-info { display: inline; }
.storage-link { min-height: 44px; margin: 0; padding: 0.4rem 0.2rem; border: 0; background: transparent; color: inherit; font: inherit; text-decoration: underline; text-underline-offset: 0.15em; cursor: pointer; }
.storage-link:focus-visible { outline: 3px solid currentColor; outline-offset: 2px; }
.storage-dialog { box-sizing: border-box; width: min(36rem, calc(100% - 2rem)); max-height: min(80vh, 42rem); padding: 1.5rem; overflow-y: auto; border: 1px solid var(--primary-color); border-radius: 0.75rem; background: var(--tertiary-color); color: var(--primary-color); text-align: left; font: 1rem/1.5 system-ui, sans-serif; }
.storage-dialog::backdrop { background: rgb(0 0 0 / 55%); }
.storage-dialog h2 { margin: 0 0 1rem; font-size: 1.4rem; }
.storage-dialog li { margin: 0.5rem 0; }
.storage-choice { display: flex; align-items: flex-start; gap: 0.6rem; padding: 0.5rem 0; font-weight: 700; cursor: pointer; }
.storage-choice input { flex: none; width: 1.25rem; height: 1.25rem; margin: 0.15rem 0; }
.storage-actions { display: flex; justify-content: flex-end; }
.storage-actions button { min-height: 44px; padding: 0.5rem 1rem; border: 0; border-radius: 8px; background: var(--button-color); color: #fff; font: inherit; cursor: pointer; }
</style>
