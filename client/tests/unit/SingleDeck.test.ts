import axios from "axios";
import { createApp, nextTick } from "vue";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { userEvent } from 'vitest/browser';
import '../../src/App.vue';
import SingleDeck from "../../src/components/SingleDeck.vue";

vi.mock("axios", () => ({ default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), isAxiosError: (error: any) => !!error?.isAxiosError } }));

describe("Testing SingleDeck Component Methods", () => {
  let app: ReturnType<typeof createApp>;
  let obj: InstanceType<typeof SingleDeck>;
  let host: HTMLDivElement;

  beforeEach(async () => {
    const deck = {
      _id: "10938497987519739874",
      cards: [
        { _id: "a", cardFront: "spam", cardBack: "hool", hint: "A clue" },
        { _id: "b", cardFront: "neo", cardBack: "goo", hint: "Another clue" },
        { _id: "c", cardFront: "foo", cardBack: "bar" },
      ],
      deckName: "Javi",
    };
    vi.mocked(axios.get).mockResolvedValue({ data: deck });
    app = createApp(SingleDeck, { emittedObject: deck });
    host = document.createElement('div');
    document.body.appendChild(host);
    obj = app.mount(host) as InstanceType<typeof SingleDeck>;
    await nextTick();
  });

  afterEach(() => {
    app.unmount();
    host.remove();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
  });

  test('opens the account menu when its icon is clicked', async () => {
    const trigger = host.querySelector('#hamburgerMenu') as HTMLButtonElement;
    await userEvent.click(trigger);
    await nextTick();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(host.querySelector('#hamburgerDropdown')?.textContent).toContain('Log out');
  });

  test('searches from the dialog and keeps it open for invalid or unmatched searches', async () => {
    (host.querySelector('[aria-label="Search deck"]') as HTMLButtonElement).click();
    await nextTick();
    const dialog = host.querySelector('[aria-labelledby="searchDialogTitle"]') as HTMLDialogElement;
    const input = host.querySelector('#deckSearch') as HTMLInputElement;
    expect(dialog.open).toBe(true);
    expect(document.activeElement).toBe(input);
    await obj.deckSearch();
    expect(obj.searchError).toContain('Enter a search term');
    obj.deckSearchInput = 'zzzzzzzzzzzzzz';
    await obj.deckSearch();
    expect(obj.searchError).toContain('No matching card');
    expect(dialog.open).toBe(true);
    obj.deckSearchInput = ' goo ';
    await obj.deckSearch();
    expect(obj.cardsListIndex).toBe(1);
    expect(obj.cardSide).toBe('Back');
    expect(obj.cardId).toBe('b');
    expect(dialog.open).toBe(false);
  });

  test('reveals a hint and hides it when changing cards', async () => {
    expect(host.textContent).not.toContain('A clue');
    (host.querySelector('[aria-label="Show hint"]') as HTMLButtonElement).click();
    await nextTick();
    expect(host.textContent).toContain('A clue');
    obj.updateCardIndex(1);
    await nextTick();
    expect(host.textContent).not.toContain('A clue');
    expect(host.textContent).not.toContain('Another clue');
  });

  test('sends optional hints when adding and editing cards', async () => {
    obj.cardFrontInput = 'new';
    obj.cardBackInput = 'answer';
    obj.cardHintInput = ' helpful ';
    vi.mocked(axios.post).mockResolvedValueOnce({ status: 201, data: { cards: obj.emittedObject.cards } });
    await obj.submitCard();
    expect(axios.post).toHaveBeenCalledWith(expect.stringContaining('/cards/'), { cardFront: 'new', cardBack: 'answer', hint: 'helpful' });
    obj.cardsListIndex = 0;
    obj.emittedObject.cards[0].hint = 'old clue';
    obj.editCardPressed();
    expect(obj.cardHintInput).toBe('old clue');
    obj.cardFrontInput = 'updated';
    obj.cardHintInput = '';
    vi.mocked(axios.put).mockResolvedValueOnce({ status: 201, data: { cards: obj.emittedObject.cards } });
    await obj.submitEditedCardFront();
    expect(axios.put).toHaveBeenLastCalledWith(expect.stringContaining('/cards/front/'), expect.objectContaining({ cardFront: 'updated', hint: '' }));
  });

  test("moves the current card and keeps it selected", async () => {
    const cards = obj.emittedObject.cards;
    vi.mocked(axios.put).mockResolvedValue({ data: { cards: [cards[1], cards[2], cards[0]] } });
    obj.movePosition = 3;
    await obj.moveCard();
    expect(axios.put).toHaveBeenCalledWith(expect.stringContaining('/cards/order'), {
      cardId: 'a', position: 3, expectedOrder: ['a', 'b', 'c'],
    });
    expect(obj.cardsListIndex).toBe(2);
    expect(obj.cardId).toBe('a');
    expect(obj.numberSearchInput).toBe(3);
  });

  test("rejects invalid positions and moves while shuffled", async () => {
    obj.movePosition = 4;
    await obj.moveCard();
    expect(obj.reorderMessage).toContain('between 1 and 3');
    obj.movePosition = 2;
    obj.deckIsShuffled = true;
    await obj.moveCard();
    expect(axios.put).not.toHaveBeenCalled();
  });

  test("reports a stale deck without changing the current position", async () => {
    vi.mocked(axios.put).mockRejectedValue({ isAxiosError: true, response: { status: 409 } });
    obj.movePosition = 2;
    await obj.moveCard();
    expect(obj.cardsListIndex).toBe(0);
    expect(obj.reorderMessage).toContain('deck has changed');
  });

  test("correctly updates the index by 1 when updateCardIndex(1) is called", () => {
    obj.updateCardIndex(1);
    expect(obj.cardsListIndex).toBe(1);
    expect(obj.cardSide).toBe("Front");
    expect(obj.cardPrompt).toBe("neo");
  });

  test("correctly updates the index by -1 when updateCardIndex(-1) is called", () => {
    obj.updateCardIndex(-1);
    expect(obj.cardsListIndex).toBe(2);
    expect(obj.cardSide).toBe("Front");
    expect(obj.cardPrompt).toBe("foo");
  });

  test("correctly updates the index by -2 when updateCardIndex(-1) is called twice", () => {
    obj.updateCardIndex(-1);
    obj.updateCardIndex(-1);
    expect(obj.cardsListIndex).toBe(1);
    expect(obj.cardSide).toBe("Front");
    expect(obj.cardPrompt).toBe("neo");
  });

  test("correctly updates the index by 4 when updateCardIndex(1) is called four times", () => {
    for (let i = 0; i < 4; i++) {
      obj.updateCardIndex(1);
    }
    expect(obj.cardsListIndex).toBe(1);
    expect(obj.cardSide).toBe("Front");
    expect(obj.cardPrompt).toBe("neo");
  });

  test("correctly flips the card from front to back", () => {
    obj.updateCardIndex(-1);
    obj.flipCard();
    expect(obj.cardSide).toBe("Back");
    expect(obj.cardPrompt).toBe("bar");
  });

  test("correctly flips the card from back to front", () => {
    obj.updateCardIndex(-1);
    obj.flipCard();
    obj.flipCard();
    expect(obj.cardSide).toBe("Front");
    expect(obj.cardPrompt).toBe("foo");
  });

  test("looks up a recording only on request and reuses it when revisiting a card", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ query: { pages: {
      1: { title: "File:LL-Q150 (fra)-Example-testword.wav", imageinfo: [{
        url: "https://upload.wikimedia.org/test.wav", descriptionurl: "https://commons.wikimedia.org/wiki/File:test",
        extmetadata: { Artist: { value: "Example" }, LicenseShortName: { value: "CC BY 4.0" } },
      }] },
    } } }) });
    vi.stubGlobal("fetch", fetchMock);
    obj.recordingLanguage = "fr";
    obj.cardPrompt = "testword";
    await nextTick();
    expect(fetchMock).not.toHaveBeenCalled();
    await obj.findRecording();
    expect(obj.recording?.author).toBe("Example");
    obj.cardPrompt = "another word";
    await nextTick();
    obj.cardPrompt = "testword";
    await nextTick();
    await obj.findRecording();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("does not apply results after the card changes during a lookup", async () => {
    let resolveFetch!: (value: unknown) => void;
    vi.stubGlobal("fetch", vi.fn(() => new Promise((resolve) => { resolveFetch = resolve; })));
    obj.recordingLanguage = "fr";
    obj.cardPrompt = "pendingword";
    await nextTick();
    const lookup = obj.findRecording();
    obj.cardPrompt = "another word";
    await nextTick();
    resolveFetch({ ok: true, json: async () => ({ query: { pages: {
      1: { title: "File:LL-Q150 (fra)-Example-pendingword.wav", imageinfo: [{ url: "https://upload.wikimedia.org/test.wav", descriptionurl: "https://commons.wikimedia.org/wiki/File:test" }] },
    } } }) });
    await lookup;
    expect(obj.recording).toBeNull();
  });

  test("selects a language and keeps voice settings optional", async () => {
    (host.querySelector('[aria-label="Language settings"]') as HTMLButtonElement).click();
    await nextTick();
    const dialog = host.querySelector('[aria-labelledby="languageDialogTitle"]') as HTMLDialogElement;
    const select = host.querySelector('#languageSelect') as HTMLSelectElement;
    const settings = host.querySelector('.voice-options') as HTMLDetailsElement;
    expect(dialog.open).toBe(true);
    expect(document.activeElement).toBe(select);
    expect(settings.open).toBe(false);
    select.value = 'ja';
    select.dispatchEvent(new Event('change', { bubbles: true }));
    await nextTick();
    expect(obj.recordingLanguage).toBe('ja');
    expect(obj.selectedLanguage).toBe('');
    expect((host.querySelector('#selectBlock') as HTMLSelectElement).disabled).toBe(false);
    obj.closeLanguageDialog();
    expect(dialog.open).toBe(false);
  });
});
