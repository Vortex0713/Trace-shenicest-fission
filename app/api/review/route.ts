import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { z } from 'zod';
const Body=z.object({nodeType:z.enum(['Claim','Conclusion']),nodeId:z.string(),status:z.enum(['草稿','待核','已验证','已驳回']),operator:z.string().min(1),note:z.string().default('')});
export async function POST(req:Request){try{const b=Body.parse(await req.json());if(b.nodeType==='Claim'){
 const c=await prisma.claim.findUnique({where:{id:b.nodeId}});if(!c)return NextResponse.json({error:'节点不存在'},{status:404});
 if(['估算','预测'].includes(c.type)&&b.status==='已验证'&&JSON.parse(c.assumptions).length===0)return NextResponse.json({error:'估算/预测判断缺少假设，禁止升级为已验证'},{status:409});
 await prisma.claim.update({where:{id:b.nodeId},data:{status:b.status}});
 }else{await prisma.conclusion.update({where:{id:b.nodeId},data:{status:b.status,reviewedAt:b.status==='已验证'?new Date():null}})}
 await prisma.auditLog.create({data:{nodeType:b.nodeType,nodeId:b.nodeId,action:`状态变更为${b.status}`,operator:b.operator,note:b.note}});return NextResponse.json({ok:true});
 }catch(e:any){return NextResponse.json({error:e?.message||'操作失败'},{status:400})}}

