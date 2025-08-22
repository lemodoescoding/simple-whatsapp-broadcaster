const validator = require('validator');

class PhoneFormatter {
  static formatToWhatsapp(phoneNumber, initialCode) {
    if (!phoneNumber || typeof phoneNumber !== 'string') {
      throw new Error('Phone number must be a string');
    }

    phoneNumber = validator.escape(phoneNumber);
    phoneNumber = validator.trim(phoneNumber);

    if (phoneNumber.startsWith('+')) {
      phoneNumber = phoneNumber.substring(1);
    }

    phoneNumber = phoneNumber.replace(/\D/g, '');
    if (phoneNumber.startsWith('0')) {
      phoneNumber = initialCode + phoneNumber.substring(1);
    }

    if (phoneNumber.startsWith(initialCode)) {
      return phoneNumber + '@c.us';
    } else {
      phoneNumber = `${initialCode}${phoneNumber}`;
      return phoneNumber + '@c.us';
    }
  }

  static simpleFormat(phoneNumber, initialCode) {
    return phoneNumber.replace(/\D/g, initialCode) + '@c.us';
  }
}

module.exports = PhoneFormatter;
