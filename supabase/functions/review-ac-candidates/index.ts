import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "POST required" }, 405);
  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Sign-in required" }, 401);
  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const userClient = createClient(url, anon, { global: { headers: { Authorization: authorization } }, auth: { persistSession: false } });
  const { data: auth, error: authError } = await userClient.auth.getUser();
  if (authError || !auth.user) return json({ error: "Invalid session" }, 401);
  const admin = createClient(url, service, { auth: { persistSession: false } });
  const { data: profile } = await admin.from("user_profiles").select("role,active").eq("user_id", auth.user.id).maybeSingle();
  if (!profile?.active || !["product_admin", "system_admin"].includes(profile.role)) return json({ error: "Product administrator access required." }, 403);

  const body = await req.json().catch(() => null);
  const candidateId = String(body?.candidate_id ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(candidateId)) return json({ error: "A valid candidate_id is required." }, 400);
  const { data: candidate, error: candidateError } = await admin.from("product_model_candidates").select("id,candidate_status").eq("id", candidateId).single();
  if (candidateError || !candidate) return json({ error: "Candidate not found." }, 404);

  if (body.action === "add_evidence") {
    const title = String(body.title ?? "").trim();
    const sourceUrl = String(body.source_url ?? "").trim();
    const documentReference = String(body.document_reference ?? "").trim();
    const excerpt = String(body.excerpt ?? "").trim();
    const evidenceType = String(body.evidence_type ?? "manufacturer_document");
    if (!title || title.length > 240) return json({ error: "Evidence title is required (max 240 characters)." }, 400);
    if (sourceUrl && !/^https:\/\//i.test(sourceUrl)) return json({ error: "Evidence URLs must use HTTPS." }, 400);
    if (!["manufacturer_document","manufacturer_webpage","internal_workbook","technical_bulletin","other"].includes(evidenceType)) return json({ error: "Invalid evidence type." }, 400);
    const { data, error } = await admin.from("candidate_review_evidence").insert({
      candidate_id: candidateId, evidence_type: evidenceType, title, source_url: sourceUrl || null,
      document_reference: documentReference || null, excerpt: excerpt || null, created_by: auth.user.id,
    }).select("*").single();
    if (error) return json({ error: error.message }, 500);
    return json({ success: true, evidence: data });
  }

  if (body.action === "decide") {
    const decision = String(body.decision ?? "");
    const notes = String(body.notes ?? "").trim();
    const evidenceId = body.evidence_id ? String(body.evidence_id) : null;
    if (!["verified","rejected","needs_mapping","conflict"].includes(decision)) return json({ error: "Invalid review decision." }, 400);
    if (decision === "verified" && !evidenceId) return json({ error: "A verified decision requires linked source evidence." }, 400);
    if (decision === "verified" && notes.length < 12) return json({ error: "Add reviewer notes explaining what the evidence confirms." }, 400);
    if (evidenceId) {
      const { data: evidence } = await admin.from("candidate_review_evidence").select("id").eq("id", evidenceId).eq("candidate_id", candidateId).maybeSingle();
      if (!evidence) return json({ error: "The selected evidence does not belong to this candidate." }, 400);
    }
    const { error: eventError } = await admin.from("candidate_review_events").insert({
      candidate_id: candidateId, reviewer_id: auth.user.id, decision,
      previous_status: candidate.candidate_status, new_status: decision,
      decision_notes: notes || null, evidence_id: evidenceId,
    });
    if (eventError) return json({ error: eventError.message }, 500);
    const { error: updateError } = await admin.from("product_model_candidates").update({
      candidate_status: decision,
      conflict_notes: decision === "conflict" ? (notes || "Reviewer-confirmed conflict; see audit trail.") : candidate.candidate_status === "conflict" ? null : undefined,
    }).eq("id", candidateId);
    if (updateError) return json({ error: updateError.message }, 500);
    return json({ success: true, candidate_id: candidateId, decision, audit_recorded: true });
  }
  return json({ error: "Unknown action." }, 400);
});
