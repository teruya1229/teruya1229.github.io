(function(root){
 'use strict';
 const P=root.BCUnifiedPrices;
 if(!P)return;
 function mount({host,getPrices,addMapped,addRefrigerator}){
  if(!host||host.dataset.mounted)return;host.dataset.mounted='1';
  const d=host.ownerDocument; const make=(tag,text,attrs={})=>{const e=d.createElement(tag);if(text!=null)e.textContent=text;for(const[k,v]of Object.entries(attrs))e.setAttribute(k,v);return e;};
  let book=null;
  const title=make('h3','\u7d71\u4e00\u5358\u4fa1\u30de\u30b9\u30bf\u30fc');
  const desc=make('p','\u793e\u5185\u5c02\u7528\u30c7\u30fc\u30bf\u3002Drive\u306e\u5909\u63db\u6e08\u307fJSON\u3092\u53d6\u308a\u8fbc\u3080\u3002\u65e2\u5b58\u5358\u4fa1\u30fb\u4fdd\u5b58\u6e08\u307f\u898b\u7a4d\u306f\u4e0a\u66f8\u304d\u3057\u306a\u3044\u3002',{class:'hint'});
  const file=make('input',null,{type:'file',accept:'.json,application/json',id:'upb-file',class:'field-input','aria-label':'\u5358\u4fa1\u30de\u30b9\u30bf\u30fcJSON'});
  const status=make('p','',{id:'upb-status',role:'status',class:'hint'});
  const body=make('div',null,{hidden:''});
  const filters=make('div',null,{style:'display:grid;gap:6px;grid-template-columns:minmax(0,1fr);'});
  const group=make('select',null,{id:'upb-group',class:'field-input','aria-label':'\u6599\u91d1\u533a\u5206'});group.append(make('option','\u3059\u3079\u3066\u306e\u6599\u91d1',{value:'all'}));P.GROUPS.forEach((g,i)=>group.append(make('option',P.LABELS[i],{value:g})));
  const search=make('input',null,{id:'upb-search',type:'search',class:'field-input',placeholder:'\u4f5c\u696d\u540d\u30fbID\u30fb\u6761\u4ef6\u3067\u691c\u7d22','aria-label':'\u5358\u4fa1\u691c\u7d22'});
  const count=make('p','',{id:'upb-count',class:'hint'});
  const list=make('div',null,{id:'upb-results',style:'max-height:310px;overflow:auto;overflow-wrap:anywhere;'});
  const detail=make('details');detail.append(make('summary','\u672a\u78ba\u5b9a\u9805\u76ee\uff08\u81ea\u52d5\u9069\u7528\u7981\u6b62\uff09'));const review=make('div',null,{style:'max-height:240px;overflow:auto;overflow-wrap:anywhere;'});detail.append(review);
  const preview=make('details');preview.append(make('summary','\u65e2\u5b58\u5358\u4fa1\u3068\u306e\u5dee\u5206\u78ba\u8a8d\uff08\u8aad\u53d6\u306e\u307f\uff09'));const diff=make('div',null,{id:'upb-diff',style:'overflow-wrap:anywhere;'});preview.append(diff);
  const mapped=make('details',null,{id:'upb-mapped'});mapped.append(make('summary','\u78ba\u5b9a\u5358\u4fa1\u306e\u8ffd\u52a0\uff0820\u9805\u76ee\uff09'));
  const ms=make('select',null,{id:'upb-mapped-id',class:'field-input','aria-label':'\u9069\u7528\u3059\u308b\u78ba\u5b9a\u5358\u4fa1'});
  const mq=make('input',null,{id:'upb-mapped-qty',type:'number',min:'0.5',step:'0.5',value:'1',class:'field-input','aria-label':'\u6570\u91cf'});
  const mc=make('input',null,{id:'upb-mapped-confirm',type:'checkbox'});const ml=make('label',null,{style:'display:flex;align-items:start;gap:8px;'});ml.append(mc,make('span','\u4fa1\u683c\u30fb\u6570\u91cf\u30fb\u9069\u7528\u6761\u4ef6\u3092\u78ba\u8a8d\u3057\u305f\u3002\u65e2\u5b58\u660e\u7d30\u306e\u5909\u66f4\u306f\u3057\u306a\u3044\u3002'));
  const mo=make('p','',{id:'upb-mapped-output',style:'white-space:pre-line;overflow-wrap:anywhere;'});
  const ma=make('button','\u3053\u306e\u5358\u4fa1\u3067\u65b0\u898f\u660e\u7d30\u3092\u8ffd\u52a0',{type:'button',id:'upb-mapped-add',class:'btn btn-primary',style:'width:100%',disabled:''});
  mapped.append(ms,mq,ml,mo,ma);
  const rf=make('details',null,{id:'upb-rf'});rf.append(make('summary','\u696d\u52d9\u7528\u51b7\u8535\u5eab\u898b\u7a4d\u3092\u8ffd\u52a0'));
  const mode=make('select',null,{id:'upb-mode',class:'field-input','aria-label':'\u51b7\u8535\u5eab\u4fa1\u683c\u533a\u5206'});mode.append(make('option','\u6a19\u6e96\u30fb\u540c\u4e00\u73fe\u5834\uff08\u53f0\uff09',{value:'standard'}),make('option','\u696d\u52d9\u7528AC\u540c\u6642\uff08\u57fa\uff09',{value:'ac'}),make('option','\u5e741\u56de\u5b9a\u671f\uff08\u57fa\uff09',{value:'annual'}));
  const qty=make('input',null,{type:'number',min:'1',max:'1000',step:'1',value:'1',class:'field-input',id:'upb-qty','aria-label':'\u53f0\u6570\u30fb\u57fa\u6570'});
  const label=make('label',null,{style:'display:flex;align-items:start;gap:8px;overflow-wrap:anywhere;'});const chk=make('input',null,{type:'checkbox',id:'upb-confirm'});label.append(chk,make('span','\u540c\u4e00\u73fe\u5834\u30fb\u6a19\u6e96\u6a5f\u5668\u30fb\u5206\u89e3\u306a\u3057\u30fb\u9069\u7528\u6761\u4ef6\u3092\u78ba\u8a8d\u3057\u305f\u3002\u7279\u6b8a\u6a5f\u5668\u3084\u8907\u6570\u51dd\u7e2e\u5668\u306f\u500b\u5225\u898b\u7a4d\u3002'));
  const output=make('p','',{id:'upb-rf-total',role:'status',style:'white-space:pre-line;overflow-wrap:anywhere;'});
  const add=make('button','\u78ba\u8a8d\u3057\u305f\u660e\u7d30\u3092\u898b\u7a4d\u306b\u8ffd\u52a0',{type:'button',id:'upb-add',class:'btn btn-primary',style:'width:100%',disabled:''});
  rf.append(make('p','\u591c\u9593\u65e9\u671d\u52a0\u7b97\u306f\u500b\u5225\u898b\u7a4d\u3002\u5272\u5f15\u306f\u4e8c\u91cd\u9069\u7528\u3057\u306a\u3044\u3002',{class:'hint'}),mode,qty,label,output,add);
  filters.append(group,search);body.append(filters,count,list,detail,preview,mapped,rf);host.append(title,desc,file,status,body);
  function renderList(){if(!book)return;const rows=P.filter(book,group.value,search.value);count.textContent=rows.length+'\u4ef6 / '+book.rows.length+'\u4ef6';list.replaceChildren();for(const r of rows){const card=make('div',null,{style:'padding:8px 0;border-bottom:1px solid #d0d7de;overflow-wrap:anywhere;'});card.append(make('strong',r.name+' / '+P.priceLabel(r)+(r.amount!=null?' / '+r.unit:'')),make('p',r.id+' | '+r.scope+' | '+r.status+' | '+r.kind,{class:'hint'}),make('p',r.conditions||'',{class:'hint'}));list.append(card);}review.replaceChildren();for(const r of book.review)review.append(make('p',r.id+' '+r.subject+' - '+r.next,{class:'hint'}));}
  function renderDiff(){if(!book)return;diff.replaceChildren();try{const x=P.legacyPreview(book,getPrices());const changed=x.filter(r=>r.status==='difference');diff.append(make('p',x.length+'\u4ef6\u5bfe\u5fdc / '+changed.length+'\u4ef6\u5dee\u5206 / '+x.filter(r=>r.status==='review').length+'\u4ef6\u8981\u78ba\u8a8d',{class:'hint'}));for(const r of changed)diff.append(make('p',r.id+' '+r.key+': '+r.old+' -> '+r.next));}catch(e){diff.textContent=e.message;}}
  function renderRF(){add.disabled=true;if(!book)return;try{const lines=P.refrigerator(book,Number(qty.value),true,mode.value);output.textContent=lines.map(r=>r.price.toLocaleString('ja-JP')+'\u5186 x '+r.qty+r.unit).join('\n')+'\n\u5408\u8a08 '+lines.reduce((s,r)=>s+r.price*r.qty,0).toLocaleString('ja-JP')+'\u5186';add.disabled=!chk.checked;}catch(e){output.textContent=e.message;}}
  function renderMapped(){ma.disabled=true;if(!book)return;const r=book.rows.find(x=>x.id===ms.value);try{const l=P.mappedLine(book,ms.value,Number(mq.value),true);mo.textContent=r.name+' / '+P.priceLabel(r)+' / '+r.unit+'\n'+r.scope+'\n'+r.conditions+'\n\u5408\u8a08 '+(l.price*l.qty).toLocaleString('ja-JP')+'\u5186';ma.disabled=!mc.checked;}catch(e){mo.textContent=e.message;}}
  function populateMapped(){ms.replaceChildren();for(const r of book.rows.filter(r=>Object.hasOwn(P.MAP,r.id)))ms.append(make('option',r.id+' '+r.name+' / '+P.priceLabel(r),{value:r.id}));mc.checked=false;renderMapped();}
  ms.addEventListener('change',()=>{mc.checked=false;renderMapped();});mq.addEventListener('input',()=>{mc.checked=false;renderMapped();});mc.addEventListener('change',renderMapped);
  ma.addEventListener('click',()=>{try{addMapped(P.mappedLine(book,ms.value,Number(mq.value),mc.checked));mc.checked=false;renderMapped();status.textContent='\u78ba\u8a8d\u6e08\u307f\u5358\u4fa1\u3067\u65b0\u898f\u660e\u7d30\u3092\u8ffd\u52a0\u3057\u307e\u3057\u305f\u3002';}catch(e){status.textContent='\u8ffd\u52a0\u5931\u6557: '+e.message;}});
  function activate(x){book=x;body.hidden=!book;status.textContent=book?book.version+' / '+book.rows.length+'\u5358\u4fa1 / '+book.review.length+'\u8981\u78ba\u8a8d':'\u672a\u53d6\u8fbc';chk.checked=false;if(book){renderList();renderDiff();populateMapped();renderRF();}}
  file.addEventListener('change',async()=>{const f=file.files?.[0];if(!f)return;try{if(f.size>2000000)throw Error('File too large');const x=P.parse(await f.text());if(book&&!root.confirm('\u53d6\u8fbc\u6e08\u307f\u53c2\u7167\u30de\u30b9\u30bf\u30fc\u3092\u66f4\u65b0\u3057\u307e\u3059\u304b\uff1f\u65e2\u5b58\u898b\u7a4d\u306f\u5909\u66f4\u3057\u307e\u305b\u3093\u3002'))return;activate(P.save(root.localStorage,x));}catch(e){status.textContent='\u53d6\u8fbc\u5931\u6557: '+e.message;}finally{file.value='';}});
  group.addEventListener('change',renderList);search.addEventListener('input',renderList);preview.addEventListener('toggle',()=>{if(preview.open)renderDiff();});qty.addEventListener('input',()=>{chk.checked=false;renderRF();});mode.addEventListener('change',()=>{chk.checked=false;renderRF();});chk.addEventListener('change',renderRF);
  add.addEventListener('click',()=>{try{const lines=P.refrigerator(book,Number(qty.value),chk.checked,mode.value);addRefrigerator(lines);chk.checked=false;renderRF();status.textContent='\u660e\u7d30\u3092\u8ffd\u52a0\u3057\u307e\u3057\u305f\u3002\u4fdd\u5b58\u72b6\u614b\u3068\u5408\u8a08\u3092\u898b\u7a4d\u753b\u9762\u3067\u78ba\u8a8d\u3057\u3066\u304f\u3060\u3055\u3044\u3002';}catch(e){status.textContent='\u8ffd\u52a0\u5931\u6557: '+e.message;}});
  try{activate(P.load(root.localStorage));}catch(e){status.textContent='\u4fdd\u5b58\u30c7\u30fc\u30bf\u306e\u8aad\u53d6\u5931\u6557: '+e.message;}
 }
 root.BCUnifiedPriceUI={mount};
})(window);
