'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {book}=require('./synthetic-book.cjs');
const path=require('node:path');
const waitBoot=page=>page.waitForFunction(()=>window.BCFDCasePersistence?.getRuntime()?.storageOk&&window.BCFDCasePersistence?.getRuntime()?.caseId&&window.BCFDApp&&window.BCUnifiedPriceUI,null,{timeout:30000});
const snapshot=page=>page.evaluate(()=>BCFDApp.createCaseSnapshot().estimate);
const fixture=()=>({name:'synthetic-book.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(book()))});
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{for(const w of [1440,390,320]){
  const context=await browser.newContext({viewport:{width:w,height:900},...(w<500?{isMobile:true,hasTouch:true}:{})});
  await context.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:8765/')?r.continue():r.abort());
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());
  try{
   await page.goto('http://127.0.0.1:8765/bc-field-tools/?view=estimate',{waitUntil:'domcontentloaded'});await waitBoot(page);
   // Synthetic isolated case. This test never opens live customer data.
   await page.locator('#tab-field').click();await page.locator('#case-name').fill('SYNTHETIC PRICE BOOK '+w);await page.locator('#site-memo').fill('synthetic site memo');await page.locator('#save-top-btn').click();await page.waitForFunction(()=>document.querySelector('#save-status').textContent.includes('\u4fdd\u5b58\u6e08\u307f'),null,{timeout:20000});await page.locator('#tab-estimate').click();
   const details=page.locator('details').filter({has:page.locator('#unified-price-host')});await details.locator(':scope > summary').click();
   const oldPrices=await page.evaluate(()=>BCEstimate.loadSharedPrices());const oldQuote=await snapshot(page);
   await page.locator('#upb-file').setInputFiles(fixture());await page.waitForFunction(()=>document.querySelector('#upb-status').textContent.includes('TEST-ONLY'));
   assert.deepEqual(await snapshot(page),oldQuote,'import does not modify current estimate');assert.deepEqual(await page.evaluate(()=>BCEstimate.loadSharedPrices()),oldPrices);
   for(const [g,n]of [['general',2],['business',4],['partner',1],['campaign',1]]){await page.locator('#upb-group').selectOption(g);assert.match(await page.locator('#upb-count').innerText(),new RegExp('^'+n+'\\u4ef6'));}
   await page.locator('#upb-group').selectOption('business');await page.locator('#upb-search').fill('RF00');assert.equal(await page.locator('#upb-results > div').count(),4);
   await page.locator('#upb-mapped > summary').click();await page.locator('#upb-mapped-id').selectOption('AC001');await page.locator('#upb-mapped-qty').fill('2');assert.equal(await page.locator('#upb-mapped-add').isDisabled(),true);await page.locator('#upb-mapped-confirm').check();await page.locator('#upb-mapped-add').click();
   let s=await snapshot(page);assert.equal(s.lockedPrices.ac_std,8123);assert.equal(s.selected.ac_std.qty,2);assert.deepEqual(await page.evaluate(()=>BCEstimate.loadSharedPrices()),oldPrices);
   await page.locator('#upb-rf > summary').click();await page.locator('#upb-qty').fill('3');assert.match(await page.locator('#upb-rf-total').innerText(),/59,000/);await page.locator('#upb-confirm').check();await page.locator('#upb-add').click();s=await snapshot(page);assert.equal(s.custom.length,2);assert.equal(s.custom.reduce((t,r)=>t+r.qty*r.price,0),59000);
   await page.locator('#upb-confirm').check();await page.locator('#upb-add').click();assert.equal((await snapshot(page)).custom.length,2);
   assert.match(await page.locator('#est-selected').innerText(),/8,123/);assert.match(await page.locator('#est-selected').innerText(),/21,000/);
   await page.locator('[data-cat="追加料金"]').click();await page.locator('[data-item="night_early"]').click();assert.equal((await snapshot(page)).selected.night_early.checked,false,'RF automatic night surcharge refused');assert.equal((await snapshot(page)).custom.length,2);
   await page.locator('#save-top-btn').click();await page.waitForFunction(()=>document.querySelector('#save-status').textContent.includes('\u4fdd\u5b58\u6e08\u307f'),null,{timeout:20000});await page.reload({waitUntil:'domcontentloaded'});await waitBoot(page);await page.locator('#tab-estimate').click();
   assert.equal((await snapshot(page)).lockedPrices.ac_std,8123);assert.equal((await snapshot(page)).custom.length,2);assert.equal(await page.evaluate(()=>BCUnifiedPrices.load(localStorage)?.version),'TEST-ONLY','book restored from actual browser storage');assert.deepEqual(await page.evaluate(()=>BCEstimate.loadSharedPrices()),oldPrices);
   const reopened=page.locator('details').filter({has:page.locator('#unified-price-host')});await reopened.locator(':scope > summary').click();await page.waitForFunction(()=>document.querySelector('#upb-status').textContent.includes('TEST-ONLY'));assert.match(await page.locator('#upb-status').innerText(),/TEST-ONLY/);await page.locator('#upb-group').selectOption('business');await page.locator('#upb-rf > summary').click();await page.locator('#upb-qty').fill('3');await page.locator('#upb-confirm').check();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);assert.deepEqual(errors,[]);
   await page.screenshot({path:path.join(process.env.RUNNER_TEMP||'/tmp','unified-price-'+w+'.png'),fullPage:true});console.log('UNIFIED_PRICE_E2E PASS '+w+'px import/filter/add/duplicate/save/reopen/unchanged shared prices/external routes blocked');
  }finally{await context.close();}
 }}finally{await browser.close();}
})().catch(e=>{console.error('UNIFIED_PRICE_E2E FAIL',e);process.exitCode=1;});
