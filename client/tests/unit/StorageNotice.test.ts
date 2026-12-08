import { createApp, nextTick } from 'vue';
import { afterEach, describe, expect, test } from 'vitest';
import LoginPage from '../../src/components/LoginPage.vue';
import { optionalStorageEnabled, setOptionalStorageEnabled } from '../../src/optionalStorage';
import { applyTheme } from '../../src/themes';

describe('browser storage notice', () => {
  afterEach(() => { localStorage.removeItem('storageNoticeDismissedV1'); setOptionalStorageEnabled(true); });

  test('explains storage and remembers dismissal while keeping details available', async () => {
    localStorage.removeItem('storageNoticeDismissedV1');
    const host = document.createElement('div');
    document.body.appendChild(host);
    let app = createApp(LoginPage);
    app.mount(host);
    expect(host.querySelector('#notificationPopup')?.textContent).toContain('sign-in cookie');
    (host.querySelector('#notificationButton') as HTMLButtonElement).click();
    await nextTick();
    expect(localStorage.getItem('storageNoticeDismissedV1')).toBe('true');
    expect(host.querySelector('#notificationPopup')).toBeNull();
    app.unmount();
    app = createApp(LoginPage);
    app.mount(host);
    expect(host.querySelector('#notificationPopup')).toBeNull();
    const details = [...host.querySelectorAll('button')].find(button => button.textContent?.includes('Storage details'))!;
    details.click();
    await nextTick();
    const dialog = host.querySelector('[aria-labelledby="storage-title"]') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Wikimedia Commons');
    (dialog.querySelector('button') as HTMLButtonElement).click();
    expect(dialog.open).toBe(false);
    app.unmount();
    host.remove();
  });

  test('opting out removes optional data and prevents preference writes without deleting navigation data', async () => {
    setOptionalStorageEnabled(true);
    localStorage.setItem('colorScheme', 'Forest');
    localStorage.setItem('flashcardLanguage', 'es');
    localStorage.setItem('flashcardVoice:es', 'Example');
    localStorage.setItem('flashcardRecordingCacheV1', '{}');
    localStorage.setItem('emittedObject._id', 'deck-id');
    const host = document.createElement('div');
    document.body.appendChild(host);
    const app = createApp(LoginPage);
    app.mount(host);
    [...host.querySelectorAll('button')].find(button => button.textContent?.includes('Storage details'))!.click();
    const checkbox = host.querySelector('.storage-choice input') as HTMLInputElement;
    expect(checkbox.checked).toBe(true);
    checkbox.click();
    await nextTick();
    expect(optionalStorageEnabled()).toBe(false);
    expect(localStorage.getItem('flashcardOptionalStorageDisabled')).toBe('true');
    for (const key of ['colorScheme', 'flashcardLanguage', 'flashcardVoice:es', 'flashcardRecordingCacheV1']) expect(localStorage.getItem(key)).toBeNull();
    expect(localStorage.getItem('emittedObject._id')).toBe('deck-id');
    applyTheme('Ocean');
    expect(localStorage.getItem('colorScheme')).toBeNull();
    checkbox.click();
    await nextTick();
    expect(optionalStorageEnabled()).toBe(true);
    app.unmount();
    host.remove();
    localStorage.removeItem('emittedObject._id');
  });
});
