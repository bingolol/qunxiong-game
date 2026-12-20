const t=Date.now();
try{ const r=await fetch('http://127.0.0.1:9473/json/version'); const j=await r.json(); console.log('node fetch /json/version OK:', j.Browser, (Date.now()-t)+'ms'); }
catch(e){ console.log('node fetch 失败:', e.message, e.cause?String(e.cause):''); }
try{ const r2=await fetch('http://127.0.0.1:9473/json/list'); const j2=await r2.json(); console.log('node fetch /json/list OK:', j2.length, 'targets'); }
catch(e){ console.log('node fetch /json/list 失败:', e.message); }
process.exit(0);