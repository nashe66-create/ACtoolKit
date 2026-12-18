import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST required" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) return json({ error: "Sign-in required" }, 401);

  const url = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const userClient = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  if (userError || !userData.user) return json({ error: "Invalid session" }, 401);

  const adminClient = createClient(url, serviceKey, { auth: { persistSession: false } });
  const { data: profile, error: profileError } = await adminClient
    .from("user_profiles")
    .select("role, active")
    .eq("user_id", userData.user.id)
    .maybeSingle();
  if (profileError || !profile?.active || !["product_admin", "system_admin"].includes(profile.role)) {
    return json({ error: "Your account needs product_admin or system_admin access to import catalogue data." }, 403);
  }

  const body = await req.json().catch(() => null);
  const rows = body?.rows;
  const sourceFingerprint = String(body?.source_fingerprint ?? "").trim();
  if (!/^[a-f0-9]{64}$/i.test(sourceFingerprint)) return json({ error: "A valid SHA-256 source fingerprint is required." }, 400);
  const { data: existingBatch } = await adminClient.from("import_batches")
    .select("id,import_status,notes").eq("source_fingerprint", sourceFingerprint).maybeSingle();
  if (existingBatch) return json({ error: "This exact workbook has already been imported.", batch_id: existingBatch.id, status: existingBatch.import_status, notes: existingBatch.notes }, 409);
  if (!Array.isArray(rows) || rows.length === 0 || rows.length > 1000) {
    return json({ error: "Provide between 1 and 1,000 parsed Raw Data rows." }, 400);
  }

  const required = ["Conc", "Indoor", "Outdoor", "Brand"];
  for (const [i, row] of rows.entries()) {
    if (!row || required.some((key) => !String(row[key] ?? "").trim())) {
      return json({ error: `Row ${i + 1} is missing a required model field.` }, 400);
    }
  }

  const sourceName = "AC Quick Selector.xlsx — Raw Data";
  let { data: source } = await adminClient.from("data_sources")
    .select("id").eq("source_name", sourceName).maybeSingle();
  if (!source) {
    const { data, error } = await adminClient.from("data_sources").insert({
      source_name: sourceName,
      source_type: "internal_product_dataset",
      publisher: "Internal product dataset",
      trust_level: "internal_unverified",
      notes: "Imported source worksheet. Values are unverified until reviewed against evidence.",
    }).select("id").single();
    if (error) return json({ error: error.message }, 500);
    source = data;
  }

  const { data: batch, error: batchError } = await adminClient.from("import_batches").insert({
    file_name: "AC Quick Selector.xlsx",
    source_description: "Raw Data worksheet import",
    import_status: "processing",
    row_count: rows.length,
    imported_by: userData.user.id,
    notes: "Source values preserved. All imported catalogue records remain unverified.",
    source_fingerprint: sourceFingerprint,
  }).select("id").single();
  if (batchError) return json({ error: batchError.message }, 500);

  const manufacturers = [...new Set(rows.map((r: any) => String(r.Brand).trim()))];
  const { data: manufacturerRows, error: manufacturerError } = await adminClient
    .from("manufacturers").select("id,name").in("name", manufacturers);
  if (manufacturerError) return json({ error: manufacturerError.message }, 500);
  const manufacturerIds = new Map((manufacturerRows ?? []).map((m: any) => [m.name, m.id]));
  for (const name of manufacturers) {
    if (!manufacturerIds.has(name)) {
      const { data, error } = await adminClient.from("manufacturers").insert({ name }).select("id").single();
      if (error) return json({ error: error.message }, 500);
      manufacturerIds.set(name, data.id);
    }
  }

  const attrDefs = [
    ["indoor_unit_code", "Indoor unit model", "text", null],
    ["outdoor_unit_code", "Outdoor unit model", "text", null],
    ["nominal_capacity_kw", "Nominal capacity", "number", "kW"],
    ["remote_controller", "Remote controller", "text", null],
    ["panel", "Panel", "text", null],
    ["wifi_adapter", "Wi-Fi adapter", "text", null],
    ["alternate_controls", "Alternate controls", "text", null],
    ["liquid_pipe_size", "Liquid pipe size", "number", "in"],
    ["gas_pipe_size", "Gas pipe size", "number", "in"],
    ["max_pipe_run", "Maximum pipe run", "number", "m"],
    ["core_cable_size", "Core / cable size", "text", null],
    ["fuse_size", "Fuse size", "number", "A"],
  ] as const;
  for (const [key, label, dataType, unit] of attrDefs) {
    const { data: existing } = await adminClient.from("attribute_definitions")
      .select("id").eq("attribute_key", key).is("category_id", null).maybeSingle();
    if (!existing) {
      const { error } = await adminClient.from("attribute_definitions").insert({
        attribute_key: key, display_name: label, data_type: dataType, unit,
      });
      if (error) return json({ error: error.message }, 500);
    }
  }
  const { data: definitions, error: defsError } = await adminClient.from("attribute_definitions")
    .select("id,attribute_key").in("attribute_key", attrDefs.map((a) => a[0]));
  if (defsError) return json({ error: defsError.message }, 500);
  const definitionIds = new Map((definitions ?? []).map((d: any) => [d.attribute_key, d.id]));

  const firstRowForPair = new Map<string, number>();
  const rawRows = rows.map((r: any) => {
    const key = [String(r.Brand).trim(), String(r.Indoor).trim(), String(r.Outdoor).trim()].join("|");
    const first = firstRowForPair.get(key);
    if (first === undefined) firstRowForPair.set(key, Number(r._source_row ?? 0));
    return {
      import_batch_id: batch.id,
      source_row_number: Number(r._source_row ?? 0),
      raw_data: r,
      duplicate_of_source_row: first ?? null,
      processing_status: first === undefined ? "pending" : "duplicate",
      processing_notes: first === undefined ? null : "Repeated manufacturer + indoor + outdoor combination in source workbook.",
    };
  });
  const { error: rawError } = await adminClient.from("import_rows").insert(rawRows);
  if (rawError) return json({ error: rawError.message, batch_id: batch.id }, 500);

  const uniqueRows = new Map<string, any>();
  for (const r of rows) {
    const key = [String(r.Brand).trim(), String(r.Indoor).trim(), String(r.Outdoor).trim()].join("|");
    if (!uniqueRows.has(key)) uniqueRows.set(key, r);
  }

  const modelPayload = [...uniqueRows.values()].map((r: any) => ({
    manufacturer_id: manufacturerIds.get(String(r.Brand).trim()),
    model_code: String(r.Conc).trim(),
    model_name: String(r.Conc).trim(),
    product_type: "air_conditioning_pairing",
    lifecycle_status: "unknown",
    source_status: "unverified",
    raw_source_data: r,
  }));
  const { error: modelError } = await adminClient.from("product_models")
    .upsert(modelPayload, { onConflict: "manufacturer_id,model_code", ignoreDuplicates: true });
  if (modelError) return json({ error: modelError.message, batch_id: batch.id }, 500);

  const modelCodes = [...new Set(modelPayload.map((m) => m.model_code))];
  const { data: models, error: modelsError } = await adminClient.from("product_models")
    .select("id,manufacturer_id,model_code").in("model_code", modelCodes);
  if (modelsError) return json({ error: modelsError.message, batch_id: batch.id }, 500);
  const modelMap = new Map((models ?? []).map((m: any) => [m.manufacturer_id + "|" + m.model_code, m.id]));

  const attributeValueMap = new Map<string, any>();
  const evidence: any[] = [];
  for (const r of uniqueRows.values()) {
    const manufacturerId = manufacturerIds.get(String(r.Brand).trim());
    const modelId = modelMap.get(manufacturerId + "|" + String(r.Conc).trim());
    if (!modelId) continue;
    const values = [
      ["indoor_unit_code", r.Indoor, "text"],
      ["outdoor_unit_code", r.Outdoor, "text"],
      ["nominal_capacity_kw", r["kW"], "number"],
      ["remote_controller", r.Remote, "text"],
      ["panel", r.Panel, "text"],
      ["wifi_adapter", r.WiFi, "text"],
      ["alternate_controls", r["Alternate Controls"], "text"],
      ["liquid_pipe_size", r.Liquid, "number"],
      ["gas_pipe_size", r.Gas, "number"],
      ["max_pipe_run", r["Pipe Run"], "number"],
      ["core_cable_size", r["Core/Cable Size"], "text"],
      ["fuse_size", r["Fuse Size"], "number"],
    ] as const;
    for (const [key, value, type] of values) {
      if (value === null || value === undefined || value === "") continue;
      const defId = definitionIds.get(key);
      if (!defId) continue;
      attributeValueMap.set(modelId + "|" + defId, {
        product_model_id: modelId,
        attribute_definition_id: defId,
        value_text: type === "text" ? String(value) : null,
        value_number: type === "number" && Number.isFinite(Number(value)) ? Number(value) : null,
        raw_value: String(value),
        source_status: "unverified",
      });
    }
    evidence.push({
      data_source_id: source.id,
      subject_type: "product_model",
      subject_id: modelId,
      evidence_locator: `Raw Data!A${r._source_row ?? "?"}:P${r._source_row ?? "?"}`,
      excerpt: `Source pairing: ${r.Conc}`,
      verification_status: "unverified",
    });
  }

  const attributeValues = [...attributeValueMap.values()];
  for (let i = 0; i < attributeValues.length; i += 500) {
    const chunk = attributeValues.slice(i, i + 500);
    const { error } = await adminClient.from("product_attribute_values")
      .upsert(chunk, { onConflict: "product_model_id,attribute_definition_id" });
    if (error) return json({ error: error.message, batch_id: batch.id }, 500);
  }
  const uniqueEvidence = [...new Map(evidence.map((e) => [e.subject_id, e])).values()];
  for (let i = 0; i < uniqueEvidence.length; i += 500) {
    const { error } = await adminClient.from("evidence_records").insert(uniqueEvidence.slice(i, i + 500));
    if (error) return json({ error: error.message, batch_id: batch.id }, 500);
  }

  const { error: statusError } = await adminClient.from("import_rows")
    .update({ processing_status: "imported" })
    .eq("import_batch_id", batch.id).eq("processing_status", "pending");
  if (statusError) return json({ error: statusError.message, batch_id: batch.id }, 500);

  const duplicateCount = rows.length - uniqueRows.size;
  const { error: finishError } = await adminClient.from("import_batches")
    .update({
      import_status: "review_required",
      notes: `Imported ${rows.length} source rows into ${uniqueRows.size} unique model pairings. ${duplicateCount} repeated rows retained in import audit. All data remains unverified.`,
    }).eq("id", batch.id);
  if (finishError) return json({ error: finishError.message, batch_id: batch.id }, 500);

  return json({
    success: true,
    batch_id: batch.id,
    source_rows: rows.length,
    unique_models: uniqueRows.size,
    repeated_rows: duplicateCount,
    manufacturer_counts: manufacturers.map((name) => ({
      manufacturer: name,
      rows: rows.filter((r: any) => String(r.Brand).trim() === name).length,
    })),
    status: "review_required",
  });
});