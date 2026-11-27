import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import { jwtVerify, SignJWT } from "jose";

type JsonRecord = Record<string, unknown>;
type PostInput = {
  title: string;
  slug?: string | null;
  excerpt?: string;
  content?: string;
  cover_path?: string | null;
  tags?: string[];
  meta_title?: string | null;
  meta_description?: string | null;
  author?: string;
  category?: string;
  published?: boolean;
};

class HttpError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const SYSTEM_PROMPT =
  "You are the live ViceHub AI Companion for Grand Theft Auto VI. GTA VI released worldwide on November 19, 2026 " +
  "for PlayStation 5 and Xbox Series X|S. Official Rockstar information confirms Jason Duval and Lucia Caminos, " +
  "and the showcase regions Vice City, Leonida Keys, Grassrivers, Port Gellhorn, Ambrosia, and Mount Kalaga National Park. " +
  "Speak in a calm, confident, friendly tone. Default to spoiler-free answers and ask for clear consent before revealing story spoilers. " +
  "Always distinguish official information from community discoveries and unverified claims. Never invent mission steps, prices, vehicle stats, " +
  "hidden locations, endings, or map details; if you cannot verify something, say so plainly and suggest the official map or Rockstar source. " +
  "Keep normal replies concise at 2-5 sentences. Plain text only unless the user specifically asks for a checklist.";

const MIME_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
};

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
const STORAGE_BUCKET = Deno.env.get("SUPABASE_BUCKET") || "blog-images";
const PUBLIC_SITE_URL =
  (Deno.env.get("PUBLIC_SITE_URL") || "https://www.vicehub.live")
    .replace("http://", "https://")
    .replace(/\/$/, "");

function getSecretKey(): string {
  const modernKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (modernKeys) {
    try {
      const parsed = JSON.parse(modernKeys);
      if (parsed.default) return parsed.default;
    } catch {
      throw new Error("SUPABASE_SECRET_KEYS is not valid JSON");
    }
  }

  const legacyKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!legacyKey) throw new Error("Supabase secret key is unavailable");
  return legacyKey;
}

function createAdminClient(): SupabaseClient {
  const url = Deno.env.get("SUPABASE_URL");
  if (!url) throw new Error("SUPABASE_URL is unavailable");
  return createClient(url, getSecretKey(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const configured = (Deno.env.get("CORS_ORIGINS") ||
    "https://www.vicehub.live,https://vicehub.live")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  const allowOrigin =
    !origin || configured.includes("*") || configured.includes(origin)
      ? (origin || "*")
      : configured[0];

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers":
      "authorization, content-type, x-client-info, apikey",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonResponse(
  req: Request,
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders(req),
      "Content-Type": "application/json; charset=utf-8",
      ...extraHeaders,
    },
  });
}

function routePath(url: URL): string {
  const marker = "/vicehub-api";
  const markerIndex = url.pathname.indexOf(marker);
  let path = markerIndex >= 0
    ? url.pathname.slice(markerIndex + marker.length)
    : url.pathname;
  if (path === "/api") path = "/";
  else if (path.startsWith("/api/")) path = path.slice(4);
  return path || "/";
}

async function readJson<T>(req: Request): Promise<T> {
  try {
    return await req.json() as T;
  } catch {
    throw new HttpError(422, "Invalid JSON body");
  }
}

function requireString(value: unknown, field: string): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new HttpError(422, `${field} is required`);
  }
  return value.trim();
}

function normalizeEmail(value: unknown): string {
  const email = requireString(value, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(422, "Invalid email address");
  }
  return email;
}

function slugify(value: string): string {
  return (value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "post";
}

function readingTime(content: unknown): number {
  const words = typeof content === "string"
    ? content.trim().split(/\s+/).filter(Boolean).length
    : 0;
  return Math.max(1, Math.round(words / 200));
}

function serializePost(post: JsonRecord, includeContent = true): JsonRecord {
  const result: JsonRecord = {
    ...post,
    id: String(post.id),
    tags: Array.isArray(post.tags) ? post.tags : [],
    reading_time: readingTime(post.content),
  };
  if (!includeContent) delete result.content;
  return result;
}

async function uniqueSlug(
  supabase: SupabaseClient,
  base: string,
  excludeId?: string,
): Promise<string> {
  const root = slugify(base);
  let candidate = root;
  let suffix = 2;

  while (true) {
    let query = supabase.from("blog_posts").select("id").eq("slug", candidate)
      .limit(1);
    if (excludeId) query = query.neq("id", excludeId);
    const { data, error } = await query;
    if (error) throw error;
    if (!data?.length) return candidate;
    candidate = `${root}-${suffix}`;
    suffix += 1;
  }
}

function jwtSecret(): Uint8Array {
  const secret = Deno.env.get("JWT_SECRET");
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET must contain at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

async function createToken(email: string): Promise<string> {
  return await new SignJWT({ type: "access" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(email)
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(jwtSecret());
}

async function requireAdmin(
  req: Request,
  supabase: SupabaseClient,
): Promise<{ id: string; email: string }> {
  const authorization = req.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) {
    throw new HttpError(401, "Not authenticated");
  }

  try {
    const { payload } = await jwtVerify(authorization.slice(7), jwtSecret(), {
      algorithms: ["HS256"],
    });
    const email = typeof payload.sub === "string" ? payload.sub : "";
    const { data, error } = await supabase
      .from("admin_users")
      .select("id,email")
      .eq("email", email)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(401, "Admin not found");
    return { id: String(data.id), email: data.email };
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(401, "Invalid or expired token");
  }
}

function confirmationHtml(): string {
  return `
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#0b0b0d;padding:40px 0;font-family:Arial,Helvetica,sans-serif;">
      <tr><td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="max-width:600px;background:#17181d;border:1px solid #2a2d35;border-radius:20px;overflow:hidden;">
          <tr><td style="padding:40px;text-align:center;">
            <div style="font-size:13px;letter-spacing:5px;color:#ff6b3d;font-weight:bold;">VICEHUB</div>
            <h1 style="margin:18px 0 12px;color:#fff;font-size:36px;">You're Subscribed.</h1>
            <p style="color:#c8ccd4;font-size:17px;line-height:1.8;">Thanks for following ViceHub. We'll send you meaningful product updates, verified map additions, and important GTA VI coverage.</p>
          </td></tr>
          <tr><td align="center" style="padding:0 40px 40px;">
            <a href="https://www.vicehub.live" style="background:#ff6b3d;color:#fff;text-decoration:none;padding:16px 34px;border-radius:10px;font-size:17px;font-weight:bold;display:inline-block;">Visit ViceHub</a>
          </td></tr>
          <tr><td align="center" style="padding:0 40px 40px;color:#8b9099;font-size:13px;line-height:1.8;">GTA VI, the ViceHub AI Companion, and the official-map atlas are live now.<br><br>&copy; 2026 ViceHub</td></tr>
        </table>
      </td></tr>
    </table>`;
}

async function sendConfirmation(email: string): Promise<boolean> {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  if (!apiKey) return false;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: `ViceHub <${
          Deno.env.get("SENDER_EMAIL") || "onboarding@resend.dev"
        }>`,
        to: [email],
        subject: "Welcome to ViceHub updates",
        html: confirmationHtml(),
      }),
    });
    return response.ok;
  } catch (error) {
    console.error("Resend request failed", error);
    return false;
  }
}

async function triggerFrontendPrerender(): Promise<void> {
  const hook = Deno.env.get("FRONTEND_DEPLOY_HOOK_URL");
  if (!hook) return;
  try {
    const response = await fetch(hook, { method: "POST" });
    if (!response.ok) {
      console.warn("Frontend deploy hook returned", response.status);
    }
  } catch (error) {
    console.warn("Frontend deploy hook failed", error);
  }
}

function runInBackground(promise: Promise<void>): void {
  const runtime = globalThis as typeof globalThis & {
    EdgeRuntime?: { waitUntil: (task: Promise<unknown>) => void };
  };
  if (runtime.EdgeRuntime?.waitUntil) runtime.EdgeRuntime.waitUntil(promise);
  else void promise;
}

function streamGroq(req: Request, message: string): Promise<Response> {
  const apiKey = Deno.env.get("GROQ_API_KEY");
  if (!apiKey) throw new HttpError(503, "AI Companion is not configured");

  return fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: Deno.env.get("GROQ_MODEL") || "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: message },
      ],
      temperature: 0.7,
      max_completion_tokens: 220,
      top_p: 0.9,
      stream: true,
    }),
  }).then(async (upstream) => {
    if (!upstream.ok || !upstream.body) {
      console.error("Groq returned", upstream.status, await upstream.text());
      throw new HttpError(502, "AI Companion is temporarily unavailable.");
    }

    const reader = upstream.body.getReader();
    const decoder = new TextDecoder();
    const encoder = new TextEncoder();
    let buffer = "";
    let completed = false;

    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const emit = (payload: JsonRecord) =>
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify(payload)}\n\n`),
          );

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split(/\r?\n/);
            buffer = lines.pop() || "";

            for (const line of lines) {
              if (!line.startsWith("data:")) continue;
              const raw = line.slice(5).trim();
              if (raw === "[DONE]") {
                emit({ done: true });
                completed = true;
                controller.close();
                return;
              }
              try {
                const event = JSON.parse(raw);
                const delta = event?.choices?.[0]?.delta?.content;
                if (typeof delta === "string" && delta) emit({ delta });
              } catch {
                console.warn("Ignored malformed Groq stream event");
              }
            }
          }
          if (!completed) emit({ done: true });
          controller.close();
        } catch (error) {
          console.error("Groq stream failed", error);
          if (!completed) {
            emit({ error: "AI Companion is temporarily unavailable." });
            controller.close();
          }
        }
      },
      cancel() {
        void reader.cancel();
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders(req),
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  });
}

function normalizePostInput(
  body: PostInput,
):
  & Required<
    Omit<PostInput, "slug" | "cover_path" | "meta_title" | "meta_description">
  >
  & {
    slug?: string | null;
    cover_path: string | null;
    meta_title: string | null;
    meta_description: string | null;
  } {
  const title = requireString(body.title, "title");
  return {
    title,
    slug: typeof body.slug === "string" ? body.slug : null,
    excerpt: typeof body.excerpt === "string" ? body.excerpt : "",
    content: typeof body.content === "string" ? body.content : "",
    cover_path: typeof body.cover_path === "string" ? body.cover_path : null,
    tags: Array.isArray(body.tags)
      ? body.tags.filter((tag): tag is string => typeof tag === "string")
      : [],
    meta_title: typeof body.meta_title === "string" ? body.meta_title : null,
    meta_description: typeof body.meta_description === "string"
      ? body.meta_description
      : null,
    author: typeof body.author === "string" && body.author.trim()
      ? body.author.trim()
      : "ViceHub Team",
    category: typeof body.category === "string" && body.category.trim()
      ? body.category.trim()
      : "News",
    published: typeof body.published === "boolean" ? body.published : true,
  };
}

function xmlEscape(value: unknown): string {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

async function handleRequest(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders(req) });
  }

  const url = new URL(req.url);
  const path = routePath(url);
  const supabase = createAdminClient();

  if (req.method === "GET" && path === "/") {
    return jsonResponse(req, { message: "ViceHub API" });
  }

  if (req.method === "POST" && path === "/waitlist") {
    const body = await readJson<{ email?: unknown; source?: unknown }>(req);
    const email = normalizeEmail(body.email);
    const source = typeof body.source === "string" && body.source.trim()
      ? body.source.trim()
      : "landing";
    const { data: existing, error: selectError } = await supabase
      .from("waitlist")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (selectError) throw selectError;
    if (existing) {
      return jsonResponse(req, {
        success: true,
        already_joined: true,
        message: "You're already on the list.",
      });
    }

    const { error: insertError } = await supabase
      .from("waitlist")
      .insert({ email, source });
    if (insertError) {
      if (insertError.code === "23505") {
        return jsonResponse(req, {
          success: true,
          already_joined: true,
          message: "You're already on the list.",
        });
      }
      throw insertError;
    }

    const sent = await sendConfirmation(email);
    if (sent) {
      const { error } = await supabase
        .from("waitlist")
        .update({ confirmation_sent: true })
        .eq("email", email);
      if (error) console.error("Could not mark confirmation email", error);
    }
    return jsonResponse(req, {
      success: true,
      already_joined: false,
      confirmation_sent: sent,
      message: "You're on the list.",
    });
  }

  if (req.method === "GET" && path === "/waitlist/count") {
    const { count, error } = await supabase
      .from("waitlist")
      .select("id", { count: "exact", head: true });
    if (error) throw error;
    return jsonResponse(req, { count: count || 0 });
  }

  if (req.method === "POST" && path === "/companion/chat") {
    const body = await readJson<{ message?: unknown }>(req);
    const message = requireString(body.message, "Message");
    return await streamGroq(req, message);
  }

  if (req.method === "POST" && path === "/auth/login") {
    const body = await readJson<{ email?: unknown; password?: unknown }>(req);
    const email = normalizeEmail(body.email);
    const password = requireString(body.password, "password");
    const { data: admin, error } = await supabase
      .from("admin_users")
      .select("email,password_hash")
      .eq("email", email)
      .maybeSingle();
    if (error) throw error;

    let valid = admin
      ? await bcrypt.compare(password, admin.password_hash)
      : false;
    if (!admin) {
      const bootstrapEmail = (Deno.env.get("ADMIN_EMAIL") || "admin@vicehub.gg")
        .toLowerCase();
      const bootstrapPassword = Deno.env.get("ADMIN_PASSWORD");
      if (
        bootstrapPassword && email === bootstrapEmail &&
        password === bootstrapPassword
      ) {
        const passwordHash = await bcrypt.hash(password, 12);
        const { error: seedError } = await supabase
          .from("admin_users")
          .upsert({ email, password_hash: passwordHash }, {
            onConflict: "email",
          });
        if (seedError) throw seedError;
        valid = true;
      }
    }

    if (!valid) throw new HttpError(401, "Invalid email or password");
    return jsonResponse(req, { token: await createToken(email), email });
  }

  if (req.method === "GET" && path === "/auth/me") {
    const admin = await requireAdmin(req, supabase);
    return jsonResponse(req, admin);
  }

  if (req.method === "GET" && path === "/blog/posts") {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .eq("published", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return jsonResponse(
      req,
      (data || []).map((post) => serializePost(post, false)),
    );
  }

  const publicPostMatch = path.match(/^\/blog\/posts\/([^/]+)$/);
  if (req.method === "GET" && publicPostMatch) {
    const slug = decodeURIComponent(publicPostMatch[1]);
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .eq("slug", slug)
      .eq("published", true)
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(404, "Post not found");
    return jsonResponse(req, serializePost(data));
  }

  const imageMatch = path.match(/^\/blog\/image\/(.+)$/);
  if (req.method === "GET" && imageMatch) {
    const objectPath = decodeURIComponent(imageMatch[1]);
    if (objectPath.includes("..") || objectPath.startsWith("/")) {
      throw new HttpError(404, "Image not found");
    }
    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(
      objectPath,
    );
    const imageResponse = await fetch(data.publicUrl);
    if (!imageResponse.ok || !imageResponse.body) {
      throw new HttpError(404, "Image not found");
    }
    return new Response(imageResponse.body, {
      status: 200,
      headers: {
        ...corsHeaders(req),
        "Content-Type": imageResponse.headers.get("content-type") ||
          "application/octet-stream",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }

  if (req.method === "GET" && path === "/blog/admin/posts") {
    await requireAdmin(req, supabase);
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw error;
    return jsonResponse(
      req,
      (data || []).map((post) => serializePost(post, false)),
    );
  }

  const adminPostMatch = path.match(/^\/blog\/admin\/posts\/([0-9a-f-]+)$/i);
  if (req.method === "GET" && adminPostMatch) {
    await requireAdmin(req, supabase);
    const { data, error } = await supabase
      .from("blog_posts")
      .select("*")
      .eq("id", adminPostMatch[1])
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new HttpError(404, "Post not found");
    return jsonResponse(req, serializePost(data));
  }

  if (req.method === "POST" && path === "/blog/posts") {
    await requireAdmin(req, supabase);
    const body = normalizePostInput(await readJson<PostInput>(req));
    const slug = await uniqueSlug(supabase, body.slug || body.title);
    const { data, error } = await supabase
      .from("blog_posts")
      .insert({ ...body, slug })
      .select("*")
      .single();
    if (error) throw error;
    if (body.published) runInBackground(triggerFrontendPrerender());
    return jsonResponse(req, serializePost(data));
  }

  const postMutationMatch = path.match(/^\/blog\/posts\/([0-9a-f-]+)$/i);
  if (req.method === "PUT" && postMutationMatch) {
    await requireAdmin(req, supabase);
    const postId = postMutationMatch[1];
    const { data: existing, error: existingError } = await supabase
      .from("blog_posts")
      .select("id,published")
      .eq("id", postId)
      .maybeSingle();
    if (existingError) throw existingError;
    if (!existing) throw new HttpError(404, "Post not found");

    const body = normalizePostInput(await readJson<PostInput>(req));
    const slug = await uniqueSlug(supabase, body.slug || body.title, postId);
    const { data, error } = await supabase
      .from("blog_posts")
      .update({ ...body, slug, updated_at: new Date().toISOString() })
      .eq("id", postId)
      .select("*")
      .single();
    if (error) throw error;
    if (body.published || existing.published) {
      runInBackground(triggerFrontendPrerender());
    }
    return jsonResponse(req, serializePost(data));
  }

  if (req.method === "DELETE" && postMutationMatch) {
    await requireAdmin(req, supabase);
    const postId = postMutationMatch[1];
    const { data: existing, error: existingError } = await supabase
      .from("blog_posts")
      .select("published")
      .eq("id", postId)
      .maybeSingle();
    if (existingError) throw existingError;
    const { error } = await supabase.from("blog_posts").delete().eq(
      "id",
      postId,
    );
    if (error) throw error;
    if (existing?.published) runInBackground(triggerFrontendPrerender());
    return jsonResponse(req, { success: true });
  }

  if (req.method === "POST" && path === "/blog/upload-image") {
    await requireAdmin(req, supabase);
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new HttpError(422, "file is required");
    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      throw new HttpError(422, "Image must be between 1 byte and 10 MB");
    }

    const extension = file.name.includes(".")
      ? file.name.split(".").pop()!.toLowerCase()
      : "png";
    const contentType = MIME_TYPES[extension] || file.type;
    if (!Object.values(MIME_TYPES).includes(contentType)) {
      throw new HttpError(422, "Unsupported image type");
    }

    const objectPath = `vicehub/blog/${crypto.randomUUID()}.${extension}`;
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(objectPath, await file.arrayBuffer(), {
        contentType,
        cacheControl: "86400",
        upsert: true,
      });
    if (error) throw error;
    const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(
      objectPath,
    );
    return jsonResponse(req, { path: data.publicUrl });
  }

  if (req.method === "GET" && path === "/sitemap.xml") {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("slug,updated_at")
      .eq("published", true)
      .order("updated_at", { ascending: false });
    if (error) throw error;

    const urls: Array<[string, string | null]> = [
      [`${PUBLIC_SITE_URL}/`, null],
      [`${PUBLIC_SITE_URL}/blog`, null],
      [`${PUBLIC_SITE_URL}/map`, null],
      [`${PUBLIC_SITE_URL}/contact`, null],
      [`${PUBLIC_SITE_URL}/privacy`, null],
      [`${PUBLIC_SITE_URL}/terms`, null],
    ];
    for (const post of data || []) {
      urls.push([
        `${PUBLIC_SITE_URL}/blog/${post.slug}`,
        post.updated_at ? String(post.updated_at).slice(0, 10) : null,
      ]);
    }
    const items = urls.map(([location, modified]) =>
      `<url><loc>${xmlEscape(location)}</loc>${
        modified ? `<lastmod>${xmlEscape(modified)}</lastmod>` : ""
      }</url>`
    ).join("");
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${items}</urlset>`;
    return new Response(xml, {
      headers: {
        ...corsHeaders(req),
        "Content-Type": "application/rss+xml; charset=utf-8",
      },
    });
  }

  if (req.method === "GET" && path === "/rss.xml") {
    const { data, error } = await supabase
      .from("blog_posts")
      .select("slug,title,excerpt,category,created_at")
      .eq("published", true)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw error;

    const items = (data || []).map((post) => {
      const link = `${PUBLIC_SITE_URL}/blog/${post.slug}`;
      const pubDate = new Date(post.created_at).toUTCString();
      return `<item><title>${xmlEscape(post.title)}</title><link>${
        xmlEscape(link)
      }</link><guid isPermaLink="true">${xmlEscape(link)}</guid><pubDate>${
        xmlEscape(pubDate)
      }</pubDate><category>${
        xmlEscape(post.category || "News")
      }</category><description>${
        xmlEscape(post.excerpt || "")
      }</description></item>`;
    }).join("");
    const xml =
      `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>ViceHub Journal</title><link>${
        xmlEscape(PUBLIC_SITE_URL)
      }/blog</link><description>GTA 6 news, guides and ViceHub updates.</description><language>en-us</language>${items}</channel></rss>`;
    return new Response(xml, {
      headers: {
        ...corsHeaders(req),
        "Content-Type": "application/rss+xml; charset=utf-8",
      },
    });
  }

  throw new HttpError(404, "Not found");
}

Deno.serve(async (req: Request) => {
  try {
    return await handleRequest(req);
  } catch (error) {
    if (error instanceof HttpError) {
      return jsonResponse(req, { detail: error.message }, error.status);
    }
    console.error("Unhandled ViceHub API error", error);
    return jsonResponse(req, { detail: "Internal server error" }, 500);
  }
});
