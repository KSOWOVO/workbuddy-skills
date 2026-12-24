/* 语法诊断卷 · 验证脚本 (v2 · 27篇 × 3层)
   用法： node verify.js <_gd.js>   （_gd.js = 从 HTML 抽出的 <script> 内容）
*/
const fs = require('fs'), path = require('path');
const noop = () => {};
function mkEl(){
  const el = {};
  return new Proxy(el, {
    get(t,k){
      if(k in t) return t[k];
      if(k==='style') return new Proxy({},{get:()=>'',set:()=>true});
      if(k==='classList') return {toggle:noop,add:noop,remove:noop,contains:()=>false};
      if(k==='dataset') return {};
      if(k==='parentElement') return mkEl();
      if(k==='querySelectorAll') return ()=>[];
      if(k==='contains') return ()=>false;
      if(k==='getBoundingClientRect') return ()=>({left:0,top:0});
      if(k==='value'||k==='textContent'||k==='innerHTML'||k==='placeholder') return '';
      return noop;
    }, set(t,k,v){ t[k]=v; return true; }, apply(){ return mkEl(); }
  });
}
global.document={querySelector:()=>mkEl(),querySelectorAll:()=>[],addEventListener:noop,
  createElement:()=>mkEl(),documentElement:mkEl(),body:mkEl(),getElementById:()=>mkEl()};
global.window={open:noop,getSelection:()=>({toString:()=>'',removeAllRanges:noop}),addEventListener:noop,scrollTo:noop};
const store={};
global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>{store[k]=v},removeItem:k=>{delete store[k]}};
global.navigator={clipboard:{writeText:()=>Promise.resolve()}};
global.Blob=function(){}; global.URL={createObjectURL:()=>''}; global.confirm=()=>true;
global.btoa=s=>Buffer.from(s,'binary').toString('base64');
global.atob=s=>Buffer.from(s,'base64').toString('binary');
global.escape=escape; global.unescape=unescape;

const src=process.argv[2]||'_gd.js';
let code=fs.readFileSync(src,'utf8');
code=code.replace(/\ncur=state\.lastDay[\s\S]*$/,
 '\nmodule.exports={BANK,PARTS,PIDS,DAYS,grade,gradeQ,qMax,qText,normPen,pack,unpack,render,renderReport,state,buildReportText};');
const mp=path.resolve('_verify_mod.js'); fs.writeFileSync(mp,code);
const M=require(mp);
const {BANK,PARTS,PIDS,DAYS,grade,gradeQ,qMax,qText,normPen,pack,unpack,render,renderReport,state}=M;

let fail=0;
const ok=m=>console.log('  OK  '+m);
const bad=m=>{console.log('  XX  '+m);fail++;};
const K=q=>q.day+':'+q.id, KF=q=>q.day+':'+q.id+':F';

console.log('\n=== 1. 结构 ===');
const dist={};BANK.forEach(q=>dist[q.day]=(dist[q.day]||0)+1);
console.log('  题量:',BANK.length,'| 满分点:',BANK.reduce((a,q)=>a+qMax(q),0));
console.log('  每天题数:',JSON.stringify(dist));
if(BANK.length===81&&dist[1]===27&&dist[2]===27&&dist[3]===27)ok('81 = 27 篇 × 3 层');
else bad('题量结构不对（应为 27x3=81）');
let noOk=true;
[1,2,3].forEach(d=>{const L=BANK.filter(q=>q.day===d);
  L.forEach((q,i)=>{if(q.no!==i+1)noOk=false;if(PIDS[i]!==q.id)noOk=false;});});
noOk?ok('题号 01-27 严格对应 g01-g27（三天一致）'):bad('题号与篇号未对齐');

console.log('\n=== 2. 覆盖 ===');
const cov=new Set();BANK.forEach(q=>{cov.add(q.id);(q.rel||[]).forEach(r=>cov.add(r));});
const miss=PIDS.filter(p=>!cov.has(p));
miss.length?bad('未覆盖: '+miss.join(',')):ok('27/27 篇全被覆盖（含 g09 叹词）');

function fill(mode){
  state.ans={};state.rev={};
  BANK.forEach(q=>{
    if(mode==='perfect'){
      if(q.type==='mc')state.ans[K(q)]=q.ans;
      else if(q.type==='seg'){state.ans[K(q)]=q.wrong;state.ans[KF(q)]=q.ref;}
      else state.ans[K(q)]=q.ref;
    } else if(mode==='rand'){
      if(q.type==='mc')state.ans[K(q)]=0;else state.ans[K(q)]='xxx';
    }
  });
}
console.log('\n=== 3. 满分作答 = 100 ===');
fill('perfect');let G=grade();
if(G.pct===100)ok('满分 = 100（'+G.score+'/'+G.max+'）');
else{bad('满分 = '+G.pct);
  G.R.filter(r=>r.pct<100).forEach(r=>console.log('     - D'+r.day+' '+r.id+' '+r.got+'/'+r.max+'  失分点：'+
    r.hits.filter(h=>!h.ok).map(h=>h.n).join(' / ')));
  console.log('     -> 多半是 ref 里写了括号备选，或 cps 正则过严。');}
console.log('  分层:',G.layers.map(d=>d.n+'='+d.v).join(' '),'| 组均分:',JSON.stringify(G.grpAvg));

console.log('\n=== 4. 空白 = 0 ===');
fill('blank');G=grade();
G.pct===0?ok('空白 = 0'):bad('空白 = '+G.pct+'（neg 评分点空白时必须判 0）');

console.log('\n=== 5. 反测 ===');
let leak=0;
BANK.filter(q=>q.type==='prod').forEach(q=>{fill('perfect');state.ans[K(q)]=q.cn;if(gradeQ(q).pct===100){leak++;bad('D'+q.day+' '+q.id+'：中文原文当答案被判满分');}});
if(!leak)ok('产出题：答非所问不会满分');
leak=0;
BANK.filter(q=>q.type==='seg').forEach(q=>{fill('perfect');state.ans[KF(q)]='';if(gradeQ(q).pct===100){leak++;bad('D'+q.day+' '+q.id+'：只选段不改正却满分');}});
if(!leak)ok('改错题：只选段不改正不会满分');
leak=0;
BANK.filter(q=>q.type==='prod').forEach(q=>{fill('perfect');state.ans[K(q)]='   ';const g=gradeQ(q);if(g.got!==0){leak++;bad('D'+q.day+' '+q.id+'：空白却得 '+g.got+' 分');}});
if(!leak)ok('产出题：空白 = 0（neg 不白送）');

console.log('\n=== 6. 进度码往返 ===');
fill('rand');
BANK.filter(q=>q.type!=='mc').forEach((q,i)=>{state.ans[K(q)]=i%2?'Not knowing the way, he asked.':'had begun';if(q.type==='seg')state.ans[KF(q)]=q.ref;});
const before=JSON.stringify(Object.keys(state.ans).sort().map(k=>[k,state.ans[k]]));
const codeStr=pack();
const sz=Buffer.byteLength(codeStr,'utf8');
state.ans={};
try{unpack(codeStr);}catch(e){bad('unpack 抛错: '+e.message);}
const after=JSON.stringify(Object.keys(state.ans).sort().map(k=>[k,state.ans[k]]));
before===after?ok('pack -> unpack 往返一致（'+sz+' 字节，可直接粘贴回传）'):bad('进度码往返数据不一致');

console.log('\n=== 7. 渲染 ===');
[1,2,3].forEach(d=>{state.lastDay=d;for(let i=0;i<30;i++){try{render();}catch(e){bad('D'+d+' render: '+e.message);break;}}});
try{fill('perfect');renderReport();ok('renderReport() 无异常（含 27x3 矩阵）');}catch(e){bad('renderReport(): '+e.message);}
try{render();ok('render() 无异常');}catch(e){bad('render(): '+e.message);}
try{const t=M.buildReportText(grade());ok('成绩单文本可生成（'+Buffer.byteLength(t,'utf8')+' 字节）');}catch(e){bad('buildReportText: '+e.message);}

console.log('\n'+(fail?'FAILED '+fail:'ALL PASS'));
try{fs.unlinkSync(mp);}catch(e){}
process.exit(fail?1:0);
