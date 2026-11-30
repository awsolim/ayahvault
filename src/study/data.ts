import { useEffect, useState } from 'react';
import type { StudyDocument, StudySource } from './model';
const cache = new Map<string, unknown>();
export function useStudyData<T>(path: string) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{path:string; data?:T; error?:boolean}>(()=>({path, data:cache.get(path) as T|undefined}));
  useEffect(() => {
    const controller = new AbortController();
    if(cache.has(path)) { setResult({path,data:cache.get(path) as T}); return; }
    setResult({path});
    fetch('/study/'+path, {signal:controller.signal}).then(async response=>{
      if(!response.ok) throw Error('Unavailable');
      const data=await response.json() as T;
      if(!controller.signal.aborted){cache.set(path,data);setResult({path,data});}
    }).catch(()=>{if(!controller.signal.aborted)setResult({path,error:true});});
    return ()=>controller.abort();
  },[path,attempt]);
  return {data:result.path===path?result.data:cache.get(path) as T|undefined,error:result.path===path&&result.error,retry:()=>{cache.delete(path);setAttempt(a=>a+1);}};
}
export const useStudyCatalog = () => useStudyData<StudySource[]>('catalog.json');
export const useStudyDocument = (source:string,surah:number) => useStudyData<StudyDocument>(`${source}/${surah}.json${source==='ibn-kathir'?'?format=2':''}`);
export function preferredSource(kind:'tafsir'|'overview') {
  try{return localStorage.getItem('ayahvault-study-'+kind)||'';}catch{return '';}
}
export function saveSource(kind:'tafsir'|'overview',source:string){try{localStorage.setItem('ayahvault-study-'+kind,source);}catch{/* Reading still works without persistence. */}}
