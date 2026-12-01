import { supabaseAdmin, storageBucket } from "@/lib/supabase-admin";
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type UploadedFile = {
  url: string;
  pathname: string;
  name: string;
  size: number;
  contentType?: string;
};

export async function POST(request: Request) {
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "Supabase Storage 설정이 없습니다." }, { status: 503 });
  }

  try {
    const body = await request.json();
    const files = body.files as UploadedFile[];
    if (!Array.isArray(files) || files.length < 1 || files.length > 100) {
      return NextResponse.json({ error: "파일은 1개 이상 100개 이하로 등록할 수 있습니다." }, { status: 400 });
    }

    const cleanFiles: UploadedFile[] = [];
    for (const file of files) {
      if (!file || typeof file.url !== "string" || typeof file.name !== "string" ||
          typeof file.pathname !== "string" || !Number.isFinite(file.size) || file.size < 0) {
        return NextResponse.json({ error: "파일 정보가 올바르지 않습니다." }, { status: 400 });
      }
      if (!file.pathname.startsWith("uploads/anonymous/")) {
        return NextResponse.json({ error: "업로드 파일 경로가 올바르지 않습니다." }, { status: 400 });
      }
      const { data } = supabaseAdmin.storage.from(storageBucket).getPublicUrl(file.pathname);
      if (data.publicUrl !== file.url) {
        return NextResponse.json({ error: "파일 주소가 올바르지 않습니다." }, { status: 400 });
      }
      cleanFiles.push({
        url: data.publicUrl,
        pathname: file.pathname,
        name: file.name.slice(0, 240),
        size: file.size,
        contentType: file.contentType
      });
    }

    const id = randomUUID().replaceAll("-", "").slice(0, 20);
    const manifest = {
      id,
      owner: "CRUX 사용자",
      createdAt: new Date().toISOString(),
      files: cleanFiles
    };
    const { error } = await supabaseAdmin.storage
      .from(storageBucket)
      .upload(`shares/${id}.json`, Buffer.from(JSON.stringify(manifest)), {
        contentType: "application/json",
        upsert: false
      });
    if (error) throw error;

    return NextResponse.json({ id, shareUrl: `${new URL(request.url).origin}/s/${id}` });
  } catch (error) {
    console.error("Share creation error:", error);
    return NextResponse.json({ error: "공유 링크를 생성하지 못했습니다. Supabase Storage 설정을 확인해주세요." }, { status: 500 });
  }
}
