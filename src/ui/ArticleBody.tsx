export function ArticleBody({ body }: { body: string }) {
  return <>{body.split(/\r?\n/).filter(line=>line.trim()).map((line,index)=>{
    if(line.startsWith('### '))return <h3 key={index}>{line.slice(4)}</h3>;
    if(line.startsWith('## '))return <h2 key={index}>{line.slice(3)}</h2>;
    return <p key={index}>{line}</p>;
  })}</>;
}
