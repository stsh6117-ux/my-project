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
