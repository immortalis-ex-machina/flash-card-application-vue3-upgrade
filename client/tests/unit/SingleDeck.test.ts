import axios from "axios";
import { createApp, nextTick } from "vue";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import SingleDeck from "../../src/components/SingleDeck.vue";

vi.mock("axios", () => ({ default: { get: vi.fn(), put: vi.fn(), isAxiosError: (error: any) => !!error?.isAxiosError } }));

describe("Testing SingleDeck Component Methods", () => {
  let app: ReturnType<typeof createApp>;
  let obj: InstanceType<typeof SingleDeck>;

  beforeEach(async () => {
    const deck = {
      _id: "10938497987519739874",
      cards: [
        { _id: "a", cardFront: "spam", cardBack: "hool" },
        { _id: "b", cardFront: "neo", cardBack: "goo" },
        { _id: "c", cardFront: "foo", cardBack: "bar" },
      ],
      deckName: "Javi",
    };
    vi.mocked(axios.get).mockResolvedValue({ data: deck });
    app = createApp(SingleDeck, { emittedObject: deck });
    obj = app.mount(document.createElement("div")) as InstanceType<typeof SingleDeck>;
    await nextTick();
  });

  afterEach(() => {
    app.unmount();
    vi.clearAllMocks();
    vi.unstubAllGlobals();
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

  test("selects a language from the searchable field and clears it for unmatched text", async () => {
    obj.languageSearch = "Japanese";
    obj.selectLanguageFromSearch();
    await nextTick();
    expect(obj.recordingLanguage).toBe("ja");
    obj.languageSearch = "Japanese extra";
    obj.selectLanguageFromSearch();
    await nextTick();
    expect(obj.recordingLanguage).toBe("");
  });
});
