// Supabase Edge Function "sync": recebe as edicoes da planilha e atualiza a ficha do cliente.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.4";

const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json" } });
const igual = (a, b) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
const BLOCOS = ["entradas", "compromissos", "fixas", "variaveis", "sazonais"];

Deno.serve(async (req) => {
  if (req.method !== "POST") return J({ erro: "metodo" }, 405);
  let b;
  try { b = await req.json(); } catch { return J({ erro: "json" }, 400); }
  const { client_id, token, data } = b || {};
  if (typeof client_id !== "string" || typeof token !== "string" || !data || typeof data !== "object") return J({ erro: "dados" }, 400);

  const sb = createClient(Deno.env.get("SUPABASE_URL"), Deno.env.get("SUPABASE_SERVICE_ROLE_KEY"));
  const { data: row } = await sb.from("planilha_sync").select("token").eq("client_id", client_id).maybeSingle();
  if (!row || !igual(row.token, token)) return J({ erro: "negado" }, 403);

  const { data: cur } = await sb.from("snapshots").select("data").eq("client_id", client_id).maybeSingle();
  const antigo = cur?.data || {}, novo = { ...antigo };
  for (const k of BLOCOS) if (Array.isArray(data[k])) novo[k] = data[k].slice(0, 40).map((x) => ({ n: String(x.n ?? "").slice(0, 80), v: Number(x.v) || 0 }));
  if (Array.isArray(data.plano)) {
    const feitos = new Map((antigo.plano || []).map((p) => [p.t, p.done]));
    novo.plano = data.plano.slice(0, 30).map((p) => ({ t: String(p.t ?? "").slice(0, 120), done: !!feitos.get(p.t) }));
  }
  const { error } = await sb.from("snapshots").upsert({ client_id, data: novo, updated_at: new Date().toISOString() });
  return error ? J({ erro: error.message }, 500) : J({ ok: true });
});
