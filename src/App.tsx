import {useEffect,useMemo,useState} from "react";
import {createClient} from "@supabase/supabase-js";
import * as XLSX from "xlsx";
import DataReviewPanel from "./components/DataReviewPanel";
import RoomCalculator from "./components/RoomCalculator";
import SystemSelectorPanel from "./components/SystemSelectorPanel";
import { type Section } from "./app/navigation";
import AppLayout from "./components/layout/AppLayout";
type Product={id:string;model_code:string;model_name:string|null;product_type:string|null;source_status:string;lifecycle_status:string;manufacturers?:{name:string}|{name:string}[]|null;category?:{name:string}|{name:string}[]|null};
type Attribute={id:string;value_text:string|null;value_number:number|string|null;raw_value:string|null;source_status:string;attribute_definitions?:{display_name:string;unit:string|null;attribute_key:string}|{display_name:string;unit:string|null;attribute_key:string}[]|null};
type Media={id:string;media_url:string;alt_text:string|null;source_name:string|null;source_url:string;usage_rights:string;verification_status:string;media_type:string};
type Doc={id:string;document_title:string;document_type:string;source_url:string|null;revision:string|null;document_status:string;language:string};
type Relationship={id:string;source_product_id:string;target_product_id:string;relationship_type:string;compatibility_status:string;conditions:any;notes:string|null;source_status:string};
const url=import.meta.env.VITE_SUPABASE_URL as string|undefined,key=import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string|undefined,db=url&&key?createClient(url,key):null;
type AttributeDefinition={display_name:string;unit:string|null;attribute_key:string};
function manufacturerName(p:Product):string{const m=p.manufacturers;return Array.isArray(m)?m[0]?.name??"":m?.name??""}
function canonicalCategory(p:Product):string{const c=p.category;return (Array.isArray(c)?c[0]?.name:c?.name)??""}
function systemType(p:Product):string{const category=canonicalCategory(p);if(category){if(category==="Wall Mounted")return "Wall Mount";if(category==="Floor and Ceiling")return "Floor & Ceiling";return category}const code=(p.model_code.split("/")[0]||"").trim().toUpperCase();if(/^(FTXF|FTXM|FTXJ|FTXA|FTXZ|FAA)/.test(code)||/^(MIDAG2ECO|MIDAG2PRO|MIDMSFAAU|MIDMSVPBU)/.test(code))return "Wall Mount";if(code.startsWith("FCAHG"))return "High COP Cassette";if(/^(FCAG|FCAB|MIDMCA3U)/.test(code))return "Cassette";if(code.startsWith("FFA"))return "Compact Cassette";if(code.startsWith("FUA"))return "Under Ceiling Cassette";if(code.startsWith("FHA"))return "Ceiling Suspended";if(/^(FBA|MIDMCD)/.test(code))return "Ducted";if(code.startsWith("FDA"))return "High Static Duct";if(code.startsWith("FDXM"))return "Slim Duct";if(code.startsWith("FNA"))return "Ducted Floor Standing";if(/^(FVA|FVXM)/.test(code))return "Floor Standing";const type=(p.product_type??"").toLowerCase();if(type==="indoor_unit")return "Indoor Units";if(type==="outdoor_unit")return "Outdoor Units";if(type==="air_conditioning_pairing")return "System Pairings";return "Other / unclassified"}
function getDefinition(a:Attribute):AttributeDefinition|undefined{const d=a.attribute_definitions;return Array.isArray(d)?d[0]:d??undefined}
function formatPipeSize(value:string|number|null):string{const n=Number(value);if(!Number.isFinite(n))return String(value??"—");const whole=Math.floor(n),fraction=n-whole;const denominator=16;let numerator=Math.round(fraction*denominator);let d=denominator;while(numerator>0&&numerator%2===0){numerator/=2;d/=2}const part=numerator===0?"":`${numerator}/${d}`;return (whole?String(whole)+(part?" ":""): "")+(part||"0")+'"'}
function displayAttributeValue(a:Attribute):string{const def=getDefinition(a),value=a.value_text??a.value_number??a.raw_value??"—";if(def?.attribute_key==="liquid_pipe_size"||def?.attribute_key==="gas_pipe_size")return formatPipeSize(value);return String(value)+(a.value_number!==null&&def?.unit?" "+def.unit:"")}

export default function App(){
 const [page,setPage]=useState<Section>("Overview"),[initialCapacity,setInitialCapacity]=useState<number|null>(null),[query,setQuery]=useState(""),[brand,setBrand]=useState("All manufacturers"),[status,setStatus]=useState("All statuses"),[systemFilter,setSystemFilter]=useState(""),[reviewSearch,setReviewSearch]=useState("");
 const [products,setProducts]=useState<Product[]>([]),[brands,setBrands]=useState<string[]>([]),[loading,setLoading]=useState(false),[selected,setSelected]=useState<Product|null>(null),[detailLoading,setDetailLoading]=useState(false),[detailError,setDetailError]=useState<string|null>(null),[attrs,setAttrs]=useState<Attribute[]>([]),[media,setMedia]=useState<Media[]>([]),[docs,setDocs]=useState<Doc[]>([]),[relationships,setRelationships]=useState<Relationship[]>([]),[compatRows,setCompatRows]=useState<Relationship[]>([]),[compareIds,setCompareIds]=useState<string[]>([]),[reviewRows,setReviewRows]=useState<any[]>([]),[candidateRows,setCandidateRows]=useState<any[]>([]),[candidateStatusFilter,setCandidateStatusFilter]=useState("all"),[reviewLoading,setReviewLoading]=useState(false);
 useEffect(()=>{if(!db)return;setLoading(true);Promise.all([db.from("product_models").select("id,model_code,model_name,product_type,source_status,lifecycle_status,manufacturers(name),category:product_categories(name)").in("source_status",["verified","approved"]).order("model_code").limit(500),db.from("manufacturers").select("name").order("name")]).then(([p,m])=>{if(p.error)console.error(p.error);setProducts((p.data??[]) as Product[]);setBrands((m.data??[]).map((x:any)=>x.name));setLoading(false)})},[]);
 const systemTypes=useMemo(()=>Array.from(new Set(products.map(systemType))).sort((a,b)=>{const order=["Wall Mount","Cassette","High COP Cassette","Compact Cassette","Under Ceiling Cassette","Ducted","Slim Duct","High Static Duct","Ceiling Suspended","Floor Standing","Ducted Floor Standing","Other / unclassified"];return order.indexOf(a)-order.indexOf(b)}),[products]);
 const systemCounts=useMemo(()=>products.reduce((acc,p)=>{const t=systemType(p);acc[t]=(acc[t]??0)+1;return acc},{} as Record<string,number>),[products]);
 const filtered=useMemo(()=>products.filter(p=>{const b=manufacturerName(p);return (page!=="Product catalogue"||!systemFilter||systemFilter==="All systems"||systemType(p)===systemFilter)&&[b,p.model_code,p.product_type??"",p.source_status,systemType(p)].join(" ").toLowerCase().includes(query.toLowerCase())&&(brand==="All manufacturers"||b===brand)&&(status==="All statuses"||p.source_status===status)}),[products,query,brand,status,systemFilter,page]);
 const byId=useMemo(()=>new Map(products.map(p=>[p.id,p])),[products]);
 async function openProduct(p:Product){setSelected(p);setDetailError(null);setDetailLoading(true);setAttrs([]);setMedia([]);setDocs([]);setRelationships([]);if(!db){setDetailLoading(false);setDetailError("Database connection is unavailable.");return}try{const [a,m,d,r]=await Promise.all([db.from("product_attribute_values").select("id,value_text,value_number,raw_value,source_status,attribute_definitions(display_name,unit,attribute_key)").eq("product_model_id",p.id),db.from("product_media").select("id,media_url,alt_text,source_name,source_url,usage_rights,verification_status,media_type").eq("product_model_id",p.id).eq("verification_status","accepted").order("is_primary",{ascending:false}),db.from("product_model_documents").select("documents(id,document_title,document_type,source_url,revision,document_status,language)").eq("product_model_id",p.id),db.from("product_relationships").select("id,source_product_id,target_product_id,relationship_type,compatibility_status,conditions,notes,source_status").or("source_product_id.eq."+p.id+",target_product_id.eq."+p.id).in("source_status",["verified","approved"])]);const errors=[a.error,m.error,d.error,r.error].filter(Boolean);if(errors.length)setDetailError("Some product information could not be loaded. "+errors.map(e=>e?.message).join(" · "));setAttrs((a.data??[]) as Attribute[]);setMedia((m.data??[]) as Media[]);setDocs((d.data??[]).map((x:any)=>x.documents).filter(Boolean));setRelationships((r.data??[]) as Relationship[])}catch(e:any){setDetailError(e?.message??"Product information could not be loaded.")}finally{setDetailLoading(false)}}
 async function loadReview(){
  if(!db)return;
  setReviewLoading(true);
  const fingerprint="b037253d0afcc185a79b13217f98a3c607cb2e0ec46bf0909f1251aba40236e7";
  const {data,error}=await db.from("product_model_candidates")
   .select("id,manufacturer_name,model_code,indoor_model,outdoor_model,system_type,nominal_capacity_kw,source_variant,candidate_attributes,candidate_status,conflict_notes,workbook_source_rows(source_sheet,source_row_number,source_cell_range,raw_cells,formula_cells,cached_values)")
   .eq("workbook_fingerprint",fingerprint)
   .order("manufacturer_name").order("model_code").limit(1000);
  if(error){console.error(error);setCandidateRows([])}
  else setCandidateRows((data??[]).map((p:any)=>({...p,source:Array.isArray(p.workbook_source_rows)?p.workbook_source_rows[0]:p.workbook_source_rows})));
  setReviewLoading(false);
 }
 useEffect(()=>{if(page==="Data review")void loadReview();if(page==="Compatibility"&&db)db.from("product_relationships").select("id,source_product_id,target_product_id,relationship_type,compatibility_status,conditions,notes,source_status").in("source_status",["verified","approved"]).in("compatibility_status",["confirmed","conditional"]).then(({data,error})=>{if(error)console.error(error);setCompatRows((data??[]) as Relationship[])})},[page]);
 const unverified=candidateRows.filter(p=>p.candidate_status==="unreviewed").length,review=candidateRows.filter(p=>p.candidate_status==="conflict").length,needsMapping=candidateRows.filter(p=>p.candidate_status==="needs_mapping").length;
 const compareProducts=products.filter(p=>compareIds.includes(p.id));
 return <AppLayout page={page} title={selected?selected.model_code:page} eyebrow={selected?systemType(selected).toUpperCase()+" / PRODUCT RECORD":"AIR CONDITIONING / PRODUCT DATA"} onHome={()=>{setPage("Overview");setSelected(null)}} onNavigate={(next)=>{setPage(next);setSelected(null)}}><>
 {!db&&<section className="panel warning">Database configuration required.</section>}
 {!selected&&page==="System selector"&&<SystemSelectorPanel db={db} products={products} onOpenProduct={(p)=>void openProduct(p)} initialCapacity={initialCapacity}/>}
 {!selected&&page==="Room calculator"&&<RoomCalculator onUseCapacity={(kw)=>{setInitialCapacity(kw);setPage("System selector")}}/>}
 {!selected&&page==="Workbook import"&&<WorkbookImportPanel db={db}/>}
 {!selected&&page==="Overview"&&<section className="kiosk-home">
 <div className="kiosk-welcome"><div><small>ACtoolKIT / AIR CONDITIONING WORKSPACE</small><h2>What would you like to do?</h2><p>Choose a tool to calculate, select or research air conditioning equipment.</p></div><div className="kiosk-live"><i/> Catalogue connected <b>{products.length.toLocaleString("en-GB")} products</b></div></div>
 <div className="kiosk-group-heading"><div><h2>Start with a task</h2><p>Tools currently available in ACtoolKit</p></div><span className="kiosk-count">{5} AVAILABLE</span></div>
 <div className="kiosk-tool-grid">
  <button className="kiosk-tool featured" onClick={()=>setPage("Room calculator")}><span className="kiosk-icon">▦</span><span className="kiosk-tool-copy"><b>Room cooling calculator</b><small>Estimate the cooling capacity required for a room.</small></span><span className="kiosk-open">OPEN TOOL →</span></button>
  <button className="kiosk-tool featured" onClick={()=>setPage("System selector")}><span className="kiosk-icon">⌘</span><span className="kiosk-tool-copy"><b>System selector</b><small>Find documented single-split and multi-split systems.</small></span><span className="kiosk-open">OPEN TOOL →</span></button>
  <button className="kiosk-tool" onClick={()=>setPage("Product catalogue")}><span className="kiosk-icon">▤</span><span className="kiosk-tool-copy"><b>Product catalogue</b><small>Browse equipment by system type, manufacturer and model.</small></span><span className="kiosk-open">OPEN →</span></button>
  <button className="kiosk-tool" onClick={()=>setPage("Compare models")}><span className="kiosk-icon">⇄</span><span className="kiosk-tool-copy"><b>Compare models</b><small>Compare recorded technical specifications side by side.</small></span><span className="kiosk-open">OPEN →</span></button>
  <button className="kiosk-tool" onClick={()=>setPage("Compatibility")}><span className="kiosk-icon">⌁</span><span className="kiosk-tool-copy"><b>Compatibility checker</b><small>Review verified equipment relationships and combinations.</small></span><span className="kiosk-open">OPEN →</span></button>
 </div>
 <div className="kiosk-group-heading upcoming-heading"><div><h2>More tools</h2><p>Planned additions from the ACR Bible workbook</p></div><span className="kiosk-count muted">COMING SOON</span></div>
 <div className="kiosk-tool-grid upcoming-grid">
  {["Ventilation calculator","CO₂ savings calculator","Twin / Triple / Quad selector","Long pipe-run calculator","Installation materials","Controls & accessories","Technical documents"].map((tool,i)=><div className="kiosk-tool upcoming" key={tool} aria-disabled="true"><span className="kiosk-icon">{["↗","♻","▥","⌁","⚒","◉","▧"][i]}</span><span className="kiosk-tool-copy"><b>{tool}</b><small>{["Calculate airflow by occupancy or air changes.","Estimate carbon savings from equipment choices.","Explore approved multi-indoor configurations.","Check pipe length and installation limits.","Find installation materials and supporting items.","Explore controllers, panels and accessories.","Access manuals, guides and technical information."][i]}</small></span><span className="coming-label">COMING SOON</span></div>)}
 </div>
 <div className="kiosk-admin-strip"><div><b>Product intelligence workspace</b><small>Restricted tools for maintaining catalogue data and source evidence.</small></div><button onClick={()=>setPage("Data review")}>Data review →</button><button className="secondary" onClick={()=>setPage("Workbook import")}>Workbook import →</button></div>
 </section>}
 {!selected&&page==="Product catalogue"&&<section><div className="section-heading"><div><h2>Equipment catalogue</h2><p>Start by selecting the type of air conditioning system you are looking for.</p></div><span>{products.length} records</span></div><div className="system-type-grid">{systemTypes.map(t=><button key={t} className={systemFilter===t?"system-type-card selected":"system-type-card"} onClick={()=>{setSystemFilter(t);setQuery("");setBrand("All manufacturers");setStatus("All statuses")}}><span>{t}</span><b>{systemCounts[t]??0}</b><small>View systems →</small></button>)}<button className={systemFilter==="All systems"?"system-type-card selected":"system-type-card all-systems"} onClick={()=>{setSystemFilter("All systems");setQuery("");setBrand("All manufacturers");setStatus("All statuses")}}><span>All system types</span><b>{products.length}</b><small>Browse everything →</small></button></div>{systemFilter&&<><div className="section-heading catalogue-selected"><div><h3>{systemFilter==="All systems"?"All system types":systemFilter}</h3><p>{filtered.length} matching product records</p></div><button className="secondary" onClick={()=>{setSystemFilter("");setQuery("");setBrand("All manufacturers");setStatus("All statuses")}}>Change system type</button></div><div className="filters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search model or manufacturer…"/><select value={brand} onChange={e=>setBrand(e.target.value)}><option>All manufacturers</option>{brands.map(b=><option key={b}>{b}</option>)}</select><select value={status} onChange={e=>setStatus(e.target.value)}><option>All statuses</option><option value="verified">Verified</option><option value="approved">Approved</option></select></div>{loading?<p>Loading catalogue…</p>:<div className="product-grid">{filtered.map(p=><button className="product-card" key={p.id} onClick={()=>void openProduct(p)}><ProductImage model={p.model_code} manufacturer={manufacturerName(p)||"Air conditioning"} compact/><div><small>{manufacturerName(p)||"Manufacturer"}</small><h3>{p.model_code}</h3><p>{systemType(p)} {!canonicalCategory(p)&&<span className="note">· Provisional classification</span>}</p><Status status={p.source_status}/><button className="compare-add" onClick={e=>{e.stopPropagation();setCompareIds(ids=>ids.includes(p.id)?ids.filter(x=>x!==p.id):ids.length<4?[...ids,p.id]:ids)}}>{compareIds.includes(p.id)?"✓ Added to compare":"+ Compare"}</button></div></button>)}</div>}{!loading&&!filtered.length&&<p className="empty">No matching products.</p>}</>}</section>}
 {!selected&&page==="Compare models"&&<section className="panel"><div className="section-heading"><div><h2>Compare technical specifications</h2><p>Select two to four products from the catalogue to compare them.</p></div><button className="secondary" onClick={()=>setCompareIds([])}>Clear selection</button></div><div className="filters"><input placeholder="Find a model to add…" value={query} onChange={e=>setQuery(e.target.value)}/></div><div className="compare-picker">{filtered.slice(0,60).map(p=><label key={p.id}><input type="checkbox" checked={compareIds.includes(p.id)} disabled={!compareIds.includes(p.id)&&compareIds.length>=4} onChange={()=>setCompareIds(ids=>ids.includes(p.id)?ids.filter(x=>x!==p.id):[...ids,p.id])}/>{p.model_code} <small>{manufacturerName(p)}</small></label>)}</div>{compareProducts.length>0&&<CompareTable products={compareProducts}/>}<p className="note">Only values recorded in the catalogue are shown. Imported and unverified values are clearly labelled and should not be treated as approved specifications.</p></section>}
 {!selected&&page==="Compatibility"&&<section className="panel"><h2>Verified equipment relationships</h2><p>Only approved relationships with confirmed or conditional status are displayed. A matching capacity or accessory link alone does not prove compatibility.</p><div className="compat-list">{compatRows.length?compatRows.map(r=><div className="document-row" key={r.id}><div><b>{byId.get(r.source_product_id)?.model_code??"Product"} ↔ {byId.get(r.target_product_id)?.model_code??"Product"}</b><small>{r.relationship_type.replaceAll("_"," ")} · {r.compatibility_status}{r.notes?" · "+r.notes:""}</small></div><Status status="approved"/></div>):<p className="empty">No approved compatibility relationships yet. No compatibility is inferred from the imported spreadsheet.</p>}</div></section>}
 {!selected&&page==="Data review"&&<DataReviewPanel db={db}/>}
 {selected&&<section className="product-detail"><button className="back-link" onClick={()=>setSelected(null)}>← Back to catalogue</button><div className="detail-top"><div className="detail-image"><div className="media-gallery">{(["indoor_unit_image","outdoor_unit_image"] as const).map((kind,i)=>{const m=media.find(x=>x.media_type===kind);const attr=attrs.find(a=>getDefinition(a)?.attribute_key===(i===0?"indoor_unit_code":"outdoor_unit_code"));const code=attr?.value_text??(i===0?"Indoor unit":"Outdoor unit");return <figure key={kind}>{m?<img src={m.media_url} alt={m.alt_text??code}/>:<ProductImage model={code} manufacturer={manufacturerName(selected)||"Air conditioning"}/>}<figcaption>{kind.replaceAll("_"," ")} · {m?.source_name??"Illustrative fallback — no approved image"}</figcaption></figure>})}{media.filter(m=>!["indoor_unit_image","outdoor_unit_image"].includes(m.media_type)).map(m=><figure key={m.id}><img src={m.media_url} alt={m.alt_text??selected.model_code}/><figcaption>{m.media_type.replaceAll("_"," ")} · {m.source_name??"Source recorded"}</figcaption></figure>)}</div></div><div className="detail-summary"><small>{manufacturerName(selected)||"Manufacturer"} · {systemType(selected)}{!canonicalCategory(selected)?" · Provisional classification":""}</small><h2>{selected.model_code}</h2><Status status={selected.source_status}/><p>{selected.model_name??"Manufacturer model record"}</p><Status status={selected.source_status}/><div className="detail-actions"><button onClick={()=>setCompareIds(ids=>ids.includes(selected.id)?ids.filter(x=>x!==selected.id):ids.length<4?[...ids,selected.id]:ids)}>{compareIds.includes(selected.id)?"✓ In comparison":"+ Add to compare"}</button></div><p className="note">Images are shown only when their source and usage rights have been recorded and reviewed. Otherwise an illustrative fallback is used.</p></div></div><div className="detail-grid">{detailLoading&&<section className="panel">Loading product information…</section>}{detailError&&<section className="panel warning" role="alert">{detailError}</section>}<section className="panel"><h3>Technical specifications</h3>{attrs.length?attrs.map(a=><div className="attribute" key={a.id}><span>{getDefinition(a)?.display_name??"Attribute"}</span><b>{displayAttributeValue(a)}</b><small>{a.source_status}</small></div>):<p className="empty">No specifications recorded.</p>}</section><section className="panel"><h3>Dimensions & installation</h3>{attrs.filter(a=>/dimension|weight|pipe|clearance|height|width|depth/i.test(getDefinition(a)?.attribute_key??"")).map(a=><div className="attribute" key={a.id}><span>{getDefinition(a)?.display_name}</span><b>{displayAttributeValue(a)}</b><small>{a.source_status}</small></div>)}<p className="note">Dimensions will be displayed when sourced from manufacturer drawings or technical documents.</p></section><section className="panel"><h3>Manuals & technical documents</h3>{docs.length?docs.map(d=><div className="document-row" key={d.id}><div><b>{d.document_title}</b><small>{d.document_type} {d.revision? "· "+d.revision:""}</small></div>{d.source_url&&<a href={d.source_url} target="_blank" rel="noreferrer">Open document ↗</a>}</div>):<p className="empty">No manufacturer documents linked to this model yet.</p>}</section><section className="panel"><h3>Related equipment</h3>{relationships.length?relationships.map(r=>{const other=byId.get(r.source_product_id===selected.id?r.target_product_id:r.source_product_id);return <div className="document-row" key={r.id}><div><b>{other?.model_code??"Related model"}</b><small>{r.relationship_type.replaceAll("_"," ")} · {r.compatibility_status}</small></div>{other&&<button className="text-button" onClick={()=>void openProduct(other)}>View →</button>}</div>}):<p className="empty">No approved related equipment.</p>}</section></div></section>}
 </></AppLayout>
}


function WorkbookImportPanel({db}:{db:any}){
 const fingerprint="b037253d0afcc185a79b13217f98a3c607cb2e0ec46bf0909f1251aba40236e7";
 const sheets=["Raw Data","Daikin Ceiling & Floor","Daikin Ducted","Daikin Cassettes","Daikin Wall Mounts","Midea Wall Mounts","Midea Cassettes","Midea Ducted","Midea Ceiling & Floor","Daikin VAM's","Daikin Multi-Split","Midea Multi-Split","NEW Daikin Multi Split Selector","Multi-Split Back Door","TTQ Back Door","TTQ Calculator"];
 const [session,setSession]=useState<any>(null),[email,setEmail]=useState(""),[password,setPassword]=useState(""),[file,setFile]=useState<File|null>(null),[message,setMessage]=useState(""),[busy,setBusy]=useState(false),[progress,setProgress]=useState(0),[profile,setProfile]=useState<any>(null);
 useEffect(()=>{if(!db)return;db.auth.getSession().then(({data}:any)=>setSession(data.session));const {data}=db.auth.onAuthStateChange((_event:string,s:any)=>setSession(s));return()=>data.subscription.unsubscribe()},[db]);
 useEffect(()=>{if(!db||!session?.user)return;db.from("user_profiles").select("role,active").eq("user_id",session.user.id).maybeSingle().then(({data}:any)=>setProfile(data))},[db,session]);
 async function login(){setBusy(true);setMessage("");const {error}=await db.auth.signInWithPassword({email:email.trim(),password});setBusy(false);setMessage(error?error.message:"Signed in. Checking administrator permissions…")}
 async function importWorkbook(){
  if(!file||!session||!profile?.active||!["product_admin","system_admin"].includes(profile.role))return;
  setBusy(true);setProgress(0);setMessage("Reading workbook…");
  try{
   const buffer=await file.arrayBuffer();
   const digest=await crypto.subtle.digest("SHA-256",buffer);
   const hash=Array.from(new Uint8Array(digest)).map(x=>x.toString(16).padStart(2,"0")).join("");
   if(hash!==fingerprint)throw new Error("This is not the exact AC Quick Selector workbook used for the audited extraction. No rows have been imported.");
   const wb=XLSX.read(buffer,{type:"array",cellFormula:true,cellNF:true,cellStyles:false});
   const selected=sheets.filter(n=>wb.SheetNames.includes(n));
   if(selected.length!==sheets.length)throw new Error("One or more expected worksheets are missing. Found: "+selected.join(", "));
   const sheetMeta:any[]=[];
   const sourceRows:any[]=[];
   const colName=(n:number)=>{let x=n+1,out="";while(x){const r=(x-1)%26;out=String.fromCharCode(65+r)+out;x=Math.floor((x-1)/26)}return out};


   for(const name of selected){
    const ws=wb.Sheets[name];const ref=ws["!ref"]??"A1:A1";const range=XLSX.utils.decode_range(ref);let nonempty=0;
    for(let r=range.s.r;r<=range.e.r;r++){
     const cells:any={},formulas:any={},cached:any={};let populated=false;
     for(let c=range.s.c;c<=range.e.c;c++){
      const addr=XLSX.utils.encode_cell({r,c}),cell=ws[addr];if(!cell)continue;
      if(cell.v!==undefined&&cell.v!==null&&cell.v!==""){cells[colName(c)]=cell.v;cached[colName(c)]=cell.v;populated=true}
      if(cell.f){formulas[colName(c)]="="+cell.f;populated=true}
     }
     if(!populated)continue;
     nonempty++;
     sourceRows.push({source_sheet:name,source_row_number:r+1,source_cell_range:colName(range.s.c)+(r+1)+":"+colName(range.e.c)+(r+1),row_kind:"source",raw_cells:cells,formula_cells:formulas,cached_values:cached});
    }
    sheetMeta.push({sheet_name:name,max_row:range.e.r+1,max_column:range.e.c+1,nonempty_rows:nonempty,candidate_rows:0,sheet_role:name.includes("Multi-Split")?"compatibility":name.includes("TTQ")?"configuration":name==="Raw Data"?"raw_catalogue":"catalogue"});
   }
   const clean=(v:any)=>v===undefined||v===null||v===""?null:String(v).trim();
   const numeric=(v:any)=>v===undefined||v===null||v===""||!Number.isFinite(Number(v))?null:Number(v);
   const pick=(c:any,m:Record<string,string>)=>Object.fromEntries(Object.entries(m).map(([k,col])=>[k,c[col]]).filter(([,v])=>v!==undefined&&v!==null&&v!==""));
   const candidates:any[]=[];
   const add=(sheet:string,row:any,manufacturer:string,indoor:any,outdoor:any,capacity:any,type:string,variant:string,attributes:any)=>{
    const im=clean(indoor),om=clean(outdoor);if(!im||!om||/multi.?splits only|not compatible|select/i.test(om)||/^(indoor|outdoor|model|model number|model numbers)$/i.test(im)||/^(indoor|outdoor|model|model number|model numbers)$/i.test(om))return;
    candidates.push({source_sheet:sheet,source_row_number:row.source_row_number,manufacturer_name:manufacturer,model_code:im+"/"+om,indoor_model:im,outdoor_model:om,nominal_capacity_kw:numeric(capacity),system_type:type,source_variant:variant,candidate_attributes:attributes});
   };
   for(const row of sourceRows){
    const c=row.cached_values??{},sh=row.source_sheet;
    if(sh==="Raw Data") add(sh,row,clean(c.P)??"Unknown",c.B,c.C,c.D,"Air conditioning system","raw_data",pick(c,{remote_controller:"G",panel:"H",wifi_adapter:"I",alternate_controls:"J",liquid_pipe_size_in:"K",gas_pipe_size_in:"L",max_pipe_run_m:"M",core_cable_size:"N",fuse_size_a:"O"}));
    else if(sh==="Daikin Wall Mounts"){
     const base=pick(c,{panel:"O",wifi_adapter:"P",alternate_controls:"Q",max_pipe_run_m:"R",liquid_pipe_size_in:"S",gas_pipe_size_in:"T",fuse_size_a:"U",core_cable_size:"V",pre_charge_m:"X",additional_refrigerant_g_per_m:"Y",optional_ir_controller:"N"});
     const legacy=clean(c.B)?.split("/")??[];
     add(sh,row,"Daikin",legacy[0],legacy[1],c.D,"Wall Mount","legacy_code",{...base,remote_controller:c.G});
     add(sh,row,"Daikin",c.E,c.F,c.D,"Wall Mount","2026_code",{...base,remote_controller:c.G});
     add(sh,row,"Daikin",c.H,c.I,c.D,"Wall Mount","2027_code",{...base,remote_controller:c.J});
    } else if(sh==="Daikin Ceiling & Floor"){
     const code=clean(c.E)??"";
     const type=/^FVA/.test(code)?"Floor Standing":/^FHA/.test(code)?"Ceiling Suspended":/^FVXM/.test(code)?"Floor Standing":/^FNA/.test(code)?"Ducted Floor Standing":"Other / unclassified";
     add(sh,row,"Daikin",c.E,c.F,c.D,type,"catalogue",pick(c,{remote_controller:"G",wifi_adapter:"H",optional_ir_controller:"I",max_pipe_run_m:"J",liquid_pipe_size_in:"K",gas_pipe_size_in:"L",fuse_size_a:"M",core_cable_size:"N",pre_charge_m:"P",additional_refrigerant_g_per_m:"Q"}));
    } else if(sh==="Daikin Ducted"){
     const code=clean(c.E)??"";
     const type=/^FDXM/.test(code)?"Slim Duct":/^FNA/.test(code)?"Ducted Floor Standing":/^FDA/.test(code)?"High Static Duct":"Ducted";
     add(sh,row,"Daikin",c.E,c.F,c.D,type,"catalogue",pick(c,{remote_controller:"I",panel:"J",wifi_adapter:"K",optional_ir_controller:"L",max_pipe_run_m:"P",liquid_pipe_size_in:"N",gas_pipe_size_in:"O",fuse_size_a:"Q",core_cable_size:"R",pre_charge_m:"T",additional_refrigerant_g_per_m:"U"}));
    } else if(sh==="Daikin Cassettes"){
     const code=clean(c.E)??"";
     const type=/^FCAHG/.test(code)?"High COP Cassette":/^FFA/.test(code)?"Compact Cassette":/^FUA/.test(code)?"Under Ceiling Cassette":"Cassette";
     add(sh,row,"Daikin",c.E,c.F,c.C,type,"catalogue",pick(c,{fascia_panel:"G",remote_controller:"H",wifi_adapter:"M",optional_ir_controller:"N",max_pipe_run_m:"R",liquid_pipe_size_in:"P",gas_pipe_size_in:"Q",fuse_size_a:"S",core_cable_size:"T",pre_charge_m:"V",additional_refrigerant_g_per_m:"W"}));
    } else if(sh==="Midea Wall Mounts"){
     add(sh,row,"Midea",c.D,c.E,c.C,"Wall Mount","catalogue",pick(c,{remote_controller:"H",panel:"I",wifi_adapter:"J",alternate_controls:"K",liquid_pipe_size_in:"L",gas_pipe_size_in:"M",max_pipe_run_m:"N",fuse_size_a:"O",core_cable_size:"P",pre_charge_m:"R",additional_refrigerant_g_per_m:"S"}));
    } else if(sh==="Midea Cassettes"){
     const code=clean(c.E)??"";
     add(sh,row,"Midea",c.E,c.F,c.C,/^MIDMCA/.test(code)?"Compact Cassette":"Cassette","catalogue",pick(c,{fascia_panel:"G",remote_controller:"K",wifi_adapter:"M",alternate_controls:"N",max_pipe_run_m:"R",liquid_pipe_size_in:"P",gas_pipe_size_in:"Q",fuse_size_a:"S",core_cable_size:"T",pre_charge_m:"V",additional_refrigerant_g_per_m:"W"}));
    } else if(sh==="Midea Ducted"){
     add(sh,row,"Midea",c.E,c.F,c.C,"Ducted","catalogue",pick(c,{remote_controller:"I",panel:"J",alternate_controls:"L",liquid_pipe_size_in:"M",gas_pipe_size_in:"N",max_pipe_run_m:"O",fuse_size_a:"P",core_cable_size:"Q",pre_charge_m:"S",additional_refrigerant_g_per_m:"T"}));
    } else if(sh==="Midea Ceiling & Floor"){
     add(sh,row,"Midea",c.E,c.F,c.C,"Ceiling Suspended","catalogue",pick(c,{remote_controller:"I",alternate_controls:"K",liquid_pipe_size_in:"M",gas_pipe_size_in:"N",max_pipe_run_m:"O",fuse_size_a:"P",core_cable_size:"Q",pre_charge_m:"S",additional_refrigerant_g_per_m:"T"}));
    } else if(sh==="Daikin VAM's"&&clean(c.C)){
     candidates.push({source_sheet:sh,source_row_number:row.source_row_number,manufacturer_name:"Daikin",model_code:clean(c.C),indoor_model:clean(c.C),outdoor_model:null,nominal_capacity_kw:null,system_type:"Ventilation / VAM",source_variant:"catalogue",candidate_attributes:pick(c,{airflow_m3h:"B",remote_controller:"F",required_plenums:"G",filter_m6:"H",filter_f7:"I",filter_f8:"J",supply_battery_heater:"L",co2_sensor:"M",spigot_size_mm:"P",fuse_size_a:"Q"})});
    }
   }
   const groups=new Map<string,any[]>();
   for(const candidate of candidates){const k=candidate.manufacturer_name.toLowerCase()+"|"+candidate.model_code.toLowerCase();if(!groups.has(k))groups.set(k,[]);groups.get(k)!.push(candidate)}
   for(const group of groups.values()){
    const signatures=new Set(group.map(x=>JSON.stringify(x.candidate_attributes)));
    if(signatures.size>1){for(const x of group){x.candidate_status="conflict";x.conflict_notes="Different workbook rows or worksheets record different attributes for this pairing. Requires manufacturer evidence."}}
    else if(group.length>1){for(let i=1;i<group.length;i++){group[i].candidate_status="duplicate";group[i].conflict_notes="Repeated pairing retained with its original worksheet and row reference."}}
   }

   setMessage("Workbook recognised. Registering "+sourceRows.length.toLocaleString("en-GB")+" source rows across "+selected.length+" worksheets…");
   const invoke=async(body:any)=>{const {data,error}=await db.functions.invoke("import-full-workbook",{body:{fingerprint,...body}});if(error)throw new Error(error.message);if(data?.error)throw new Error(data.error);return data};
   await invoke({action:"start",sheets:sheetMeta});
   const batchSize=180;let done=0;
   for(let i=0;i<sourceRows.length;i+=batchSize){
    await invoke({action:"source_rows",workbook_name:file.name,rows:sourceRows.slice(i,i+batchSize)});
    done=Math.min(i+batchSize,sourceRows.length);setProgress(Math.round(done/sourceRows.length*85));
    setMessage("Archiving source rows: "+done.toLocaleString("en-GB")+" / "+sourceRows.length.toLocaleString("en-GB"));
   }
   setMessage("Extracting model candidates and checking workbook duplicates/conflicts…");
   for(let i=0;i<candidates.length;i+=150){
    await invoke({action:"candidates",candidates:candidates.slice(i,i+150)});
    setProgress(85+Math.round(Math.min(i+150,candidates.length)/candidates.length*15));
   }
   const result=await invoke({action:"finish"});
   setProgress(100);setMessage("Source archive complete. "+result.source_rows.toLocaleString("en-GB")+" rows saved across "+selected.length+" worksheets. Model candidates: "+result.model_candidates+". No product specifications were approved.");
  }catch(e:any){setMessage("Import stopped: "+(e?.message??String(e)))}finally{setBusy(false)}
 }
 if(!db)return <section className="panel"><h2>Workbook import</h2><p>Database configuration is required.</p></section>;
 return <section className="panel">
  <div className="section-heading"><div><h2>Full workbook import</h2><p>Securely archive source rows and preserve worksheet, row, formula and cached-value references.</p></div><Status status="unverified"/></div>
  {!session?<div className="import-workbook"><h3>Administrator sign in</h3><p>Sign in with the account authorised for product administration.</p><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address"/><input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="Password"/><button disabled={busy||!email||!password} onClick={()=>void login()}>{busy?"Signing in…":"Sign in"}</button></div>:<div className="import-workbook"><p>Signed in as <b>{session.user.email}</b></p>{profile?.active&&["product_admin","system_admin"].includes(profile.role)?<><p><Status status="approved"/> Product administrator access confirmed.</p><label className="file-label">Select the original AC Quick Selector workbook<input type="file" accept=".xlsx,.xlsm" onChange={e=>{setFile(e.target.files?.[0]??null);setMessage("");setProgress(0)}}/></label><p className="note">Expected fingerprint: {fingerprint.slice(0,16)}… The import checks the complete file hash before writing anything. It will archive 16 selected worksheets and their populated rows. It will not promote technical values to verified.</p><button disabled={busy||!file} onClick={()=>void importWorkbook()}>{busy?"Importing workbook…":"Start full workbook archive"}</button>{busy&&<progress max="100" value={progress}/>}</>:<p className="warning">This account does not have active product administrator permissions.</p>}<button className="secondary" onClick={()=>void db.auth.signOut()}>Sign out</button></div>}
  {message&&<p className="note">{message}</p>}
 </section>
}

function ProductImage({model,manufacturer,compact=false}:{model:string;manufacturer:string;compact?:boolean}){return <div className={compact?"equipment-art compact":"equipment-art"}><svg viewBox="0 0 420 250" aria-label={"Illustrative air conditioning equipment for "+model}><ellipse cx="210" cy="222" rx="135" ry="12" fill="#174c43" opacity=".12"/><rect x="45" y="35" width="330" height="85" rx="17" fill="#fff" stroke="#bfd6cd" strokeWidth="3"/><path d="M65 96h290" stroke="#83b3a0" strokeWidth="8" strokeLinecap="round"/><circle cx="344" cy="57" r="5" fill="#72ad96"/><path d="M112 150h196l17 18v45H95v-45z" fill="#dcebe4" stroke="#9abdaf" strokeWidth="2"/><circle cx="210" cy="184" r="31" fill="#b5d2c6"/><circle cx="210" cy="184" r="24" fill="none" stroke="#6d9c88" strokeWidth="3"/><path d="M210 160v48M186 184h48M193 167l34 34M227 167l-34 34" stroke="#6d9c88" strokeWidth="2"/></svg><small>ILLUSTRATIVE · {manufacturer.toUpperCase()} · {model}</small></div>}
function EquipmentArt(){return <ProductImage model="AC equipment" manufacturer="Illustrative"/>}
function Metric({label,value}:{label:string;value:number|string}){return <article className="metric"><small>{label}</small><b>{value.toLocaleString("en-GB")}</b></article>}
function Status({status}:{status:string}){return <span className={"tag "+status}>{status.replaceAll("_"," ")}</span>}
function CompareTable({products}:{products:Product[]}){const [values,setValues]=useState<Record<string,Attribute[]>>({});useEffect(()=>{if(!db)return;Promise.all(products.map(async p=>{const {data}=await db.from("product_attribute_values").select("id,value_text,value_number,raw_value,source_status,attribute_definitions(display_name,unit,attribute_key)").eq("product_model_id",p.id);return [p.id,(data??[]) as Attribute[]] as const})).then(rows=>setValues(Object.fromEntries(rows)))},[products.map(p=>p.id).join("|")]);const keys=Array.from(new Set(Object.values(values).flat().map(a=>getDefinition(a)?.attribute_key).filter(Boolean))) as string[];return <div className="compare-table-wrap"><table className="compare-table"><thead><tr><th>Specification</th>{products.map(p=><th key={p.id}>{p.model_code}<small>{manufacturerName(p)}</small></th>)}</tr></thead><tbody>{keys.map(k=><tr key={k}><th>{Object.values(values).flat().find(a=>getDefinition(a)?.attribute_key===k)?getDefinition(Object.values(values).flat().find(a=>getDefinition(a)?.attribute_key===k)!)?.display_name??k:k}</th>{products.map(p=>{const a=values[p.id]?.find(x=>getDefinition(x)?.attribute_key===k);return <td key={p.id}>{a?displayAttributeValue(a):<span className="missing">Not recorded</span>}<small>{a?.source_status??"—"}</small></td>})}</tr>)}</tbody></table></div>}
