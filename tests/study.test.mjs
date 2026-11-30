import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import ts from 'typescript';
const json=async p=>JSON.parse(await readFile(new URL('../'+p,import.meta.url),'utf8'));
const source=await readFile(new URL('../src/study/model.ts',import.meta.url),'utf8');
const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const {passageFor}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
test('passage lookup uses explicit coverage and prefers a specific passage to the whole-surah fallback',()=>{
 const full={id:'whole',kind:'passage',start:1,end:286};
 const specific={id:'specific',kind:'passage',start:253,end:257};
 assert.equal(passageFor([full,specific],255),specific);
 assert.equal(passageFor([specific],258),undefined);
 assert.equal(passageFor([{kind:'overview'},specific],1),undefined);
});
test('all imported references are valid and source gaps remain explicit',async()=>{
 const chapters=await json('src/assets/chapters.json');
 const sources=await json('public/study/catalog.json');
 assert.equal(sources.length,5);
 for(const source of sources){
  assert.equal(source.passages.length,114);
  for(const chapter of chapters){
   const data=await json(`public/study/${source.id}/${chapter.id}.json`);
   assert.equal(data.source,source.id);assert.equal(data.surah,chapter.id);
   const seen=new Set();
   for(const section of data.sections){
    assert.ok(!seen.has(section.id));seen.add(section.id);
    assert.ok(section.text?.trim()||section.blocks?.length||data.originalOnly);
    if(section.kind==='passage')assert.ok(section.start>=1&&section.start<=section.end&&section.end<=chapter.verses);
    else assert.equal(section.start,undefined);
   }
   assert.equal(source.overviews.includes(chapter.id),data.sections.some(s=>s.kind==='overview'));
   if(source.id==='muyassar'||source.id==='baghawi'||source.id==='ibn-kathir')for(let ayah=1;ayah<=chapter.verses;ayah++)assert.ok(passageFor(data.sections,ayah));
   if(source.id==='saadi'&&chapter.id===26)assert.equal(passageFor(data.sections,1),undefined);
   if(source.id==='ibn-kathir'&&chapter.id===2)assert.ok(passageFor(data.sections,27));
   if(data.originalOnly){assert.ok(data.original.startsWith('https://archive.org/'));assert.ok(data.sections.filter(s=>s.kind==='passage').every(s=>!s.blocks.length));}
  }
 }
});
test('Ibn Kathir retains source headings and emphasizes only the leading verse translation',async()=>{
 const document=await json('public/study/ibn-kathir/2.json');
 const section=passageFor(document.sections,14);
 assert.equal(section.start,14);assert.equal(section.end,15);
 assert.ok(section.blocks.some(b=>b.type==='heading'&&b.text==="The Hypocrites' Cunning and Deceit"));
 assert.ok(section.blocks.some(b=>b.type==='heading'&&b.text==='Human and Jinn Devils'));
 const quotation=section.blocks.find(b=>b.text.startsWith('(But when they are alone with their Shayatin)'));
 assert.equal(quotation.parts[0].text,'(But when they are alone with their Shayatin)');
 assert.equal(quotation.parts[0].emphasis,'verse-translation');
 assert.ok(quotation.parts[1].text.startsWith(', meaning'));
 assert.equal(quotation.parts[1].emphasis,undefined);
 for(let surah=1;surah<=114;surah++){
  const data=await json(`public/study/ibn-kathir/${surah}.json`);
  assert.equal(data.format,2);
  for(const section of data.sections)for(const block of section.blocks){
   if(block.parts)assert.equal(block.parts.map(p=>p.text).join(''),block.text);
  }
 }
});
test('Shade retains the long surah prologue separately and maps Ayat al-Kursi to its passage',async()=>{
 const data=await json('public/study/shade/2.json');
 const introduction=data.sections.find(s=>s.kind==='overview');
 assert.ok(introduction.blocks.reduce((n,b)=>n+b.text.length,0)>25000);
 assert.equal(passageFor(data.sections,255).id,'passage-253');
 assert.ok(!introduction.blocks.some(b=>b.text==='| PROLOGUE'));
});
