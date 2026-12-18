import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

type Section = "Overview" | "Product catalogue" | "Import workbook" | "Compatibility" | "Data review";
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

export default function App() {
  const [section, setSection] = useState<Section>("Overview");
  const [query, setQuery] = useState("");
  const [manufacturer, setManufacturer] = useState("All manufacturers");
  const [products, setProducts] = useState<any[]>([]);
  const [manufacturers, setManufacturers] = useState<string[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(false);


  async function refreshCatalogue() {
    if (!supabase) return;
    setLoadingProducts(true);
    const [{ data: productData, error: productError }, { data: manufacturerData }] = await Promise.all([
      supabase.from("product_models").select("id,model_code,model_name,product_type,source_status,manufacturers(name)").order("model_code").limit(500),
      supabase.from("manufacturers").select("name").order("name"),
    ]);
    if (productError) console.error("Catalogue load failed", productError);
    setProducts(productData ?? []);
    setManufacturers((manufacturerData ?? []).map((m: any) => m.name));
    setLoadingProducts(false);
  }
  useEffect(() => { void refreshCatalogue(); }, []);

  const filteredProducts = useMemo(() => products.filter((p) => {
    const brand = p.manufacturers?.name ?? "";
    return [brand, p.model_code, p.product_type, p.source_status].join(" ").toLowerCase().includes(query.toLowerCase())
      && (manufacturer === "All manufacturers" || brand === manufacturer);
  }), [products, query, manufacturer]);

  const nav: Section[] = ["Overview", "Product catalogue", "Import workbook", "Compatibility", "Data review"];

  return <div className="shell">
    <aside className="side">
      <div className="brand"><b>AC</b> ACtoolkit</div><small>WORKSPACE</small>
      {nav.map((n) => <button className={section === n ? "active" : ""} onClick={() => setSection(n)} key={n}>{n}</button>)}
      <footer>● Public read-only workspace</footer>
    </aside>
    <main>
      <header><div><small>PRODUCT INTELLIGENCE</small><h1>{section}</h1></div><span>Public workspace</span></header>
      {!supabase && <section className="panel warning"><b>Configuration required</b><p>Add the Supabase project URL and publishable key to the deployment environment.</p></section>}
      {section === "Overview" && <>
        <section className="hero"><small>ACR PRODUCT WORKSPACE</small><h2>Product information, in one place.</h2><p>Build a trusted catalogue of products, technical attributes, accessories and evidence.</p></section>
        <div className="stats">
          <article><small>Product records</small><h2>{products.length}</h2><p>Loaded from the catalogue</p></article>
          <article><small>Verified products</small><h2>{products.filter(p => p.source_status === "approved").length}</h2><p>Approved records only</p></article>
          <article><small>Manufacturers</small><h2>{manufacturers.length}</h2><p>Active catalogue manufacturers</p></article>
        </div>
        <section className="panel"><h3>Catalogue access</h3><p>This workspace is currently open without sign-in and is read-only. Administrative changes are handled separately.</p></section>
        <section className="panel"><h3>Current build</h3><div className="steps">
          <p><b>01 · Product catalogue</b><br/>Manufacturer, model, SBS item and technical attribute records.</p>
          <p><b>02 · Evidence and verification</b><br/>Keep workbook imports separate from approved manufacturer evidence.</p>
          <p><b>03 · Compatibility</b><br/>Only reviewed, evidence-backed rules will support recommendations.</p>
        </div></section>
        <p className="note">Imported workbook values are unverified until reviewed. Do not use them as installation instructions.</p>
      </>}
      {section === "Product catalogue" && <section className="panel">
        <h3>Product records</h3><p>Search imported model pairings and check their review status.</p>
        <>
          <div className="filters"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search model or manufacturer…"/>
            <select value={manufacturer} onChange={e=>setManufacturer(e.target.value)}><option>All manufacturers</option>{manufacturers.map(m=><option key={m}>{m}</option>)}</select></div>
          {loadingProducts ? <p>Loading catalogue…</p> : filteredProducts.map(p=><article className="product" key={p.id}>
            <div><b>{p.model_code}</b><p>{p.manufacturers?.name ?? "Manufacturer not set"} · {p.product_type}</p></div>
            <span className="status">{p.source_status}</span>
          </article>)}
          {!loadingProducts && !filteredProducts.length && <p>No matching product records.</p>}
        </>
      </section>}
      {section === "Import workbook" && <section className="panel">
        <h3>Import AC Quick Selector</h3>
        <p>Upload the SBS workbook. The importer reads only the <b>Raw Data</b> sheet, preserves source row numbers and original values, and detects repeat uploads using a SHA-256 fingerprint.</p>
        <section className="note"><b>Administrative import is temporarily disabled in the public interface.</b><br/>The initial workbook load is being handled directly in the database. This avoids exposing an unauthenticated data-write endpoint.</section>
        {/*
          <label className="upload"><span>Choose AC Quick Selector workbook (.xlsx)</span><input type="file" accept=".xlsx" onChange={e=>void chooseFile(e.target.files?.[0] ?? null)}/></label>
          {file && <p className="file-meta">{file.name} · {(file.size / 1024 / 1024).toFixed(1)} MB</p>}
          {rows.length > 0 && <><div className="import-summary">
            <div><small>Source rows</small><b>{rows.length}</b></div><div><small>Unique model pairs</small><b>{rows.length - duplicateCount}</b></div><div><small>Repeated rows</small><b>{duplicateCount}</b></div>
          </div><p className="brand-counts">{Object.entries(brandCounts).map(([k,v])=>`${k}: ${v}`).join(" · ")}</p>
          <p className="note">All imported data will be marked <b>Imported / unverified</b>. Duplicate source rows remain in the import audit and are not silently discarded.</p>
          <button className="primary" disabled={importBusy} onClick={importWorkbook}>{importBusy ? "Importing…" : `Import ${rows.length} source rows`}</button></>}
          {parseError && <p className="error">{parseError}</p>}
          {importResult && <div className="success"><b>Import completed</b><p>{importResult.source_rows} source rows · {importResult.unique_models} unique models · {importResult.repeated_rows} repeated rows</p><p>Status: {importResult.status}</p></div>}
        */}
      </section>}
      {section === "Compatibility" && <Placeholder title="Compatibility workspace" text="Compatibility will use explicit, evidence-backed rules. An accessory link alone will never imply confirmed compatibility."/>}
      {section === "Data review" && <Placeholder title="Data review queue" text="Imported information retains its original value, source and review status. Only approved records support technical recommendations."/>}
    </main>
  </div>;
}

function Placeholder({title,text}:{title:string;text:string}) { return <section className="panel placeholder"><h3>{title}</h3><p>{text}</p><small>Workspace in development</small></section>; }
