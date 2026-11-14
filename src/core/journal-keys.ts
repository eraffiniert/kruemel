export const noteKey=(text:string)=>text.normalize('NFKC').toUpperCase().toLocaleLowerCase('de').replace(/[„“”«»]/g,'\"').replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim().replace(/[.!?]+$/,'');
export function hashText(text:string){let n=2166136261;for(const c of text)n=Math.imul(n^c.charCodeAt(0),16777619);return(n>>>0).toString(36);}
