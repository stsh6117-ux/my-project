/**
 * בוט וואטסאפ - גרסה 1
 * -------------------------------------------------------------
 * מה הקוד עושה:
 *   1. כל דקה בודק ב-Green API אם הגיעו הודעות וואטסאפ חדשות.
 *   2. מי שפונה בפעם הראשונה מקבל הודעת ברוכים הבאים.
 *   3. אם הוגדר מפתח Airtable - פותח לו כרטיס בטבלת "אנשי קשר"
 *      (סטטוס "ליד חדש", מקור "וואטסאפ"). אם כבר קיים - לא נוצרת כפילות.
 *
 * המפתחות אינם כתובים כאן. הם נשמרים בהגדרות הפרויקט:
 *   Project Settings > Script Properties
 */

// ===== הגדרות שאפשר לשנות =====

// הודעת הפתיחה. {name} יוחלף בשם שמופיע בוואטסאפ של הפונה.
const WELCOME_MESSAGE =
  'שלום {name}\n' +
  'תודה שפניתם אלינו!\n' +
  'קיבלנו את ההודעה, ונציג/ה יחזרו אליכם בהקדם.';

// שמות הטבלה והשדות ב-Airtable - בדיוק כפי שהם כתובים בבסיס
const TABLE_CONTACTS = 'אנשי קשר';
const FIELD_NAME = 'שם';
const FIELD_PHONE = 'טלפון';
const FIELD_SOURCE = 'מקור';
const FIELD_STATUS = 'סטטוס';
const SOURCE_WHATSAPP = 'וואטסאפ';
const STATUS_NEW_LEAD = 'ליד חדש';

// כמה שניות לכל היותר הבדיקה רצה בכל הפעלה (ההפעלה הבאה תתחיל בעוד דקה)
const MAX_RUN_SECONDS = 50;


// ===== 1. הפונקציה הראשית - רצה כל דקה =====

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

  // קודם עונים ללקוח, ורק אחר כך רושמים ב-Airtable,
  // כדי שתקלה ב-Airtable לא תמנע את הודעת הפתיחה
  if (isNew) {
    sendMessage_(chatId, WELCOME_MESSAGE.replace('{name}', name).replace('  ', ' '));
    console.log('נשלחה הודעת פתיחה ל-' + phone);
  }

  if (hasAirtable_()) {
    try {
      const existing = findContactByPhone_(phone);
      if (!existing) createContact_(name, phone);
    } catch (err) {
      console.error('שגיאה ב-Airtable: ' + err);
    }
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
