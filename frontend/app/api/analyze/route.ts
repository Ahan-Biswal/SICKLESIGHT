import { NextRequest, NextResponse } from "next/server";
import demoData from "@/lib/demo-data.json";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

const BACKEND_URL = (
  process.env.BACKEND_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  (process.env.NODE_ENV === "production"
    ? "https://sicklesight-api.onrender.com"
    : "http://127.0.0.1:8000")
).replace(/\/+$/, "");

function getFallbackData(
  filename: string,
  patientId?: string,
  patientName?: string,
  age?: string,
  sex?: string,
  physician?: string
) {
  try {
    const isSickle =
      filename.toLowerCase().includes("sickle") ||
      filename.toLowerCase().includes("hbss");

    const base = isSickle ? demoData.sickle : demoData.normal;
    if (!base) return null;

    return {
      ...base,
      patient_id: patientId || base.patient_id,
      patient_name: patientName || "",
      age: age || "",
      gender: sex || "",
      referring_physician: physician || "",
    };
  } catch (err) {
    console.error("Fallback generator error:", err);
    return null;
  }
}

export async function POST(req: NextRequest) {
  let filename = "";
  let patientId = "";
  let patientName = "";
  let age = "";
  let sex = "";
  let referringPhysician = "";

  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    filename = file?.name || "";
    patientId = (formData.get("patient_id") as string) || "";
    patientName = (formData.get("patient_name") as string) || "";
    age = (formData.get("age") as string) || "";
    sex = (formData.get("sex") as string) || "";
    referringPhysician = (formData.get("referring_physician") as string) || "";
    const isPresetDemo =
      formData.get("is_preset_demo") === "true" ||
      filename === "normal_erythrocyte_control.jpg" ||
      filename === "sickle_cell_positive.jpg";

    // 1. Try forwarding directly to the FastAPI backend (with 60-second timeout for cloud cold starts)
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);

      const backendRes = await fetch(`${BACKEND_URL}/api/analyze`, {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      if (backendRes.ok) {
        const data = await backendRes.json();
        return NextResponse.json(data);
      }

      // Backend returned an error response (e.g. 502, 503, 500)
      const errorText = await backendRes.text();

      // ONLY if this was an explicit 1-click demo button, use pre-calculated verified clinical samples
      if (isPresetDemo) {
        const fallback = getFallbackData(filename, patientId, patientName, age, sex, referringPhysician);
        if (fallback) {
          return NextResponse.json(fallback);
        }
      }

      // For custom uploads, NEVER substitute a different image: report the actual backend error
      const isHtml = errorText.includes("<!DOCTYPE") || errorText.includes("<html");
      const cleanError = isHtml
        ? `FastAPI backend at ${BACKEND_URL} returned ${backendRes.status} Bad Gateway. If running in production on Vercel, ensure BACKEND_URL points to your deployed backend.`
        : errorText.slice(0, 300);

      return NextResponse.json(
        { success: false, error: cleanError },
        { status: backendRes.status }
      );
    } catch (fetchErr: unknown) {
      // ONLY if this was an explicit 1-click demo button, use pre-calculated verified clinical samples
      if (isPresetDemo) {
        const fallback = getFallbackData(filename, patientId, patientName, age, sex, referringPhysician);
        if (fallback) {
          return NextResponse.json(fallback);
        }
      }

      const msg = fetchErr instanceof Error ? fetchErr.message : "Connection refused";
      return NextResponse.json(
        {
          success: false,
          error: `Could not connect to FastAPI backend at ${BACKEND_URL} (${msg}). If you are running on Vercel, please deploy the backend (e.g. on Render via render.yaml) and set the BACKEND_URL environment variable in your Vercel project settings, or test locally on http://localhost:3000 where your local uvicorn server is active.`,
        },
        { status: 502 }
      );
    }
  } catch (err: unknown) {
    console.error("API proxy error:", err);
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { success: false, error: `Invalid request payload: ${message}` },
      { status: 400 }
    );
  }
}
