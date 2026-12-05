import express from 'express';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import * as argon2 from 'argon2';

const router = express.Router();

import { userSchema } from '../../models/userSchema';
import { endSession, requireSession, Session, startSession } from '../../auth';
import { allowAttempt } from '../../security';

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

const User = mongoose.model('User', userSchema, 'users');
const dummyHash = '$argon2id$v=19$m=65536,t=3,p=4$+GXIXF1ED63Jq1nZX6ZSZA$69DKeI9Lj6ROEcr9hYHiEsn11XhrBB25/NrlqRDu320';

// Get Users
router.post('/login', async (req, res) => {
  const userNameToBeFound = req.body.userName;
  const myPlaintextPassword = req.body.userPassword;
  if (typeof userNameToBeFound !== 'string' || typeof myPlaintextPassword !== 'string' ||
      !userNameToBeFound || userNameToBeFound.length > 256 || !myPlaintextPassword || myPlaintextPassword.length > 1024) {
    return res.sendStatus(400);
  }

  try {
    if (!await allowAttempt('login', userNameToBeFound, req.ip || 'unknown')) {
      res.setHeader('Retry-After', '900');
      return res.status(429).send('Too many attempts. Please try again later.');
    }
    const user = await User.findOne({ userName: userNameToBeFound });
    const passwordMatch = await argon2.verify(user?.userPassword || dummyHash, myPlaintextPassword);
    if (user && passwordMatch) {
      await startSession(req, res, user._id);
      return res.json({ _id: user._id, userName: user.userName });
    }
    return res.status(401).send('Incorrect username or password.');
  } catch (err) {
    console.error('Error finding user:', err);
    res.sendStatus(500); // Internal server error
  }
});

router.post('/logout', async (req, res) => {
  try {
    await endSession(req, res);
    res.sendStatus(204);
  } catch (error) {
    console.error('Logout failed:', error);
    res.sendStatus(500);
  }
});

router.get('/me', requireSession, async (req, res) => {
  try {
    const user = await User.findById(res.locals.userId).select('userName');
    if (!user) return res.sendStatus(401);
    return res.json(user);
  } catch (error) {
    console.error(error);
    return res.sendStatus(500);
  }
});

// Get User after page reload
router.get('/:id', requireSession, async (req, res) => {
  if (req.params.id !== res.locals.userId) return res.sendStatus(404);
  const user = await User.findById(res.locals.userId).select('userName');
  if (!user) return res.sendStatus(404);
  return res.json(user);
});

// Add User
router.post('/', async (req, res) => {
  try {
    const userNameToBeFound = req.body.userName;
    if (typeof userNameToBeFound !== 'string' || !userNameToBeFound || userNameToBeFound.length > 256 ||
        typeof req.body.userPassword !== 'string' || !req.body.userPassword || req.body.userPassword.length > 1024) {
      return res.sendStatus(400);
    }
    if (!await allowAttempt('signup', userNameToBeFound, req.ip || 'unknown')) {
      res.setHeader('Retry-After', '900');
      return res.status(429).send('Too many attempts. Please try again later.');
    }
    const user = await User.findOne({ userName: userNameToBeFound });
    if (!user) {
      // The userName doesn't yet exist
      const user = new User();
      user.userName = req.body.userName;
      const myPlaintextPassword = req.body.userPassword;
      user.userPassword = await argon2.hash(myPlaintextPassword, {
        type: argon2.argon2id,
      });
      await user.save();
      await startSession(req, res, user._id);
      res.status(201).json({ _id: user._id, userName: user.userName });
      return;
    }
    if (user) {
      // The userName is already taken
      res.sendStatus(205);
      return;
    }
  } catch (err) {
    console.log(err);
    res.status(500).send('Error saving the user.');
  }
});

// Delete User
router.delete('/:id', requireSession, async (req, res) => {
  try {
    if (req.params.id !== res.locals.userId) return res.sendStatus(404);
    if (typeof req.body?.password !== 'string' || !req.body.password || req.body.password.length > 1024) {
      return res.status(400).send('Enter your password.');
    }
    if (!await allowAttempt('delete-account', res.locals.userId, req.ip || 'unknown')) {
      res.setHeader('Retry-After', '900');
      return res.status(429).send('Too many attempts. Please try again later.');
    }
    const user = await User.findById(res.locals.userId);
    if (!user || !await argon2.verify(user.userPassword, req.body.password)) {
      return res.status(403).send('Incorrect password.');
    }
    await mongoose.model('Deck').deleteMany({ userId: res.locals.userId });
    await User.findByIdAndDelete(res.locals.userId);
    await Session.deleteMany({ userId: res.locals.userId });
    await endSession(req, res);
    res.status(200).send();
  } catch (err) {
    console.log(err);
    res.sendStatus(500);
  }
});

export default router;
