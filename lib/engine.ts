import { Dataset, Evidence } from './types';

export function scoreEvidence(e:Evidence, data:Dataset){
 const source=data.sources.find(s=>s.id===e.sourceId)!;
 const age=Math.max(0,(Date.now()-new Date(source.publishDate).getTime())/31557600000);
 const authority=source.credibilityBase*5, freshness=Math.max(1,5-age*.6);
 const primary=source.type==='政府文件'||source.type==='行业数据'?5:source.type==='行业协会'?4.5:3.8;
 const cross=Math.min(5,2+data.evidences.filter(x=>x.metricKey===e.metricKey).length);
 const extraction=e.extractionConfidence*5;
 const total=authority*.3+freshness*.15+primary*.15+cross*.2+extraction*.2;
 return {stars:Math.max(1,Math.min(5,Math.round(total))),total:+total.toFixed(2),breakdown:{'来源权威':+authority.toFixed(1),'时效性':+freshness.toFixed(1),'一手程度':primary,'交叉验证':cross,'抽取置信':+extraction.toFixed(1)}};
}

export function detectConflicts(data:Dataset){
 const groups=new Map<string,Evidence[]>();
 data.evidences.filter(e=>e.dataValue).forEach(e=>{const k=`${e.metricKey}|${e.timeRange}|${e.scope}`;groups.set(k,[...(groups.get(k)||[]),e])});
 return [...groups.entries()].flatMap(([key,items])=>{const nums=items.map(x=>Number(x.dataValue)).filter(Number.isFinite);if(nums.length<2)return[];const delta=(Math.max(...nums)-Math.min(...nums))/Math.max(1,Math.abs(Math.min(...nums)));return delta>.15?[{id:key,metricKey:items[0].metricKey,delta:+(delta*100).toFixed(1),items,explanation:`同一指标的最大差异为 ${(delta*100).toFixed(1)}%，超过15%阈值。差异来自：${items.map(x=>x.caliber).join('；')}。系统不自动选择，请人工裁决。`}]:[]});
}

export function buildChain(data:Dataset, conclusionId:string){
 const conclusion=data.conclusions.find(x=>x.id===conclusionId); if(!conclusion)return null;
 const claims=data.claims.filter(x=>conclusion.claimIds.includes(x.id));
 const ids=new Set(claims.flatMap(x=>x.evidenceIds));
 const evidences=data.evidences.filter(x=>ids.has(x.id));
 const sourceIds=new Set(evidences.map(x=>x.sourceId));
 return {conclusion,claims,evidences,sources:data.sources.filter(x=>sourceIds.has(x.id)),relationships:data.relationships.filter(r=>r.toId===conclusionId||claims.some(c=>c.id===r.toId)||evidences.some(e=>e.id===r.fromId))};
}

// 由信源开始沿反向依赖边进行广度优先传播。
export function propagate(data:Dataset, sourceId:string){
 const eids=data.evidences.filter(e=>e.sourceId===sourceId).map(e=>e.id);
 const cids=data.claims.filter(c=>c.evidenceIds.some(x=>eids.includes(x))).map(c=>c.id);
 const coids=data.conclusions.filter(c=>c.claimIds.some(x=>cids.includes(x))).map(c=>c.id);
 return {eids,cids,coids,impactScore:Math.min(100,Math.round(eids.length*8+cids.length*15+coids.length*25))};
}
