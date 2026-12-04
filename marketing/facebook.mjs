import {readFile,writeFile,mkdir,rmdir,rename} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {choosePost} from './facebook-core.mjs';
import {createComposioFacebook} from './composio-facebook.mjs';
const [queuePath,statePath]=process.argv.slice(2);
if(!queuePath||!statePath){console.error('Usage: node marketing/facebook.mjs QUEUE.json PRIVATE_STATE_DIR');process.exit(2);}
const state=resolve(statePath),repo=resolve(new URL('..',import.meta.url).pathname);
if(state===repo||state.startsWith(repo+'/'))throw Error('Keep posting ledger outside public repository');
const live=process.env.FACEBOOK_PUBLISH==='yes';
const page=process.env.FACEBOOK_PAGE_ID||'',token=process.env.FACEBOOK_PAGE_TOKEN||'',version=process.env.FACEBOOK_GRAPH_VERSION||'';
const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Winnipeg',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).filter(p=>p.type!=='literal').reduce((o,p)=>(o[p.type]=p.value,o),{});
const date=day.year+'-'+day.month+'-'+day.day;
const queue=JSON.parse(await readFile(queuePath,'utf8'));
await mkdir(state,{recursive:true,mode:0o700});
const lock=join(state,'facebook.lock'),ledger=join(state,'facebook-ledger.json');
await mkdir(lock,{mode:0o700}); // fail closed if another process is posting
try{
 let records=[];try{records=JSON.parse(await readFile(ledger,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
 const post=choosePost(queue,records,date);
 if(!post){console.log('No eligible post today');}else if(!live){console.log(JSON.stringify({dryRun:true,day:date,post}));}
 else {
  const provider=process.env.FACEBOOK_PROVIDER||'graph';
  if(!['graph','composio'].includes(provider))throw Error('Unknown Facebook provider');
  let publish;
  if(provider==='composio'){
   const client=createComposioFacebook({apiKey:process.env.COMPOSIO_API_KEY,accountId:process.env.COMPOSIO_CONNECTED_ACCOUNT_ID,userId:process.env.COMPOSIO_USER_ID,pageId:page});
   await client.verify();publish=(message,link)=>client.publish(message,link);
  }else{
   if(!/^\d+$/.test(page)||!token||!/^v\d+\.\d+$/.test(version))throw Error('Missing authorized Page configuration');
   const base='https://graph.facebook.com/'+version+'/',headers={Authorization:'Bearer '+token};
   const identity=await fetch(base+'me?fields=id,name',{headers,redirect:'error',signal:AbortSignal.timeout(15000)});
   const info=await identity.json();
   if(!identity.ok||info.id!==page||String(info.name).toLowerCase().replace(/\s/g,'')!=='winnipegwebworks')throw Error('Token does not identify Winnipeg Web Works Page');
   publish=async(message,link)=>{
    const response=await fetch(base+page+'/feed',{method:'POST',headers,body:new URLSearchParams({message,link,published:'true'}),redirect:'error',signal:AbortSignal.timeout(30000)});
    const result=await response.json();if(!response.ok||typeof result.id!=='string')throw Error('Facebook did not confirm delivery; reconcile pending ledger manually');return result.id;
   };
  }
  const save=async()=>{const tmp=ledger+'.tmp';await writeFile(tmp,JSON.stringify(records,null,2)+'\n',{mode:0o600});await rename(tmp,ledger);};
  const row={id:post.id,message:post.message,day:date,status:'pending'};records.push(row);await save();
  // Never automatically retry a POST: timeout can mean the server already published it.
  const link=new URL('https://winnipeg-web-works.onrender.com/');link.searchParams.set('utm_source','facebook');link.searchParams.set('utm_medium','organic');link.searchParams.set('utm_campaign','webworks-organic');
  const id=await publish(post.message,link.href);
  row.status='sent';row.facebookId=id;await save();console.log('Published '+id);
 }
}finally{await rmdir(lock);}
