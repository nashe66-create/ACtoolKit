import {useEffect,useState} from "react";

type Model={id:string;model_code:string;model_name:string|null;product_type:string|null;manufacturer_id:string;manufacturers?:{name:string}|{name:string}[]|null};
type Group={id:string;group_code:string;group_name:string;equipment_role:string;platform_code:string|null;indoor_style:string|null;nominal_cooling_capacity_kw:number|null;identity_notes:string|null;source_status:string;manufacturers?:{name:string}|{name:string}[]|null};
type Member={id:string;product_model_id:string;compatibility_group_id:string;source_status:string;relationship_type:string;notes:string|null;product_models?:{model_code:string}|{model_code:string}[]|null;product_compatibility_groups?:{group_code:string;group_name:string}|{group_code:string;group_name:string}[]|null};
const field:React.CSSProperties={display:"grid",gap:5,minWidth:180};
const control:React.CSSProperties={padding:10,border:"1px solid var(--border,#cbd5e1)",borderRadius:8,background:"var(--surface,#fff)",color:"inherit",width:"100%"};
const muted:React.CSSProperties={fontSize:13,color:"var(--muted,#64748b)"};
function one<T>(v:T|T[]|null|undefined):T|undefined{return Array.isArray(v)?v[0]:v??undefined}

export default function ModelCompatibilityAdminPanel({db}:{db:any}){
 const [allowed,setAllowed]=useState(false),[checked,setChecked]=useState(false),[models,setModels]=useState<Model[]>([]),[groups,setGroups]=useState<Group[]>([]),[members,setMembers]=useState<Member[]>([]);
 const [modelId,setModelId]=useState(""),[groupId,setGroupId]=useState(""),[newGroup,setNewGroup]=useState(false),[groupCode,setGroupCode]=useState(""),[groupName,setGroupName]=useState(""),[role,setRole]=useState("indoor"),[platform,setPlatform]=useState("MXF"),[style,setStyle]=useState("Wall mounted"),[capacity,setCapacity]=useState(""),[notes,setNotes]=useState("");
 const [sourceType,setSourceType]=useState("user_confirmation"),[sourceTitle,setSourceTitle]=useState(""),[sourceUrl,setSourceUrl]=useState(""),[sourceRef,setSourceRef]=useState(""),[sourceNotes,setSourceNotes]=useState("");
 const [oldId,setOldId]=useState(""),[newId,setNewId]=useState(""),[replacementType,setReplacementType]=useState("replaced_by"),[message,setMessage]=useState(""),[busy,setBusy]=useState(false);
 async function load(){
  const [m,g,mem]=await Promise.all([
   db.from("product_models").select("id,model_code,model_name,product_type,manufacturer_id,manufacturers(name)").order("model_code").limit(2000),
   db.from("product_compatibility_groups").select("id,group_code,group_name,equipment_role,platform_code,indoor_style,nominal_cooling_capacity_kw,identity_notes,source_status,manufacturers(name)").order("group_code"),
   db.from("product_model_compatibility_members").select("id,product_model_id,compatibility_group_id,source_status,relationship_type,notes,product_models(model_code),product_compatibility_groups(group_code,group_name)").order("created_at",{ascending:false})
  ]);
  if(m.error||g.error||mem.error){setMessage(m.error?.message??g.error?.message??mem.error?.message??"Could not load compatibility records.");return}
  setModels(m.data??[]);setGroups(g.data??[]);setMembers(mem.data??[]);
 }
 useEffect(()=>{let live=true;(async()=>{const {data}=await db.auth.getUser();if(!data.user){if(live)setChecked(true);return}const {data:p}=await db.from("user_profiles").select("role,active").eq("user_id",data.user.id).maybeSingle();if(live){setAllowed(!!p?.active&&["product_admin","system_admin"].includes(p.role));setChecked(true);if(p?.active&&["product_admin","system_admin"].includes(p.role))await load()}})();return()=>{live=false}},[db]);
 async function save(){
  if(!allowed||!modelId||(!groupId&&!newGroup)||!sourceTitle.trim()){setMessage("Choose a model, a compatibility group and record the supporting evidence.");return}
  setBusy(true);setMessage("");
  const userResult=await db.auth.getUser(),userId=userResult.data.user?.id;
  const {data:ev,error:evError}=await db.from("product_compatibility_evidence").insert({source_type:sourceType,source_title:sourceTitle.trim(),source_url:sourceUrl.trim()||null,source_reference:sourceRef.trim()||null,confirmation_notes:sourceNotes.trim()||null,verification_status:"under_review",created_by:userId}).select("id").single();
  if(evError){setBusy(false);setMessage(evError.message);return}
  let targetGroup=groupId;
  if(newGroup){
   const model=models.find(x=>x.id===modelId);
   const {data:g,error:e}=await db.from("product_compatibility_groups").insert({manufacturer_id:model?.manufacturer_id,group_code:groupCode.trim().toUpperCase(),group_name:groupName.trim(),equipment_role:role,platform_code:platform||null,indoor_style:role==="indoor"?style:null,nominal_cooling_capacity_kw:capacity?Number(capacity):null,identity_notes:notes.trim()||null,source_status:"under_review"}).select("id").single();
   if(e||!g){setBusy(false);setMessage(e?.message??"Could not create compatibility group.");return}targetGroup=g.id;
  }
  const {error}=await db.from("product_model_compatibility_members").insert({product_model_id:modelId,compatibility_group_id:targetGroup,evidence_id:ev.id,source_status:"under_review",relationship_type:"same_compatibility_identity",notes:notes.trim()||null,created_by:userId});
  setBusy(false);setMessage(error?error.message:"Model linked for review. It is not yet active in selector compatibility.");
  if(!error){setModelId("");setGroupId("");setNewGroup(false);setGroupCode("");setGroupName("");setSourceTitle("");setSourceUrl("");setSourceRef("");setSourceNotes("");await load()}
 }
 async function saveReplacement(){
  if(!oldId||!newId||oldId===newId||!sourceTitle.trim()){setMessage("Choose two different model codes and record the evidence.");return}
  setBusy(true);const {data:u}=await db.auth.getUser();
  const {data:ev,error:ee}=await db.from("product_compatibility_evidence").insert({source_type:sourceType,source_title:sourceTitle.trim(),source_url:sourceUrl.trim()||null,source_reference:sourceRef.trim()||null,confirmation_notes:sourceNotes.trim()||null,verification_status:"under_review",created_by:u.user?.id}).select("id").single();
  if(ee||!ev){setBusy(false);setMessage(ee?.message??"Could not save evidence.");return}
  const {error}=await db.from("product_model_replacements").insert({old_product_model_id:oldId,new_product_model_id:newId,relationship_type:replacementType,evidence_id:ev.id,source_status:"under_review",notes:sourceNotes.trim()||null,created_by:u.user?.id});
  setBusy(false);setMessage(error?.message??"Replacement relationship saved for review.");if(!error){setOldId("");setNewId("");await load()}
 }
 return <section className="panel"><div className="section-heading"><div><h2>Model code & compatibility management</h2><p>Keep model codes, compatibility identity and replacement history separate.</p></div><span>{groups.length} groups · {members.length} links</span></div>
 {!checked?<p>Checking administrator access…</p>:!allowed?<p className="note">This area is restricted to active product administrators.</p>:<>
 <div className="panel"><h3>Link a model to a compatibility identity</h3><p style={muted}>A shared capacity or similar model name is not enough. Record the evidence behind every link. New links remain under review until approved.</p>
 <div className="filters"><label style={field}>Exact product model<select style={control} value={modelId} onChange={e=>setModelId(e.target.value)}><option value="">Choose model code</option>{models.map(m=><option key={m.id} value={m.id}>{m.model_code} · {one(m.manufacturers)?.name??"Manufacturer"}</option>)}</select></label>
 <label style={field}>Compatibility group<select style={control} value={groupId} onChange={e=>{setGroupId(e.target.value);setNewGroup(false)}}><option value="">Choose existing group</option>{groups.map(g=><option key={g.id} value={g.id}>{g.group_code} · {g.group_name} ({g.source_status})</option>)}</select></label>
 <label style={{...field,alignSelf:"end"}}><span><input type="checkbox" checked={newGroup} onChange={e=>{setNewGroup(e.target.checked);setGroupId("")}}/> Create a new group</span></label></div>
 {newGroup&&<div className="filters"><label style={field}>Group code<input style={control} value={groupCode} onChange={e=>setGroupCode(e.target.value)} placeholder="e.g. SENSIRA-WM-20"/></label><label style={field}>Group name<input style={control} value={groupName} onChange={e=>setGroupName(e.target.value)} placeholder="Sensira wall mount 2.0 kW"/></label><label style={field}>Equipment role<select style={control} value={role} onChange={e=>setRole(e.target.value)}><option value="indoor">Indoor</option><option value="outdoor">Outdoor</option></select></label><label style={field}>Platform<input style={control} value={platform} onChange={e=>setPlatform(e.target.value)} placeholder="MXF / MXM"/></label><label style={field}>Indoor style<input style={control} value={style} onChange={e=>setStyle(e.target.value)}/></label><label style={field}>Nominal cooling kW<input style={control} type="number" step="0.01" value={capacity} onChange={e=>setCapacity(e.target.value)}/></label></div>}
 <div className="filters"><label style={field}>Evidence type<select style={control} value={sourceType} onChange={e=>setSourceType(e.target.value)}>{[["manufacturer_document","Manufacturer document"],["manufacturer_tool","Manufacturer selection tool"],["workbook","Workbook"],["user_confirmation","User confirmation"],["internal_review","Internal review"],["other","Other"]].map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label style={field}>Evidence title<input style={control} value={sourceTitle} onChange={e=>setSourceTitle(e.target.value)} placeholder="Source or confirmation title"/></label><label style={field}>Evidence URL<input style={control} value={sourceUrl} onChange={e=>setSourceUrl(e.target.value)} placeholder="https://… (optional)"/></label><label style={field}>Page / sheet / reference<input style={control} value={sourceRef} onChange={e=>setSourceRef(e.target.value)} placeholder="Page, worksheet, cell range"/></label><label style={field}>Confirmation notes<input style={control} value={sourceNotes} onChange={e=>setSourceNotes(e.target.value)} placeholder="What exactly does this source confirm?"/></label></div>
 <button disabled={busy} onClick={()=>void save()}>{busy?"Saving…":"Save model identity link"}</button></div>
 <div className="panel"><h3>Record model replacement</h3><div className="filters"><label style={field}>Old model<select style={control} value={oldId} onChange={e=>setOldId(e.target.value)}><option value="">Select old model</option>{models.map(m=><option key={m.id} value={m.id}>{m.model_code}</option>)}</select></label><label style={field}>New model<select style={control} value={newId} onChange={e=>setNewId(e.target.value)}><option value="">Select new model</option>{models.map(m=><option key={m.id} value={m.id}>{m.model_code}</option>)}</select></label><label style={field}>Relationship<select style={control} value={replacementType} onChange={e=>setReplacementType(e.target.value)}><option value="replaced_by">Replaced by</option><option value="superseded_by">Superseded by</option><option value="code_revision">Code revision</option><option value="commercial_successor">Commercial successor</option></select></label></div><button disabled={busy} onClick={()=>void saveReplacement()}>Save replacement relationship</button></div>
 <div className="panel"><h3>Current compatibility identities</h3>{groups.length?groups.map(g=><article className="document-row" key={g.id}><div><b>{g.group_code} · {g.group_name}</b><small>{g.equipment_role} · {g.platform_code??"No platform"} · {g.nominal_cooling_capacity_kw??"Capacity not recorded"} kW · {g.source_status}</small><small>{members.filter(m=>m.compatibility_group_id===g.id).map(m=>one(m.product_models)?.model_code).filter(Boolean).join(", ")||"No linked models"}</small></div></article>):<p className="empty">No compatibility groups created yet.</p>}</div>
 </>}
 {message&&<p role="status" className="note">{message}</p>}</section>;
}
