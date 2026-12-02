// ===== 8. קלמרק -> Airtable =====
// קלמרק שולח לכאן הודעה בכל פעם שלקוח קובע תור, ובכל פעם שיש תשלום בקופה.
// הקוד מוצא את הלקוח ב-Airtable לפי הטלפון (או פותח כרטיס חדש) ומעדכן אותו.
//
// הכתובת שקלמרק שולח אליה נוצרת ב"פריסה" (Deploy) של הפרויקט כ-Web app.
// בסוף הכתובת מוסיפים ?key=<הערך של CALMARK_KEY מ-Script Properties>,
// כדי שרק קלמרק יוכל לעדכן את הטבלה.

const SOURCE_CALMARK = 'קלמרק';
const STATUS_BOOKED = 'קבע תור';
const STATUS_PAID = 'שילם';
const FIELD_NEXT_APPOINTMENT = 'תור אחרון';
const FIELD_LAST_PAYMENT = 'תשלום אחרון';

/** Google מפעילה את הפונקציה הזו כשמגיעה בקשה לכתובת ה-Web app. השם חייב להיות doPost. */
function doPost(e) {
  try {
    const key = getConfig_().CALMARK_KEY;
    if (!key || !e || !e.parameter || e.parameter.key !== key) {
      console.error('קלמרק: התקבלה בקשה בלי מפתח נכון - לא טופלה');
      return textResponse_('forbidden');
    }
    const data = JSON.parse(e.postData.contents);
    // שומרים את ההודעה האחרונה, כדי שאפשר יהיה לראות מה קלמרק שלח בפועל
    PropertiesService.getScriptProperties().setProperty('calmark_last', e.postData.contents.slice(0, 5000));
    handleCalmark_(data);
    return textResponse_('ok');
  } catch (err) {
    console.error('קלמרק: שגיאה - ' + err);
    return textResponse_('error');
  }
}

function textResponse_(text) {
  return ContentService.createTextOutput(text);
}

function handleCalmark_(data) {
  const phone = normalizePhone_(data.CustomerPhone);
  const name = data.CustomerFullName || '';
  if (!phone) {
    console.error('קלמרק: אין טלפון בהודעה: ' + JSON.stringify(data));
    return;
  }

  let record = findContactByPhone_(phone);
  if (!record) {
    record = createContactFrom_(name, phone, SOURCE_CALMARK);
  }

  const fields = {};
  if (data.StartDate) {
    // הודעה על קביעת תור
    fields[FIELD_STATUS] = STATUS_BOOKED;
    fields[FIELD_NEXT_APPOINTMENT] = data.StartDate +
      (data.SelectedServices ? ' | ' + data.SelectedServices : '') +
      (data.EmployeeName ? ' | ' + data.EmployeeName : '');
    console.log('קלמרק: ' + phone + ' קבע תור ל-' + data.StartDate);
  } else if (data.Total !== undefined) {
    // הודעה על תשלום בקופה
    fields[FIELD_STATUS] = STATUS_PAID;
    fields[FIELD_LAST_PAYMENT] = (data.CreateDate || '') + ' | ' + data.Total + ' ש"ח' +
      (data.SelectedItems ? ' | ' + data.SelectedItems : '');
    console.log('קלמרק: ' + phone + ' שילם ' + data.Total);
  } else {
    console.log('קלמרק: סוג הודעה לא מוכר: ' + JSON.stringify(data));
    return;
  }
  updateContact_(record.id, fields);
}

/** 050-1234567 / +972501234567 / 0501234567  ->  972501234567 (כמו שהבוט שומר) */
function normalizePhone_(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.indexOf('972') === 0) return digits;
  if (digits.indexOf('0') === 0) return '972' + digits.slice(1);
  return digits;
}


// ===== בדיקות לקלמרק - מריצים ידנית מהעורך =====

/** מדמה הודעה מקלמרק על קביעת תור (על המספר שב-OWNER_PHONE). */
function testCalmarkBooking() {
  handleCalmark_({
    CustomerFullName: 'בדיקה קלמרק',
    CustomerPhone: localPhone_(getConfig_().OWNER_PHONE),
    SelectedServices: 'אימון אופני אינפרא אדום',
    StartDate: '10/12/2026 19:00',
    EmployeeName: 'גיטי',
  });
  console.log('הבדיקה הסתיימה - בדקו את הכרטיס ב-Airtable');
}

/** מדמה הודעה מקלמרק על תשלום בקופה. */
function testCalmarkPayment() {
  handleCalmark_({
    CustomerFullName: 'בדיקה קלמרק',
    CustomerPhone: localPhone_(getConfig_().OWNER_PHONE),
    SelectedItems: 'שיעור ניסיון',
    Total: 50,
    CreateDate: '10/12/2026 19:50',
  });
  console.log('הבדיקה הסתיימה - בדקו את הכרטיס ב-Airtable');
}

/** מציג מה קלמרק שלח בפעם האחרונה (שימושי אם משהו לא מתעדכן). */
function showLastCalmark() {
  console.log(PropertiesService.getScriptProperties().getProperty('calmark_last') || 'עדיין לא הגיעה הודעה מקלמרק');
}
