import type { StudySection } from './model';
export default function StudyText({section,language}:{section:StudySection;language:'ar'|'en'}) {
  return <div className={'study-prose '+(language==='ar'?'study-arabic':'')} lang={language} dir={language==='ar'?'rtl':'ltr'}>
    {section.blocks ? section.blocks.map((b,i)=>b.type==='heading'?<h3 key={i}>{b.text}</h3>:b.type==='quote'?<blockquote key={i}>{b.text}</blockquote>:<p key={i} dir="auto">{b.text}</p>) : section.text?.split(/\n+/).filter(Boolean).map((text,i)=><p key={i} dir="auto">{text}</p>)}
  </div>;
}
