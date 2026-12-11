const {chromium}=require('playwright');const {spawn}=require('child_process');
(async()=>{
const FPS=25;const b=await chromium.launch();const p=await b.newPage({viewport:{width:1920,height:1080}});
await p.goto('file://'+__dirname+'/video.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(1500);
const DUR=await p.evaluate(()=>window.DUR);
const ff=spawn('ffmpeg',['-y','-f','image2pipe','-framerate',''+FPS,'-c:v','mjpeg','-i','-','-ss','0','-i','music.mp3','-af',`afade=t=in:d=1,afade=t=out:st=${DUR-4}:d=4`,'-t',''+DUR,'-c:v','libx264','-preset','medium','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','-movflags','+faststart','סרטון_הצגת_הפרויקט.mp4'],{stdio:['pipe','inherit','inherit']});
for(let i=0;i<DUR*FPS;i++){await p.evaluate(t=>window.seek(t),i/FPS);const buf=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));if(i%250==0)console.log('frame',i);}
ff.stdin.end();ff.on('close',c=>{console.log('done',c);b.close();});
})();
