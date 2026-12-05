"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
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
const argon2 = __importStar(require("argon2"));
const router = express_1.default.Router();
const userSchema_1 = require("../../models/userSchema");
const auth_1 = require("../../auth");
const security_1 = require("../../security");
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
const User = mongoose_1.default.model('User', userSchema_1.userSchema, 'users');
const dummyHash = '$argon2id$v=19$m=65536,t=3,p=4$+GXIXF1ED63Jq1nZX6ZSZA$69DKeI9Lj6ROEcr9hYHiEsn11XhrBB25/NrlqRDu320';
// Get Users
router.post('/login', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const userNameToBeFound = req.body.userName;
    const myPlaintextPassword = req.body.userPassword;
    if (typeof userNameToBeFound !== 'string' || typeof myPlaintextPassword !== 'string' ||
        !userNameToBeFound || userNameToBeFound.length > 256 || !myPlaintextPassword || myPlaintextPassword.length > 1024) {
        return res.sendStatus(400);
    }
    try {
        if (!(yield (0, security_1.allowAttempt)('login', userNameToBeFound, req.ip || 'unknown'))) {
            res.setHeader('Retry-After', '900');
            return res.status(429).send('Too many attempts. Please try again later.');
        }
        const user = yield User.findOne({ userName: userNameToBeFound });
        const passwordMatch = yield argon2.verify((user === null || user === void 0 ? void 0 : user.userPassword) || dummyHash, myPlaintextPassword);
        if (user && passwordMatch) {
            yield (0, auth_1.startSession)(req, res, user._id);
            return res.json({ _id: user._id, userName: user.userName });
        }
        return res.status(401).send('Incorrect username or password.');
    }
    catch (err) {
        console.error('Error finding user:', err);
        res.sendStatus(500); // Internal server error
    }
}));
router.post('/logout', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        yield (0, auth_1.endSession)(req, res);
        res.sendStatus(204);
    }
    catch (error) {
        console.error('Logout failed:', error);
        res.sendStatus(500);
    }
}));
router.get('/me', auth_1.requireSession, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const user = yield User.findById(res.locals.userId).select('userName');
        if (!user)
            return res.sendStatus(401);
        return res.json(user);
    }
    catch (error) {
        console.error(error);
        return res.sendStatus(500);
    }
}));
// Get User after page reload
router.get('/:id', auth_1.requireSession, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    if (req.params.id !== res.locals.userId)
        return res.sendStatus(404);
    const user = yield User.findById(res.locals.userId).select('userName');
    if (!user)
        return res.sendStatus(404);
    return res.json(user);
}));
// Add User
router.post('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    try {
        const userNameToBeFound = req.body.userName;
        if (typeof userNameToBeFound !== 'string' || !userNameToBeFound || userNameToBeFound.length > 256 ||
            typeof req.body.userPassword !== 'string' || !req.body.userPassword || req.body.userPassword.length > 1024) {
            return res.sendStatus(400);
        }
        if (!(yield (0, security_1.allowAttempt)('signup', userNameToBeFound, req.ip || 'unknown'))) {
            res.setHeader('Retry-After', '900');
            return res.status(429).send('Too many attempts. Please try again later.');
        }
        const user = yield User.findOne({ userName: userNameToBeFound });
        if (!user) {
            // The userName doesn't yet exist
            const user = new User();
            user.userName = req.body.userName;
            const myPlaintextPassword = req.body.userPassword;
            user.userPassword = yield argon2.hash(myPlaintextPassword, {
                type: argon2.argon2id,
            });
            yield user.save();
            yield (0, auth_1.startSession)(req, res, user._id);
            res.status(201).json({ _id: user._id, userName: user.userName });
            return;
        }
        if (user) {
            // The userName is already taken
            res.sendStatus(205);
            return;
        }
    }
    catch (err) {
        console.log(err);
        res.status(500).send('Error saving the user.');
    }
}));
// Delete User
router.delete('/:id', auth_1.requireSession, (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    var _a;
    try {
        if (req.params.id !== res.locals.userId)
            return res.sendStatus(404);
        if (typeof ((_a = req.body) === null || _a === void 0 ? void 0 : _a.password) !== 'string' || !req.body.password || req.body.password.length > 1024) {
            return res.status(400).send('Enter your password.');
        }
        if (!(yield (0, security_1.allowAttempt)('delete-account', res.locals.userId, req.ip || 'unknown'))) {
            res.setHeader('Retry-After', '900');
            return res.status(429).send('Too many attempts. Please try again later.');
        }
        const user = yield User.findById(res.locals.userId);
        if (!user || !(yield argon2.verify(user.userPassword, req.body.password))) {
            return res.status(403).send('Incorrect password.');
        }
        yield mongoose_1.default.model('Deck').deleteMany({ userId: res.locals.userId });
        yield User.findByIdAndDelete(res.locals.userId);
        yield auth_1.Session.deleteMany({ userId: res.locals.userId });
        yield (0, auth_1.endSession)(req, res);
        res.status(200).send();
    }
    catch (err) {
        console.log(err);
        res.sendStatus(500);
    }
}));
exports.default = router;
//# sourceMappingURL=users.js.map