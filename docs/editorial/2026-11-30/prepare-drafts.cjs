// Read shared records and prepare local review material. Never publishes or mutates shared data.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const out=__dirname,root=path.resolve(out,'../../..');
async function main(){
 const website='C:/Users/josep/01_Business/Sound Fitness/Website/SoundFitness-EasyWP';
 require(path.join(website,'node_modules/@next/env')).loadEnvConfig(website,false,{info(){},error(){}});
 const sql=require(path.join(website,'node_modules/postgres'))(process.env.DATABASE_URL,{max:1,ssl:'require',connect_timeout:15,onnotice(){}});
 let drafts,publications;
 try{await sql.begin(async tx=>{await tx.unsafe('set transaction read only');drafts=await tx.unsafe("select id,bank,source_key,title,summary,fields,revision from app_content_drafts where bank='news' order by source_key");publications=await tx.unsafe("select id,bank,source_key,title,summary,fields,revision from app_content_publications where bank='news' order by source_key");});}finally{await sql.end();}
 const save=(name,value)=>fs.writeFileSync(path.join(out,name),JSON.stringify(value,null,2));
 save('existing-drafts.json',drafts);save('existing-publications.json',publications);
 const pack=JSON.parse(fs.readFileSync(path.join(root,'docs/editorial/2026-11-23/draft-pack.json'),'utf8'));
 const byKey=new Map(drafts.map(d=>[d.source_key,d]));
 for(const item of pack.drafts){const current=byKey.get(item.source_key);item.operation=current?'review-existing-revision-before-edit':'create-if-absent';item.expectedRevision=current?.revision??null;
  if(item.editorialAction==='refresh-existing-story-preserve-identity-and-publication-date')item.fields['Article text']=item.fields['Article text'].replaceAll('November 23, 2026','November 30, 2026');
 }
 const campaign=pack.drafts.find(d=>d.source_key==='weekly-2026-11-09-world-diabetes-day');
 campaign.title='After World Diabetes Day: keep early action on the agenda';
 campaign.summary='WHO’s 2026 World Diabetes Day campaign focuses on earlier diagnosis, access to care and reducing stigma. Its learning resources remain useful after the November 14 observance.';
 campaign.fields['Article text']='World Diabetes Day was observed on November 14. WHO’s 2026 campaign emphasizes early action: earlier diagnosis, access to comprehensive care and reducing diabetes stigma. Use its official resources to learn about the campaign and prepare questions for a healthcare professional. These are awareness resources, not a diagnosis or a training prescription. This is not a Sound Fitness event or an announcement of local screening services. The photograph shows Palazzo Chigi illuminated for the 2024 observance and is labeled as a historical illustration. Source reviewed November 30, 2026. Set the actual publication date only when this draft is published.';
 campaign.editorialAction='refresh-unpublished-campaign-draft-after-observance-preserve-source-identity';
 const amr=pack.drafts.find(item=>item.source_key==='weekly-2026-11-23-world-amr-awareness');
 if(amr){amr.title='After AMR Awareness Week: keep infection prevention in your routine';amr.summary='WHO’s November 18–24 campaign has ended; its prevention message remains useful. CDC guidance explains clean hands and appropriate antibiotic use.';amr.fields['Article text']=amr.fields['Article text'].replace('World AMR Awareness Week runs November 18–24, 2026.','World AMR Awareness Week took place November 18–24, 2026.').replace('Sources reviewed November 23, 2026.','Sources reviewed November 30, 2026.');amr.editorialAction='refresh-unpublished-campaign-after-observance-preserve-source-identity';}
 // Old publication timestamps remain untouched. New, unpublished campaign date stays blank.
 const hashes=pack.drafts.map(d=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'public',d.fields['Image URL']))).digest('hex'));
 if(new Set(hashes).size!==pack.drafts.length)throw Error('Photo uniqueness failed');
 const counts=pack.drafts.reduce((result,d)=>(result[d.fields.Topic]=(result[d.fields.Topic]||0)+1,result),{});
 if(Object.values(counts).some(count=>count<10))throw Error('Topic count failed');
 const links=[...new Set(pack.drafts.flatMap(d=>[d.fields['Source URL'],...(d.additionalSources||[]).map(source=>source.url)]).filter(Boolean))];
 const linkChecks=await Promise.all(links.map(async url=>{try{const r=await fetch(url,{signal:AbortSignal.timeout(25000)});await r.arrayBuffer();return {url,status:r.status,finalUrl:r.url};}catch{return {url,status:'unavailable'};}}));
 save('source-link-checks.json',linkChecks);
 const admin=await fetch('https://thesoundfitness.app/admin',{signal:AbortSignal.timeout(25000)});
 const response=await fetch('https://thesoundfitness.app/api/content?bank=news',{signal:AbortSignal.timeout(25000)});
 const feed=response.ok?await response.json():[];save('member-feed.json',feed);
 save('live-access-check.json',{checkedAt:new Date().toISOString(),publicFeedStatus:response.status,publishedCount:feed.length,adminHttpStatus:admin.status,adminFinalUrl:admin.url,publicationAccess:'Read-only HTTP admin check; no authenticated publication access established',sharedDraftCount:drafts.length,sharedPublicationCount:publications.length,sharedWrites:false});
 pack.preparedAt=new Date().toISOString();pack.status='local-review-drafts-not-published';save('draft-pack.json',pack);
 save('checks.json',{drafts:pack.drafts.length,counts,uniqueImagePaths:new Set(pack.drafts.map(d=>d.fields['Image URL'])).size,uniquePhotoHashes:new Set(hashes).size,existingPhotosRetained:62,newLicensedPhotos:0,duplicateSourceKeys:pack.drafts.length-new Set(pack.drafts.map(d=>d.source_key)).size,sourceLinks:linkChecks.length,failedSourceLinks:linkChecks.filter(r=>r.status!==200).length,sharedDraftCount:drafts.length,sharedPublicationCount:publications.length,memberFeedCount:feed.length,published:false});
 console.log(JSON.stringify({drafts:pack.drafts.length,counts,sharedDrafts:drafts.length,published:feed.length,sourceFailures:linkChecks.filter(r=>r.status!==200).length}));
}
main().catch(error=>{console.error(error.message.replace(/postgres(?:ql)?:\/\/\S+/gi,'[database address]'));process.exitCode=1;});
