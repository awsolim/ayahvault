import { useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import { useStudyCatalog, useStudyDocument, preferredSource, saveSource } from './data';
import { passageFor, sectionReference, type StudySource } from './model';
import StudyText from './StudyText';
import OriginalDocument from './OriginalDocument';
import Spinner from '../components/ui/Spinner';
import { verseText } from '../library/quran';
import './study.css';

export default function TafsirPanel({verse,go,prepareNavigation}:{verse:string;go:(verse:string)=>void;prepareNavigation:()=>void}) {
 const [surah,ayah]=verse.split(':').map(Number);
 const catalog=useStudyCatalog();
 const [preference,setPreference]=useState(()=>preferredSource('tafsir'));
 const sources=catalog.data?.filter(s=>s.passages.includes(surah))||[];
 const source=sources.find(s=>s.id===preference)||sources[0];
 return <div className="tafsir-reader">
  {catalog.error?<button onClick={catalog.retry}>Couldn’t load sources. Retry</button>:!source?<Spinner/>:<>
   <label className="study-source">Tafsir source<select aria-label="Tafsir source" value={source.id} onChange={e=>{setPreference(e.target.value);saveSource('tafsir',e.target.value);}}>{sources.map(s=><option key={s.id} value={s.id}>{s.name} · {s.language==='ar'?'العربية':'English'}</option>)}</select></label>
   <Passage key={source.id+':'+verse} source={source} surah={surah} ayah={ayah} go={go} prepareNavigation={prepareNavigation}/>
  </>}
 </div>;
}
function Passage({source,surah,ayah,go,prepareNavigation}:{source:StudySource;surah:number;ayah:number;go:(verse:string)=>void;prepareNavigation:()=>void}) {
 const {data,error,retry}=useStudyDocument(source.id,surah);
 const location=useLocation();
 const body=useRef<HTMLDivElement>(null);
 const section=data&&passageFor(data.sections,ayah);
 const sections=data?.sections.filter(s=>s.kind==='passage'&&s.id!=='commentary')||[];
 const index=sections.findIndex(s=>s.id===section?.id);
 useLayoutEffect(()=>{body.current?.scrollTo(0,0);},[section?.id]);
 if(error)return <button className="study-retry" onClick={retry}>Couldn’t load this tafsir. Retry</button>;
 if(!data)return <Spinner/>;
 return <div className="tafsir-reading" ref={body}>
  <div className="study-reading-links"><Link onClick={prepareNavigation} to={`/surah/${surah}/overview?source=${source.id}`} state={{returnTo:location.pathname+location.search,returnState:location.state}}>Surah Overview</Link><Link onClick={prepareNavigation} to={`/surah/${surah}/study?source=${source.id}${section?'&section='+section.id:''}`} state={{returnTo:location.pathname+location.search,returnState:location.state}}>Read continuously</Link></div>
  {section?<>
   <p className="study-reference">{sectionReference(surah,section)}{section.id==='commentary'?' · Complete surah commentary':''}</p>
   <details className="study-selected-ayah"><summary>Selected ayah · {surah}:{ayah}</summary><p className="study-ayah" lang="ar" dir="rtl">{verseText(surah+':'+ayah)}</p></details>
   {data.originalOnly&&data.original?<OriginalDocument url={data.original}/>:<StudyText section={section} language={source.language}/>}
   {sections.length>1&&<nav className="study-pagination" aria-label="Tafsir passage navigation"><button disabled={index<=0} onClick={()=>go(surah+':'+sections[index-1].start)}><ChevronLeft size={16}/>Previous passage</button><button disabled={index<0||index===sections.length-1} onClick={()=>go(surah+':'+sections[index+1].start)}>Next passage<ChevronRight size={16}/></button></nav>}
  </>:<p className="study-empty">This source has no mapped commentary for {surah}:{ayah}. Choose another source.</p>}
  <footer className="study-attribution">{source.provider}<a href={data.original||source.url} target="_blank" rel="noreferrer">Original source<ExternalLink size={13}/></a></footer>
 </div>;
}
