const validator = require('validator');
const fs = require('fs');
const PhoneFormatter = require('../utils/phoneFormatter.utils');
const CSVProcessor = require('../utils/csv.utils');
const { uploadDir } = require('../utils/upload.utils');
const TemplateParser = require('../utils/templateparse.utils');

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

  parseVariable(message, rowData) {
    return TemplateParser.parseTemplate(message, rowData);
  }

  async sendMessageWA(req, res) {
    if (!req.whatsapp.isReady) {
      return res.status(400).json({
        success: false,
        error: 'Whatsapp Client is not ready yet',
      });
    }

    try {
      let ph_num = req.body.ph_num;
      let msg_msg = req.body.msg;

      if (!ph_num || !msg_msg) {
        return res.status(400).json({
          success: false,
          error: 'Phone number and message are required!',
        });
      }

      // msg_msg = validator.trim(msg_msg);
      // msg_msg = validator.escape(msg_msg);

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

      console.log('[WA Client] Message sent for ' + formattedPh);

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
    if (!req.whatsapp.isReady) {
      return res.status(400).json({
        success: false,
        error: 'Whatsapp Client is not ready yet',
      });
    }

    try {
      let { csvFile, msg, phoneColumn = 'phone' } = req.body;

      // msg = validator.escape(msg);
      // msg = validator.trim(msg);

      if (!csvFile || !msg)
        return res.status(400).json({
          success: false,
          error: 'CSV file path and message are required',
        });

      if (!fs.existsSync(csvFile))
        return res.status(400).json({
          success: false,
          error: 'CSV file not found',
        });

      const result = await CSVProcessor.processCSV(csvFile, phoneColumn);

      if (!result.success)
        return res.status(400).json({
          success: false,
          error: result.error,
        });

      const sendResults = [];
      for (const numbers of result.numbers) {
        try {
          const msgResult = await req.whatsapp.sendMsg(numbers.formatted, msg);

          sendResults.push({
            success: true,
            number: numbers.formatted,
            ...msgResult,
          });

          await new Promise((resolve) => setTimeout(resolve, 3000));
        } catch (sendError) {
          sendResults.push({
            success: false,
            number: numbers.formatted,
            error: sendError.error,
          });
        }
      }

      res.json({
        success: true,
        summary: {
          totalNumbers: result.numbers.length,
          successful: sendResults.filter((r) => r.success).length,
          failed: sendResults.filter((r) => !r.success).length,
        },
        details: sendResults,
      });
    } catch (error) {
      console.error('Bulk send error: ', error);
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }

  async sendBulkUploaded(req, res) {
    if (!req.whatsapp.isReady) {
      return res.status(400).json({
        success: false,
        error: 'Whatsapp Client is not ready yet',
      });
    }

    try {
      let { send_interval, msg, phoneColumn = 'phone' } = req.body;

      send_interval = Number(send_interval) ?? 3;

      // msg = validator.escape(msg);
      // msg = validator.trim(msg);

      if (!req.file || !msg)
        return res.status(400).json({
          success: false,
          error: 'No file uploaded',
        });

      const filePath = req.file.path;

      const validation = await CSVProcessor.validateTemplateMessageCSV(
        filePath,
        msg,
      );

      if (!validation.success) {
        fs.unlinkSync(filePath);
        return res.status(400).json({
          success: false,
          error: validation.error,
        });
      }

      if (!validation.validation.isValid) {
        fs.unlinkSync(filePath);
        return res.status(400).json({
          success: false,
          error: 'Template variables not found in CSV',
          details: {
            missing: validation.validation.missing,
            avail: validation.validation.avail,
          },
        });
      }

      const result = await CSVProcessor.processCSV(filePath, phoneColumn);

      if (!result.success) {
        fs.unlinkSync(filePath);
        return res.status(400).json({
          success: false,
          error: result.error,
        });
      }

      const sendResults = [];
      for (const numbers of result.numbers) {
        try {
          const new_msg = TemplateParser.parseTemplate(msg, numbers.rowData);
          const msgResult = await req.whatsapp.sendMsg(
            numbers.formatted,
            new_msg,
          );

          sendResults.push({
            success: true,
            number: numbers.formatted,
            message: new_msg,
            ...msgResult,
          });

          console.log('Message sent for ' + numbers.formatted);

          await new Promise((resolve) =>
            setTimeout(resolve, 1000 * send_interval),
          );
        } catch (sendError) {
          sendResults.push({
            success: false,
            number: numbers.formatted,
            error: sendError.error,
          });
        }
      }

      res.json({
        success: true,
        summary: {
          totalNumbers: result.numbers.length,
          successful: sendResults.filter((r) => r.success).length,
          failed: sendResults.filter((r) => !r.success).length,
        },
        details: sendResults,
      });
    } catch (error) {
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      res.status(500).json({
        success: false,
        error: error.message,
      });
    }
  }
}

module.exports = new SendWA();
