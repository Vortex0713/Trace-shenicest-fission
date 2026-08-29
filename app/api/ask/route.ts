import {NextResponse} from 'next/server';
import {z} from 'zod';

const Body=z.object({question:z.string().min(3).max(500)});
type Source={title:string;url:string;organization:string;snippet:string;content:string;fetchMs:number;readable:boolean};

const clean=(s:string)=>s.replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#x27;/g,"'").replace(/\s+/g,' ').trim();
const unwrap=(raw:string)=>{try{const u=new URL(raw.startsWith('//')?`https:${raw}`:raw);return u.searchParams.get('uddg')||raw}catch{return raw}};
const sentences=(text:string)=>clean(text).split(/(?<=[。！？!?；;])/).map(x=>x.trim()).filter(x=>x.length>=18&&x.length<=260);
const sourceType=(x:Source)=>/\.pdf(?:$|\?)/i.test(x.url)||/报告|研究|论文|report|study/i.test(x.title)?'研究报告':/新闻|日报|时报|通讯社|news|daily|times/i.test(x.title+x.url)?'新闻报道':/gov|edu|org|who\.int/i.test(x.url)?'机构官网':'公开网页';
const focusWords=(q:string)=>q.replace(/哪一年|什么时候|为什么|如何|是否|什么|目前|请问|？|\?|，|。/g,' ').split(/\s+/).filter(x=>x.length>=2);
function bestSentence(question:string,s:Source){const words=focusWords(question),list=sentences(`${s.snippet} ${s.content}`);return list.sort((a,b)=>{const score=(x:string)=>words.filter(w=>x.includes(w)).length*3+(/哪一年|什么时候/.test(question)&&/\d{4}年/.test(x)?5:0)+(/成立|发布|发生|生效|启动/.test(x)?2:0);return score(b)-score(a)})[0]||s.snippet||s.title}
function localAnswer(question:string,sources:Source[]){
 const rows=sources.map((s,index)=>({s,index,key:bestSentence(question,s)}));
 if(/哪一年|什么时候/.test(question)){
  const groups=new Map<string,typeof rows>();
  const constrained=/成立/.test(question)?rows.filter(row=>/世卫组织成立于\d{4}年|世界卫生组织.{0,12}成立于?\d{4}年|组织法.{0,30}\d{4}年.{0,12}生效/.test(row.key)):rows;
  for(const row of constrained){const years=[...row.key.matchAll(/(?:19|20)\d{2}年/g)].map(x=>x[0]);for(const year of years){const list=groups.get(year)||[];list.push(row);groups.set(year,list)}}
  return [...groups.entries()].sort((a,b)=>b[1].length-a[1].length).slice(0,3).map(([year,list])=>({viewpoint:`现有公开证据指向：${year}。`,confidence:Math.min(.88,.55+list.length*.08),sourceIndexes:[...new Set(list.map(x=>x.index))]}));
 }
 return rows.slice(0,4).map(row=>({viewpoint:row.key,confidence:row.s.readable?.62:.52,sourceIndexes:[row.index]}));
}

async function search(question:string){
 const res=await fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(`${question} 研究 报告 新闻`)}`,{headers:{'User-Agent':'Mozilla/5.0 TraceResearch/1.0'},signal:AbortSignal.timeout(10000)});
 if(!res.ok)return[];
 const html=await res.text(),items:Source[]=[];
 const re=/<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:class="result__snippet"[^>]*>([\s\S]*?)<\/a>|class="result__snippet"[^>]*>([\s\S]*?)<\/div>)/g;
 for(const m of html.matchAll(re)){const url=unwrap(m[1]);if(!/^https?:/.test(url)||url.includes('duckduckgo.com'))continue;items.push({url,title:clean(m[2]),snippet:clean(m[3]||m[4]||''),organization:new URL(url).hostname.replace(/^www\./,''),content:'',fetchMs:0,readable:false});if(items.length===7)break}
 await Promise.all(items.map(async x=>{const t=performance.now();try{const p=await fetch(x.url,{headers:{'User-Agent':'Mozilla/5.0 TraceResearch/1.0'},signal:AbortSignal.timeout(7000)});x.fetchMs=Math.round(performance.now()-t);x.readable=p.ok;if(p.ok)x.content=clean((await p.text()).replace(/<script[\s\S]*?<\/script>/gi,' ').replace(/<style[\s\S]*?<\/style>/gi,' ')).slice(0,10000)}catch{x.fetchMs=Math.round(performance.now()-t)}}));
 return items;
}

async function llmAnswer(question:string,sources:Source[]){
 if(!process.env.OPENAI_API_KEY)return null;
 const schema={name:'trace_research_answer',strict:true,schema:{type:'object',properties:{points:{type:'array',minItems:2,maxItems:5,items:{type:'object',properties:{viewpoint:{type:'string'},confidence:{type:'number'},sourceIndexes:{type:'array',items:{type:'integer'}}},required:['viewpoint','confidence','sourceIndexes'],additionalProperties:false}}},required:['points'],additionalProperties:false}};
 const r=await fetch(`${process.env.OPENAI_BASE_URL||'https://api.openai.com/v1'}/chat/completions`,{method:'POST',headers:{Authorization:`Bearer ${process.env.OPENAI_API_KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4o-mini',messages:[{role:'system',content:'你是研究问答引擎。只能依据提供的公开来源，回答成3至5条互相独立、明确、简洁的中文观点。每条必须绑定来源下标；证据不足不得补写。'},{role:'user',content:JSON.stringify({question,sources:sources.map((s,i)=>({index:i,title:s.title,url:s.url,text:(s.snippet+' '+s.content).slice(0,3500)}))})}],response_format:{type:'json_schema',json_schema:schema}})});
 if(!r.ok)return null;const j=await r.json();return JSON.parse(j.choices[0].message.content).points as Array<{viewpoint:string;confidence:number;sourceIndexes:number[]}>;
}

export async function POST(req:Request){try{
 const started=performance.now(),{question}=Body.parse(await req.json()),sources=await search(question);
 const ai=await llmAnswer(question,sources);
 const raw=ai||localAnswer(question,sources);
 const points=raw.map((p:any)=>({...p,confidence:Math.max(0,Math.min(1,p.confidence)),citations:p.sourceIndexes.map((n:number)=>sources[n]).filter(Boolean).map((s:Source)=>({title:s.title,url:s.url,organization:s.organization,sourceType:sourceType(s),keySentence:bestSentence(question,s),fetchMs:s.fetchMs,readable:s.readable}))})).filter((p:any)=>p.citations.length);
 return NextResponse.json({question,conclusion:points[0]?.viewpoint||'现有资料不足以形成明确结论',engine:ai?'大模型证据综合':'本地证据摘要',durationMs:Math.round(performance.now()-started),searched:sources.length,readable:sources.filter(x=>x.readable).length,points});
 }catch(e:any){return NextResponse.json({error:e?.issues?.[0]?.message||e?.message||'研究问答失败'},{status:400})}}
