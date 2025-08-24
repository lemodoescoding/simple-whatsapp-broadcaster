const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const fs = require('fs');
const fsPromise = require('fs/promises');
const { generalLogger } = require('./logger.utils');
const path = require('path');

class WhatsappMiddleware {
  constructor() {
    this.client = null;
    this.isReady = false;
    this.qrCode = null;
  }

  init() {
    // if (!fs.existsSync(path.join(__dirname, '..', 'logs'))) {
    //   await fsPromise.mkdir(path.join(__dirname, '..', 'logs'));
    // }
    //
    // await fsPromise.appendFile(
    //   path.join(__dirname, '..', 'logs', 'wachat_logs.json'),
    //   JSON.stringify({}),
    // );

    return new Promise((resolve, reject) => {
      console.log('[WA Client] Configuring Whatsapp client...');
      this.client = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: {
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        },
        deviceName: process.env.CLIENT_DEVICE_NAME || 'WEB_AUTOMATION',
      });

      this.client.on('qr', (qr) => {
        this.qrCode = qr;
        console.log('[WA Client] QR CODE RECEIVED ', qr);
        qrcode.generate(qr, { small: true });
        generalLogger('QR Code received: ' + qr, 'wawebLog.txt');
        console.log(
          'Scan above QR-code on your main Whatsapp client (Linked Devices)',
        );

        resolve({ status: 'qr_required', qr });
      });

      this.client.on('ready', () => {
        this.isReady = true;
        generalLogger('Whatsapp client is ready', 'wawebLog.txt');

        console.log('[WA Client] Whatsapp Client is ready!');
        resolve({ status: 'ready' });
      });

      this.client.on('auth_failure', (msg) => {
        console.error('Auth Failed: ', msg);
        generalLogger(
          '[WA Client] Auth Failed, error : ' + msg,
          'wawebLog.txt',
        );

        reject(new Error('Auth Failed: ' + msg));
      });

      // this.client.on('message_create', (msg) => {
      //   const now = new Date();
      //   console.log(
      //     `[WA Client] Message created on ${now.toISOString()} from ${msg.from} to ${msg.to} by ${msg.author}`,
      //   );
      //   // console.log(msg);
      //
      //   generalLogger(
      //     `Message created on ${now.toISOString()} from ${msg.from} to ${msg.to} by ${msg.author}`,
      //     'wawebLog.txt',
      //   );
      // });

      this.client.on('disconnected', (dis) => {
        this.isReady = false;
        generalLogger('Whatsapp Client logged out: ' + dis, 'wawebLog.txt');
        console.log('[WA Client] Whatsapp Client was logged out: ', dis);
      });

      this.client.initialize();
    });
  }

  middleware() {
    return (req, res, next) => {
      req.whatsapp = this;
      next();
    };
  }

  async sendMsg(number, message) {
    if (!this.isReady) {
      generalLogger('Error: Whatsapp client not ready yet', 'wawebLog.txt');
      throw new Error('[WA Client] Whatsapp Client is not ready');
    }

    try {
      const chatId = number.includes('@c.us') ? number : `${number}@c.us`;
      const result = await this.client.sendMessage(chatId, message);

      generalLogger(
        'Whatsapp message sent! messageId: ' + result.id.id,
        'wawebLog.txt',
      );

      console.log(`[WA Client] Message sent! messageId: ${result.id.id}`);
      return { success: true, messageId: result.id };
    } catch (error) {
      console.error('[WA Client] Send message error: ', error);
      throw error;
    }
  }

  getQRCode() {
    return this.qrCode;
  }

  getStatus() {
    return {
      isReady: this.isReady,
      qrCode: this.qrCode,
    };
  }

  logoutClient() {
    this.client.logout();
    this.isReady = false;
    this.qrCode = null;

    generalLogger('Client Logout', 'wawebLog.txt');
    console.log('Client logout...');
  }

  destroyClient() {
    this.client.destroy();
    this.isReady = false;
    this.qrCode = null;

    generalLogger('Client Destroyed/logout-ed', 'wawebLog.txt');
    console.log('Client destroyed...');
  }
}

module.exports = WhatsappMiddleware;
