require('dotenv').config();
const express = require('express');
const cors = require('cors');

const WhatsappMiddleware = require('./utils/webwa.utils');
const SendWA = require('./controllers/sendwa.controller');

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

app.use('/public', express.static(`${process.cwd()}/public`));

app.get('/', (req, res) => {
  res.sendFile(process.cwd() + '/views/index.html');
});

app.post('/api/sendwa', SendWA.sendMessageWA);

app.listen(port, () => {
  console.log('Server listening on port ', port);
});
