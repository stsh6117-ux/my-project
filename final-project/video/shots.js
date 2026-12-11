const {chromium}=require('playwright');
(async()=>{
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('file://'+__dirname+'/video.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1500);
const ts=process.argv.slice(2).map(Number);
for(const t of ts){await p.evaluate(t=>window.seek(t),t);await p.screenshot({path:`/tmp/claude-0/-home-user-my-project/939fc835-0e4b-579d-85e7-15e8ae625901/scratchpad/s_${t}.jpg`,type:'jpeg',quality:70});}
await b.close();})();
