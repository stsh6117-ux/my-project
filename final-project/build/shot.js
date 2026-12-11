const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({deviceScaleFactor:3});
for(const [f,sel,out] of [['logo.html','#logo','logo.png'],['diagram.html','#d','diagram.png']]){
 await p.goto('file://'+__dirname+'/'+f);await p.waitForTimeout(1500);await p.evaluate(()=>document.fonts.ready);
 await (await p.$(sel)).screenshot({path:out});}
await b.close();})();
