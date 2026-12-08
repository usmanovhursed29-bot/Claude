const {chromium}=require('playwright');const fs=require('fs');
(async()=>{
  const FPS=24,DUR=30,W=1280,H=720,N=FPS*DUR;
  fs.mkdirSync('frames',{recursive:true});
  const b=await chromium.launch();
  const p=await b.newPage({viewport:{width:W,height:H},deviceScaleFactor:1});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/scene.html');
  await p.waitForTimeout(1500); // шрифты
  for(let i=0;i<N;i++){
    const t=i/FPS;
    await p.evaluate(tt=>window.seek(tt),t);
    await p.screenshot({path:'frames/f'+String(i).padStart(4,'0')+'.png'});
  }
  console.log('frames',N,'errors',errs.slice(0,3));
  await b.close();
})();
