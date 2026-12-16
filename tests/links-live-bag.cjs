// Run with node tests/links-live-bag.cjs, using synthetic carries only.
'use strict';
const assert=require('node:assert/strict');
const saved={};
const key='chqlinks:v4:bag';
global.window=global;
global.localStorage={
 getItem:k=>{assert.equal(k,key);return saved[k]},
 setItem:(k,v)=>{assert.equal(k,key);saved[k]=v}
};
const data=[
 {id:'Dr',playing:252,measured:231,carry:231,src:'measured',cons:12,sideSD:8,side:-2,roll:21},
 {id:'Mini',club:'Mini driver',carry:214,src:'bag ladder'},
 {id:'5W',measured:199,carry:199,src:'measured'},
 {id:'7i',carry:153,src:'bag ladder',side:Infinity,sideSD:-23,roll:'bad'},
 {id:'Pitching wedge',playing:119,carry:119},
 {club:'52° wedge',carry:99},
 {id:'<img onerror=bad()>',name:'Bad',carry:300},{id:'PT',carry:20},null,
 {id:'3W',carry:185},{id:'3 wood',carry:210},{id:'8i',carry:NaN}
];
for(const c of data)Object.freeze(c);
Object.freeze(data);
const game={
 s:{club:{id:'Dr'},lie:'tee'},
 lastShot:{club:{id:'Dr'}},
 fullCarry(c){return c.carry*(c.personal?1:1.1)},
 club(id){this.s.club=this.bag.find(c=>c.id===id)}
};
function load(rows){
 window.LinksLiveBag=rows;
 delete require.cache[require.resolve('../links-v4/bag.js')];
 require('../links-v4/bag.js');
 Bag.apply(game);
 game.club('Dr');
 assert.ok(game.bag.length>=3);
 for(const c of game.bag){
  assert.equal(game.fullCarry(c),c.carry);
  assert.ok([c.carry,c.cons,c.side,c.sideSD,c.roll].every(Number.isFinite));
  assert.ok(c.cons>=0&&c.sideSD>=0&&c.roll>=0);
 }
}
const check=expected=>assert.deepEqual(Object.fromEntries(game.bag.map(c=>[c.id,c.carry])),expected);
let nodes={},choices=[],visible='',temporary;
const node=id=>nodes[id];
global.document={getElementById:node,querySelectorAll:q=>q==='[data-pick]'?choices:[]};
function show(title,html){
 visible=html;
 assert.doesNotMatch(html,/onerror|<img/);
 Object.values(nodes).forEach(n=>n.isConnected=false);
 nodes={};
 for(const [,id,rest] of html.matchAll(/ id="([^"]+)"([^>]*)>/g)){
   nodes[id]={isConnected:true,checked:rest.includes('checked'),value:rest.match(/value="([^"]+)"/)?.[1],
    get valueAsNumber(){return +this.value},click(){this.onclick()}};
 }
 choices=[...html.matchAll(/data-pick="([^"]+)"/g)].map(m=>({dataset:{pick:m[1]}}));
}
const open=()=>Bag.open(game,show,t=>temporary=t);
const pick=id=>choices.find(c=>c.dataset.pick===id).onclick();
const submit=()=>node('bagForm').onsubmit({preventDefault(){}});
const edit=()=>{open();node('bagEdit').click()};
const change=(id,val)=>{const e=node('yard'+id);e.value=val;e.oninput()};
const importFile=async x=>{const f=node('bagFile');f.files=[{text:async()=>JSON.stringify(x)}];await f.onchange()};
(async()=>{
 load(undefined);
 assert.equal(game.bag.every(c=>c.source==='Example'),true);
 open();assert.match(visible,/Example clubs/);
 window.LinksDefaultBag=[{id:'Dr',carry:240},{id:'5i',carry:175},{id:'PW',carry:120}];
 load(undefined);
 assert.equal(game.bag.every(c=>c.source==='Example'),true);
 load([{id:'Dr',carry:251}]);assert.equal(game.s.club.carry,251);
 load(data);
 const stock={Dr:252,Mini:214,'5W':199,'7i':153,PW:119,'52°':99};
 check(stock);
 assert.equal(game.s.club.side,-2);
 assert.equal(game.bag.find(c=>c.id==='5W').source,'Measured');
 assert.deepEqual(saved,{});
 open();node('bagTM').click();assert.equal(game.s.club.carry,252);
 pick('Dr');check({...stock,Dr:231});load(data);check({...stock,Dr:231});
 open();node('bagPlay').click();pick('Dr');check(stock);
 edit();change('7i',160);node('bagBack').click();check(stock);
 edit();change('7i',160);
 await importFile({secret:'ignored',carries:[null,
   {club:'Driver',carry:249,total:309,meas:{carry:218}},{club:'Mini',carry:'219'},
   {club:'56° wedge',carry:90},{club:'3-wood',carry:220},{club:'PW',carry:130},{club:'PW',carry:110},
   {club:'7i',carry:700},{club:'5W',meas:{carry:196}},{club:'<img onerror=bad()>',carry:76}]});
 assert.equal(node('yardDr').value,249);
 assert.equal(game.s.club.carry,252);
 assert.equal(node('use56°').checked,true);
 submit();
 assert.equal(temporary,false);
 check({...stock,Dr:249,'7i':160,'56°':90});
 assert.equal(game.lastShot.club.carry,249);
 assert.doesNotMatch(saved[key],/ignored|total|meas|secret|onerror|214|252|309|231/);
 const revised=data.map(c=>c?.id==='Mini'?{...c,carry:220}:c);
 load(revised);
 check({...stock,Dr:249,Mini:220,'7i':160,'56°':90});
 edit();node('bagReset').click();submit();check({...stock,Mini:220});
 saved[key]='invalid';
 load(data);check(stock);
 localStorage.setItem=()=>{throw Error('storage disabled')};
 edit();change('Dr',250);submit();assert.equal(temporary,true);check({...stock,Dr:250});
 console.log('Live bag passed: unboosted carries, safe fallback, measured switch, local edits, import isolation, retries and reset.');
})().catch(e=>{console.error(e);process.exitCode=1});
