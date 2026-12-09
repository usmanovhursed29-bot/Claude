const {chromium}=require('playwright');const fs=require('fs');
(async()=>{
  const FPS=30,DUR=60,N=FPS*DUR;
  const b=await chromium.launch();
  const p=await b.newPage({viewport:{width:1080,height:1920},deviceScaleFactor:1});
  await p.goto('http://localhost:8801/scene.html');
  await p.waitForFunction('window.__ready===true',{timeout:15000}).catch(()=>{});
  await p.waitForTimeout(1200);
  for(let i=0;i<N;i++){
    await p.evaluate(t=>window.seek(t), i/FPS);
    await p.screenshot({path:'frames/f'+String(i).padStart(4,'0')+'.jpg',type:'jpeg',quality:90});
  }
  console.log('DONE',N);
  await b.close();
})();
