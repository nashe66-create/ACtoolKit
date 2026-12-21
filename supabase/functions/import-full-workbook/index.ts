import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const reply=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return reply({error:"POST required"},405);
 const auth=req.headers.get("Authorization");if(!auth)return reply({error:"Sign-in required"},401);
 const url=Deno.env.get("SUPABASE_URL")!,anon=Deno.env.get("SUPABASE_ANON_KEY")!,service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
 const userClient=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
 const {data:userData,error:userError}=await userClient.auth.getUser();if(userError||!userData.user)return reply({error:"Invalid session"},401);
 const admin=createClient(url,service,{auth:{persistSession:false}});
 const {data:profile,error:profileError}=await admin.from("user_profiles").select("role,active").eq("user_id",userData.user.id).maybeSingle();
 if(profileError||!profile?.active||!["product_admin","system_admin"].includes(profile.role))return reply({error:"Product administrator access required."},403);
 const body=await req.json().catch(()=>null);if(!body||!/^[a-f0-9]{64}$/i.test(String(body.fingerprint??"")))return reply({error:"Valid SHA-256 workbook fingerprint required."},400);
 const fingerprint=String(body.fingerprint).toLowerCase(),action=String(body.action??"");
 if(action==="start"){
  const {data:batch,error:be}=await admin.from("import_batches").select("id,import_status").eq("source_fingerprint",fingerprint).maybeSingle();
  if(be)return reply({error:be.message},500);if(!batch)return reply({error:"Workbook fingerprint is not registered."},409);
  const sheets=Array.isArray(body.sheets)?body.sheets:[];if(sheets.length>40)return reply({error:"Unexpected worksheet count."},400);
  if(sheets.length){const payload=sheets.map((s:any)=>({workbook_fingerprint:fingerprint,sheet_name:String(s.sheet_name),max_row:Number(s.max_row??0),max_column:Number(s.max_column??0),nonempty_rows:Number(s.nonempty_rows??0),candidate_rows:Number(s.candidate_rows??0),sheet_role:String(s.sheet_role??"source")}));
   const {error}=await admin.from("workbook_sheets").upsert(payload,{onConflict:"workbook_fingerprint,sheet_name"});if(error)return reply({error:error.message},500)}
  return reply({success:true,batch_id:batch.id,sheets_registered:sheets.length});
 }
 if(action==="source_rows"){
  const rows=body.rows;if(!Array.isArray(rows)||rows.length<1||rows.length>300)return reply({error:"Send between 1 and 300 source rows."},400);
  const payload=rows.map((r:any)=>({workbook_fingerprint:fingerprint,workbook_name:String(body.workbook_name??"AC Quick Selector.xlsx"),source_sheet:String(r.source_sheet),source_row_number:Number(r.source_row_number),source_cell_range:r.source_cell_range??null,row_kind:String(r.row_kind??"unclassified"),raw_cells:r.raw_cells??{},formula_cells:r.formula_cells??{},cached_values:r.cached_values??{}}));
  if(payload.some((r:any)=>!r.source_sheet||!Number.isInteger(r.source_row_number)||r.source_row_number<1))return reply({error:"Invalid source sheet or row reference."},400);
  const {error}=await admin.from("workbook_source_rows").upsert(payload,{onConflict:"workbook_fingerprint,source_sheet,source_row_number"});if(error)return reply({error:error.message},500);
  return reply({success:true,source_rows_saved:payload.length});
 }
 if(action==="candidates"){
  const candidates=body.candidates;if(!Array.isArray(candidates)||candidates.length<1||candidates.length>300)return reply({error:"Send between 1 and 300 candidates."},400);
  const groups=new Map<string,Set<number>>();
  for(const c of candidates){const sheet=String(c.source_sheet??""),row=Number(c.source_row_number);if(!sheet||!Number.isInteger(row)||row<1||!String(c.model_code??"").trim())return reply({error:"Candidate is missing model code or source reference."},400);if(!groups.has(sheet))groups.set(sheet,new Set());groups.get(sheet)!.add(row)}
  const sourceMap=new Map<string,string>();
  for(const [sheet,set] of groups){const nums=[...set];for(let i=0;i<nums.length;i+=200){const {data,error}=await admin.from("workbook_source_rows").select("id,source_row_number").eq("workbook_fingerprint",fingerprint).eq("source_sheet",sheet).in("source_row_number",nums.slice(i,i+200));if(error)return reply({error:error.message},500);for(const r of data??[])sourceMap.set(sheet+"|"+r.source_row_number,r.id)}}
  const payload=candidates.map((c:any)=>({workbook_source_row_id:sourceMap.get(String(c.source_sheet)+"|"+Number(c.source_row_number)),workbook_fingerprint:fingerprint,manufacturer_name:c.manufacturer_name??null,model_code:String(c.model_code).trim(),indoor_model:c.indoor_model??null,outdoor_model:c.outdoor_model??null,system_type:c.system_type??null,nominal_capacity_kw:c.nominal_capacity_kw==null?null:Number(c.nominal_capacity_kw),source_variant:String(c.source_variant??"catalogue"),candidate_attributes:c.candidate_attributes??{},candidate_status:["unreviewed","conflict","duplicate","needs_mapping"].includes(c.candidate_status)?c.candidate_status:"unreviewed",conflict_notes:c.conflict_notes??null}));
  if(payload.some((c:any)=>!c.workbook_source_row_id))return reply({error:"Candidate source row has not been archived."},409);
  const unique=new Map<string,any>();
  for(const c of payload){
   const key=String(c.workbook_source_row_id)+"|"+c.model_code;
   const prior=unique.get(key);
   if(!prior){unique.set(key,c);continue;}
   const priorSig=JSON.stringify({indoor_model:prior.indoor_model,outdoor_model:prior.outdoor_model,system_type:prior.system_type,nominal_capacity_kw:prior.nominal_capacity_kw,attrs:prior.candidate_attributes});
   const nextSig=JSON.stringify({indoor_model:c.indoor_model,outdoor_model:c.outdoor_model,system_type:c.system_type,nominal_capacity_kw:c.nominal_capacity_kw,attrs:c.candidate_attributes});
   prior.candidate_attributes={...prior.candidate_attributes,...c.candidate_attributes};
   if(priorSig!==nextSig){prior.candidate_status="conflict";prior.conflict_notes=[prior.conflict_notes,c.conflict_notes,"Multiple differing candidate records were extracted for the same source row and model code."].filter(Boolean).join(" ");}
   else if(c.candidate_status==="conflict"||c.candidate_status==="duplicate")prior.candidate_status=c.candidate_status;
  }
  const deduped=[...unique.values()];
  const {error}=await admin.from("product_model_candidates").upsert(deduped,{onConflict:"workbook_fingerprint,workbook_source_row_id,model_code"});if(error)return reply({error:error.message},500);
  return reply({success:true,candidates_saved:payload.length});
 }
 if(action==="finish"){
  const [{count:sourceCount,error:se},{count:candidateCount,error:ce}]=await Promise.all([
   admin.from("workbook_source_rows").select("id",{count:"exact",head:true}).eq("workbook_fingerprint",fingerprint),
   admin.from("product_model_candidates").select("id",{count:"exact",head:true}).eq("workbook_fingerprint",fingerprint)]);
  if(se||ce)return reply({error:se?.message??ce?.message},500);
  const {error}=await admin.from("import_batches").update({source_description:"Full workbook extraction — all selected worksheets",row_count:sourceCount??0,import_status:"review_required",notes:"Full workbook source archive and candidate catalogue staged. Candidates remain unreviewed; no technical values are manufacturer-verified."}).eq("source_fingerprint",fingerprint);
  if(error)return reply({error:error.message},500);
  return reply({success:true,source_rows:sourceCount??0,model_candidates:candidateCount??0});
 }
 return reply({error:"Unknown action."},400);
});