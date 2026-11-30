import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import chapters from '../assets/chapters.json';
import { useStudyCatalog, useStudyDocument, preferredSource, saveSource } from './data';
import { sectionReference, type StudySource } from './model';
import StudyText from './StudyText';
import OriginalDocument from './OriginalDocument';
import Spinner from '../components/ui/Spinner';
import Seo from '../lib/Seo';
import './study.css';

export default function SurahStudy({overview=false}:{overview?:boolean}) {
 const {surah:parameter}=useParams();
 const surah=Number(parameter);
 const chapter=chapters.find(c=>c.id===surah);
 const location=useLocation();
 const navigate=useNavigate();
 const [params,setParams]=useSearchParams();
 const catalog=useStudyCatalog();
 const wanted=params.get('source')||preferredSource(overview?'overview':'tafsir');
 const sources=catalog.data?.filter(s=>(overview?s.overviews:s.passages).includes(surah))||[];
 const source=sources.find(s=>s.id===wanted)||sources[0];
 if(!chapter)return <div className="surah-study"><h1>Surah not found</h1><Link to="/">Surahs</Link></div>;
 return <article className="surah-study">
  <Seo title={chapter.name+' · '+(overview?'Surah Overview':'Tafsir')}/>
  {location.state?.returnTo?<button className="study-back" onClick={()=>navigate(-1)}><ArrowLeft size={18}/>Back to reading</button>:<Link className="study-back" to="/"><ArrowLeft size={18}/>Surahs</Link>}
  <header className="study-title"><span lang="ar" dir="rtl">{chapter.arabic}</span><h1>{chapter.name}</h1><p>{overview?'Surah Overview':'Tafsir'} · {chapter.verses} ayahs · {chapter.revelation==='makkah'?'Makkan':'Madinan'}</p></header>
  <nav className="study-page-tabs" aria-label="Surah study"><Link aria-current={overview?'page':undefined} to={`/surah/${surah}/overview${source?'?source='+source.id:''}`} replace state={location.state}>Overview</Link><Link aria-current={!overview?'page':undefined} to={`/surah/${surah}/study${source?'?source='+source.id:''}`} replace state={location.state}>Commentary</Link><Link to={'/mushaf?surah='+surah}>Read in Mushaf</Link></nav>
  {catalog.error?<button className="study-retry" onClick={catalog.retry}>Couldn’t load sources. Retry</button>:!catalog.data?<Spinner/>:!source?<p className="study-empty">No standalone introduction is available for this surah yet. <Link to={`/surah/${surah}/study`}>Read its commentary</Link>.</p>:<>
   <label className="study-source">{overview?'Overview source':'Tafsir source'}<select aria-label={overview?"Overview source":"Tafsir source"} value={source.id} onChange={e=>{saveSource(overview?'overview':'tafsir',e.target.value);setParams({source:e.target.value},{replace:true,state:location.state});}}>{sources.map(s=><option key={s.id} value={s.id}>{s.name} · {s.language==='ar'?'العربية':'English'}</option>)}</select></label>
   <SurahContent key={source.id+':'+surah+':'+overview} source={source} surah={surah} overview={overview} sectionId={params.get('section')} changeSection={id=>setParams({source:source.id,section:id},{replace:true,state:location.state})}/>
  </>}
 </article>;
}
function SurahContent({source,surah,overview,sectionId,changeSection}:{source:StudySource;surah:number;overview:boolean;sectionId:string|null;changeSection:(id:string)=>void}) {
 const {data,error,retry}=useStudyDocument(source.id,surah);
 const top=useRef<HTMLDivElement>(null);
 const sections=data?.sections.filter(s=>overview?s.kind==='overview':s.kind==='passage')||[];
 const section=sections.find(s=>s.id===sectionId)||sections.find(s=>s.id!=='commentary')||sections[0];
 useEffect(()=>{if(sectionId)top.current?.scrollIntoView({block:'start'});},[sectionId]);
 if(error)return <button className="study-retry" onClick={retry}>Couldn’t load this source. Retry</button>;
 if(!data)return <Spinner/>;
 if(!section)return <p className="study-empty">This source has no standalone introduction for this surah.</p>;
 const index=sections.indexOf(section);
 return <>
  {!overview&&sections.length>1&&<label className="study-source">Passage<select aria-label="Passage" value={section.id} onChange={e=>changeSection(e.target.value)}>{sections.map(s=><option key={s.id} value={s.id}>{sectionReference(surah,s)}{s.title?' · '+s.title:''}</option>)}</select></label>}
  <div ref={top} className="study-content-start">
   {!overview&&<h2 className="study-section-heading">{sectionReference(surah,section)}{section.title?' · '+section.title:''}</h2>}
   {data.originalOnly&&data.original?<OriginalDocument url={data.original}/>:<StudyText section={section} language={source.language}/>}
  </div>
  {!overview&&sections.length>1&&<nav className="study-pagination" aria-label="Commentary navigation"><button disabled={index===0} onClick={()=>changeSection(sections[index-1].id)}>Previous passage</button><button disabled={index===sections.length-1} onClick={()=>changeSection(sections[index+1].id)}>Next passage</button></nav>}
  <footer className="study-attribution">{source.provider}<a href={data.original||source.url} target="_blank" rel="noreferrer">Original source<ExternalLink size={13}/></a></footer>
 </>;
}
