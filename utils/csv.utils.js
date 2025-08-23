const fs = require('fs');
const PhoneFormatter = require('./phoneFormatter.utils');
const TemplateParser = require('./templateparse.utils');

class CSVProcessor {
  static async readCSV(filepath) {
    return new Promise((resolve, reject) => {
      fs.readFile(filepath, 'utf8', (err, data) => {
        if (err) {
          return reject(new Error('Failed to read CSV file: ' + err.message));
        }

        try {
          const results = this.parseCSV(data);
          resolve(results);
        } catch (parseErr) {
          reject(parseErr);
        }
      });
    });
  }

  static parseCSV(csvData) {
    const lines = csvData.split('\n').filter((line) => line.trim() !== '');

    if (lines.length == 0) {
      throw new Error('CSV file is empty');
    }

    const headers = lines[0].split(',').map((header) => header.trim());

    const results = [];

    for (let i = 1; i < lines.length; ++i) {
      const line = lines[i].trim();

      if (!line) continue;

      const values = this.parseCSVLine(line);
      const row = {};

      for (let j = 0; j < headers.length; ++j) {
        if (j < values.length) {
          row[headers[j]] = values[j].trim();
        } else {
          row[headers[j]] = '';
        }
      }

      results.push(row);
    }

    return results;
  }

  static parseCSVLine(line) {
    const values = [];
    let current = '';
    let inQuotes = false;
    let quoteChar = '';

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if ((char === '"' || char === "'") && !inQuotes) {
        inQuotes = true;
        quoteChar = char;
      } else if (char === quoteChar && inQuotes) {
        if (i + 1 < line.length && line[i + 1] === quoteChar) {
          current += char;
          i++;
        } else {
          inQuotes = false;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current);
        current = '';
      } else {
        current += char;
      }
    }

    values.push(current);
    return values;
  }

  static extractPhoneNumbers(csvData, phoneColumn = 'phone') {
    const phoneNumbers = [];

    for (const row of csvData) {
      if (row[phoneColumn]) {
        try {
          const formattedPh = PhoneFormatter.formatToWhatsapp(
            row[phoneColumn],
            '62',
          );
          phoneNumbers.push({
            original: row[phoneColumn],
            formatted: formattedPh,
            rowData: row,
          });
        } catch (err) {
          console.warn(
            'Skipping invalid phone number: ' +
              row[phoneColumn] +
              ' - ' +
              err.message,
          );
        }
      }
    }

    return phoneNumbers;
  }

  static async processCSV(filePath, phoneColumn = 'phone') {
    try {
      const csvData = await this.readCSV(filePath);
      const phoneNumbers = this.extractPhoneNumbers(csvData, phoneColumn);

      return {
        success: true,
        totalRows: csvData.length,
        validNumbers: phoneNumbers.length,
        invalidNumbers: csvData.length - phoneNumbers.length,
        numbers: phoneNumbers,
      };
    } catch (err) {
      return {
        success: false,
        error: err.message,
      };
    }
  }

  static async processUploadedCSV(filePath, phoneColumn = 'phone') {
    try {
      const csvData = await this.readCSV(filePath);
      const phoneNumbers = this.extractPhoneNumbers(csvData, phoneColumn);

      return {
        success: true,
        totalRows: csvData.length,
        validNumbers: phoneNumbers.length,
        invalidNumbers: csvData.length - phoneNumbers.length,
        numbers: phoneNumbers,
        filePath: filePath,
      };
    } catch (err) {
      return {
        success: false,
        error: err.message,
        filePath: filePath,
      };
    }
  }

  static async getCSVHeaders(filePath) {
    return new Promise((resolve, reject) => {
      fs.readFile(filePath, 'utf8', (err, data) => {
        if (err)
          return reject(new Error('Failed to read CSV file: ' + err.message));

        const lines = data.split('\n').filter((line) => line.trim() !== '');

        if (lines.length === 0) return reject(new Error('CSV file is empty'));

        const headers = lines[0].split(',').map((header) => header.trim());
        resolve(headers);
      });
    });
  }

  static async getCSVHeadersFile(filePath) {
    const csvData = await this.readCSV(filePath);
    if (csvData.length === 0) return [];

    return Object.keys(csvData[0]);
  }

  static async validateTemplateMessageCSV(filePath, message) {
    try {
      const headers = await this.getCSVHeadersFile(filePath);
      const validation = TemplateParser.validateTemplate(message, headers);

      return {
        success: true,
        validation: validation,
        headers: headers,
      };
    } catch (err) {
      return {
        success: false,
        error: err.message,
      };
    }
  }
}

module.exports = CSVProcessor;
