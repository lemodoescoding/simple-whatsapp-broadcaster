require('dotenv').config();
const express = require('express');
const cors = require('cors');

const WhatsappMiddleware = require('./utils/webwa.utils');
const sendWARoute = require('./routes/sendwa.routes');
const { reqLogger } = require('./utils/logger.utils');

const whatsapp = new WhatsappMiddleware();

whatsapp.init();

const app = express();
const port = process.env.PORT || 4555;

app.use(cors());
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(whatsapp.middleware());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

app.use(reqLogger);

app.use('/public', express.static(`${process.cwd()}/public`));

app.get('/', (req, res) => {
  res.sendFile(process.cwd() + '/views/index.html');
});

app.get('/bulk', (req, res) => {
  res.sendFile(process.cwd() + '/views/bulk.html');
});

app.use('/api/sendwa', sendWARoute);

app.listen(port, () => {
  console.log('Server listening on port ', port);
});

const onCloseSignal = () => {
  whatsapp.destroyClient();

  console.log('Server is shutting down...');
  setTimeout(() => process.exit(0), 500);
};

process.on('SIGINT', onCloseSignal);
process.on('SIGTERM', onCloseSignal);
