import { useEffect, useMemo, useState } from "react";

type Props = { db: any };
const fingerprint = "b037253d0afcc185a79b13217f98a3c607cb2e0ec46bf0909f1251aba40236e7";
const decisionLabels: Record<string,string> = { unreviewed:"Unreviewed", conflict:"Conflict", needs_mapping:"Needs mapping", verified:"Verified", rejected:"Rejected", duplicate:"Duplicate" };

export default function DataReviewPanel({ db }: Props) {
  const [accessChecked,setAccessChecked] = useState(false);
  const [isAdmin,setIsAdmin] = useState(false);
  const [rows,setRows] = useState<any[]>([]);
  const [selected,setSelected] = useState<any|null>(null);
  const [evidence,setEvidence] = useState<any[]>([]);
  const [events,setEvents] = useState<any[]>([]);
  const [status,setStatus] = useState("all");
  const [search,setSearch] = useState("");
  const [title,setTitle] = useState("");
  const [url,setUrl] = useState("");
  const [reference,setReference] = useState("");
  const [excerpt,setExcerpt] = useState("");
  const [evidenceType,setEvidenceType] = useState("manufacturer_document");
  const [decision,setDecision] = useState("verified");
  const [notes,setNotes] = useState("");
  const [evidenceId,setEvidenceId] = useState("");
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");

  async function load() {
    const {data,error} = await db.from("product_model_candidates")
      .select("id,manufacturer_name,model_code,indoor_model,outdoor_model,system_type,nominal_capacity_kw,source_variant,candidate_attributes,candidate_status,conflict_notes,workbook_source_rows(source_sheet,source_row_number,source_cell_range,raw_cells,formula_cells,cached_values)")
      .eq("workbook_fingerprint",fingerprint).order("manufacturer_name").order("model_code").limit(1000);
    if(error){setMessage(error.message);return;}
    setRows((data??[]).map((r:any)=>({...r,source:Array.isArray(r.workbook_source_rows)?r.workbook_source_rows[0]:r.workbook_source_rows})));
  }
  async function open(row:any) {
    setSelected(row); setMessage(""); setEvidenceId(""); setNotes("");
    const [e,a] = await Promise.all([
      db.from("candidate_review_evidence").select("*").eq("candidate_id",row.id).order("created_at",{ascending:false}),
      db.from("candidate_review_events").select("*").eq("candidate_id",row.id).order("created_at",{ascending:false})
    ]);
    setEvidence(e.data??[]); setEvents(a.data??[]);
    if(e.error||a.error) setMessage(e.error?.message??a.error?.message??"Could not load review history.");
  }
  useEffect(()=>{let live=true;(async()=>{const {data:{user}}=await db.auth.getUser();if(!user){if(live)setAccessChecked(true);return;}const {data}=await db.from("user_profiles").select("role,active").eq("user_id",user.id).maybeSingle();if(live){const ok=!!data?.active&&["product_admin","system_admin"].includes(data.role);setIsAdmin(ok);setAccessChecked(true);if(!ok)setMessage("Active product administrator permissions are required.");else await load();}})();return()=>{live=false}},[db]);
  const filtered = useMemo(()=>rows.filter(r=>(status==="all"||r.candidate_status===status)&&[r.manufacturer_name,r.model_code,r.indoor_model,r.outdoor_model,r.system_type,r.source?.source_sheet].join(" ").toLowerCase().includes(search.toLowerCase())),[rows,status,search]);
  const siblings = selected ? rows.filter(r=>r.model_code===selected.model_code&&r.id!==selected.id) : [];
  async function submit(action:string,body:any) {
    setBusy(true);setMessage("");
    const {data,error}=await db.functions.invoke("review-ac-candidates",{body:{action,candidate_id:selected.id,...body}});
    setBusy(false);
    if(error||data?.error){setMessage(data?.error??error?.message??"Review action failed.");return false;}
    await load(); await open(rows.find(r=>r.id===selected.id)??selected);
    setMessage("Review record saved."); return true;
  }
  const counts = rows.reduce((a:any,r:any)=>(a[r.candidate_status]=(a[r.candidate_status]??0)+1,a),{});
  if(!accessChecked)return <section className="panel"><h2>Product data review</h2><p>Checking administrator access…</p></section>;
  if(!isAdmin)return <section className="panel"><h2>Product data review</h2><p className="warning">{message||"Active product administrator permissions are required."}</p></section>;
  return <section className="panel">
    <div className="section-heading"><div><h2>Product data review</h2><p>Compare extracted candidates, attach source evidence and record a traceable reviewer decision. Approval here does not automatically publish a product or compatibility rule.</p></div><button className="secondary" onClick={()=>void load()}>Refresh</button></div>
    <div className="stats"><div className="stat"><small>Candidates</small><b>{rows.length}</b></div><div className="stat"><small>Unreviewed</small><b>{counts.unreviewed??0}</b></div><div className="stat"><small>Conflicts</small><b>{counts.conflict??0}</b></div><div className="stat"><small>Verified</small><b>{counts.verified??0}</b></div></div>
    <div className="filters"><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search model, indoor/outdoor or worksheet…"/><select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All review statuses</option>{Object.keys(decisionLabels).map(k=><option key={k} value={k}>{decisionLabels[k]}</option>)}</select></div>
    <div className="review-layout"><div className="review-queue">{filtered.map(r=><button key={r.id} className={selected?.id===r.id?"review-queue-item selected":"review-queue-item"} onClick={()=>void open(r)}><b>{r.model_code||"Model code missing"}</b><small>{r.manufacturer_name} · {r.source?.source_sheet??"Source not linked"} · Row {r.source?.source_row_number??"—"}</small><span className={"review-status "+r.candidate_status}>{decisionLabels[r.candidate_status]??r.candidate_status}</span></button>)}</div>
    <div className="review-detail">{!selected?<div className="empty">Select a candidate to inspect its source, compare other extracted rows and review evidence.</div>:<>
      <div className="section-heading"><div><small>{selected.manufacturer_name} · {selected.source_variant}</small><h3>{selected.model_code}</h3></div><span className={"review-status "+selected.candidate_status}>{decisionLabels[selected.candidate_status]??selected.candidate_status}</span></div>
      <div className="review-facts"><div><small>Indoor model</small><b>{selected.indoor_model||"—"}</b></div><div><small>Outdoor model</small><b>{selected.outdoor_model||"—"}</b></div><div><small>Capacity</small><b>{selected.nominal_capacity_kw??"—"} kW</b></div><div><small>System type</small><b>{selected.system_type||"—"}</b></div></div>
      <p className="note">Source: {selected.source?.source_sheet??"Unknown sheet"} · row {selected.source?.source_row_number??"—"} · {selected.source?.source_cell_range??"No cell locator"}</p>
      {selected.conflict_notes&&<p className="warning">{selected.conflict_notes}</p>}
      <details><summary>Original workbook values</summary><pre>{JSON.stringify({raw_cells:selected.source?.raw_cells??{},formula_cells:selected.source?.formula_cells??{},cached_values:selected.source?.cached_values??{},candidate_attributes:selected.candidate_attributes??{}},null,2)}</pre></details>
      <h4>Compare same model code</h4>{siblings.length?siblings.map(s=><div className="comparison-row" key={s.id}><b>{s.model_code}</b><span>{s.indoor_model} / {s.outdoor_model}</span><span>{s.nominal_capacity_kw??"—"} kW</span><span>{s.source_variant} · {s.candidate_status}</span><small>{s.source?.source_sheet} row {s.source?.source_row_number}</small></div>):<p className="note">No other extracted candidate uses this exact model code.</p>}
      <h4>Source evidence</h4>{evidence.map(e=><div className="evidence-row" key={e.id}><b>{e.title}</b><small>{e.evidence_type} · {e.document_reference??"No page/section reference"}</small>{e.source_url&&<a href={e.source_url} target="_blank" rel="noreferrer">Open source ↗</a>}{e.excerpt&&<p>{e.excerpt}</p>}</div>)}
      <div className="evidence-form"><h5>Add evidence</h5><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Evidence title (required)"/><select value={evidenceType} onChange={e=>setEvidenceType(e.target.value)}><option value="manufacturer_document">Manufacturer document</option><option value="manufacturer_webpage">Manufacturer webpage</option><option value="technical_bulletin">Technical bulletin</option><option value="internal_workbook">Internal workbook</option><option value="other">Other</option></select><input value={url} onChange={e=>setUrl(e.target.value)} placeholder="HTTPS source URL (optional)"/><input value={reference} onChange={e=>setReference(e.target.value)} placeholder="Page, table, section or cell reference"/><textarea value={excerpt} onChange={e=>setExcerpt(e.target.value)} placeholder="Relevant excerpt or what this source establishes"/><button disabled={busy||!title.trim()} onClick={async()=>{const ok=await submit("add_evidence",{title,source_url:url,document_reference:reference,excerpt,evidence_type:evidenceType});if(ok){setTitle("");setUrl("");setReference("");setExcerpt("");}}}>Save evidence</button></div>
      <div className="decision-form"><h5>Reviewer decision</h5><select value={decision} onChange={e=>setDecision(e.target.value)}><option value="verified">Verify candidate</option><option value="conflict">Mark conflict</option><option value="needs_mapping">Needs mapping</option><option value="rejected">Reject candidate</option></select><textarea value={notes} onChange={e=>setNotes(e.target.value)} placeholder="Decision rationale and any limitations…"/><select value={evidenceId} onChange={e=>setEvidenceId(e.target.value)}><option value="">Select linked evidence</option>{evidence.map(e=><option key={e.id} value={e.id}>{e.title}</option>)}</select><button disabled={busy||!notes.trim()||(decision==="verified"&&!evidenceId)} onClick={()=>void submit("decide",{decision,notes,evidence_id:evidenceId||null})}>Record decision</button></div>
      <h4>Audit trail</h4>{events.length?events.map(e=><div className="audit-row" key={e.id}><b>{decisionLabels[e.decision]??e.decision}</b><small>{new Date(e.created_at).toLocaleString("en-GB")} · reviewer {e.reviewer_id}</small><p>{e.decision_notes||"No notes recorded"}</p></div>):<p className="note">No reviewer decisions recorded yet.</p>}
    </>}</div></div>{message&&<p className="note">{message}</p>}
  </section>;
}
