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
  return createContactFrom_(name, phone, SOURCE_WHATSAPP);
}

function createContactFrom_(name, phone, source) {
  const fields = {};
  fields[FIELD_NAME] = name || phone;
  fields[FIELD_PHONE] = phone;
  fields[FIELD_SOURCE] = source;
  fields[FIELD_STATUS] = STATUS_NEW_LEAD;
  const result = airtable_('POST', '', { records: [{ fields: fields }], typecast: true });
  console.log('נוצר ליד חדש ב-Airtable: ' + phone);
  return result.records[0];
}

function updateContact_(recordId, fields) {
  airtable_('PATCH', '', { records: [{ id: recordId, fields: fields }], typecast: true });
  console.log('עודכן כרטיס ב-Airtable: ' + recordId);
}
