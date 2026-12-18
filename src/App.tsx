import { useEffect, useMemo, useState } from "react";
import { createClient } from "@supabase/supabase-js";

type Section = "Overview" | "Product catalogue" | "Import status" | "Compatibility" | "Data review";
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

  const nav: Section[] = ["Overview", "Product catalogue", "Import status", "Compatibility", "Data review"];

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
          <article><small>Approved products</small><h2>{products.filter(p => p.source_status === "approved").length}</h2><p>Approved records only</p></article>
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
      {section === "Import status" && <section className="panel">
        <h3>Import AC Quick Selector</h3>
        <p>The AC Quick Selector workbook has been imported. The source audit and technical review queue are now available in the production database.</p>
        <div className="import-summary"><div><small>Source rows retained</small><b>242</b></div><div><small>Unique model pairings</small><b>233</b></div><div><small>Held for review</small><b>4</b></div></div>
        <p className="note">229 pairings have imported attributes (2,721 attribute values). Eight source rows across four conflicting pairings are held for review; five blank rows remain in the audit. All values are unverified and no compatibility is inferred.</p>
      </section>}
      {section === "Compatibility" && <Placeholder title="Compatibility workspace" text="Compatibility will use explicit, evidence-backed rules. An accessory link alone will never imply confirmed compatibility."/>}
      {section === "Data review" && <section className="panel">
        <h3>Technical review queue</h3>
        <p>These pairings have conflicting source values. Their attributes have not been promoted into the catalogue.</p>
        {products.filter(p => p.source_status === "under_review").map(p => <article className="product" key={p.id}>
          <div><b>{p.model_code}</b><p>{p.manufacturers?.name ?? "Manufacturer not set"} · Conflicting workbook rows</p></div>
          <span className="status">Under review</span>
        </article>)}
        {!products.some(p => p.source_status === "under_review") && <p>No records currently require technical review.</p>}
        <p className="note">Review the original source rows and confirm values against manufacturer documentation before approving any technical attributes.</p>
      </section>}
    </main>
  </div>;
}

function Placeholder({title,text}:{title:string;text:string}) { return <section className="panel placeholder"><h3>{title}</h3><p>{text}</p><small>Workspace in development</small></section>; }
