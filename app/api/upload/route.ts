import { supabaseAdmin, storageBucket } from "@/lib/supabase-admin";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_FILE_BYTES = 50 * 1024 * 1024;

export async function POST(request: Request) {
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase Storage 설정이 없습니다. config.json을 확인해주세요." }, { status: 503 });
  }

  try {
    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "업로드할 파일을 찾을 수 없습니다." }, { status: 400 });
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json({ error: "파일당 최대 업로드 크기는 50MB입니다." }, { status: 413 });
    }

    const originalName = file.name.replace(/[\\/]/g, "_").slice(0, 180) || "file";
    const path = `uploads/anonymous/${randomUUID()}-${originalName}`;
    const { error } = await supabaseAdmin.storage
      .from(storageBucket)
      .upload(path, Buffer.from(await file.arrayBuffer()), {
        contentType: file.type || "application/octet-stream",
        upsert: false
      });

    if (error) throw error;
    const { data } = supabaseAdmin.storage.from(storageBucket).getPublicUrl(path);

    return NextResponse.json({
      url: data.publicUrl,
      pathname: path,
      name: file.name,
      size: file.size,
      contentType: file.type || "application/octet-stream"
    });
  } catch (error) {
    console.error("Supabase upload error:", error);
    return NextResponse.json({ error: "파일 업로드에 실패했습니다. Supabase 설정과 저장공간을 확인해주세요." }, { status: 500 });
  }
}
