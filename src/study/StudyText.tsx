import type { StudySection } from './model';
import { Fragment } from 'react';
export default function StudyText({section,language}:{section:StudySection;language:'ar'|'en'}) {
  return <div className={'study-prose '+(language==='ar'?'study-arabic':'')} lang={language} dir={language==='ar'?'rtl':'ltr'}>
    {section.blocks ? section.blocks.map((b,i)=>b.type==='heading'?<h3 key={i}>{b.text}</h3>:b.type==='quote'?<blockquote key={i}>{b.text}</blockquote>:<p key={i} dir="auto">{b.parts?b.parts.map((part,j)=>part.emphasis==='verse-translation'?<strong className="study-verse-translation" key={j}>{part.text}</strong>:<Fragment key={j}>{part.text}</Fragment>):b.text}</p>) : section.text?.split(/\n+/).filter(Boolean).map((text,i)=><p key={i} dir="auto">{text}</p>)}
  </div>;
}
