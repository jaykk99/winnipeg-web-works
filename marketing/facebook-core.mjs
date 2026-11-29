export function choosePost(queue,records,day){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||!Array.isArray(queue)||!Array.isArray(records))throw Error("Invalid queue or ledger");
 if(records.some(r=>r.status==="pending"))throw Error("Uncertain prior delivery; reconcile before publishing");
 if(records.some(r=>r.day===day))return null;
 const seen=new Set();for(const p of queue){if(!p||typeof p.id!=="string"||!/^[a-z0-9-]{1,80}$/.test(p.id)||seen.has(p.id)||typeof p.message!=="string"||!p.message.trim()||p.message.length>900||/https?:\/\/|www\./i.test(p.message))throw Error("Invalid or duplicate post");seen.add(p.id);}
 const used=new Set(records.map(r=>r.id));const messages=new Set(records.map(r=>r.message));
 return queue.find(p=>p.approved===true&&!used.has(p.id)&&!messages.has(p.message))||null;
}
