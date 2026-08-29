import { PrismaClient } from '@prisma/client';
import { demoData } from './demo-data';
import { Dataset } from './types';
const g=globalThis as unknown as {prisma?:PrismaClient};
export const prisma=g.prisma||new PrismaClient(); if(process.env.NODE_ENV!=='production')g.prisma=prisma;
const parse=(s:string)=>{try{return JSON.parse(s)}catch{return[]}};

export async function getDataset():Promise<Dataset>{
 try{
  const [cases,sources,evidences,claims,conclusions,relationships,updates,audits]=await Promise.all([prisma.researchCase.findMany({where:{archived:false},orderBy:{createdAt:'desc'}}),prisma.source.findMany(),prisma.evidence.findMany(),prisma.claim.findMany(),prisma.conclusion.findMany(),prisma.relationship.findMany(),prisma.updateEvent.findMany({orderBy:{detectedDate:'desc'}}),prisma.auditLog.findMany({orderBy:{createdAt:'desc'}})]);
  if(!sources.length&&!cases.length) return structuredClone(demoData);
  return {cases:cases.map(x=>({...x,createdAt:x.createdAt.toISOString(),updatedAt:x.updatedAt.toISOString()})),sources:sources.map(x=>({...x,url:x.url||undefined,publishDate:x.publishDate.toISOString(),retrievedDate:x.retrievedDate.toISOString()})),evidences:evidences.map(x=>({...x,dataValue:x.dataValue||undefined,unit:x.unit||undefined,extractionDate:x.extractionDate.toISOString()})) as any,claims:claims.map(x=>({...x,searchedAt:x.searchedAt?.toISOString()||null,assumptions:parse(x.assumptions),evidenceIds:parse(x.evidenceIds),contradictedBy:parse(x.contradictedBy)})) as any,conclusions:conclusions.map(x=>({...x,claimIds:parse(x.claimIds),reviewedAt:x.reviewedAt?.toISOString()||null,createdAt:x.createdAt.toISOString()})) as any,relationships:relationships as any,updates:updates.map(x=>({...x,detectedDate:x.detectedDate.toISOString(),affectedEvidenceIds:parse(x.affectedEvidenceIds),affectedClaimIds:parse(x.affectedClaimIds),affectedConclusionIds:parse(x.affectedConclusionIds)})),audits:audits.map(x=>({...x,createdAt:x.createdAt.toISOString()}))};
 }catch{return structuredClone(demoData)}
}
