/**
 * בוט וואטסאפ - גרסה 2
 * -------------------------------------------------------------
 * מה הקוד עושה:
 *   1. כל דקה בודק ב-Green API אם הגיעו הודעות וואטסאפ חדשות.
 *   2. מי שפונה בפעם הראשונה מקבל תפריט:
 *        1 - פנייה אישית לגיטי  -> הבוט שותק בשיחה הזו מעכשיו והלאה.
 *        2 - מידע על האופניים   -> נפתח ליד ב-Airtable, והבוט עונה על שאלות.
 *   3. את התשובות כותב Claude, רק מתוך דף המידע (קובץ knowledge).
 *   4. בחירת חבילה נרשמת ב-Airtable, ובעלת העסק מקבלת הודעת וואטסאפ.
 *   5. שאלות רפואיות/אישיות מועברות לבעלת העסק.
 *   6. אם בעלת העסק עונה בעצמה ללקוח מהטלפון - הבוט שותק בשיחה הזו 24 שעות.
 *
 * המפתחות אינם כתובים כאן. הם נשמרים בהגדרות הפרויקט:
 *   Project Settings > Script Properties
 */

// ===== הגדרות שאפשר לשנות =====

const BOOKING_LINK = 'https://calmark.io/p/vvxgU';

// {name} יוחלף בשם שמופיע בוואטסאפ של הפונה
const MENU_MESSAGE =
  'שלום {name}, תודה שפניתם אלינו!\n' +
  'במה נוכל לעזור?\n\n' +
  '1 - פנייה אישית לגיטי וירצברגר\n' +
  '2 - מידע על אופני האינפרא אדום\n\n' +
  'נא להשיב במספר 1 או 2.';

const PRIVATE_MESSAGE =
  'תודה! ההודעה תועבר לגיטי, והיא תחזור אליכם בהקדם.';

const INFO_START_MESSAGE =
  'מעולה! אפשר לשאול כאן כל שאלה על האימונים, המחירים, הכתובת ושעות הפעילות.\n' +
  'לצפייה בחבילות ובחירת חבילה - כתבו "חבילות".\n' +
  'לקביעת תור: ' + BOOKING_LINK;

const FORWARDED_MESSAGE =
  'שאלה חשובה - בעלת העסק תשמח לענות לכם על כך אישית. העברנו אליה את הפנייה.';

const ERROR_MESSAGE =
  'תודה על ההודעה! נציג/ה יחזרו אליכם בהקדם.';

// החבילות - המספרים הם מה שהלקוח מקליד
const PACKAGES = {
  1: '12 אימונים + אימון 13 במתנה - 1,080 ש"ח',
  2: '10 אימונים - 1,000 ש"ח',
  3: 'מנוי 4 אימונים בחודש - 350 ש"ח לחודש (מינימום 3 חודשים)',
  4: 'מנוי 8 אימונים בחודש - 640 ש"ח לחודש (מינימום 3 חודשים)',
  5: 'שיעור ניסיון - 50 ש"ח',
  6: 'שיעור יחידני - 120 ש"ח',
};

// שמות הטבלה והשדות ב-Airtable - בדיוק כפי שהם כתובים בבסיס
const TABLE_CONTACTS = 'אנשי קשר';
const FIELD_NAME = 'שם';
const FIELD_PHONE = 'טלפון';
const FIELD_SOURCE = 'מקור';
const FIELD_STATUS = 'סטטוס';
const FIELD_PACKAGE = 'חבילה מבוקשת';
const SOURCE_WHATSAPP = 'וואטסאפ';
const STATUS_NEW_LEAD = 'ליד חדש';
const STATUS_CHOSE_PACKAGE = 'בחר חבילה - ממתין לתשלום';

// כמה שעות הבוט שותק בשיחה אחרי שבעלת העסק ענתה בה בעצמה
const OWNER_TAKEOVER_HOURS = 24;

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
  if (!body) return;

  // בעלת העסק כתבה בעצמה מהטלפון לאחד הלקוחות -> הבוט שותק בשיחה הזו
  if (body.typeWebhook === 'outgoingMessageReceived') {
    const outChat = body.senderData && body.senderData.chatId;
    if (outChat && outChat.endsWith('@c.us')) {
      const outPhone = outChat.replace('@c.us', '');
      const s = getState_(outPhone);
      s.pausedUntil = Date.now() + OWNER_TAKEOVER_HOURS * 3600 * 1000;
      saveState_(outPhone, s);
      console.log('בעלת העסק ענתה ל-' + outPhone + ' - הבוט שותק בשיחה הזו');
    }
    return;
  }

  if (body.typeWebhook !== 'incomingMessageReceived') return;

  const chatId = body.senderData.chatId;  // לדוגמה 972501234567@c.us
  if (!chatId.endsWith('@c.us')) return;  // מתעלמים מקבוצות

  const phone = chatId.replace('@c.us', '');
  const name = body.senderData.senderName || '';
  const text = getMessageText_(body.messageData).trim();
  console.log('הודעה מ-' + phone + ': ' + text);

  const state = getState_(phone);

  // שיחה פרטית (בחרו 1, או איש קשר מוכר) - הבוט לא מתערב
  if (state.stage === 'private') return;

  // בעלת העסק מטפלת כרגע בשיחה בעצמה
  if (state.pausedUntil && Date.now() < state.pausedUntil) return;

  // פנייה ראשונה - שולחים תפריט
  if (!state.stage) {
    reply_(chatId, MENU_MESSAGE.replace('{name}', name).replace(' ,', ','));
    saveState_(phone, { stage: 'menu' });
    return;
  }

  // מחכים לבחירה 1 או 2
  if (state.stage === 'menu') {
    if (text === '1') {
      reply_(chatId, PRIVATE_MESSAGE);
      saveState_(phone, { stage: 'private' });
    } else if (text === '2') {
      reply_(chatId, INFO_START_MESSAGE);
      saveState_(phone, { stage: 'bot' });
      saveLead_(name, phone, null);
    } else {
      reply_(chatId, 'נא להשיב במספר 1 או 2 בלבד:\n\n' +
        '1 - פנייה אישית לגיטי וירצברגר\n' +
        '2 - מידע על אופני האינפרא אדום');
    }
    return;
  }

  // שלב השאלות והתשובות - Claude עונה
  if (state.stage === 'bot') {
    answerWithClaude_(chatId, phone, name, text);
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

/** שולח הודעה ללקוח וגם רושם אותה ביומן (כדי לראות בבדיקות מה נשלח). */
function reply_(chatId, message) {
  console.log('תשובת הבוט: ' + message);
  sendMessage_(chatId, message);
}


// ===== 3. בחירת חבילה והעברה לבעלת העסק =====

function choosePackage_(chatId, phone, name, number) {
  const pkg = PACKAGES[number];
  if (!pkg) return 'מספר החבילה לא תקין. נא לבחור מספר בין 1 ל-6.';

  saveLead_(name, phone, pkg);
  notifyOwner_('בקשת חבילה חדשה מהבוט\n' +
    'שם: ' + (name || '-') + '\n' +
    'טלפון: ' + localPhone_(phone) + '\n' +
    'חבילה: ' + pkg);

  return 'תודה! נרשמה בקשה ל: ' + pkg + '\n' +
    'בעלת העסק תיצור אתכם קשר להשלמת התשלום ' +
    '(אשראי עד 4 תשלומים, או מזומן עד 2 תשלומים).\n' +
    'לקביעת תור: ' + BOOKING_LINK;
}

function forwardToOwner_(phone, name, summary) {
  notifyOwner_('שאלה מלקוח שהבוט העביר אלייך\n' +
    'שם: ' + (name || '-') + '\n' +
    'טלפון: ' + localPhone_(phone) + '\n' +
    'נושא: ' + summary);
  return FORWARDED_MESSAGE;
}

function notifyOwner_(message) {
  const owner = getConfig_().OWNER_PHONE;
  if (!owner) {
    console.error('OWNER_PHONE לא הוגדר - לא נשלחה הודעה לבעלת העסק');
    return;
  }
  reply_(owner + '@c.us', message);
}

/** 972501234567 -> 0501234567 (נוח יותר לקריאה) */
function localPhone_(phone) {
  return phone.indexOf('972') === 0 ? '0' + phone.slice(3) : phone;
}

/** פותח ליד ב-Airtable (אם אין), ואם נבחרה חבילה - מעדכן אותה. */
function saveLead_(name, phone, pkg) {
  if (!hasAirtable_()) return;
  try {
    let record = findContactByPhone_(phone);
    if (!record) record = createContact_(name, phone);
    if (pkg && record) {
      const fields = {};
      fields[FIELD_PACKAGE] = pkg;
      fields[FIELD_STATUS] = STATUS_CHOSE_PACKAGE;
      updateContact_(record.id, fields);
    }
  } catch (err) {
    console.error('שגיאה ב-Airtable: ' + err);
  }
}


// ===== 4. מצב השיחה של כל לקוח =====
// נשמר ב-Script Properties תחת המפתח st_<טלפון>

function getState_(phone) {
  const raw = PropertiesService.getScriptProperties().getProperty('st_' + phone);
  return raw ? JSON.parse(raw) : {};
}

function saveState_(phone, state) {
  PropertiesService.getScriptProperties().setProperty('st_' + phone, JSON.stringify(state));
}
