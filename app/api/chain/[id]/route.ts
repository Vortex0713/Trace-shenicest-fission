import { NextResponse } from 'next/server';
import { getDataset } from '@/lib/db';
import { buildChain } from '@/lib/engine';
export async function GET(_:Request,{params}:{params:{id:string}}){const chain=buildChain(await getDataset(),params.id);return chain?NextResponse.json(chain,{headers:{'Cache-Control':'public, max-age=30, stale-while-revalidate=120'}}):NextResponse.json({error:'结论不存在'},{status:404});}

