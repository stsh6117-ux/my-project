// ===== 5. הגדרות ובדיקות - מריצים ידנית מהעורך =====

function getConfig_() {
  return PropertiesService.getScriptProperties().getProperties();
}

/** בדיקה: האם המפתחות הוכנסו והחיבורים עובדים. */
function testSetup() {
  const p = getConfig_();
  ['GREEN_API_URL', 'GREEN_ID_INSTANCE', 'GREEN_API_TOKEN'].forEach(function (key) {
    console.log(key + ': ' + (p[key] ? 'OK קיים' : 'חסר!'));
  });

  const state = greenApi_('GET', 'getStateInstance');
  console.log('מצב הוואטסאפ: ' + state.stateInstance + ' (צריך להיות authorized)');

  if (hasAirtable_()) {
    airtable_('GET', '?maxRecords=1');
    console.log('Airtable: OK החיבור עובד');
  } else {
    console.log('Airtable: עדיין לא הוגדר - הבוט יעבוד בינתיים בלי לרשום לידים');
  }

  console.log('ANTHROPIC_API_KEY: ' + (p.ANTHROPIC_API_KEY ? 'OK קיים' : 'חסר!'));
  console.log('OWNER_PHONE: ' + (p.OWNER_PHONE ? 'OK קיים' : 'חסר!'));
}

/** מפעיל את הבדיקה האוטומטית כל דקה. מריצים פעם אחת בלבד. */
function startBot() {
  stopBot();
  ScriptApp.newTrigger('checkMessages').timeBased().everyMinutes(1).create();
  console.log('הבוט הופעל OK - בודק הודעות כל דקה');
}

/** עוצר את הבוט. */
function stopBot() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'checkMessages') ScriptApp.deleteTrigger(t);
  });
  console.log('הבוט נעצר');
}

// ===== בדיקות בלי לבקש מאף אחד לשלוח הודעה =====
// מדמות הודעה נכנסת מהמספר שב-OWNER_PHONE. התשובות נשלחות לוואטסאפ שלו,
// וגם מופיעות ביומן הביצוע (שורות "תשובת הבוט").
//
// סדר בדיקה מומלץ:
//   1. testReset        - מתחילים שיחה חדשה
//   2. testSend         - עם TEST_TEXT = 'שלום'   -> אמור להגיע תפריט
//   3. testSend         - עם TEST_TEXT = '2'      -> הודעת פתיחה + ליד ב-Airtable
//   4. testSend         - עם שאלה, למשל 'כמה זמן אימון?'
//   5. testSend         - עם 'חבילות', ואחר כך עם '5'

// כאן כותבים את ההודעה לבדיקה, שומרים (Ctrl+S) ומריצים testSend
const TEST_TEXT = 'שלום';

function testSend() {
  const phone = getConfig_().OWNER_PHONE;
  handleNotification_({
    typeWebhook: 'incomingMessageReceived',
    senderData: { chatId: phone + '@c.us', senderName: 'בדיקה' },
    messageData: { typeMessage: 'textMessage', textMessageData: { textMessage: TEST_TEXT } },
  });
}

/** מוחק את מצב השיחה והזיכרון של מספר הבדיקה - כאילו פונה חדש. */
function testReset() {
  const phone = getConfig_().OWNER_PHONE;
  PropertiesService.getScriptProperties().deleteProperty('st_' + phone);
  CacheService.getScriptCache().remove('h_' + phone);
  console.log('השיחה של ' + phone + ' אופסה');
}


// ===== אנשי קשר מוכרים - הבוט לא ישלח להם תפריט =====
// כותבים כאן מספרים של משפחה, חברים וספקים (בפורמט 972, בלי 0 בהתחלה),
// שומרים ומריצים addKnownContacts פעם אחת. אפשר להוסיף ולהריץ שוב.
const KNOWN_CONTACTS = [
  // '972501234567',
];

function addKnownContacts() {
  KNOWN_CONTACTS.forEach(function (phone) {
    saveState_(String(phone).trim(), { stage: 'private' });
  });
  console.log('נוספו ' + KNOWN_CONTACTS.length + ' אנשי קשר מוכרים');
}

/** מחזיר לקוח לבוט (למשל מי שלחץ 1 בטעות). כותבים את המספר כאן ומריצים. */
const RESET_PHONE = '';

function resetContact() {
  if (!RESET_PHONE) return console.log('נא לכתוב מספר ב-RESET_PHONE');
  PropertiesService.getScriptProperties().deleteProperty('st_' + RESET_PHONE);
  CacheService.getScriptCache().remove('h_' + RESET_PHONE);
  console.log('הלקוח ' + RESET_PHONE + ' יקבל שוב תפריט בהודעה הבאה');
}
