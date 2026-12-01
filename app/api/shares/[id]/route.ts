import { supabaseAdmin, storageBucket } from "@/lib/supabase-admin";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  if (!/^[a-zA-Z0-9]{12,24}$/.test(id)) {
    return NextResponse.json({ error: "잘못된 공유 링크입니다." }, { status: 400 });
  }
  if (!supabaseAdmin) {
    return NextResponse.json({ error: "파일 저장소 설정이 없습니다." }, { status: 503 });
  }

  try {
    const { data, error } = await supabaseAdmin.storage
      .from(storageBucket)
      .download(`shares/${id}.json`);
    if (error || !data) {
      return NextResponse.json({ error: "파일 공유 링크를 찾을 수 없습니다." }, { status: 404 });
    }
    const manifest = JSON.parse(await data.text());
    return NextResponse.json(manifest, {
      headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" }
    });
  } catch (error) {
    console.error("Share lookup error:", error);
    return NextResponse.json({ error: "공유 정보를 불러오지 못했습니다." }, { status: 500 });
  }
}
