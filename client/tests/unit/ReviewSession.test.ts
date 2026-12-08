import { createApp, nextTick } from 'vue';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import axios from 'axios';
import ReviewSession from '../../src/components/ReviewSession.vue';

vi.mock('axios', () => ({ default: { get: vi.fn(), put: vi.fn(), isAxiosError: (error: any) => !!error?.isAxiosError } }));
const cards = [
  { _id: 'a', cardFront: 'one', cardBack: 'uno' },
  { _id: 'b', cardFront: 'two', cardBack: 'dos' },
  { _id: 'c', cardFront: 'three', cardBack: 'tres' },
];
const flush = async () => { await new Promise(resolve => setTimeout(resolve, 0)); await nextTick(); };

describe('review sessions', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(axios.get).mockResolvedValue({ data: { cards } });
    vi.mocked(axios.put).mockImplementation(async (url, body) => ({
      data: { ...cards.find(card => url.includes(`/${card._id}/review`)), reviewRevision: body.expectedRevision + 1 },
    }));
  });
  test('reveals answers, summarizes ratings and retries only missed cards', async () => {
    const root = document.createElement('div');
    const app = createApp(ReviewSession, { deckId: 'deck', backFirst: false });
    app.mount(root);
    await flush();
    const click = async (label: string) => {
      const button = [...root.querySelectorAll('button')].find(item => item.textContent?.includes(label));
      expect(button, `button ${label}`).toBeDefined();
      button!.click();
      await flush();
    };
    try {
      expect(root.textContent).toContain('one');
      expect(root.textContent).not.toContain('uno');
      expect(root.textContent).not.toContain('Remembered easily');
      await click('Reveal answer');
      expect(root.textContent).toContain('uno');
      await click("Didn't remember");
      await click('Reveal answer');
      await click('Remembered with difficulty');
      await click('Reveal answer');
      await click('Remembered easily');
      expect(root.textContent).toContain('Reviewed 3 cards');
      expect(root.textContent).toContain("Didn't remember: 1 · Remembered with difficulty: 1 · Remembered easily: 1");
      await click('Retry missed cards');
      expect(root.textContent).toContain('Card 1 of 1');
      expect(root.textContent).toContain('one');
      expect(root.textContent).not.toContain('uno');
      await click('Reveal answer');
      await click('Remembered easily');
      expect(axios.put).toHaveBeenLastCalledWith('/api/decks/deck/cards/a/review', { rating: 'gotIt', expectedRevision: 1 });
      expect(root.textContent).toContain("Didn't remember: 0 · Remembered with difficulty: 0 · Remembered easily: 1");
      expect(root.textContent).not.toContain('Retry missed cards');
    } finally { app.unmount(); }
  });

  test('honors back-first mode and allows leaving the session', async () => {
    const root = document.createElement('div');
    let exited = false;
    const app = createApp(ReviewSession, { deckId: 'deck', backFirst: true, onExit: () => { exited = true; } });
    app.mount(root);
    await flush();
    try {
      expect(root.textContent).toContain('uno');
      expect(root.textContent).not.toContain('one');
      [...root.querySelectorAll('button')].find(item => item.textContent?.includes('Exit review'))!.click();
      expect(exited).toBe(true);
    } finally { app.unmount(); }
  });

  test('shows a hint only when requested and hides it on the next card', async () => {
    vi.mocked(axios.get).mockResolvedValueOnce({ data: { cards: [{ ...cards[0], hint: 'A clue' }, { ...cards[1], hint: 'Next clue' }] } });
    const root = document.createElement('div');
    const app = createApp(ReviewSession, { deckId: 'deck', backFirst: false });
    app.mount(root);
    await flush();
    expect(root.textContent).not.toContain('A clue');
    (root.querySelector('[aria-label="Show hint"]') as HTMLButtonElement).click();
    await nextTick();
    expect(root.textContent).toContain('A clue');
    [...root.querySelectorAll('button')].find(button => button.textContent === 'Reveal answer')!.click();
    await nextTick();
    [...root.querySelectorAll('button')].find(button => button.textContent === 'Remembered easily')!.click();
    await flush();
    expect(root.textContent).not.toContain('Next clue');
    app.unmount();
  });

  test('only includes new and due cards, and reports when none are due', async () => {
    const future = new Date(Date.now() + 86400000).toISOString();
    vi.mocked(axios.get).mockResolvedValue({ data: { cards: [{ ...cards[0], reviewDueAt: future }, cards[1]] } });
    const root = document.createElement('div');
    const app = createApp(ReviewSession, { deckId: 'deck', backFirst: false });
    app.mount(root);
    await flush();
    expect(root.textContent).toContain('Card 1 of 1');
    expect(root.textContent).toContain('two');
    app.unmount();
    vi.mocked(axios.get).mockResolvedValue({ data: { cards: [{ ...cards[0], reviewDueAt: future }] } });
    const second = createApp(ReviewSession, { deckId: 'deck', backFirst: false });
    second.mount(root);
    await flush();
    expect(root.textContent).toContain('No cards due yet');
    expect(root.textContent).toContain('Next card is due');
    second.unmount();
  });

  test('keeps the current card when saving fails', async () => {
    vi.mocked(axios.put).mockRejectedValue(new Error('offline'));
    const root = document.createElement('div');
    const app = createApp(ReviewSession, { deckId: 'deck', backFirst: false });
    app.mount(root);
    await flush();
    root.querySelector('button')!.click();
    await nextTick();
    [...root.querySelectorAll('button')].find(button => button.textContent === 'Remembered easily')!.click();
    await flush();
    expect(root.textContent).toContain("Couldn't save your rating");
    expect(root.textContent).toContain('Card 1 of 3');
    app.unmount();
  });
});
