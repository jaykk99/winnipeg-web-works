// Composio-managed Facebook Page authorization. Never accept a password.
export function createComposioFacebook({apiKey,accountId,userId,pageId,fetchImpl=fetch}){
 if(!apiKey||!/^ca_[A-Za-z0-9_-]+$/.test(accountId||'')||!userId||!/^\d+$/.test(pageId||''))throw Error('Missing explicit Composio connection configuration');
 async function execute(slug,args){
  const res=await fetchImpl('https://backend.composio.dev/api/v3.1/tools/execute/'+slug,{method:'POST',redirect:'error',headers:{'x-api-key':apiKey,'Content-Type':'application/json'},body:JSON.stringify({connected_account_id:accountId,user_id:userId,arguments:args}),signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error('Composio HTTP '+res.status);
  const out=await res.json();if(out.successful!==true||out.error||!out.data||out.data.error)throw Error('Composio did not confirm success');return out.data;
 }
 return {
  async verify(){
   const data=await execute('FACEBOOK_GET_PAGE_DETAILS',{page_id:pageId});
   if(String(data.id)!==pageId||String(data.name).toLowerCase().replace(/\s/g,'')!=='winnipegwebworks')throw Error('Composio did not verify the intended Page');
  },
  async publish(message,link){
   const data=await execute('FACEBOOK_CREATE_POST',{page_id:pageId,message,link});
   if(typeof data.id!=='string'||!data.id.startsWith(pageId+'_'))throw Error('Composio did not confirm a Page post ID; reconcile pending entry');
   return data.id;
  }
 };
}
