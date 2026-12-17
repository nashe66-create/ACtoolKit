import { useEffect, useMemo, useState } from "react";
import { createClient, type User } from "@supabase/supabase-js";
import * as XLSX from "xlsx";

type Section = "Overview" | "Product catalogue" | "Import workbook" | "Compatibility" | "Data review";
type ImportRow = Record<string, unknown> & { _source_row: number };
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

function value(v: unknown) {
  return v === null || v === undefined ? null : typeof v === "string" ? v.trim() || null : v;
}
function textValue(v: unknown) {
  return v === null || v === undefined ? "" : String(v).trim();
}
function parseWorkbook(file: File): Promise<ImportRow[]> {
  return file.arrayBuffer().then((buffer) => {
    const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
    const sheet = workbook.Sheets["Raw Data"];
    if (!sheet) throw new Error('The workbook does not contain a sheet named "Raw Data".');
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: null });
    return matrix.slice(4).flatMap((r, index) => {
      if (!r || !r.some((v) => v !== null && v !== "")) return [];
      const indoor = value(r[1]);
      const outdoor = value(r[2]);
      const brand = value(r[15]);
      if (!indoor || !outdoor || !brand) return [];
      return [{
        Conc: `${indoor}/${outdoor}`,
        Indoor: indoor,
        Outdoor: outdoor,
        kW: value(r[3]),
        Indoor_reference: value(r[4]),
        Outdoor_reference: value(r[5]),
        Remote: value(r[6]),
        Panel: value(r[7]),
        WiFi: value(r[8]),
        "Alternate Controls": value(r[9]),
        Liquid: value(r[10]),
        Gas: value(r[11]),
        "Pipe Run": value(r[12]),
        "Core/Cable Size": value(r[13]),
        "Fuse Size": value(r[14]),
        Brand: brand,
        _source_row: index + 5,
      }];
    });
  });
}

export default function App() {
  const [section, setSection] = useState<Section>("Overview");
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [parseError, setParseError] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const [importResult, setImportResult] = useState<any>(null);
  const [query, setQuery] = useState("");
  const [manufacturer, setManufacturer] = useState("All manufacturers");
  const [products, setProducts] = useState<any[]>([]);
  const [manufacturers, setManufacturers] = useState<string[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => listener.subscription.unsubscribe();
  }, []);

  async function refreshCatalogue() {
    if (!supabase || !user) return;
    setLoadingProducts(true);
    const [{ data: productData, error: productError }, { data: manufacturerData }] = await Promise.all([
      supabase.from("product_models").select("id,model_code,model_name,product_type,source_status,manufacturers(name)").order("model_code").limit(500),
      supabase.from("manufacturers").select("name").order("name"),
    ]);
    if (productError) setAuthMessage(productError.message);
    setProducts(productData ?? []);
    setManufacturers((manufacturerData ?? []).map((m: any) => m.name));
    setLoadingProducts(false);
  }
  useEffect(() => { void refreshCatalogue(); }, [user]);

  const filteredProducts = useMemo(() => products.filter((p) => {
    const brand = p.manufacturers?.name ?? "";
    return [brand, p.model_code, p.product_type, p.source_status].join(" ").toLowerCase().includes(query.toLowerCase())
      && (manufacturer === "All manufacturers" || brand === manufacturer);
  }), [products, query, manufacturer]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setAuthBusy(true); setAuthMessage("");
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) setAuthMessage(error.message);
    else { setUser(data.user); setPassword(""); setAuthMessage("Signed in."); }
    setAuthBusy(false);
  }
  async function signOut() {
    if (!supabase) return;
    await supabase.auth.signOut(); setUser(null); setProducts([]);
  }
  async function chooseFile(next: File | null) {
    setFile(next); setRows([]); setParseError(""); setImportResult(null);
    if (!next) return;
    try {
      const parsed = await parseWorkbook(next);
      if (!parsed.length) throw new Error("No usable product rows were found in Raw Data.");
      setRows(parsed);
    } catch (err) { setParseError(err instanceof Error ? err.message : "Unable to read this workbook."); }
  }
  async function importWorkbook() {
    if (!supabase || !file || !rows.length) return;
    setImportBusy(true); setParseError(""); setImportResult(null);
    const fileBytes = await file.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", fileBytes);
    const sourceFingerprint = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
    const { data, error } = await supabase.functions.invoke("import-ac-quick-selector", { body: { rows, source_fingerprint: sourceFingerprint } });
    if (error) {
      const detail = data?.error || error.message;
      setParseError(detail);
    } else {
      setImportResult(data);
      await refreshCatalogue();
    }
    setImportBusy(false);
  }

  const nav: Section[] = ["Overview", "Product catalogue", "Import workbook", "Compatibility", "Data review"];
  const brandCounts = rows.reduce<Record<string, number>>((acc, row) => {
    const brand = textValue(row.Brand); acc[brand] = (acc[brand] ?? 0) + 1; return acc;
  }, {});
  const duplicateCount = rows.length - new Set(rows.map((r) => [r.Brand, r.Indoor, r.Outdoor].join("|"))).size;

  return <div className="shell">
    <aside className="side">
      <div className="brand"><b>AC</b> ACtoolkit</div><small>WORKSPACE</small>
      {nav.map((n) => <button className={section === n ? "active" : ""} onClick={() => setSection(n)} key={n}>{n}</button>)}
      <footer>{user ? <><span className="signed-in">● Signed in</span><button className="signout" onClick={signOut}>Sign out</button></> : "● Internal workspace"}</footer>
    </aside>
    <main>
      <header><div><small>PRODUCT INTELLIGENCE</small><h1>{section}</h1></div><span>{user ? user.email : "Internal workspace"}</span></header>
      {!supabase && <section className="panel warning"><b>Configuration required</b><p>Add the Supabase project URL and publishable key to the deployment environment.</p></section>}
      {section === "Overview" && <>
        <section className="hero"><small>ACR PRODUCT WORKSPACE</small><h2>Product information, in one place.</h2><p>Build a trusted catalogue of products, technical attributes, accessories and evidence.</p></section>
        <div className="stats">
          <article><small>Product records</small><h2>{user ? products.length : "—"}</h2><p>{user ? "Loaded from the catalogue" : "Sign in to view live data"}</p></article>
          <article><small>Verified products</small><h2>{user ? products.filter(p => p.source_status === "approved").length : "—"}</h2><p>Approved records only</p></article>
          <article><small>Manufacturers</small><h2>{user ? manufacturers.length : "—"}</h2><p>Active catalogue manufacturers</p></article>
        </div>
        {!user ? <AuthPanel email={email} setEmail={setEmail} password={password} setPassword={setPassword} busy={authBusy} message={authMessage} onSubmit={signIn}/> :
          <section className="panel"><h3>Connected to ACtoolkit</h3><p>Your account is signed in. Catalogue records are read from the production database.</p></section>}
        <section className="panel"><h3>Current build</h3><div className="steps">
          <p><b>01 · Product catalogue</b><br/>Manufacturer, model, SBS item and technical attribute records.</p>
          <p><b>02 · Evidence and verification</b><br/>Keep workbook imports separate from approved manufacturer evidence.</p>
          <p><b>03 · Compatibility</b><br/>Only reviewed, evidence-backed rules will support recommendations.</p>
        </div></section>
        <p className="note">Imported workbook values are unverified until reviewed. Do not use them as installation instructions.</p>
      </>}
      {section === "Product catalogue" && <section className="panel">
        <h3>Product records</h3><p>Search imported model pairings and check their review status.</p>
        {!user ? <p>Sign in on the Overview page to view catalogue records.</p> : <>
          <div className="filters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search model or manufacturer…"/>
            <select value={manufacturer} onChange={e=>setManufacturer(e.target.value)}><option>All manufacturers</option>{manufacturers.map(m=><option key={m}>{m}</option>)}</select></div>
          {loadingProducts ? <p>Loading catalogue…</p> : filteredProducts.map(p=><article className="product" key={p.id}>
            <div><b>{p.model_code}</b><p>{p.manufacturers?.name ?? "Manufacturer not set"} · {p.product_type}</p></div>
            <span className="status">{p.source_status}</span>
          </article>)}
          {!loadingProducts && !filteredProducts.length && <p>No matching product records.</p>}
        </>}
      </section>}
      {section === "Import workbook" && <section className="panel">
        <h3>Import AC Quick Selector</h3>
        <p>Upload the SBS workbook. The importer reads only the <b>Raw Data</b> sheet, preserves source row numbers and original values, and detects repeat uploads using a SHA-256 fingerprint.</p>
        {!user ? <AuthPanel email={email} setEmail={setEmail} password={password} setPassword={setPassword} busy={authBusy} message={authMessage} onSubmit={signIn}/> : <>
          <label className="upload"><span>Choose AC Quick Selector workbook (.xlsx)</span><input type="file" accept=".xlsx" onChange={e=>void chooseFile(e.target.files?.[0] ?? null)}/></label>
          {file && <p className="file-meta">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</p>}
          {rows.length > 0 && <><div className="import-summary">
            <div><small>Source rows</small><b>{rows.length}</b></div><div><small>Unique model pairs</small><b>{rows.length - duplicateCount}</b></div><div><small>Repeated rows</small><b>{duplicateCount}</b></div>
          </div><p className="brand-counts">{Object.entries(brandCounts).map(([k,v])=>`${k}: ${v}`).join(" · ")}</p>
          <p className="note">All imported data will be marked <b>Imported / unverified</b>. Duplicate source rows remain in the import audit and are not silently discarded.</p>
          <button className="primary" disabled={importBusy} onClick={importWorkbook}>{importBusy ? "Importing…" : `Import ${rows.length} source rows`}</button></>}
          {parseError && <p className="error">{parseError}</p>}
          {importResult && <div className="success"><b>Import completed</b><p>{importResult.source_rows} source rows · {importResult.unique_models} unique models · {importResult.repeated_rows} repeated rows</p><p>Status: {importResult.status}</p></div>}
        </>}
      </section>}
      {section === "Compatibility" && <Placeholder title="Compatibility workspace" text="Compatibility will use explicit, evidence-backed rules. An accessory link alone will never imply confirmed compatibility."/>}
      {section === "Data review" && <Placeholder title="Data review queue" text="Imported information retains its original value, source and review status. Only approved records support technical recommendations."/>}
    </main>
  </div>;
}

function AuthPanel({email,setEmail,password,setPassword,busy,message,onSubmit}:{email:string;setEmail:(v:string)=>void;password:string;setPassword:(v:string)=>void;busy:boolean;message:string;onSubmit:(e:React.FormEvent)=>void}) {
  return <section className="auth-panel"><h3>Sign in to ACtoolkit</h3><p>Use an invited account to access the internal catalogue. Workbook imports require a product admin or system admin account.</p>
    <form onSubmit={onSubmit}><label>Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@company.com"/></label>
      <label>Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} /></label>
      <button className="primary" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button></form>
    {message && <p className="note">{message}</p>}
  </section>;
}
function Placeholder({title,text}:{title:string;text:string}) { return <section className="panel placeholder"><h3>{title}</h3><p>{text}</p><small>Workspace in development</small></section>; }
