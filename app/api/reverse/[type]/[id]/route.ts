import { NextResponse } from 'next/server';
import { getDataset } from '@/lib/db';
export async function GET(_:Request,{params}:{params:{type:string,id:string}}){const d=await getDataset();let claimIds:string[]=[];if(params.type==='evidence')claimIds=d.claims.filter(c=>c.evidenceIds.includes(params.id)).map(c=>c.id);if(params.type==='claim')claimIds=[params.id];return NextResponse.json({claims:d.claims.filter(c=>claimIds.includes(c.id)),conclusions:d.conclusions.filter(c=>c.claimIds.some(x=>claimIds.includes(x)))});}

