import { NextResponse } from 'next/server';
import { getDataset, prisma } from '@/lib/db';
import { propagate } from '@/lib/engine';
import { z } from 'zod';
const Body=z.object({sourceId:z.string(),changeDescription:z.string().min(1),operator:z.string().default('现场演示员')});
export async function POST(req:Request){try{const b=Body.parse(await req.json()), d=await getDataset(), impact=propagate(d,b.sourceId), id=`up-${Date.now()}`;
 await prisma.$transaction([prisma.updateEvent.create({data:{id,sourceId:b.sourceId,changeDescription:b.changeDescription,detectedDate:new Date(),affectedEvidenceIds:JSON.stringify(impact.eids),affectedClaimIds:JSON.stringify(impact.cids),affectedConclusionIds:JSON.stringify(impact.coids),impactScore:impact.impactScore}}),...impact.coids.map(x=>prisma.conclusion.update({where:{id:x},data:{status:'待核',reviewedAt:null}})),prisma.auditLog.create({data:{nodeType:'Source',nodeId:b.sourceId,action:'信源更新并触发影响传导',operator:b.operator,note:b.changeDescription}})]);
 return NextResponse.json({id,...impact});}catch(e:any){return NextResponse.json({error:e?.message||'更新失败，请先运行 npm run setup'},{status:400})}}

