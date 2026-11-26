// ===== 3. Green API (וואטסאפ) =====

function greenApi_(method, action, suffix) {
  const p = getConfig_();
  const url = p.GREEN_API_URL.replace(/\/$/, '') +
    '/waInstance' + p.GREEN_ID_INSTANCE + '/' + action + '/' + p.GREEN_API_TOKEN + (suffix || '');
  const response = UrlFetchApp.fetch(url, { method: method, muteHttpExceptions: true });
  const code = response.getResponseCode();
  const text = response.getContentText();
  if (code !== 200) throw new Error('Green API ' + action + ' החזיר ' + code + ': ' + text);
  return text && text !== 'null' ? JSON.parse(text) : null;
}

function sendMessage_(chatId, message) {
  const p = getConfig_();
  const url = p.GREEN_API_URL.replace(/\/$/, '') +
    '/waInstance' + p.GREEN_ID_INSTANCE + '/sendMessage/' + p.GREEN_API_TOKEN;
  const response = UrlFetchApp.fetch(url, {
    method: 'POST',
    contentType: 'application/json',
    payload: JSON.stringify({ chatId: chatId, message: message }),
    muteHttpExceptions: true,
  });
  if (response.getResponseCode() !== 200) {
    console.error('שליחת הודעה נכשלה: ' + response.getContentText());
  }
}


// ===== 4. Airtable =====

function hasAirtable_() {
  const p = getConfig_();
  return Boolean(p.AIRTABLE_TOKEN && p.AIRTABLE_BASE_ID);
}

function airtable_(method, query, payload) {
  const p = getConfig_();
  const url = 'https://api.airtable.com/v0/' + p.AIRTABLE_BASE_ID + '/' +
    encodeURIComponent(TABLE_CONTACTS) + (query || '');
  const options = {
    method: method,
    headers: { Authorization: 'Bearer ' + p.AIRTABLE_TOKEN },
    muteHttpExceptions: true,
  };
  if (payload) {
    options.contentType = 'application/json';
    options.payload = JSON.stringify(payload);
  }
  const response = UrlFetchApp.fetch(url, options);
  if (response.getResponseCode() !== 200) {
    throw new Error('Airtable החזיר ' + response.getResponseCode() + ': ' + response.getContentText());
  }
  return JSON.parse(response.getContentText());
}

function findContactByPhone_(phone) {
  const formula = '{' + FIELD_PHONE + "}='" + phone + "'";
  const result = airtable_('GET', '?maxRecords=1&filterByFormula=' + encodeURIComponent(formula));
  return result.records.length ? result.records[0] : null;
}

function createContact_(name, phone) {
  const fields = {};
  fields[FIELD_NAME] = name || phone;
  fields[FIELD_PHONE] = phone;
  fields[FIELD_SOURCE] = SOURCE_WHATSAPP;
  fields[FIELD_STATUS] = STATUS_NEW_LEAD;
  airtable_('POST', '', { records: [{ fields: fields }], typecast: true });
  console.log('נוצר ליד חדש ב-Airtable: ' + phone);
}
