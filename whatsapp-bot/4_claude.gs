// ===== 6. Claude - כותב את התשובות ללקוחות =====

const CLAUDE_MODEL = 'claude-haiku-5-5';
const HISTORY_MESSAGES = 12;       // כמה הודעות אחרונות Claude "זוכר" מהשיחה
const HISTORY_HOURS = 6;           // אחרי כמה שעות בלי הודעות השיחה מתחילה מחדש

function buildSystemPrompt_() {
  return 'אתם נציג/ה וירטואלי/ת בוואטסאפ של סטודיו לאופני אינפרא אדום בבית שמש.\n' +
  'כללים:\n' +
  '- עונים רק מתוך דף המידע שלמטה. אסור להמציא מחירים, הנחות, מבצעים או פרטים שאינם בדף.\n' +
  '- כותבים בעברית, בלשון רבים ניטרלית ("אתם"), בקצרה (עד 5 שורות), בנימוס ובחום.\n' +
  '- זו הודעת וואטסאפ: בלי כותרות ובלי טבלאות. מותר להדגיש מילה עם *כוכביות*.\n' +
  '- כשמבקשים לראות חבילות או מחירים - מציגים את הרשימה הממוספרת הזו בדיוק, ומבקשים להשיב במספר:\n' +
  Object.keys(PACKAGES).map(function (n) { return n + ' - ' + PACKAGES[n]; }).join('\n') + '\n' +
  '- כשהלקוח בוחר חבילה בבירור (מספר אחרי הרשימה, או שם החבילה) - קוראים לכלי choose_package.\n' +
  '- כל שאלה רפואית, בריאותית או מצב אישי מיוחד - לא עונים לגופו של עניין, אלא קוראים לכלי forward_to_owner.\n' +
  '- שאלה על העסק שאין לה תשובה בדף - קוראים לכלי forward_to_owner.\n' +
  '- שאלות שאינן קשורות לסטודיו - עונים בנימוס שאפשר לעזור רק בנושאי הסטודיו.\n' +
  '- כשמתאים, מזכירים את הקישור לקביעת תור.\n\n' +
  '===== דף המידע =====\n' + getKnowledge_();
}

const CLAUDE_TOOLS = [
  {
    name: 'choose_package',
    description: 'רושם שהלקוח בחר חבילה ושולח הודעה לבעלת העסק. ' +
      'להשתמש רק כשהלקוח בחר בבירור חבילה אחת. המערכת שולחת ללקוח אישור בעצמה.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        package_number: { type: 'integer', enum: [1, 2, 3, 4, 5, 6], description: 'מספר החבילה מהרשימה' },
      },
      required: ['package_number'],
      additionalProperties: false,
    },
  },
  {
    name: 'forward_to_owner',
    description: 'מעביר את הפנייה לבעלת העסק: שאלה רפואית/בריאותית, מצב אישי מיוחד, ' +
      'או שאלה שאין לה תשובה בדף המידע. המערכת שולחת ללקוח הודעה בעצמה.',
    strict: true,
    input_schema: {
      type: 'object',
      properties: {
        summary: { type: 'string', description: 'תקציר קצר של השאלה, בעברית' },
      },
      required: ['summary'],
      additionalProperties: false,
    },
  },
];

/** מקבל הודעת לקוח, שואל את Claude, ושולח את התשובה. */
function answerWithClaude_(chatId, phone, name, text) {
  const history = getHistory_(phone);
  addToHistory_(history, 'user', text);

  let answer;
  try {
    const response = callClaude_(history);
    answer = handleClaudeResponse_(response, chatId, phone, name);
  } catch (err) {
    console.error('שגיאה ב-Claude: ' + err);
    answer = ERROR_MESSAGE;
  }

  reply_(chatId, answer);
  addToHistory_(history, 'assistant', answer);
  saveHistory_(phone, history);
}

function callClaude_(messages) {
  const key = getConfig_().ANTHROPIC_API_KEY;
  if (!key) throw new Error('ANTHROPIC_API_KEY לא הוגדר');

  const response = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    contentType: 'application/json',
    headers: {
      'x-api-key': key,
      'anthropic-version': '2026-10-21',
    },
    payload: JSON.stringify({
      model: CLAUDE_MODEL,
      max_tokens: 2000,
      output_config: { effort: 'low' },
      system: buildSystemPrompt_(),
      tools: CLAUDE_TOOLS,
      messages: messages,
    }),
    muteHttpExceptions: true,
  });
  const code = response.getResponseCode();
  if (code !== 200) throw new Error('Claude החזיר ' + code + ': ' + response.getContentText());
  return JSON.parse(response.getContentText());
}

/** מחזיר את הטקסט שיישלח ללקוח. אם Claude ביקש להפעיל כלי - מפעילים אותו. */
function handleClaudeResponse_(response, chatId, phone, name) {
  if (response.stop_reason === 'refusal') return ERROR_MESSAGE;

  const blocks = response.content || [];
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== 'tool_use') continue;
    console.log('Claude הפעיל את הכלי ' + b.name + ': ' + JSON.stringify(b.input));
    if (b.name === 'choose_package') {
      return choosePackage_(chatId, phone, name, b.input.package_number);
    }
    if (b.name === 'forward_to_owner') {
      return forwardToOwner_(phone, name, b.input.summary);
    }
  }

  const text = blocks
    .filter(function (b) { return b.type === 'text'; })
    .map(function (b) { return b.text; })
    .join('\n')
    .trim();
  return text || ERROR_MESSAGE;
}


// ===== זיכרון השיחה (נמחק אוטומטית אחרי HISTORY_HOURS שעות) =====

function getHistory_(phone) {
  const raw = CacheService.getScriptCache().get('h_' + phone);
  return raw ? JSON.parse(raw) : [];
}

function saveHistory_(phone, history) {
  while (history.length > HISTORY_MESSAGES) history.shift();
  // השיחה חייבת להתחיל בהודעה של הלקוח
  while (history.length && history[0].role !== 'user') history.shift();
  CacheService.getScriptCache().put('h_' + phone, JSON.stringify(history), HISTORY_HOURS * 3600);
}

/** מוסיף הודעה. שתי הודעות רצופות של אותו צד מאוחדות להודעה אחת. */
function addToHistory_(history, role, text) {
  const last = history[history.length - 1];
  if (last && last.role === role) {
    last.content += '\n' + text;
  } else {
    history.push({ role: role, content: text });
  }
}
