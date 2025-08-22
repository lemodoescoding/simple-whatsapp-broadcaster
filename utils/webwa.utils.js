const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

class WhatsappMiddleware {
  constructor() {
    this.client = null;
    this.isReady = false;
    this.qrCode = null;
  }

  init() {
    return new Promise((resolve, reject) => {
      this.client = new Client({
        authStrategy: new LocalAuth(),
        puppeteer: {
          headless: true,
          args: ['--no-sandbox', '--disable-setuid-sandbox'],
        },
      });

      this.client.on('qr', (qr) => {
        this.qrCode = qr;
        console.log('QR CODE RECEIVED ', qr);
        qrcode.generate(qr, { small: true });
        resolve({ status: 'qr_required', qr });
      });

      this.client.on('ready', () => {
        this.isReady = true;
        console.log('Whatsapp Client is ready!');
        resolve({ status: 'ready' });
      });

      this.client.on('auth_failure', (msg) => {
        console.error('Auth Failed: ', msg);
        reject(new Error('Auth Failed: ' + msg));
      });

      this.client.on('disconnected', (dis) => {
        this.isReady = false;

        console.log('Whatsapp Client was logged out: ', dis);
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
      throw new Error('Whatsapp Client is not ready');
    }

    try {
      const chatId = number.includes('@c.us') ? number : `${number}@c.us`;
      const result = await this.client.sendMessage(chatId, message);

      return { success: true, messageId: result.id };
    } catch (error) {
      console.error('Send message error: ', error);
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
  }
}

module.exports = WhatsappMiddleware;
