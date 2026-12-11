const fs=require('fs');
const D=require('docx');
const {Document,Packer,Paragraph,TextRun,ImageRun,Table,TableRow,TableCell,WidthType,ShadingType,AlignmentType,HeadingLevel,BorderStyle,LevelFormat,PageBreak,Footer,Header,PageNumber,TableLayoutType}=D;
const G='138A63',DK='0F3D33',LT='E6F4EE',GR='5B6B66';
const F='Arial';
const r=(t,o={})=>new TextRun({text:t,font:F,rightToLeft:true,...o});
const p=(c,o={})=>new Paragraph({bidirectional:true,alignment:AlignmentType.RIGHT,spacing:{after:100,line:300},...o,children:(Array.isArray(c)?c:[c]).map(x=>typeof x==='string'?r(x,{size:22}):x)});
const h1=t=>new Paragraph({heading:HeadingLevel.HEADING_1,bidirectional:true,alignment:AlignmentType.RIGHT,children:[r(t)],border:{bottom:{style:BorderStyle.SINGLE,size:8,color:G,space:4}}});
const h2=t=>new Paragraph({heading:HeadingLevel.HEADING_2,bidirectional:true,alignment:AlignmentType.RIGHT,children:[r(t)]});
const b=(t,bold)=>new Paragraph({bidirectional:true,alignment:AlignmentType.RIGHT,numbering:{reference:'bul',level:0},spacing:{after:60,line:290},children:bold?[r(bold,{bold:true,size:22}),r(t,{size:22})]:[r(t,{size:22})]});
const W=9638;
function table(cols,rows,opt={}){
 const cell=(t,i,hdr,last)=>new TableCell({width:{size:cols[i],type:WidthType.DXA},
  shading:hdr?{type:ShadingType.CLEAR,fill:G,color:'auto'}:(last&&opt.total?{type:ShadingType.CLEAR,fill:LT,color:'auto'}:undefined),
  margins:{top:80,bottom:80,left:110,right:110},
  children:String(t).split('\n').map(line=>new Paragraph({bidirectional:true,alignment:AlignmentType.RIGHT,children:[r(line,{size:20,bold:hdr||(last&&opt.total),color:hdr?'FFFFFF':undefined})]}))});
 return new Table({width:{size:W,type:WidthType.DXA},columnWidths:cols,visuallyRightToLeft:true,
  borders:{top:{style:BorderStyle.SINGLE,size:4,color:'C9DDD5'},bottom:{style:BorderStyle.SINGLE,size:4,color:'C9DDD5'},left:{style:BorderStyle.NONE},right:{style:BorderStyle.NONE},insideHorizontal:{style:BorderStyle.SINGLE,size:4,color:'C9DDD5'},insideVertical:{style:BorderStyle.SINGLE,size:4,color:'E3ECE8'}},
  rows:rows.map((row,ri)=>new TableRow({tableHeader:ri===0,children:row.map((t,i)=>cell(t,i,ri===0,ri===rows.length-1))}))});
}
const sp=()=>new Paragraph({children:[]});
const img=(f,w,h,al=AlignmentType.CENTER)=>new Paragraph({alignment:al,children:[new ImageRun({type:'png',data:fs.readFileSync(f),transformation:{width:w,height:h}})]});
function callout(title,lines){
 return new Table({width:{size:W,type:WidthType.DXA},columnWidths:[W],visuallyRightToLeft:true,borders:{top:{style:BorderStyle.NONE},bottom:{style:BorderStyle.NONE},left:{style:BorderStyle.NONE},right:{style:BorderStyle.SINGLE,size:24,color:G},insideHorizontal:{style:BorderStyle.NONE},insideVertical:{style:BorderStyle.NONE}},
 rows:[new TableRow({children:[new TableCell({width:{size:W,type:WidthType.DXA},shading:{type:ShadingType.CLEAR,fill:LT,color:'auto'},margins:{top:120,bottom:120,left:200,right:200},
 children:[new Paragraph({bidirectional:true,alignment:AlignmentType.RIGHT,children:[r(title,{bold:true,color:DK,size:23})]}),...lines.map(l=>new Paragraph({bidirectional:true,alignment:AlignmentType.RIGHT,spacing:{before:40},children:[r(l,{size:21})]}))]})]})]});
}

const cover=[
 sp(),sp(),img('logo.png',272,96),sp(),sp(),
 new Paragraph({alignment:AlignmentType.CENTER,bidirectional:true,children:[r('מסמך אפיון',{size:30,color:G,bold:true})]}),
 new Paragraph({alignment:AlignmentType.CENTER,bidirectional:true,spacing:{before:120},children:[r('מערכת אוטומציה לסטודיו',{size:52,bold:true,color:DK})]}),
 new Paragraph({alignment:AlignmentType.CENTER,bidirectional:true,children:[r('לאופני אינפרא אדום',{size:52,bold:true,color:DK})]}),
 new Paragraph({alignment:AlignmentType.CENTER,bidirectional:true,spacing:{before:200},children:[r('בוט וואטסאפ חכם · מאגר לקוחות ב-Airtable · חיבור ליומן קלמרק',{size:24,color:GR})]}),
 sp(),sp(),sp(),
 table([4819,4819],[['פרטי הפרויקט',''],['לקוחה','גיטי וירצברגר – סטודיו אופני אינפרא אדום, בית שמש'],['הוכן על ידי','אסתי שוורץ – Simply Flow, אוטומציה עסקית'],['טלפון / מייל','053-3176117 · STSH6117@gmail.com'],['תאריך','דצמבר 2026'],['גרסה','2.0 – מעודכן לפי המערכת שנבנתה בפועל']]),
 new Paragraph({children:[new PageBreak()]}),
];

const body=[
h1('1. רקע על העסק'),
p('סטודיו לאופני אינפרא אדום בבית שמש, לירידה במשקל, הצרת היקפים וכושר. העסק פועל כחצי שנה, עם מאמן (לגברים) ומאמנת (לנשים), וייתכן שבעתיד תצטרף מזכירה.'),
p('לקוחות מגיעים מפרסום בעיתון, מודעות רחוב, לקוחות חוזרים ו"חבר מביא חבר". רוב הפניות מגיעות בטלפון ובוואטסאפ, ויש בהן הרבה שאלות חוזרות: איך המכשיר עובד, אילו תוצאות צפויות, כמה זה עולה ואיפה הסטודיו נמצא.'),
h2('מערכות שהיו בעסק לפני הפרויקט'),
b('קלמרק – ניהול יומן וקביעת תורים.'),b('וואטסאפ אישי, ששימש גם לעסק.'),b('פייפרלס – הנהלת חשבונות.'),b('מייל.'),
h1('2. הבעיות שזוהו'),
b(' מתעניינים שואלים ולא מקבלים מענה בזמן, ורבים לא חוזרים.','לידים שנופלים:'),
b(' אין מערכת מסודרת למעקב אחרי לקוחות ולידים.','אין מעקב:'),
b(' שליחת הודעות, מסירת מידע וניהול יומן גוזלים שעות בכל שבוע.','זמן רב על משימות חוזרות:'),
b(' קושי לרשום במדויק איזו חבילה נרכשה וכמה אימונים נוצלו.','חבילות וטיפולים:'),
b(' כפילויות מידע, איחור במענה וטעויות ברישום.','טעויות אנוש:'),
h1('3. מטרות הפרויקט'),
b('מענה מיידי לכל פנייה בוואטסאפ, 24 שעות ביממה.'),b('כל פנייה נרשמת אוטומטית כליד במאגר מסודר.'),b('בחירת חבילה כבר בשיחה, והודעה מיידית לבעלת העסק.'),b('עדכון אוטומטי של כרטיס הלקוח כשנקבע תור או כשמתבצע תשלום.'),b('חיסכון בזמן, הגדלת מכירות ושליטה טובה יותר בנתונים.'),
new Paragraph({children:[new PageBreak()]}),
h1('4. הפתרון שנבנה – תמונה כללית'),
p('המערכת מחברת בין וואטסאפ, בינה מלאכותית, מאגר הלקוחות ויומן קלמרק. הלקוח רק כותב הודעה, וכל השאר קורה לבד:'),
img('diagram.png',620,469),
sp(),
p([r('מקרא: ',{bold:true,size:20}),r('ריבוע ירוק מלא – לב המערכת (הקוד והבינה המלאכותית). ריבוע מקווקו – שלב המשך שאינו כלול בשלב זה.',{size:20,color:GR})]),
sp(),callout('שינויים לעומת התכנון הראשוני',['• במקום Make נבנה הקוד ב-Google Apps Script: ללא מנוי חודשי, וההרשמה ל-Make הייתה סגורה בזמן הבנייה.','• במקום Google Sheets נבחר Airtable: מאגר מסודר יותר עם טבלאות מקושרות.','• קלמרק תומך ב-Webhook, ולכן החיבור ליומן נבנה כבר בשלב זה, ולא נדחה לסוף.']),
new Paragraph({children:[new PageBreak()]}),
h1('5. רכיבי המערכת'),
h2('5.1 בוט וואטסאפ חכם'),
p('הבוט פועל על המספר העסקי בוואטסאפ ובודק הודעות חדשות בכל דקה.'),
b(' כל פונה חדש מקבל תפריט: 1 – פנייה אישית לגיטי (הבוט שותק בשיחה הזו), 2 – מידע על האופניים.','תפריט פתיחה:'),
b(' הבוט עונה על שאלות בעברית, בלשון רבים מכבדת, ורק מתוך דף מידע שנכתב יחד עם בעלת העסק: איך המכשיר עובד, משך אימון, תוצאות, כתובת, דרכי הגעה, שעות פעילות, מחירון ומדיניות ביטול. התשובות נכתבות בעזרת Claude.','מענה חכם:'),
b(' הלקוח כותב "חבילות" ומקבל רשימה ממוספרת של 6 אפשרויות. הבחירה נרשמת בכרטיס הלקוח, ובעלת העסק מקבלת הודעת וואטסאפ עם השם, הטלפון והחבילה כדי להשלים את התשלום.','בחירת חבילה:'),
b(' על שאלות רפואיות, מצבים אישיים או שאלות שאין להן תשובה בדף המידע, הבוט לא עונה לגופו של עניין, אלא מעביר את הפנייה לבעלת העסק.','העברה לבעלת העסק:'),
b(' כשבעלת העסק עונה בעצמה ללקוח מהטלפון, הבוט שותק בשיחה הזו 24 שעות.','השתלטות אנושית:'),
b(' אפשר לסמן מספרים של משפחה, חברים וספקים, כדי שלא יקבלו תפריט.','אנשי קשר מוכרים:'),
h2('5.2 מאגר הלקוחות – Airtable'),
p('בסיס הנתונים "אינפרא אדום" כולל 5 טבלאות: אנשי קשר, חבילות, רכישות, אימונים ומדידות. בטבלת אנשי הקשר נשמרים:'),
table([2800,6838],[['שדה','תוכן'],['שם וטלפון','נקלטים אוטומטית מהוואטסאפ או מקלמרק'],['מקור','וואטסאפ / קלמרק'],['סטטוס','ליד חדש ← בחר חבילה - ממתין לתשלום ← קבע תור ← שילם'],['חבילה מבוקשת','החבילה שנבחרה בבוט'],['תור אחרון','מועד, שירות ומאמן/ת – מתעדכן מקלמרק'],['תשלום אחרון','תאריך, סכום ופריטים – מתעדכן מקלמרק'],['תאריך פנייה, הערות, מעקב','לשימוש בעלת העסק']]),
sp(),
h2('5.3 חיבור ליומן קלמרק'),
p('קלמרק שולח הודעה אוטומטית (Webhook) לכתובת ייעודית של המערכת בכל קביעת תור ובכל תשלום בקופה. המערכת מוצאת את הלקוח לפי מספר הטלפון, או פותחת לו כרטיס חדש, ומעדכנת את הסטטוס והפרטים. מספרי הטלפון מתורגמים לפורמט אחיד, כדי שאותו לקוח לא יירשם פעמיים.'),
h2('5.4 אבטחה ותפעול'),
b('כל המפתחות והסיסמאות שמורים בהגדרות המוגנות של הפרויקט (Script Properties), ולא בתוך הקוד.'),
b('לכתובת שמקבלת את הנתונים מקלמרק יש מפתח סודי, כך שגורם אחר לא יכול לעדכן את המאגר.'),
b('הפעלה ועצירה של הבוט בלחיצה (startBot / stopBot), ופונקציות בדיקה שמדמות לקוח בלי צורך בטלפון נוסף.'),
b('הקוד שמור בגיבוי ב-GitHub.'),
new Paragraph({children:[new PageBreak()]}),
h1('6. מערכות בשימוש ועלויות'),
table([2300,2900,1838,2600],[
['מערכת','תפקיד','עלות חודשית','הערות'],
['Green API','חיבור הבוט לוואטסאפ העסקי','12$ (כ-45 ₪)','תוכנית Business, מספר אחד, ללא הגבלת שיחות'],
['Claude API (Anthropic)','"המוח" שכותב את התשובות','עד כ-10 ₪','תשלום לפי שימוש, מודל Haiku. מאות שיחות בחודש עולות שקלים בודדים'],
['Airtable','מאגר הלקוחות','חינם','עד 1,000 רשומות בבסיס. בעת הצורך: 20$ למשתמש בחודש'],
['Google Apps Script','הקוד שמפעיל את הבוט ואת החיבורים','חינם','רץ בענן של Google, גם כשהמחשב כבוי'],
['קלמרק','יומן ותורים','קיים בעסק','לא נוספה עלות'],
['קו סלולר לוואטסאפ העסקי','מספר נפרד לבוט','לפי ספק הסלולר','לא מחברים בוט למספר האישי'],
['Claude Code','כלי לבניית הקוד','כ-60 ₪ חד פעמי','בזמן הבנייה בלבד'],
['סה"כ שוטף','','כ-50–55 ₪ בחודש','לא כולל קו סלולר']],{total:true}),
sp(),
h1('7. שעות עבודה'),
p('הזמן המשוער נקבע בתחילת הפרויקט. הזמן בפועל כולל פתרון תקלות שלא היו צפויות מראש: אימות חשבונות, חסימת סינון האינטרנט, והגדרות של Green API.'),
table([4238,1800,1800,1800],[
['שלב','משוער (שעות)','בפועל (שעות)','הפרש'],
['שאלון אפיון ופגישות עם בעלת העסק','3','4','+1'],
['מחקר מערכות ועלויות','3','4','+1'],
['הקמת Airtable – טבלאות ושדות','3','4','+1'],
['פתיחת חשבונות, מפתחות והרשאות','2','6','+4'],
['כתיבת דף המידע לבוט (מהקלטות של בעלת העסק)','3','4','+1'],
['בוט וואטסאפ – גרסה 1 ופתרון תקלות','4','8','+4'],
['בוט וואטסאפ – גרסה 2 (Claude, חבילות) ובדיקות','5','6','+1'],
['חיבור קלמרק ובדיקות','2','3','+1'],
['תיעוד, מסמך אפיון, מצגת וסרטון','5','6','+1'],
['סה"כ','30','45','+15']],{total:true}),
sp(),
h1('8. תמחור'),
table([4819,4819],[['רכיב','מחיר'],['הקמת המערכת (סעיפים 5.1–5.4), כולל הדרכה','3,000 ₪'],['אופן התשלום','קיזוז מלא: סדרת אימונים באופני אינפרא אדום בסטודיו'],['עלויות מערכות חודשיות','משולמות ישירות על ידי העסק (סעיף 6)']]),
p([r('שווי שעת עבודה: כ-67 ₪ (3,000 ₪ ל-45 שעות בפועל).',{size:20,color:GR})],{spacing:{before:100}}),
h1('9. שלבי המשך – לא כלולים בתמחור הנוכחי'),
p('השלבים הבאים יבוצעו אחרי הטמעת המערכת הנוכחית ותקופת הרצה, ויתומחרו בנפרד:'),
b(' תפריט מידע מוקלט, קליטת מספר המתקשר כליד ב-Airtable, והקשת פרטים.','בוט טלפוני בימות המשיח:'),
b(' הפקה אוטומטית של קבלות וחשבוניות לאחר תשלום. נדרש מסלול "אוטומציות וקישוריות" של פייפרלס.','חיבור לפייפרלס:'),
b(' תזכורת ללקוח לפני תור, ותזכורת לבעלת העסק על תשלום שני במזומן לאחר 30 יום.','תזכורות:'),
b(' ספירת אימונים מתוך החבילה והתראה כשהחבילה מסתיימת.','מעקב חבילות:'),
b(' כמות לקוחות, לידים ומכירות.','דוחות וגרפים חודשיים:'),
b(' ליד שלא נרשם מקבל הודעה אחרי יומיים ושוב אחרי שבוע.','מעקב לידים אוטומטי:'),
];

const doc=new Document({
 creator:'Simply Flow',title:'מסמך אפיון – סטודיו אופני אינפרא אדום',
 numbering:{config:[{reference:'bul',levels:[{level:0,format:LevelFormat.BULLET,text:'•',alignment:AlignmentType.RIGHT,style:{paragraph:{indent:{left:0,right:360,hanging:260}},run:{color:G}}}]}]},
 styles:{default:{document:{run:{font:F,size:22}}},
  paragraphStyles:[
   {id:'Heading1',name:'Heading 1',basedOn:'Normal',next:'Normal',quickFormat:true,run:{font:F,size:32,bold:true,color:DK,rightToLeft:true},paragraph:{spacing:{before:300,after:160},keepNext:true,bidirectional:true,outlineLevel:0}},
   {id:'Heading2',name:'Heading 2',basedOn:'Normal',next:'Normal',quickFormat:true,run:{font:F,size:26,bold:true,color:G,rightToLeft:true},paragraph:{spacing:{before:220,after:100},keepNext:true,bidirectional:true,outlineLevel:1}}]},
 sections:[
  {properties:{page:{margin:{top:1100,bottom:1100,left:1134,right:1134}}},children:cover},
  {properties:{page:{margin:{top:1100,bottom:1100,left:1134,right:1134}}},
   headers:{default:new Header({children:[new Paragraph({bidirectional:true,alignment:AlignmentType.LEFT,border:{bottom:{style:BorderStyle.SINGLE,size:4,color:'C9DDD5',space:4}},children:[new ImageRun({type:'png',data:fs.readFileSync('logo.png'),transformation:{width:85,height:30}})]})]})},
   footers:{default:new Footer({children:[new Paragraph({alignment:AlignmentType.CENTER,bidirectional:true,children:[r('Simply Flow · אוטומציה עסקית · עמוד ',{size:16,color:GR}),new TextRun({children:[PageNumber.CURRENT],size:16,color:GR,font:F})]})]})},
   children:body}]
});
Packer.toBuffer(doc).then(buf=>fs.writeFileSync('../אפיון_מערכת_אופני_אינפרא_אדום.docx',buf));
