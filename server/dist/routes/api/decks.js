"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const mongoose_1 = __importDefault(require("mongoose"));
const dotenv_1 = __importDefault(require("dotenv"));
const auth_1 = require("../../auth");
const router = express_1.default.Router();
const deckSchema_1 = require("../../models/deckSchema");
if (process.env.NODE_ENV !== 'production') {
    const result = dotenv_1.default.config();
    if (result.error) {
        throw result.error;
    }
}
const url = process.env.mongoURL;
mongoose_1.default
    .connect(url)
    .then(() => console.log('Database connected!'))
    .catch((err) => console.log(err));
const Deck = mongoose_1.default.model('Deck', deckSchema_1.deckSchema, 'decks');
router.use(auth_1.requireSession);
// Get Decks
router.get('/:id', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    if (req.params.id !== res.locals.userId)
        return res.sendStatus(404);
    res.send(yield Deck.find({ userId: res.locals.userId }));
}));
// Get Deck after page reload
router.get('/deck/:id', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    if (!mongoose_1.default.isValidObjectId(req.params.id))
        return res.sendStatus(404);
    const deck = yield Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
    if (!deck)
        return res.sendStatus(404);
    return res.send(deck);
}));
// Add Deck
router.post('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const deck = new Deck();
        deck.deckName = req.body.deckName;
        deck.userId = res.locals.userId;
        deck.cards = [];
        yield deck.save();
        res.status(201).json(deck);
    }
    catch (err) {
        console.log(err);
        res.status(500).send('Error saving the deck.');
    }
}));
// Delete Deck
router.delete('/:id/deckName', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const deck = yield Deck.findOneAndDelete({ _id: req.params.id, userId: res.locals.userId });
        if (!deck)
            return res.sendStatus(404);
        res.status(200).send();
    }
    catch (err) {
        console.log(err);
        res.sendStatus(500);
    }
}));
// Delete Decks
router.delete('/:id', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        if (req.params.id !== res.locals.userId)
            return res.sendStatus(404);
        const decks = yield Deck.find({
            userId: res.locals.userId,
        });
        for (let i = 0; i < decks.length; i++) {
            yield decks[i].deleteOne();
        }
        res.status(200).send();
    }
    catch (err) {
        console.log(err);
        res.sendStatus(500);
    }
}));
// Edit Deck
router.put('/:id/deckName', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const deck = yield Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
        if (!deck)
            return res.sendStatus(404);
        deck.deckName = req.body.deckName;
        yield deck.save();
        res.status(201).json(deck);
    }
    catch (err) {
        console.log(err);
        res.status(500).send('Error saving the deck.');
    }
}));
// Add Card
router.post('/:id/cards/:cardsListIndex', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const deck = yield Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
        if (!deck)
            return res.sendStatus(404);
        // if there are no cards or only one card, add the new card to the end
        if (deck.cards.length === 0 || deck.cards.length === 1) {
            deck.cards.push({
                cardFront: req.body.cardFront,
                cardBack: req.body.cardBack,
            });
        }
        // if we are at the end already, add the card to the end
        else if (deck.cards.length > 1 &&
            deck.cards.length - parseInt(req.params.cardsListIndex) === 1) {
            deck.cards.push({
                cardFront: req.body.cardFront,
                cardBack: req.body.cardBack,
            });
        }
        // if we are in the middle of the deck, insert the card immediately after the current card
        else {
            deck.cards.splice(parseInt(req.params.cardsListIndex) + 1, 0, {
                cardFront: req.body.cardFront,
                cardBack: req.body.cardBack,
            });
        }
        yield deck.save();
        res.status(201).json(deck);
    }
    catch (err) {
        console.log(err);
        res.status(500).send('Error saving the deck.');
    }
}));
// Move a card in the saved deck order.
router.put('/:id/cards/order', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const { cardId, position, expectedOrder } = req.body;
        if (!mongoose_1.default.isValidObjectId(req.params.id) || !mongoose_1.default.isValidObjectId(cardId) ||
            !Number.isInteger(position) || !Array.isArray(expectedOrder) ||
            !expectedOrder.every((id) => typeof id === 'string')) {
            return res.status(400).send('Invalid card order request.');
        }
        const deck = yield Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
        if (!deck)
            return res.status(404).send('Deck not found.');
        const originalCards = deck.cards.map((card) => card.toObject());
        const currentOrder = originalCards.map((card) => card._id.toString());
        if (currentOrder.length !== expectedOrder.length ||
            !currentOrder.every((id, index) => id === expectedOrder[index])) {
            return res.status(409).send('The deck has changed. Reload it before moving cards.');
        }
        const from = currentOrder.indexOf(cardId);
        if (from < 0 || position < 1 || position > originalCards.length) {
            return res.status(400).send('Invalid card or destination.');
        }
        const reordered = [...originalCards];
        reordered.splice(position - 1, 0, reordered.splice(from, 1)[0]);
        const updated = yield Deck.findOneAndUpdate({ _id: deck._id, userId: res.locals.userId, cards: originalCards }, { $set: { cards: reordered } }, { new: true });
        if (!updated)
            return res.status(409).send('The deck has changed. Reload it before moving cards.');
        return res.json(updated);
    }
    catch (err) {
        console.log(err);
        return res.status(500).send('Error saving the card order.');
    }
}));
// Edit Card Front
router.put('/:id/cards/front/:cardId/:cardsListIndex', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const deck = yield Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
        if (!deck)
            return res.sendStatus(404);
        deck.cards[req.params.cardsListIndex] = {
            _id: req.params.cardId,
            cardFront: req.body.cardFront,
            cardBack: req.body.cardBack,
        };
        yield deck.save();
        res.status(201).json(deck);
    }
    catch (err) {
        console.log(err);
        res.status(500).send('Error saving the deck.');
    }
}));
// Edit Card Back
router.put('/:id/cards/back/:cardId/:cardsListIndex', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const deck = yield Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
        if (!deck)
            return res.sendStatus(404);
        deck.cards[req.params.cardsListIndex] = {
            _id: req.params.cardId,
            cardFront: req.body.cardFront,
            cardBack: req.body.cardBack,
        };
        yield deck.save();
        res.status(201).json(deck);
    }
    catch (err) {
        console.log(err);
        res.status(500).send('Error saving the deck.');
    }
}));
// Delete Card
router.delete('/:id/cards/:cardId', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const deck = yield Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
        if (!deck)
            return res.sendStatus(404);
        // Find the index of the card with the specified ID (if unsuccessful, findIndex returns -1)
        const cardIndex = deck.cards.findIndex((card) => card._id.toString() === req.params.cardId);
        // If findIndex didn't return -1, then remove the card
        if (cardIndex !== -1) {
            // Remove the card from the array
            deck.cards.splice(cardIndex, 1);
            yield deck.save();
            res.status(201).json(deck);
        }
        else {
            console.log('cardIndex: ', cardIndex);
            res.status(404).send('Card not found.');
        }
    }
    catch (err) {
        console.log(err);
        res.status(500).send('Error saving the deck.');
    }
}));
exports.default = router;
//# sourceMappingURL=decks.js.map