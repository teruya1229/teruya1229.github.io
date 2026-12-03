'use strict';
// All amounts, names, source IDs and metadata in this fixture are synthetic.
const row=(id,group,name,amount,unit='\u53f0',extra={})=>({id,group,category:'fixture',name,scope:'synthetic test only',kind:'\u56fa\u5b9a',unit,status:'\u78ba\u5b9a\u8a18\u9332',source:'fixture',checked:'2026-12-03',conditions:'test only',amount,lower:null,upper:null,minimum:null,rate:null,...extra});
function book(){return {type:'bc_unified_private_price_book',schema:1,tax:'included',currency:'JPY',version:'TEST-ONLY',source_file:'synthetic.xlsx',source_drive_id:'synthetic-test',source_sha256:'a'.repeat(64),rows:[
 row('AC001','general','Synthetic normal AC',8123),
 row('EL001','general','Synthetic circuit',24680,'\u4ef6'),
 row('RF001','business','Synthetic first unit',21000),
 row('RF002','business','Synthetic later unit',19000),
 row('RF003','business','Synthetic simultaneous',18000,'\u57fa'),
 row('RF004','business','Synthetic annual',20000,'\u57fa'),
 row('PT001','partner','Synthetic partner',6789),
 row('CP001','campaign','Synthetic campaign',4321),
 ],review:[{id:'RV001',category:'fixture',subject:'unknown',evidence:'synthetic',next:'review',source:'fixture',status:'pending'}]};}
module.exports={book};
