import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

// Supabase Storage solo acepta claves ASCII seguras: "Tiramisú" → "Tiramisu".
// Se conservan las "/" porque algunos ids ya traen carpeta (express/{id}).
function safeKey(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9/_.-]+/g, "-");
}

export async function POST(req: NextRequest) {
  const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  const formData = await req.formData();
  const file = formData.get("file") as File;
  const itemId = formData.get("itemId") as string;
  const category = formData.get("category") as string;

  if (!file || !itemId || !category) {
    return NextResponse.json({ error: "Missing file, itemId or category" }, { status: 400 });
  }

  const ext = safeKey(file.name.split(".").pop() ?? "jpg");
  const path = `${safeKey(itemId)}/${safeKey(category)}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await supabaseAdmin.storage
    .from("menu")
    .upload(path, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const { data } = supabaseAdmin.storage.from("menu").getPublicUrl(path);
  // Cache-buster: la ruta en Supabase es la misma entre uploads (upsert),
  // así que sin esto Cloudflare y el navegador siguen sirviendo la imagen vieja.
  return NextResponse.json({ url: `${data.publicUrl}?v=${Date.now()}` });
}
