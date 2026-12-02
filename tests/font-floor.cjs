#!/usr/bin/env node
'use strict';
// Apple HIG floor: no live text under 11px (11pt-equivalent minimum on iPhone).
// Scans the shipped root CSS/JS/HTML (not lab/mockups/docs/tests/vendor/data) for
// font-size declarations, `font:` shorthands and SVG font-size attributes below 11.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const files=fs.readdirSync(root).filter(f=>/\.(css|js|html)$/.test(f));
const px=(v,u)=>u==='px'?v:u==='pt'?v*4/3:v*16;
const bad=[];
for(const f of files){
 const s=fs.readFileSync(path.join(root,f),'utf8');
 const line=i=>s.slice(0,i).split('\n').length;
 let m;
 const a=/font-size\s*:\s*([0-9.]+)(px|rem|pt)\b/g;
 while((m=a.exec(s)))if(px(parseFloat(m[1]),m[2])<11)bad.push(`${f}:${line(m.index)} ${m[0]}`);
 const b=/font:\s*(?:(?:italic|normal|oblique|bold|[1-9]00)\s+)*([0-9.]+)(px|rem)\b/g;
 while((m=b.exec(s)))if(px(parseFloat(m[1]),m[2])<11)bad.push(`${f}:${line(m.index)} ${m[0]}`);
 const c=/font-size="([0-9.]+)"/g;
 while((m=c.exec(s)))if(parseFloat(m[1])<11)bad.push(`${f}:${line(m.index)} ${m[0]}`);
}
assert.deepEqual(bad,[],'text under 11px (Apple minimum):\n'+bad.slice(0,20).join('\n'));
// The UA default for <small> is `smaller`, which drops to 10px inside 12px cells.
assert.match(fs.readFileSync(path.join(root,'styles.css'),'utf8'),/small\{font-size:max\(11px,/,'small must be floored at 11px');
console.log('font-floor ok:',files.length,'files, no font size under 11px');
