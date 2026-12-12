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
 const pack=JSON.parse(fs.readFileSync(path.join(root,'docs/editorial/2026-11-16/draft-pack.json'),'utf8'));
 const byKey=new Map(drafts.map(d=>[d.source_key,d]));
 for(const item of pack.drafts){const current=byKey.get(item.source_key);item.operation=current?'review-existing-revision-before-edit':'create-if-absent';item.expectedRevision=current?.revision??null;
  if(item.editorialAction==='refresh-existing-story-preserve-identity-and-publication-date')item.fields['Article text']=item.fields['Article text'].replaceAll('November 16, 2026','November 23, 2026');
 }
 const campaign=pack.drafts.find(d=>d.source_key==='weekly-2026-11-09-world-diabetes-day');
 campaign.title='After World Diabetes Day: keep early action on the agenda';
 campaign.summary='WHO’s 2026 World Diabetes Day campaign focuses on earlier diagnosis, access to care and reducing stigma. Its learning resources remain useful after the November 14 observance.';
 campaign.fields['Article text']='World Diabetes Day was observed on November 14. WHO’s 2026 campaign emphasizes early action: earlier diagnosis, access to comprehensive care and reducing diabetes stigma. Use its official resources to learn about the campaign and prepare questions for a healthcare professional. These are awareness resources, not a diagnosis or a training prescription. This is not a Sound Fitness event or an announcement of local screening services. The photograph shows Palazzo Chigi illuminated for the 2024 observance and is labeled as a historical illustration. Source reviewed November 23, 2026. Set the actual publication date only when this draft is published.';
 campaign.editorialAction='refresh-unpublished-campaign-draft-after-observance-preserve-source-identity';
 const amrKey='weekly-2026-11-23-world-amr-awareness';
 if(!pack.drafts.some(item=>item.source_key===amrKey)){
  const photo=JSON.parse(fs.readFileSync(path.join(out,'new-photo-license.json'),'utf8'));
  const current=byKey.get(amrKey);
  pack.drafts.push({bank:'news',source_key:amrKey,operation:current?'review-existing-revision-before-edit':'create-if-absent',expectedRevision:current?.revision??null,title:'World AMR Awareness Week: prevention starts with clean hands',summary:'World AMR Awareness Week runs November 18–24. WHO links human, animal and environmental health; CDC offers practical reminders about clean hands and appropriate antibiotic use.',fields:{Kind:'world',Topic:'recovery','Article text':`World AMR Awareness Week runs November 18–24, 2026. This year's campaign connects the health of people, animals and the environment and calls for action against drug-resistant infections. Resistance develops in microorganisms; it is not a measure of how strong or fit a person is.

For everyday prevention, CDC recommends washing with soap and water for at least 20 seconds, covering coughs and staying home when sick. Antibiotics treat certain bacterial infections; they do not treat viruses such as colds or flu. If prescribed an antibiotic, follow the prescription and ask a healthcare professional about questions or side effects. Do not share antibiotics or save them for later.

WHO campaign: https://www.who.int/news-room/events/detail/2026/11/18/default-calendar/world-amr-awareness-week-2026
CDC guidance: https://www.cdc.gov/antibiotic-use/about/index.html

This is an educational awareness article, not a Sound Fitness event, diagnosis or treatment service. The CDC photograph is an explicitly historical 1930s handwashing illustration, not a photograph of the 2026 campaign. Sources reviewed November 23, 2026. Publication date remains blank until an admin publishes.`, 'Image URL':photo.file,'Image description':'Historical 1930s photograph of a nurse washing her hands at a sink; archival illustration, not the 2026 campaign.','Photo credit':photo.author,'Photo source URL':photo.sourceUrl,'Photo license':photo.license,'Photo license URL':photo.licenseUrl,'Published at':'',Source:'WHO · World AMR Awareness Week 2026','Source URL':'https://www.who.int/news-room/events/detail/2026/11/18/default-calendar/world-amr-awareness-week-2026'},additionalSources:[{title:"CDC · Antibiotic do's and don'ts",url:'https://www.cdc.gov/antibiotic-use/about/index.html'}],editorialAction:'new-timely-awareness-story-not-a-business-event'});
 }
 // Old publication timestamps remain untouched. New, unpublished campaign date stays blank.
 const hashes=pack.drafts.map(d=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'public',d.fields['Image URL']))).digest('hex'));
 if(new Set(hashes).size!==pack.drafts.length)throw Error('Photo uniqueness failed');
 const counts=pack.drafts.reduce((result,d)=>(result[d.fields.Topic]=(result[d.fields.Topic]||0)+1,result),{});
 if(Object.values(counts).some(count=>count<10))throw Error('Topic count failed');
 const links=[...new Set(pack.drafts.flatMap(d=>[d.fields['Source URL'],...(d.additionalSources||[]).map(source=>source.url)]).filter(Boolean))];
 const linkChecks=await Promise.all(links.map(async url=>{try{const r=await fetch(url,{signal:AbortSignal.timeout(25000)});await r.arrayBuffer();return {url,status:r.status,finalUrl:r.url};}catch{return {url,status:'unavailable'};}}));
 save('source-link-checks.json',linkChecks);
 const response=await fetch('https://thesoundfitness.app/api/content?bank=news',{signal:AbortSignal.timeout(25000)});
 const feed=response.ok?await response.json():[];save('member-feed.json',feed);
 save('live-access-check.json',{checkedAt:new Date().toISOString(),publicFeedStatus:response.status,publishedCount:feed.length,adminBrowserResult:'Production /admin redirected to /admin/login; no authenticated admin publishing session available',sharedDraftCount:drafts.length,sharedPublicationCount:publications.length,sharedWrites:false});
 pack.preparedAt=new Date().toISOString();pack.status='local-review-drafts-not-published';save('draft-pack.json',pack);
 save('checks.json',{drafts:pack.drafts.length,counts,uniqueImagePaths:new Set(pack.drafts.map(d=>d.fields['Image URL'])).size,uniquePhotoHashes:new Set(hashes).size,existingPhotosRetained:61,newLicensedPhotos:1,duplicateSourceKeys:pack.drafts.length-new Set(pack.drafts.map(d=>d.source_key)).size,sourceLinks:linkChecks.length,failedSourceLinks:linkChecks.filter(r=>r.status!==200).length,sharedDraftCount:drafts.length,sharedPublicationCount:publications.length,memberFeedCount:feed.length,published:false});
 console.log(JSON.stringify({drafts:pack.drafts.length,counts,sharedDrafts:drafts.length,published:feed.length,sourceFailures:linkChecks.filter(r=>r.status!==200).length}));
}
main().catch(error=>{console.error(error.message.replace(/postgres(?:ql)?:\/\/\S+/gi,'[database address]'));process.exitCode=1;});
