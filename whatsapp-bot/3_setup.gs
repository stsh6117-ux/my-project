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
