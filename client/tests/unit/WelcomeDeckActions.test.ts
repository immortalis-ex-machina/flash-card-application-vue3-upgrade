import axios from 'axios';
import { createApp, nextTick } from 'vue';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import '../../src/App.vue';
import Welcome from '../../src/components/Welcome.vue';

vi.mock('axios', () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() } }));

describe('deck library actions', () => {
  let app: ReturnType<typeof createApp>;
  let host: HTMLDivElement;
  let component: InstanceType<typeof Welcome>;

  beforeEach(async () => {
    vi.mocked(axios.get).mockResolvedValueOnce({ data: { _id: 'user', userName: 'Test' } })
      .mockResolvedValueOnce({ data: [{ _id: 'deck1', userId: 'user', deckName: 'Spanish', cards: [] }] });
    host = document.createElement('div');
    document.body.appendChild(host);
    app = createApp(Welcome, { emittedUser: { _id: 'user', userName: 'Test' } });
    component = app.mount(host) as InstanceType<typeof Welcome>;
    await vi.waitFor(() => expect(component.deckObjectList).toHaveLength(1));
    await nextTick();
  });

  afterEach(() => { app.unmount(); host.remove(); vi.clearAllMocks(); });

  test('opens and closes the account menu', async () => {
    const trigger = host.querySelector('#hamburgerMenu') as HTMLButtonElement;
    await userEvent.click(trigger);
    await nextTick();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(host.querySelector('#hamburgerDropdown')?.textContent).toContain('Log Out');
    (host.querySelector('#hamburgerDropdown select') as HTMLSelectElement).click();
    await nextTick();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  test('renames a deck after saving and retains its name on failure', async () => {
    (host.querySelector('[aria-label="Actions for Spanish"]') as HTMLButtonElement).click();
    await nextTick();
    (host.querySelector('[aria-label="Edit Spanish"]') as HTMLButtonElement).click();
    await nextTick();
    component.deckNameEdit = 'French';
    vi.mocked(axios.put).mockRejectedValueOnce(new Error('offline'));
    await component.saveDeckName();
    expect(component.deckObjectList[0].deckName).toBe('Spanish');
    expect(component.deckActionError).toContain('Could not save');
    vi.mocked(axios.put).mockResolvedValueOnce({});
    await component.saveDeckName();
    expect(axios.put).toHaveBeenLastCalledWith('/api/decks/deck1/deckName', { deckName: 'French' });
    expect(component.deckObjectList[0].deckName).toBe('French');
    expect((host.querySelector('[aria-labelledby="deckDialogTitle"]') as HTMLDialogElement).open).toBe(false);
  });

  test('requires confirmation and only removes the deck after a successful delete', async () => {
    (host.querySelector('[aria-label="Actions for Spanish"]') as HTMLButtonElement).click();
    await nextTick();
    (host.querySelector('[aria-label="Delete Spanish"]') as HTMLButtonElement).click();
    await nextTick();
    expect(axios.delete).not.toHaveBeenCalled();
    component.cancelDeckAction();
    expect(component.deckObjectList).toHaveLength(1);
    await component.startDeckDelete(component.deckObjectList[0]);
    await nextTick();
    vi.mocked(axios.delete).mockRejectedValueOnce(new Error('offline'));
    await component.deleteSelectedDeck();
    expect(component.deckObjectList).toHaveLength(1);
    expect(component.deckActionError).toContain('Could not delete');
    vi.mocked(axios.delete).mockResolvedValueOnce({});
    await component.deleteSelectedDeck();
    expect(axios.delete).toHaveBeenLastCalledWith('/api/decks/deck1/deckName');
    expect(component.deckObjectList).toHaveLength(0);
  });

  test('closes the deck menu with Escape and restores focus', async () => {
    const trigger = host.querySelector('[aria-label="Actions for Spanish"]') as HTMLButtonElement;
    trigger.click();
    await nextTick();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    const edit = host.querySelector('[aria-label="Edit Spanish"]') as HTMLButtonElement;
    edit.focus();
    edit.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await nextTick();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);
  });

  test('creates a deck with its selected color and reports errors', async () => {
    (host.querySelector('[aria-label="Add deck"]') as HTMLButtonElement).click();
    await nextTick();
    const dialog = host.querySelector('[aria-labelledby="createDeckTitle"]') as HTMLDialogElement;
    expect(dialog.open).toBe(true);
    const swatch = dialog.querySelector('.cover-option span') as HTMLElement;
    expect(swatch.getBoundingClientRect().width).toBe(32);
    expect(swatch.getBoundingClientRect().height).toBe(32);
    await component.submit();
    expect(component.createDeckError).toContain('Enter a deck name');
    expect(axios.post).not.toHaveBeenCalled();
    component.deckInput = '  French  ';
    component.newDeckColor = '#668e59';
    vi.mocked(axios.post).mockRejectedValueOnce(new Error('offline'));
    await component.submit();
    expect(dialog.open).toBe(true);
    expect(component.createDeckError).toContain('Could not create');
    vi.mocked(axios.post).mockResolvedValueOnce({ data: { _id: 'deck2', deckName: 'French', coverColor: '#668e59', cards: [] } });
    await component.submit();
    expect(axios.post).toHaveBeenLastCalledWith('/api/decks/', { deckName: 'French', coverColor: '#668e59' });
    expect(component.deckObjectList[1].coverColor).toBe('#668e59');
    expect(dialog.open).toBe(false);
  });
});
