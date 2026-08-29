import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

// 删除一个研究事件及其完整证据血缘，避免产生跨事件孤儿节点。
export async function DELETE(_:Request,{params}:{params:{id:string}}){
 const id=params.id;
 const item=await prisma.researchCase.findUnique({where:{id}});
 if(!item)return NextResponse.json({error:'事件文件夹不存在'},{status:404});
 const [sources,claims,conclusions]=await Promise.all([
  prisma.source.findMany({where:{caseId:id},select:{id:true}}),
  prisma.claim.findMany({where:{caseId:id},select:{id:true,evidenceIds:true}}),
  prisma.conclusion.findMany({where:{caseId:id},select:{id:true}})
 ]);
 const sourceIds=sources.map(x=>x.id);
 const evidenceIds=claims.flatMap(x=>{try{return JSON.parse(x.evidenceIds) as string[]}catch{return[]}});
 const claimIds=claims.map(x=>x.id),conclusionIds=conclusions.map(x=>x.id);
 const allIds=[...sourceIds,...evidenceIds,...claimIds,...conclusionIds];
 await prisma.$transaction([
  prisma.relationship.deleteMany({where:{OR:[{fromId:{in:allIds}},{toId:{in:allIds}}]}}),
  prisma.auditLog.deleteMany({where:{nodeId:{in:allIds}}}),
  prisma.updateEvent.deleteMany({where:{sourceId:{in:sourceIds}}}),
  prisma.conclusion.deleteMany({where:{caseId:id}}),
  prisma.claim.deleteMany({where:{caseId:id}}),
  prisma.evidence.deleteMany({where:{id:{in:evidenceIds}}}),
  prisma.source.deleteMany({where:{caseId:id}}),
  prisma.researchCase.delete({where:{id}})
 ]);
 return NextResponse.json({ok:true,deleted:{sources:sourceIds.length,evidences:evidenceIds.length,claims:claimIds.length,conclusions:conclusionIds.length}});
}
