const {chromium}=require('playwright');const fs=require('fs');
(async()=>{
  const SZ=900,N=90;fs.mkdirSync('frames',{recursive:true});
  const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:SZ,height:SZ},deviceScaleFactor:1});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.goto('file://'+__dirname+'/index.html');
  await p.waitForFunction('window.__ready===true',{timeout:15000}).catch(()=>{});
  await p.waitForTimeout(800);
  for(let i=0;i<N;i++){
    await p.evaluate(a=>window.setAngle(a),(i/N)*Math.PI*2+0.4);
    await p.waitForTimeout(16);
    await p.screenshot({path:'frames/f'+String(i).padStart(3,'0')+'.png'});
  }
  console.log('frames',N,'errors',errs.slice(0,3));
  await b.close();
})();
