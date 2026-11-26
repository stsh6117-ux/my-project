/**
 * בוט וואטסאפ – גרסה 1
 * -------------------------------------------------------------
 * מה הקוד עושה:
 *   1. כל דקה בודק ב-Green API אם הגיעו הודעות וואטסאפ חדשות.
 *   2. מי שפונה בפעם הראשונה מקבל הודעת ברוכים הבאים.
 *   3. אם הוגדר מפתח Airtable – פותח לו כרטיס בטבלת "אנשי קשר"
 *      (סטטוס "ליד חדש", מקור "וואטסאפ"). אם כבר קיים – לא נוצרת כפילות.
 *
 * המפתחות אינם כתובים כאן. הם נשמרים בהגדרות הפרויקט:
 *   Project Settings ← Script Properties
 */

// ===== הגדרות שאפשר לשנות =====

// הודעת הפתיחה. {name} יוחלף בשם שמופיע בוואטסאפ של הפונה.
const WELCOME_MESSAGE =
  'שלום {name} 👋\n' +
  'תודה שפניתם אלינו!\n' +
  'קיבלנו את ההודעה, ונציג/ה יחזרו אליכם בהקדם.';

// שמות הטבלה והשדות ב-Airtable – בדיוק כפי שהם כתובים בבסיס
const TABLE_CONTACTS = 'אנשי קשר';
const FIELD_NAME = 'שם';
const FIELD_PHONE = 'טלפון';
const FIELD_SOURCE = 'מקור';
const FIELD_STATUS = 'סטטוס';
const SOURCE_WHATSAPP = 'וואטסאפ';
const STATUS_NEW_LEAD = 'ליד חדש';

// כמה שניות לכל היותר הבדיקה רצה בכל הפעלה (ההפעלה הבאה תתחיל בעוד דקה)
const MAX_RUN_SECONDS = 50;


// ===== 1. הפונקציה הראשית – רצה כל דקה =====

function checkMessages() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return; // הפעלה קודמת עדיין רצה
  try {
    const started = Date.now();
    while ((Date.now() - started) / 1000 < MAX_RUN_SECONDS) {
      const notification = greenApi_('GET', 'receiveNotification', '?receiveTimeout=5');
      if (!notification) break; // אין הודעות חדשות

      try {
        handleNotification_(notification.body);
      } catch (err) {
        console.error('שגיאה בטיפול בהודעה: ' + err);
      }
      // מוחקים מהתור בכל מקרה, כדי שאותה הודעה לא תטופל שוב ושוב
      greenApi_('DELETE', 'deleteNotification', '/' + notification.receiptId);
    }
  } finally {
    lock.releaseLock();
  }
}


// ===== 2. טיפול בהודעה אחת =====

function handleNotification_(body) {
  if (!body || body.typeWebhook !== 'incomingMessageReceived') return;

  const chatId = body.senderData.chatId;  // לדוגמה 972501234567@c.us
  if (!chatId.endsWith('@c.us')) return;  // מתעלמים מקבוצות

  const phone = chatId.replace('@c.us', '');
  const name = body.senderData.senderName || '';
  const text = getMessageText_(body.messageData);

  console.log('הודעה מ-' + phone + ': ' + text);

  const isNew = rememberContact_(phone);

  if (hasAirtable_()) {
    const existing = findContactByPhone_(phone);
    if (!existing) createContact_(name, phone);
  }

  if (isNew) {
    sendMessage_(chatId, WELCOME_MESSAGE.replace('{name}', name).replace('  ', ' '));
  }
}

function getMessageText_(messageData) {
  if (!messageData) return '';
  if (messageData.typeMessage === 'textMessage') {
    return messageData.textMessageData.textMessage;
  }
  if (messageData.typeMessage === 'extendedTextMessage') {
    return messageData.extendedTextMessageData.text;
  }
  return '[' + messageData.typeMessage + ']'; // תמונה, הקלטה וכדומה
}

/** מחזיר true אם זו הפעם הראשונה שהמספר הזה פונה. */
function rememberContact_(phone) {
  const props = PropertiesService.getScriptProperties();
  const key = 'seen_' + phone;
  if (props.getProperty(key)) return false;
  props.setProperty(key, new Date().toISOString());
  return true;
}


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


// ===== 5. הגדרות ובדיקות – מריצים ידנית מהעורך =====

function getConfig_() {
  return PropertiesService.getScriptProperties().getProperties();
}

/** בדיקה: האם המפתחות הוכנסו והחיבורים עובדים. */
function testSetup() {
  const p = getConfig_();
  ['GREEN_API_URL', 'GREEN_ID_INSTANCE', 'GREEN_API_TOKEN'].forEach(function (key) {
    console.log(key + ': ' + (p[key] ? '✓ קיים' : '✗ חסר!'));
  });

  const state = greenApi_('GET', 'getStateInstance');
  console.log('מצב הוואטסאפ: ' + state.stateInstance + ' (צריך להיות authorized)');

  if (hasAirtable_()) {
    airtable_('GET', '?maxRecords=1');
    console.log('Airtable: ✓ החיבור עובד');
  } else {
    console.log('Airtable: עדיין לא הוגדר – הבוט יעבוד בינתיים בלי לרשום לידים');
  }
}

/** מפעיל את הבדיקה האוטומטית כל דקה. מריצים פעם אחת בלבד. */
function startBot() {
  stopBot();
  ScriptApp.newTrigger('checkMessages').timeBased().everyMinutes(1).create();
  console.log('הבוט הופעל ✓ – בודק הודעות כל דקה');
}

/** עוצר את הבוט. */
function stopBot() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'checkMessages') ScriptApp.deleteTrigger(t);
  });
  console.log('הבוט נעצר');
}
