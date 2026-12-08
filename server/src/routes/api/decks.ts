import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { requireSession } from '../../auth';
import { nextReview, ReviewRating } from '../../reviewSchedule';

const router = express.Router();

import { deckSchema } from '../../models/deckSchema';

if (process.env.NODE_ENV !== 'production') {
  const result = dotenv.config();

  if (result.error) {
    throw result.error;
  }
}

const url = process.env.mongoURL;
mongoose
  .connect(url)
  .then(() => console.log('Database connected!'))
  .catch((err) => console.log(err));

const Deck = mongoose.model('Deck', deckSchema, 'decks');
router.use(requireSession);

// Get Decks
router.get('/:id', async (req, res) => {
  if (req.params.id !== res.locals.userId) return res.sendStatus(404);
  res.send(
    await Deck.find({ userId: res.locals.userId }),
  );
});

// Get Deck after page reload
router.get('/deck/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.sendStatus(404);
  const deck = await Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
  if (!deck) return res.sendStatus(404);
  return res.send(deck);
});

// Add Deck
router.post('/', async (req, res) => {
  try {
    if (req.body.coverColor !== undefined && (typeof req.body.coverColor !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(req.body.coverColor))) {
      return res.status(400).send('Invalid cover color.');
    }
    const deck = new Deck();
    deck.deckName = req.body.deckName;
    deck.coverColor = req.body.coverColor;
    deck.userId = res.locals.userId;
    await deck.save();
    res.status(201).json(deck);
  } catch (err) {
    console.log(err);
    res.status(500).send('Error saving the deck.');
  }
});

// Delete Deck
router.delete('/:id/deckName', async (req, res) => {
  try {
    const deck = await Deck.findOneAndDelete({ _id: req.params.id, userId: res.locals.userId });
    if (!deck) return res.sendStatus(404);
    res.status(200).send();
  } catch (err) {
    console.log(err);
    res.sendStatus(500);
  }
});

// Delete Decks
router.delete('/:id', async (req, res) => {
  try {
    if (req.params.id !== res.locals.userId) return res.sendStatus(404);
    const decks = await Deck.find({
      userId: res.locals.userId,
    });
    for (let i = 0; i < decks.length; i++) {
      await decks[i].deleteOne();
    }
    res.status(200).send();
  } catch (err) {
    console.log(err);
    res.sendStatus(500);
  }
});

// Edit Deck
router.put('/:id/deckName', async (req, res) => {
  try {
    const deck = await Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
    if (!deck) return res.sendStatus(404);
    deck.deckName = req.body.deckName;
    await deck.save();
    res.status(201).json(deck);
  } catch (err) {
    console.log(err);
    res.status(500).send('Error saving the deck.');
  }
});

// Add Card
router.post('/:id/cards/:cardsListIndex', async (req, res) => {
  try {
  const deck = await Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
  if (!deck) return res.sendStatus(404);
  // if there are no cards or only one card, add the new card to the end
  if (deck.cards.length === 0 || deck.cards.length === 1) {
    deck.cards.push({
      cardFront: req.body.cardFront,
      cardBack: req.body.cardBack,
      hint: req.body.hint ?? '',
    });
  }
  // if we are at the end already, add the card to the end
  else if (
    deck.cards.length > 1 &&
    deck.cards.length - parseInt(req.params.cardsListIndex) === 1
  ) {
    deck.cards.push({
      cardFront: req.body.cardFront,
      cardBack: req.body.cardBack,
      hint: req.body.hint ?? '',
    });
  }
  // if we are in the middle of the deck, insert the card immediately after the current card
  else {
    deck.cards.splice(parseInt(req.params.cardsListIndex) + 1, 0, {
      cardFront: req.body.cardFront,
      cardBack: req.body.cardBack,
      hint: req.body.hint ?? '',
    });
  }
    await deck.save();
    res.status(201).json(deck);
  } catch (err) {
    console.log(err);
    res.status(500).send('Error saving the deck.');
  }
});

// Move a card in the saved deck order.
router.put('/:id/cards/order', async (req, res) => {
  try {
    const { cardId, position, expectedOrder } = req.body;
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(cardId) ||
        !Number.isInteger(position) || !Array.isArray(expectedOrder) ||
        !expectedOrder.every((id) => typeof id === 'string')) {
      return res.status(400).send('Invalid card order request.');
    }
    const deck = await Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
    if (!deck) return res.status(404).send('Deck not found.');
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
    const updated = await Deck.findOneAndUpdate(
      { _id: deck._id, userId: res.locals.userId, cards: originalCards },
      { $set: { cards: reordered } },
      { new: true },
    );
    if (!updated) return res.status(409).send('The deck has changed. Reload it before moving cards.');
    return res.json(updated);
  } catch (err) {
    console.log(err);
    return res.status(500).send('Error saving the card order.');
  }
});

// Save a rating without overwriting concurrent changes to other cards.
router.put('/:id/cards/:cardId/review', async (req, res) => {
  try {
    const { rating, expectedRevision } = req.body;
    if (!mongoose.isValidObjectId(req.params.id) || !mongoose.isValidObjectId(req.params.cardId) ||
        !['again', 'hard', 'gotIt'].includes(rating) || !Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
      return res.status(400).send('Invalid review request.');
    }
    const deck = await Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
    if (!deck) return res.sendStatus(404);
    const card = deck.cards.id(req.params.cardId);
    if (!card) return res.sendStatus(404);
    if ((card.reviewRevision ?? 0) !== expectedRevision) return res.status(409).send('Review has changed.');
    const schedule = nextReview(rating as ReviewRating, card.reviewIntervalDays ?? 0, new Date());
    const updated = await Deck.findOneAndUpdate(
      { _id: deck._id, userId: res.locals.userId, cards: { $elemMatch: {
        _id: card._id, reviewRevision: expectedRevision === 0 ? { $in: [null, 0] } : expectedRevision,
      } } },
      { $set: { 'cards.$.reviewDueAt': schedule.reviewDueAt, 'cards.$.reviewIntervalDays': schedule.reviewIntervalDays,
        'cards.$.reviewRevision': expectedRevision + 1 } },
      { new: true },
    );
    if (!updated) return res.status(409).send('Review has changed.');
    return res.json(updated.cards.id(req.params.cardId));
  } catch (err) {
    console.log(err);
    return res.status(500).send('Error saving the review.');
  }
});

// Edit Card Front
router.put('/:id/cards/front/:cardId/:cardsListIndex', async (req, res) => {
  try {
    const deck = await Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
    if (!deck) return res.sendStatus(404);
    const card = deck.cards.id(req.params.cardId);
    if (!card) return res.sendStatus(404);
    card.cardFront = req.body.cardFront;
    card.cardBack = req.body.cardBack;
    if (typeof req.body.hint === 'string') card.hint = req.body.hint;
    await deck.save();
    res.status(201).json(deck);
  } catch (err) {
    console.log(err);
    res.status(500).send('Error saving the deck.');
  }
});

// Edit Card Back
router.put('/:id/cards/back/:cardId/:cardsListIndex', async (req, res) => {
  try {
    const deck = await Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
    if (!deck) return res.sendStatus(404);
    const card = deck.cards.id(req.params.cardId);
    if (!card) return res.sendStatus(404);
    card.cardFront = req.body.cardFront;
    card.cardBack = req.body.cardBack;
    if (typeof req.body.hint === 'string') card.hint = req.body.hint;
    await deck.save();
    res.status(201).json(deck);
  } catch (err) {
    console.log(err);
    res.status(500).send('Error saving the deck.');
  }
});

// Delete Card
router.delete('/:id/cards/:cardId', async (req, res) => {
  try {
    const deck = await Deck.findOne({ _id: req.params.id, userId: res.locals.userId });
    if (!deck) return res.sendStatus(404);

    // Find the index of the card with the specified ID (if unsuccessful, findIndex returns -1)
    const cardIndex = deck.cards.findIndex(
      (card) => card._id.toString() === req.params.cardId,
    );
    // If findIndex didn't return -1, then remove the card
    if (cardIndex !== -1) {
      // Remove the card from the array
      deck.cards.splice(cardIndex, 1);
      await deck.save();
      res.status(201).json(deck);
    } else {
      console.log('cardIndex: ', cardIndex);
      res.status(404).send('Card not found.');
    }
  } catch (err) {
    console.log(err);
    res.status(500).send('Error saving the deck.');
  }
});

export default router;
