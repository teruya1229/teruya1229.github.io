(function(root){
 'use strict';
 const GROUPS=['general','business','partner','campaign'];
 const LABELS=['\u4e00\u822c\u6599\u91d1','\u6cd5\u4eba\u6599\u91d1','\u7279\u5225\u53d6\u5f15\u5148','\u30ad\u30e3\u30f3\u30da\u30fc\u30f3'];
 const STORAGE='bc_unified_private_price_book_v1';
 const TYPE='bc_unified_private_price_book';
 const MAP=Object.freeze({AC001:'ac_std',AC002:'ac_func',AC003:'ac_full_add',AC007:'ac_outdoor',AI001:'install_std',AI003:'remove_floor',AI006:'pipe_ext',B001:'ac_ceiling',BF001:'floor_wash',BF002:'floor_wax',BF003:'floor_strip_wax',BF004:'floor_varnish',BF005:'floor_strip_varnish',BF006:'floor_sand_varnish',EL001:'dedicated_std',EL002:'volt_change',EL003:'breaker_branch',EL004:'outlet_with_work',EL005:'outlet_visit',EL006:'dedicated_excess_m'});
 const fail=(s)=>{throw new Error(s)};
 const str=(v,n=2000)=>typeof v==='string'&&v.trim().length>0&&v.length<=n;
 const money=(v)=>v===null||v===undefined||(Number.isSafeInteger(v)&&v>=0&&v<=100000000);
 const fmt=(v)=>Number(v).toLocaleString('ja-JP')+'\u5186';
 function parse(input){
  const x=typeof input==='string'?JSON.parse(input):input;
  if(!x||x.type!==TYPE||x.schema!==1||x.tax!=='included'||x.currency!=='JPY'||!str(x.version,100)||!str(x.source_file,300)||!str(x.source_drive_id,120)||!/^[a-f0-9]{64}$/.test(x.source_sha256||'')||!Array.isArray(x.rows)||!x.rows.length||x.rows.length>2000||!Array.isArray(x.review)||x.review.length>2000)fail('Invalid price book metadata');
  let ids=new Set();
  for(const r of x.rows){
   if(!r||!str(r.id,40)||!(/^[A-Z0-9]+$/).test(r.id)||ids.has(r.id)||!GROUPS.includes(r.group)||!['name','category','scope','kind','unit','status','source','checked'].every(k=>str(r[k],500))||typeof r.conditions!=='string'||r.conditions.length>5000||!['amount','lower','upper','minimum'].every(k=>money(r[k]))||!(r.rate==null||(typeof r.rate==='number'&&Number.isFinite(r.rate)&&r.rate>=0&&r.rate<=1))||(r.lower!=null&&r.upper!=null&&r.lower>r.upper))fail('Invalid/duplicate price row');
   ids.add(r.id);
  }
  for(const r of x.review){if(!r||!['id','category','subject','evidence','next','source','status'].every(k=>str(r[k],5000))||ids.has(r.id))fail('Invalid review row');ids.add(r.id);}
  return x;
 }
 function priceLabel(r){
  let a=[];if(r.amount!=null)a.push(fmt(r.amount));if(r.lower!=null)a.push('\u4e0b\u9650 '+fmt(r.lower));if(r.upper!=null)a.push('\u4e0a\u9650 '+fmt(r.upper));if(r.minimum!=null)a.push('\u6700\u4f4e '+fmt(r.minimum));if(r.rate!=null)a.push((r.rate*100)+'%');
  return a.join(' / ')||r.kind;
 }
 function filter(book,group,query){const q=String(query||'').trim().toLowerCase();return book.rows.filter(r=>(group==='all'||r.group===group)&&(!q||[r.id,r.name,r.category,r.scope,r.conditions].join(' ').toLowerCase().includes(q)));}
 function legacyPreview(book,prices){
  if(!prices||typeof prices!=='object'||Array.isArray(prices))fail('Current prices required');
  return Object.entries(MAP).map(([id,key])=>{const r=book.rows.find(x=>x.id===id);if(!r||!Number.isSafeInteger(r.amount)||r.amount<=0||r.status!=='\u78ba\u5b9a\u8a18\u9332'||!Number.isFinite(prices[key]))return {id,key,status:'review'};return {id,key,old:prices[key],next:r.amount,status:prices[key]===r.amount?'same':'difference'};});
 }
 function mappedLine(book,masterId,quantity,confirmed){
  if(!confirmed||!Object.hasOwn(MAP,masterId)||!Number.isFinite(quantity)||quantity<=0||quantity>100000)fail('Confirm conditions and quantity');
  const r=book.rows.find(x=>x.id===masterId);
  if(!r||!['general','business'].includes(r.group)||r.status!=='\u78ba\u5b9a\u8a18\u9332'||!Number.isSafeInteger(r.amount)||r.amount<=0)fail('Not a confirmed mapped rate');
  const step=r.unit==='m'?0.5:1;
  if(!Number.isInteger(quantity/step))fail('Invalid quantity step');
  if((r.lower!=null&&r.amount<r.lower)||(r.upper!=null&&r.amount>r.upper))fail('Rate outside range');
  return {id:MAP[masterId],masterId,price:r.amount,qty:quantity};
 }
 function applyMapped(state,line,engine){
  if(!state||!state.selected||!state.lockedPrices||!Object.hasOwn(MAP,line.masterId)||MAP[line.masterId]!==line.id||!engine.itemById[line.id]||!Number.isSafeInteger(line.price)||line.price<=0||!Number.isFinite(line.qty)||line.qty<=0)fail('Invalid quote mapping');
  if(state.selected[line.id]?.checked||Number.isFinite(state.lockedPrices[line.id]))fail('\u65e2\u5b58\u660e\u7d30\u307e\u305f\u306f\u65e7\u5358\u4fa1\u304c\u3042\u308a\u307e\u3059\u3002\u81ea\u52d5\u5909\u66f4\u3057\u307e\u305b\u3093\u3002');
  if(state.pricingVersion==='legacy')fail('\u65e7\u898b\u7a4d\u306f\u5358\u4fa1\u30de\u30b9\u30bf\u30fc\u304b\u3089\u306e\u8ffd\u52a0\u5bfe\u8c61\u5916\u3067\u3059\u3002');
  const conflict=engine.electricConflicts(state,line.id);if(conflict)fail(conflict);
  return {...state,selected:{...state.selected,[line.id]:{checked:true,qty:line.qty}},lockedPrices:{...state.lockedPrices,[line.id]:line.price}};
 }
 function refrigerator(book,quantity,confirmed,mode='standard'){
  if(!confirmed||!Number.isSafeInteger(quantity)||quantity<1||quantity>1000)fail('Confirm conditions and enter valid quantity');
  const find=(id,unit)=>{const r=book.rows.find(x=>x.id===id);if(!r||r.group!=='business'||r.status!=='\u78ba\u5b9a\u8a18\u9332'||r.kind!=='\u56fa\u5b9a'||r.unit!==unit||!Number.isSafeInteger(r.amount)||r.amount<=0)fail('Unverified refrigerator rate');return r;};
  const line=(r,qty)=>({name:'\u696d\u52d9\u7528\u51b7\u8535\u5eab\u30fb\u51b7\u51cd\u5eab '+r.name,price:r.amount,qty,unit:r.unit});
  if(mode==='standard'){const first=find('RF001','\u53f0'),next=find('RF002','\u53f0');if(next.amount>first.amount)fail('Second rate exceeds first');return [line(first,1),...(quantity>1?[line(next,quantity-1)]:[])];}
  if(mode==='ac')return [line(find('RF003','\u57fa'),quantity)];if(mode==='annual')return [line(find('RF004','\u57fa'),quantity)];fail('Unknown mode');
 }
 function refrigeratorNightConflict(state,candidate){
  if(!state||state.pricingVersion==='legacy'||!Array.isArray(state.custom))return '';
  const active=candidate==='night_early'||state.selected?.night_early?.checked;
  const hasImported=state.custom.some(r=>String(r.name||'').startsWith('\u696d\u52d9\u7528\u51b7\u8535\u5eab\u30fb\u51b7\u51cd\u5eab '));
  return active&&hasImported?'\u51b7\u8535\u5eab\u6e05\u6383\u306f\u591c\u9593\u65e9\u671d\u306e\u81ea\u52d5\u52a0\u7b97\u306e\u5bfe\u8c61\u5916\u3067\u3059\u3002\u500b\u5225\u898b\u7a4d\u3068\u3057\u3066\u78ba\u8a8d\u3057\u3066\u304f\u3060\u3055\u3044\u3002':'';
 }
 function guardRefrigerator(state){if(!state||!Array.isArray(state.custom))fail('Invalid quote');if(state.pricingVersion==='legacy')fail('Legacy quote: use a new case');if(state.selected?.night_early?.checked)fail('\u591c\u9593\u65e9\u671d\u306e\u81ea\u52d5\u52a0\u7b97\u306f\u81ea\u7531\u8ffd\u52a0\u3092\u542b\u307e\u306a\u3044\u305f\u3081\u3001\u500b\u5225\u78ba\u8a8d');if(state.custom.some(r=>/\u51b7\u8535\u5eab|\u51b7\u51cd\u5eab|\u30b3\u30f3\u30c7\u30f3\u30b5\u30fc|RF00[1-4]/i.test(String(r.name||''))))fail('\u65e2\u306b\u51b7\u8535\u5eab\u660e\u7d30\u304c\u3042\u308a\u307e\u3059');}
 function load(storage){const s=storage.getItem(STORAGE);return s?parse(s):null;}
 function save(storage,book){const checked=parse(book);const value=JSON.stringify(checked);storage.setItem(STORAGE,value);if(storage.getItem(STORAGE)!==value)fail('Save readback mismatch');return checked;}
 const api={TYPE,STORAGE,GROUPS,LABELS,MAP,parse,filter,priceLabel,legacyPreview,mappedLine,applyMapped,refrigerator,guardRefrigerator,refrigeratorNightConflict,load,save};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.BCUnifiedPrices=api;
})(typeof globalThis!=='undefined'?globalThis:this);
