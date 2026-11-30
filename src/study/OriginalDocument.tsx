export default function OriginalDocument({url}:{url:string}) {
 return <div className="study-original">
  <p>This chapter is available in its original scanned edition.</p>
  <a href={url} target="_blank" rel="noreferrer">Open original PDF</a>
  <p className="study-source-note">The extracted text needs checking before it can be offered as a reading view.</p>
 </div>;
}
