const validator = require('validator');
const PhoneFormatter = require('../utils/phoneFormatter.utils');

class SendWA {
  getStatus(req, res) {
    try {
      const status = req.whatsapp.getStatus();

      res.json({
        success: true,
        data: {
          ...status,
          server: 'Online',
          timestamp: new Date().toISOString(),
        },
      });
    } catch (err) {
      res.status(500).json({
        success: false,
        error: err.message,
      });
    }
  }

  getQRCode(req, res) {
    try {
      const qr = req.whatsapp.getQRCode();

      if (qr) {
        res.json({
          success: true,
          data: { qr },
        });
      } else {
        res.status(404).json({
          success: false,
          error: 'QR Code not available',
        });
      }
    } catch (err) {
      res.status(500).json({
        success: false,
        error: err.message,
      });
    }
  }

  async sendMessageWA(req, res) {
    try {
      let ph_num = req.body.ph_num;
      let msg_msg = req.body.msg;

      if (!ph_num || !msg_msg) {
        return res.status(400).json({
          success: false,
          error: 'Phone number and message are required!',
        });
      }

      msg_msg = validator.trim(msg_msg);
      msg_msg = validator.escape(msg_msg);

      if (!validator.isMobilePhone(ph_num)) {
        return res.status(400).json({
          success: false,
          error: 'Phone Number is not valid',
        });
      }

      let formattedPh;

      try {
        formattedPh = PhoneFormatter.formatToWhatsapp(ph_num, '62');

        console.log(formattedPh);
      } catch (formatErr) {
        return res.status(400).json({
          success: false,
          error: 'Phone Number is not valid',
          details: formatErr.message,
        });
      }

      const result = await req.whatsapp.sendMsg(formattedPh, msg_msg);

      return res.json({
        success: true,
        data: {
          ...result,
          formattedNum: formattedPh,
          message: msg_msg,
          timestamp: new Date().toISOString(),
        },
      });
    } catch (error) {
      console.error('Controller error:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        details: 'Failed to send WhatsApp message',
      });
    }
  }

  async sendBulkMessages(req, res) {
    try {
      const { csvFile, msg, phoneColumn = 'phone' } = req.body;

      if (!csvFile || !message)
        return res.status(400).json({
          success: false,
          error: 'CSV file path and message are required',
        });
    } catch (error) {}
  }
}

module.exports = new SendWA();
