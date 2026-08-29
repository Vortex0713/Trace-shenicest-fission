import { PrismaClient } from '@prisma/client';
import { demoData } from '../lib/demo-data';
const p=new PrismaClient();
async function main(){
 await p.auditLog.deleteMany();await p.relationship.deleteMany();await p.updateEvent.deleteMany();await p.conclusion.deleteMany();await p.claim.deleteMany();await p.evidence.deleteMany();await p.source.deleteMany();await p.researchCase.deleteMany();
 await p.source.createMany({data:demoData.sources.map(s=>({...s,url:s.url||null,publishDate:new Date(s.publishDate),retrievedDate:new Date(s.retrievedDate)}))});
 await p.evidence.createMany({data:demoData.evidences.map(e=>({...e,dataValue:e.dataValue||null,unit:e.unit||null,extractionDate:new Date(e.extractionDate)}))});
 await p.claim.createMany({data:demoData.claims.map(c=>({...c,assumptions:JSON.stringify(c.assumptions),evidenceIds:JSON.stringify(c.evidenceIds),contradictedBy:JSON.stringify(c.contradictedBy)}))});
 await p.conclusion.createMany({data:demoData.conclusions.map(c=>({...c,claimIds:JSON.stringify(c.claimIds),reviewedAt:c.reviewedAt?new Date(c.reviewedAt):null,createdAt:new Date(c.createdAt)}))});
 await p.relationship.createMany({data:demoData.relationships.map(({id,...r})=>r)});
 await p.auditLog.createMany({data:demoData.audits.map(a=>({id:a.id,nodeType:a.nodeType,nodeId:a.nodeId,action:a.action,operator:a.operator,note:a.note,createdAt:new Date(a.createdAt)}))});
 console.log('Trace 空白工作区已初始化，可摄取任意研究内容。');
}
main().finally(()=>p.$disconnect());
