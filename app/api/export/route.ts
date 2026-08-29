import { NextResponse } from 'next/server';
import { getDataset } from '@/lib/db'; import { buildChain } from '@/lib/engine';
export async function GET(req:Request){const d=await getDataset(),id=new URL(req.url).searchParams.get('conclusionId');if(id){const c=d.conclusions.find(x=>x.id===id);if(!c||c.status!=='已验证')return NextResponse.json({error:'只有已验证结论允许导出'},{status:403});return NextResponse.json({schemaVersion:'1.0',exportedAt:new Date().toISOString(),evidenceGraph:buildChain(d,id)},{headers:{'Content-Disposition':`attachment; filename=trace-${id}.json`}})}return NextResponse.json({schemaVersion:'1.0',conclusions:d.conclusions.filter(x=>x.status==='已验证').map(x=>buildChain(d,x.id))});}

