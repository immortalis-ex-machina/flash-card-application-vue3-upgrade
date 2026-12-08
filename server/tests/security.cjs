process.env.NODE_ENV = 'production';
require('ts-node/register/transpile-only');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
mongoose.connect = async () => mongoose;
const auth = require('../src/auth');
const security = require('../src/security');
const decks = require('../src/routes/api/decks').default;
const users = require('../src/routes/api/users').default;
const Deck = mongoose.model('Deck');
const User = mongoose.model('User');
const { nextReview } = require('../src/reviewSchedule');

function response(userId = 'aaaaaaaaaaaaaaaaaaaaaaaa') {
  return {
    locals: { userId }, statusCode: 200,
    status(code) { this.statusCode = code; return this; },
    sendStatus(code) { this.statusCode = code; return this; },
    send(value) { this.body = value; return this; },
    json(value) { this.body = value; return this; },
    cookie(name, value, options) { this.cookieValue = { name, value, options }; },
    clearCookie() {},
    setHeader(name, value) { (this.headers ||= {})[name] = value; },
  };
}
function route(router, method, path) {
  return router.stack.find((layer) => layer.route?.path === path && layer.route.methods[method]).route.stack.at(-1).handle;
}

test('card hints are saved on create and edit, and older edits preserve them', async () => {
  const deck = new Deck({ userId: new mongoose.Types.ObjectId(), deckName: 'Hints', cards: [] });
  deck.save = async () => deck;
  Deck.findOne = async () => deck;
  const params = { id: deck._id.toString(), cardsListIndex: '0' };
  const created = response();
  await route(decks, 'post', '/:id/cards/:cardsListIndex')({ params, body: { cardFront: 'Question', cardBack: 'Answer', hint: 'Clue' } }, created);
  assert.equal(created.statusCode, 201);
  assert.equal(deck.cards[0].hint, 'Clue');
  params.cardId = deck.cards[0]._id.toString();
  const edited = response();
  await route(decks, 'put', '/:id/cards/front/:cardId/:cardsListIndex')({ params, body: { cardFront: 'Updated', cardBack: 'Answer' } }, edited);
  assert.equal(deck.cards[0].hint, 'Clue');
  await route(decks, 'put', '/:id/cards/back/:cardId/:cardsListIndex')({ params, body: { cardFront: 'Updated', cardBack: 'Answer', hint: '' } }, response());
  assert.equal(deck.cards[0].hint, '');
});

test('mutating requests require the same-origin custom header', () => {
  const res = response();
  let passed = false;
  auth.requireSameOriginRequest({ method: 'POST', get: () => undefined }, res, () => { passed = true; });
  assert.equal(res.statusCode, 403);
  assert.equal(passed, false);
  auth.requireSameOriginRequest({ method: 'POST', get: () => 'XMLHttpRequest' }, response(), () => { passed = true; });
  assert.equal(passed, true);
});

test('sessions reject missing or expired tokens and never query by raw token', async () => {
  let query;
  auth.Session.findOne = async (value) => { query = value; return null; };
  const noCookie = response();
  await auth.requireSession({ headers: {} }, noCookie, () => assert.fail('unauthenticated'));
  assert.equal(noCookie.statusCode, 401);
  const expired = response();
  const token = 'a'.repeat(64);
  await auth.requireSession({ headers: { cookie: `flashcard_session=${token}` } }, expired, () => assert.fail('expired'));
  assert.equal(expired.statusCode, 401);
  assert.notEqual(query.tokenHash, token);
  assert.ok(query.expiresAt.$gt instanceof Date);
});

test('a valid session identifies its user and logout revokes the token', async () => {
  const userId = new mongoose.Types.ObjectId();
  const token = 'b'.repeat(64);
  let sessionHash;
  auth.Session.findOne = async (query) => { sessionHash = query.tokenHash; return { userId }; };
  let nextCalled = false;
  const res = response();
  const req = { headers: { cookie: `flashcard_session=${token}` } };
  await auth.requireSession(req, res, () => { nextCalled = true; });
  assert.equal(nextCalled, true);
  assert.equal(res.locals.userId, userId.toString());
  let removed;
  auth.Session.deleteOne = async (query) => { removed = query.tokenHash; };
  await auth.endSession(req, res);
  assert.equal(removed, sessionHash);
});

test('another user cannot read, edit, delete, or reorder a deck', async () => {
  assert.ok(decks.stack.some((layer) => layer.handle === auth.requireSession));
  const owner = 'aaaaaaaaaaaaaaaaaaaaaaaa';
  const target = 'bbbbbbbbbbbbbbbbbbbbbbbb';
  Deck.findOne = async (query) => { assert.equal(query.userId, owner); return null; };
  Deck.findOneAndDelete = async (query) => { assert.equal(query.userId, owner); return null; };
  const cases = [
    ['get', '/deck/:id'], ['put', '/:id/deckName'], ['delete', '/:id/deckName'],
    ['post', '/:id/cards/:cardsListIndex'], ['put', '/:id/cards/front/:cardId/:cardsListIndex'],
    ['put', '/:id/cards/back/:cardId/:cardsListIndex'], ['delete', '/:id/cards/:cardId'],
    ['put', '/:id/cards/order'],
  ];
  for (const [method, path] of cases) {
    const res = response(owner);
    await route(decks, method, path)({ params: { id: target }, body: { cardId: target, position: 1, expectedOrder: [] } }, res);
    assert.equal(res.statusCode, 404, `${method} ${path}`);
  }
  const res = response(owner);
  await route(users, 'delete', '/:id')({ params: { id: target } }, res);
  assert.equal(res.statusCode, 404);
});

test('review intervals grow with recall and missed cards become due in ten minutes', () => {
  const now = new Date('2026-01-01T12:00:00Z');
  assert.equal(nextReview('again', 8, now).reviewDueAt.toISOString(), '2026-01-01T12:10:00.000Z');
  assert.equal(nextReview('again', 8, now).reviewIntervalDays, 0);
  assert.equal(nextReview('hard', 0, now).reviewIntervalDays, 1);
  assert.equal(nextReview('gotIt', 0, now).reviewIntervalDays, 1);
  assert.equal(nextReview('gotIt', 1, now).reviewIntervalDays, 3);
  assert.equal(nextReview('gotIt', 3, now).reviewIntervalDays, 6);
});

test('review ratings require ownership, valid input and a current revision', async () => {
  const handler = route(decks, 'put', '/:id/cards/:cardId/review');
  const deckId = new mongoose.Types.ObjectId();
  const cardId = new mongoose.Types.ObjectId();
  const owner = 'aaaaaaaaaaaaaaaaaaaaaaaa';
  const request = { params: { id: deckId.toString(), cardId: cardId.toString() }, body: { rating: 'gotIt', expectedRevision: 0 } };
  Deck.findOne = async (query) => { assert.equal(query.userId, owner); return null; };
  const denied = response(owner);
  await handler(request, denied);
  assert.equal(denied.statusCode, 404);
  const invalid = response(owner);
  await handler({ ...request, body: { rating: 'bad', expectedRevision: 0 } }, invalid);
  assert.equal(invalid.statusCode, 400);
  const deck = new Deck({ _id: deckId, userId: owner, cards: [{ _id: cardId, cardFront: 'a', cardBack: 'b' }] });
  Deck.findOne = async () => deck;
  let filter, update;
  Deck.findOneAndUpdate = async (query, mutation) => { filter = query; update = mutation; return deck; };
  const ok = response(owner);
  await handler(request, ok);
  assert.equal(ok.statusCode, 200);
  assert.equal(filter.userId, owner);
  assert.deepEqual(filter.cards.$elemMatch.reviewRevision, { $in: [null, 0] });
  assert.equal(update.$set['cards.$.reviewRevision'], 1);
  assert.equal(update.$set['cards.$.reviewIntervalDays'], 1);
  Deck.findOneAndUpdate = async () => null;
  const conflict = response(owner);
  await handler(request, conflict);
  assert.equal(conflict.statusCode, 409);
});

test('login returns a safe user and sets an HTTP-only session cookie', async () => {
  const argon2 = require('argon2');
  const password = 'test password';
  const id = new mongoose.Types.ObjectId();
  const hash = await argon2.hash(password);
  User.findOne = async () => ({ _id: id, userName: 'test', userPassword: hash });
  let stored;
  auth.Session.create = async (value) => { stored = value; };
  security.Attempt.findOneAndUpdate = async () => ({ count: 1 });
  const res = response();
  await route(users, 'post', '/login')({ headers: {}, body: { userName: 'test', userPassword: password } }, res);
  assert.deepEqual(res.body, { _id: id, userName: 'test' });
  assert.equal(res.cookieValue.options.httpOnly, true);
  assert.equal(res.cookieValue.options.secure, true);
  assert.equal(res.cookieValue.options.sameSite, 'strict');
  assert.notEqual(stored.tokenHash, res.cookieValue.value);
  const denied = response();
  await route(users, 'post', '/login')({ headers: {}, body: { userName: 'test', userPassword: 'wrong' } }, denied);
  assert.equal(denied.statusCode, 401);
  assert.equal(denied.cookieValue, undefined);
  User.findOne = async () => null;
  const unknown = response();
  await route(users, 'post', '/login')({ headers: {}, body: { userName: 'missing', userPassword: 'wrong' } }, unknown);
  assert.equal(unknown.statusCode, denied.statusCode);
  assert.equal(unknown.body, denied.body);
});

test('limits attempts by account and IP using shared counters', async () => {
  const counters = new Map();
  security.Attempt.findOneAndUpdate = async (query) => {
    const count = (counters.get(query._id) || 0) + 1;
    counters.set(query._id, count);
    return { count };
  };
  for (let i = 0; i < 10; i++) assert.equal(await security.allowAttempt('login', 'user', 'ip'), true);
  assert.equal(await security.allowAttempt('login', 'user', 'another-ip'), false);
  assert.equal(await security.allowAttempt('login', 'another-user', 'ip'), true);
});

test('account deletion requires the correct password', async () => {
  const argon2 = require('argon2');
  const id = 'aaaaaaaaaaaaaaaaaaaaaaaa';
  const hash = await argon2.hash('right');
  User.findById = async () => ({ userPassword: hash });
  security.Attempt.findOneAndUpdate = async () => ({ count: 1 });
  let deleted = false;
  Deck.deleteMany = async () => { deleted = true; };
  const missing = response(id);
  await route(users, 'delete', '/:id')({ params: { id }, body: {}, headers: {} }, missing);
  assert.equal(missing.statusCode, 400);
  const wrong = response(id);
  await route(users, 'delete', '/:id')({ params: { id }, body: { password: 'wrong' }, headers: {} }, wrong);
  assert.equal(wrong.statusCode, 403);
  assert.equal(deleted, false);
  User.findByIdAndDelete = async () => {};
  auth.Session.deleteMany = async () => {};
  const correct = response(id);
  await route(users, 'delete', '/:id')({ params: { id }, body: { password: 'right' }, headers: {} }, correct);
  assert.equal(correct.statusCode, 200);
  assert.equal(deleted, true);
});

test('production security headers allow required app resources', () => {
  const res = response();
  security.securityHeaders({}, res, () => {});
  assert.equal(res.headers['X-Frame-Options'], 'DENY');
  assert.match(res.headers['Strict-Transport-Security'], /max-age=/);
  assert.match(res.headers['Content-Security-Policy'], /commons\.wikimedia\.org/);
  assert.match(res.headers['Content-Security-Policy'], /upload\.wikimedia\.org/);
});
