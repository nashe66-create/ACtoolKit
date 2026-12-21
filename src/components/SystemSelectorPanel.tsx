import {useEffect,useMemo,useState} from "react";

type Product={id:string;model_code:string;model_name:string|null;product_type:string|null;source_status:string;lifecycle_status:string;manufacturers?:{name:string}|{name:string}[]|null};
type RoomSizingRecord={id:string;name:string;capacityKw:number;area:number;volume:number;totalWatts:number};
type RoomSizingContext={systemKind:"Single-split"|"Multi-split";rooms:RoomSizingRecord[]};
type Props={db:any;products:Product[];onOpenProduct:(p:Product)=>void;initialSizing?:RoomSizingContext|null;onEditSizing?:()=>void};
type Route={route_code:string;route_name:string;description:string;source_status:string;source_reference:string|null;conditions:any};
type Outdoor={id:string;product_model_id:string;route_code:string;max_indoor_units:number|null;source_status:string;conditions:any;product_models:Product};
type Connect={route_code:string;outdoor_model_id:string;indoor_model_family:string;indoor_capacity_class:number;compatibility_status:string;source_status:string;conditions:any};
const maker=(p:Product)=>Array.isArray(p.manufacturers)?p.manufacturers[0]?.name??"":p.manufacturers?.name??"";
const mxmFamily=(code:string):{family:string;size:number}|null=>{
 const c=code.toUpperCase().replace(/[^A-Z0-9]/g,"");
 const rules:[RegExp,string][]=[
 [/^(FTXJ)(\d{2})/,"FTXJ-AW9/S9/B9"],[/^(CTXA|FTXA)(\d{2})/,"C/FTXA-CW/S/B"],
 [/^(CTXM|FTXM)(\d{2})/,"C/FTXM-A"],[/^(FTXP)(\d{2})/,"FTXP-N9"],
 [/^(CVXM|FVXM)(\d{2})/,"C/FVXM-B"],[/^(FCAG)(\d{2})/,"FCAG-B"],
 [/^(FFA)(\d{2})/,"FFA-A9"],[/^(FDXM)(\d{2})/,"FDXM-F9"],
 [/^(FBA)(\d{2})/,"FBA-A9"],[/^(FHA)(\d{2})/,"FHA-A9"],[/^(FNA)(\d{2})/,"FNA-A9"]];
 for(const [re,family] of rules){const m=c.match(re);if(m)return {family,size:Number(m[2])};}
 return null;
};
const routeLabels:Record<string,string>={MXM:"Standard Multi · MXM",MXF:"Sensira Multi · MXF",MWXM:"Multi+ · MWXM"};
const shell:React.CSSProperties={border:"1px solid var(--border,#d8dee8)",borderRadius:16,padding:20,background:"var(--surface,#fff)",display:"grid",gap:18};
const button:React.CSSProperties={border:"1px solid var(--border,#cbd5e1)",borderRadius:10,padding:"10px 14px",background:"var(--surface,#fff)",cursor:"pointer"};
const activeButton:React.CSSProperties={...button,background:"var(--accent-soft,#eaf2ff)",borderColor:"var(--accent,#4677c8)",fontWeight:650};
const field:React.CSSProperties={display:"grid",gap:6,minWidth:190};
const selectStyle:React.CSSProperties={padding:"11px 12px",border:"1px solid var(--border,#cbd5e1)",borderRadius:9,background:"var(--surface,#fff)",color:"inherit",width:"100%"};
const muted:React.CSSProperties={color:"var(--muted,#64748b)",fontSize:13};
export default function SystemSelectorPanel({db,products,onOpenProduct,initialSizing,onEditSizing}:Props){
 const [system,setSystem]=useState<"Single-split"|"Multi-split">(initialSizing?.systemKind??"Multi-split");
 const [manufacturer,setManufacturer]=useState("Daikin");
 const [route,setRoute]=useState("MXM");
 const [step,setStep]=useState(1);
 const [routes,setRoutes]=useState<Route[]>([]);
 const [outdoors,setOutdoors]=useState<Outdoor[]>([]);
 const [connect,setConnect]=useState<Connect[]>([]);
 const [selectedIds,setSelectedIds]=useState<string[]>([]);
 const [roomAssignments,setRoomAssignments]=useState<Record<string,string>>({});
 const [selectedOutdoor,setSelectedOutdoor]=useState("");
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [singleRange,setSingleRange]=useState("Sensira");
 const [singleOptions,setSingleOptions]=useState<any[]>([]);
 const [singleCapacity,setSingleCapacity]=useState("");
 const [search,setSearch]=useState("");
 const makers=useMemo(()=>Array.from(new Set(products.map(maker).filter(Boolean))).sort(),[products]);
 useEffect(()=>{if(initialSizing){setSystem(initialSizing.systemKind);setRoomAssignments(current=>Object.fromEntries(initialSizing.rooms.map(r=>[r.id,current[r.id]??""])));}},[initialSizing]);
 useEffect(()=>{if(!db)return;let live=true;db.from("multi_split_platform_routes").select("route_code,route_name,description,source_status,source_reference,conditions").then(({data,error}:any)=>{if(!live)return;if(error)setError(error.message);else setRoutes(data??[])});return()=>{live=false}},[db]);
 useEffect(()=>{if(!db||system!=="Multi-split")return;let live=true;setLoading(true);setError("");Promise.all([
  db.from("multi_split_outdoor_models").select("id,product_model_id,route_code,max_indoor_units,source_status,conditions,product_models!inner(id,model_code,model_name,product_type,source_status,manufacturers(name))").eq("route_code",route).in("source_status",["verified","approved"]),
  db.from("multi_split_indoor_outdoor_compatibility").select("route_code,outdoor_model_id,indoor_model_family,indoor_capacity_class,compatibility_status,source_status,conditions").eq("route_code",route).in("source_status",["verified","approved"])
 ]).then(([o,c]:any[])=>{if(!live)return;if(o.error||c.error)setError(o.error?.message??c.error?.message??"Could not load route data.");setOutdoors(o.data??[]);setConnect(c.data??[]);setLoading(false)});return()=>{live=false}},[db,system,route]);
 useEffect(()=>{if(!db||system!=="Single-split")return;let live=true;setLoading(true);db.rpc("get_release1_single_split_options",{p_range:singleRange,p_capacity_kw:null}).then(({data,error}:any)=>{if(!live)return;if(error)setError(error.message);else setSingleOptions(data??[]);setLoading(false)});return()=>{live=false}},[db,system,singleRange]);
 const indoorProducts=useMemo(()=>products.filter(p=>p.product_type==="indoor_unit"&&p.source_status==="verified"&&maker(p)===manufacturer),[products,manufacturer]);
 const routeIndoor=useMemo(()=>indoorProducts.filter(p=>{
  if(route==="MXF")return /^FTXF\d{2}/i.test(p.model_code);
  if(route==="MWXM")return /^FBA(60|71|100|125)A9$/i.test(p.model_code);
  return Boolean(mxmFamily(p.model_code));
 }),[indoorProducts,route]);
 const assignmentMode=system==="Multi-split"&&Boolean(initialSizing?.rooms.length);
 const chosenIds=assignmentMode?initialSizing!.rooms.map(r=>roomAssignments[r.id]??"").filter(Boolean):selectedIds;
 const chosenProducts=chosenIds.map(id=>products.find(p=>p.id===id)).filter(Boolean) as Product[];
 const exactMatches=useMemo(()=>{
  if(route!=="MXM"||chosenProducts.length===0)return [];
  const perIndoor=chosenProducts.map(p=>{const x=mxmFamily(p.model_code);if(!x)return new Set<string>();return new Set(connect.filter(c=>c.indoor_model_family===x.family&&Number(c.indoor_capacity_class)===x.size&&c.compatibility_status==="connectable").map(c=>c.outdoor_model_id));});
  if(perIndoor.some(s=>s.size===0))return [];
  return outdoors.filter(o=>perIndoor.every(s=>s.has(o.id))&&chosenProducts.length<=(o.max_indoor_units??0));
 },[route,chosenProducts.map(p=>p.id).join("|"),connect,outdoors]);
 const roomComplete=!assignmentMode||initialSizing!.rooms.every(r=>Boolean(roomAssignments[r.id]));
 const addSelection=(id:string)=>setSelectedIds(ids=>[...ids,id]);
 const removeSelection=(index:number)=>setSelectedIds(ids=>ids.filter((_,i)=>i!==index));
 const setRouteAndReset=(v:string)=>{setRoute(v);setSelectedIds([]);setRoomAssignments({});setSelectedOutdoor("");setStep(2)};
 const selectedOutdoorRecord=outdoors.find(o=>o.id===selectedOutdoor);
 const routeRecord=routes.find(r=>r.route_code===route);
 const stepNames=["System","Platform","Indoor units","Outdoor unit","Review"];
 const progress=(n:number)=>({display:"grid",placeItems:"center",width:30,height:30,borderRadius:99,background:step>=n?"var(--accent,#3268b2)":"var(--surface-muted,#edf0f4)",color:step>=n?"white":"inherit",fontWeight:700,fontSize:13} as React.CSSProperties);
 return <section style={shell}>
  <header style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"start",flexWrap:"wrap"}}><div><div style={{fontSize:12,letterSpacing:1,fontWeight:700,color:"var(--muted,#64748b)"}}>SBS · EQUIPMENT CONFIGURATION</div><h2 style={{margin:"5px 0",fontSize:24}}>System selector</h2><p style={{margin:0,...muted}}>Build a system step by step. Equipment choices are filtered by the selected manufacturer platform and recorded evidence.</p></div><span style={{fontSize:12,padding:"6px 10px",borderRadius:99,background:"#eef2f7"}}>Guided selection</span></header>
  <nav style={{display:"grid",gridTemplateColumns:"repeat(5,minmax(0,1fr))",gap:8}}>{stepNames.map((name,i)=><button key={name} onClick={()=>setStep(i+1)} style={{...button,display:"flex",alignItems:"center",gap:7,padding:"8px 6px",borderColor:step===i+1?"var(--accent,#3268b2)":undefined}}><span style={progress(i+1)}>{i+1}</span><span style={{fontSize:12,fontWeight:step===i+1?700:500}}>{name}</span></button>)}</nav>
  {step===1&&<div style={{display:"grid",gap:14}}><h3 style={{margin:0}}>What system are you selecting?</h3><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(220px,1fr))",gap:12}}>{(["Single-split","Multi-split"] as const).map(v=><button key={v} onClick={()=>{setSystem(v);setStep(2)}} style={{...button,textAlign:"left",padding:18,borderColor:system===v?"var(--accent,#3268b2)":undefined}}><b style={{fontSize:17}}>{v}</b><p style={{...muted,marginBottom:0}}>{v==="Single-split"?"One indoor unit paired with one outdoor unit.":"Multiple indoor units connected to one outdoor system."}</p></button>)}</div>{initialSizing&&<p style={muted}>Room sizing is already available. You can keep it, edit it, or proceed without using it.</p>}</div>}
  {step===2&&<div style={{display:"grid",gap:14}}><h3 style={{margin:0}}>Choose manufacturer and platform</h3><div style={{display:"flex",gap:12,flexWrap:"wrap"}}><label style={field}>Manufacturer<select style={selectStyle} value={manufacturer} onChange={e=>{setManufacturer(e.target.value);setSelectedIds([]);setRoomAssignments({});}}>{makers.map(m=><option key={m}>{m}</option>)}</select></label>{system==="Multi-split"&&<label style={field}>System platform<select style={selectStyle} value={route} onChange={e=>setRouteAndReset(e.target.value)}>{routes.map(r=><option key={r.route_code} value={r.route_code}>{routeLabels[r.route_code]??r.route_name}</option>)}</select></label>}{system==="Single-split"&&<label style={field}>Product range<select style={selectStyle} value={singleRange} onChange={e=>setSingleRange(e.target.value)}><option>Sensira</option><option>Comfora</option></select></label>}</div>{system==="Multi-split"&&routeRecord&&<div style={{padding:14,borderRadius:12,background:"var(--surface-muted,#f4f6f9)"}}><b>{routeLabels[route]??routeRecord.route_name}</b><p style={{...muted,margin:"5px 0"}}>{routeRecord.source_reference}</p><span style={{fontSize:12}}>Route data status: {routeRecord.source_status.replace("_"," ")}</span></div>}<button style={activeButton} onClick={()=>setStep(3)}>Continue to indoor units →</button></div>}
  {step===3&&system==="Multi-split"&&<div style={{display:"grid",gap:14}}><div><h3 style={{margin:"0 0 4px"}}>Choose indoor units</h3><p style={muted}>Select the exact model and suffix. Add each unit separately; duplicate models are allowed.</p></div>{initialSizing&&<div style={{display:"flex",gap:8,alignItems:"center",flexWrap:"wrap"}}><b>Room sizing</b><span style={muted}>{initialSizing.rooms.length} rooms · {initialSizing.rooms.reduce((s,r)=>s+r.capacityKw,0).toFixed(2)} kW combined reference</span><button style={button} onClick={onEditSizing}>Edit room sizing</button></div>}{assignmentMode?<div style={{display:"grid",gap:10}}>{initialSizing!.rooms.map(room=><label key={room.id} style={{...field,padding:12,border:"1px solid var(--border,#d8dee8)",borderRadius:10}}> <b>{room.name} · {room.capacityKw.toFixed(2)} kW required</b><select style={selectStyle} value={roomAssignments[room.id]??""} onChange={e=>setRoomAssignments(x=>({...x,[room.id]:e.target.value}))}><option value="">Choose indoor model</option>{routeIndoor.map(p=><option key={p.id} value={p.id}>{p.model_code} · {p.model_name??"Indoor unit"}</option>)}</select></label>)}</div>:<><label style={field}>Find model<input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search exact model code" style={selectStyle}/></label><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:8,maxHeight:310,overflow:"auto"}}>{routeIndoor.filter(p=>p.model_code.toLowerCase().includes(search.toLowerCase())).map(p=><button key={p.id} style={button} onClick={()=>addSelection(p.id)}><b>{p.model_code}</b><div style={muted}>{p.model_name??"Indoor unit"} · {maker(p)}</div></button>)}</div><div style={{display:"grid",gap:6}}><b>Selected units ({chosenIds.length})</b>{chosenProducts.map((p,i)=><div key={p.id+"-"+i} style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8,padding:8,border:"1px solid var(--border,#d8dee8)",borderRadius:8}}><span>{i+1}. {p.model_code}</span><button style={button} onClick={()=>removeSelection(i)}>Remove</button></div>)}</div></>}{route!=="MXM"&&<p style={{padding:12,borderRadius:10,background:"#fff7e6",color:"#754b00"}}>{route==="MXF"?"MXF indoor models are listed, but the route-specific exact connectability matrix has not yet been loaded. Outdoor compatibility cannot be confirmed here.":"Multi+ indoor exceptions and tank/pipework rules are recorded, but the exact blue-dot matrix is not yet transcribed. Outdoor compatibility cannot be confirmed here."}</p>}{route==="MXM"&&<p style={muted}>The MXM matrix confirms individual indoor-to-outdoor connectability only. It does not, by itself, approve the complete combination or capacity ratio.</p>}<div style={{display:"flex",justifyContent:"space-between"}}><button style={button} onClick={()=>setStep(2)}>← Back</button><button style={activeButton} disabled={chosenIds.length===0||!roomComplete} onClick={()=>setStep(4)}>Find outdoor units →</button></div></div>}
  {step===3&&system==="Single-split"&&<div style={{display:"grid",gap:12}}><h3>Choose a single-split system</h3>{loading?<p>Loading documented options…</p>:singleOptions.length===0?<p style={muted}>No options are currently returned for this range.</p>:singleOptions.map((o:any)=><article key={o.indoor_model_code+"-"+o.outdoor_model_code} style={{...button,display:"flex",justifyContent:"space-between",gap:10,textAlign:"left"}}><div><b>{o.range_name} · {o.cooling_capacity_kw} kW</b><div style={muted}>Indoor {o.indoor_model_code} · Outdoor {o.outdoor_model_code}</div></div><button style={button} onClick={()=>{const p=products.find(x=>x.model_code===o.indoor_model_code);if(p)onOpenProduct(p)}}>Open indoor</button></article>)}<button style={button} onClick={()=>setStep(2)}>← Back</button></div>}
  {step===4&&system==="Multi-split"&&<div style={{display:"grid",gap:14}}><h3 style={{margin:0}}>Outdoor unit candidates</h3>{loading?<p>Checking route records…</p>:route==="MXM"?exactMatches.length===0?<p style={{padding:14,background:"#fff7e6",borderRadius:10}}>No outdoor candidate can be confirmed from the current exact-SKU connectability records and unit-count limits. Check the selected SKUs or request technical confirmation.</p>:<div style={{display:"grid",gap:8}}>{exactMatches.map(o=><label key={o.id} style={{...button,display:"flex",gap:10,alignItems:"center"}}><input type="radio" name="outdoor" checked={selectedOutdoor===o.id} onChange={()=>setSelectedOutdoor(o.id)}/><span><b>{o.product_models.model_code}</b><div style={muted}>Up to {o.max_indoor_units} indoor units · each selected indoor SKU is individually connectable</div></span></label>)}</div>:<p style={{padding:14,background:"#fff7e6",borderRadius:10}}>Outdoor candidates are withheld until the exact {route} indoor/outdoor matrix is transcribed and validated. Route-level product records alone are not enough to confirm compatibility.</p>}<div style={{display:"flex",justifyContent:"space-between"}}><button style={button} onClick={()=>setStep(3)}>← Back to indoor units</button><button style={activeButton} disabled={route==="MXM"&&!selectedOutdoor} onClick={()=>setStep(5)}>Review selection →</button></div></div>}
  {step===5&&<div style={{display:"grid",gap:12}}><h3 style={{margin:0}}>System review</h3><div style={{padding:14,borderRadius:10,background:"var(--surface-muted,#f4f6f9)"}}><div><b>{system}</b> · {manufacturer}</div>{system==="Multi-split"&&<div style={muted}>{routeLabels[route]??route}</div>}{chosenProducts.map((p,i)=><div key={p.id+"-"+i} style={{paddingTop:7}}>{i+1}. {p.model_code}</div>)}{selectedOutdoorRecord&&<div style={{paddingTop:8,borderTop:"1px solid var(--border,#d8dee8)",marginTop:8}}><b>Outdoor: {selectedOutdoorRecord.product_models.model_code}</b></div>}</div>{system==="Multi-split"&&<p style={{padding:12,borderRadius:10,background:"#fff7e6",color:"#754b00"}}>This result establishes individual connectability only. Complete system combination, capacity ratio, pipework and site design still require their applicable manufacturer checks. Do not treat this as final system approval.</p>}{route==="MWXM"&&<p style={muted}>Multi+ tank and pipework conditions must be reviewed against the selected outdoor model before quotation.</p>}<div style={{display:"flex",justifyContent:"space-between"}}><button style={button} onClick={()=>setStep(4)}>← Back</button><button style={button} onClick={()=>{setSelectedIds([]);setSelectedOutdoor("");setRoomAssignments({});setStep(1)}}>Start new selection</button></div></div>}
  {error&&<p role="alert" style={{color:"#a33"}}>{error}</p>}
 </section>;
}
