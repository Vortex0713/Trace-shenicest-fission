import { NextResponse } from 'next/server';
import { getDataset } from '@/lib/db';
export async function GET(_:Request,{params}:{params:{id:string}}){const d=await getDataset();return NextResponse.json({source:d.sources.find(x=>x.id===params.id),evidences:d.evidences.filter(x=>x.sourceId===params.id)});}

