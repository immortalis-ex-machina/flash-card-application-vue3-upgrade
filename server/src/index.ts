import express from 'express';
import bodyParser from 'body-parser';
import history from 'connect-history-api-fallback';
import decks from './routes/api/decks';
import users from './routes/api/users';
import { requireSameOriginRequest } from './auth';
import { securityHeaders } from './security';

const app = express();
const trustedProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0);
if (Number.isInteger(trustedProxyHops) && trustedProxyHops > 0) app.set('trust proxy', trustedProxyHops);
app.disable('x-powered-by');
app.use(securityHeaders);

const dist_folder = __dirname + (process.env.clientDIST || '/../client_dist/');

const historyFallback = history();
app.use((req, res, next) => {
  if (req.path === '/api' || req.path.startsWith('/api/')) return next();
  return historyFallback(req, res, next);
});
app.use(express.static(dist_folder));

// Middleware
app.use(bodyParser.json());
app.use('/api', requireSameOriginRequest);
app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store');
  next();
});

app.use('/api/decks', decks);
app.use('/api/users', users);

app.get('/', (req, res) => {
  res.sendFile(dist_folder + 'index.html');
});

const port = process.env.PORT || 5000;

app.listen(port, () => {
  return console.log(`Express is listening at http://localhost:${port}`);
});
