import axios from "axios";
import { createApp, nextTick } from "vue";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import SingleDeck from "../../src/components/SingleDeck.vue";

vi.mock("axios", () => ({ default: { get: vi.fn() } }));

describe("Testing SingleDeck Component Methods", () => {
  let app: ReturnType<typeof createApp>;
  let obj: InstanceType<typeof SingleDeck>;

  beforeEach(async () => {
    const deck = {
      _id: "10938497987519739874",
      cards: [
        { cardFront: "spam", cardBack: "hool" },
        { cardFront: "neo", cardBack: "goo" },
        { cardFront: "foo", cardBack: "bar" },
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
});
