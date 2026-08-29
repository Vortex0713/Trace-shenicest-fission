'use client';
import { ReactFlow,Background,Controls,MiniMap,MarkerType,Node,Edge } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { Dataset } from '@/lib/types';

type GraphData=Dataset&{conflicts:any[]};
const style=(kind:string,status:string,conflict=false):React.CSSProperties=>({width:kind==='source'?175:kind==='evidence'?235:kind==='claim'?265:245,padding:'11px 13px',borderRadius:11,fontSize:11,lineHeight:1.45,background:kind==='conclusion'?'#17324d':kind==='claim'?'#eaf6f4':conflict?'#fff4d6':'#fff',color:kind==='conclusion'?'white':'#12202f',border:`${status==='待核'?'2px dashed':'1px solid'} ${conflict?'#e6a500':kind==='claim'?'#20b8a6':'#cbd5df'}`,boxShadow:'0 6px 18px rgba(20,40,60,.08)'});

export function CaseEvidenceGraph({data,onSelect,impacted}:{data:GraphData;active:string;onSelect:(x:any)=>void;impacted:boolean}){
 if(!data.conclusions.length)return <div className="grid h-full place-items-center text-center"><div><div className="text-4xl">📁</div><h2 className="mt-4 font-semibold">当前事件还没有结论</h2><p className="mt-2 text-sm text-slate-500">新建核验后，AI 会自动生成该事件的独立证据地图。</p></div></div>;
 const conflictIds=new Set(data.conflicts.flatMap(x=>x.items.map((e:any)=>e.id)));
 const nodes:Node[]=[...data.sources.map((x,i)=>({id:x.id,position:{x:0,y:40+i*95},data:{label:`信源｜${x.organization}`},style:style('source','已验证')})),...data.evidences.map((x,i)=>({id:x.id,position:{x:230,y:30+i*95},data:{label:`证据｜${x.claimText}`},style:style('evidence',x.status,conflictIds.has(x.id))})),...data.claims.map((x,i)=>({id:x.id,position:{x:535,y:35+i*145},data:{label:`${x.type}判断｜${x.text}`},style:style('claim',x.status)})),...data.conclusions.map((x,i)=>({id:x.id,position:{x:880,y:55+i*175},data:{label:`结论｜${x.title}\n${x.statement}`},style:style('conclusion',x.status)}))];
 const ids=new Set(nodes.map(n=>n.id));const edges:Edge[]=data.relationships.filter(r=>ids.has(r.fromId)&&ids.has(r.toId)).map((r,i)=>({id:`edge_${i}`,source:r.fromId,target:r.toId,label:r.relation==='contradicts'?'冲突':'依据',animated:impacted,markerEnd:{type:MarkerType.ArrowClosed},className:impacted?'impact':'',style:{stroke:r.relation==='contradicts'?'#e65050':'#8aa0b3'}}));
 const all=[...data.sources,...data.evidences,...data.claims,...data.conclusions];return <div className="relative h-full"><div className="absolute left-5 top-4 z-10 rounded-xl border bg-white/95 p-3 shadow"><p className="text-xs font-semibold">当前事件完整证据地图</p><p className="mt-1 text-[10px] text-slate-500">{data.conclusions.length} 个结论 · {data.claims.length} 个判断 · {data.evidences.length} 条证据 · {data.sources.length} 个信源</p></div><ReactFlow nodes={nodes} edges={edges} fitView onNodeClick={(_,n)=>onSelect(all.find(x=>x.id===n.id))} minZoom={.2} maxZoom={1.5}><Background/><Controls/><MiniMap pannable zoomable/></ReactFlow></div>
}
