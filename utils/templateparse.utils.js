class TemplateParser {
  static parseTemplate(message, rowData) {
    if (!message || typeof message !== 'string') return message;

    return message.replace(/{([^}]+)}/g, (match, columnName) => {
      const cleanColumnName = columnName.trim();

      if (rowData[cleanColumnName] !== undefined) {
        return rowData[cleanColumnName];
      }

      const lowerColumnName = cleanColumnName.toLowerCase();
      for (const key in rowData) {
        if (key.toLowerCase() === lowerColumnName) {
          return rowData[key];
        }
      }

      return match;
    });
  }

  static extractVariables(message) {
    if (!message || typeof message !== 'string') return [];

    const variables = [];
    const regex = /{([^}]+)}/g;

    let match;

    while ((match = regex.exec(message)) != null) {
      variables.push(match[1].trim());
    }

    return [...new Set(variables)];
  }

  static validateTemplate(message, csvHeaders) {
    const variables = this.extractVariables(message);
    const missing = [];
    const avail = [];

    const headerSet = new Set(csvHeaders.map((header) => header.toLowerCase()));

    for (const variable of variables) {
      const found = csvHeaders.some((header) => header === variable);

      if (!found) {
        missing.push(variable);
      } else {
        avail.push(variable);
      }
    }

    return {
      isValid: missing.length === 0,
      variables: variables,
      missing: missing,
      avail: avail,
      csvHeaders: csvHeaders,
    };
  }
}

module.exports = TemplateParser;
