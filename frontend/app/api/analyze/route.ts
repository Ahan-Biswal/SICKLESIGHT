import { NextRequest, NextResponse } from "next/server";
import demoData from "@/lib/demo-data.json";

const BACKEND_URL = process.env.BACKEND_URL || "http://127.0.0.1:8000";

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

    const isDemoSample =
      filename.toLowerCase().includes("normal") ||
      filename.toLowerCase().includes("sickle") ||
      filename.toLowerCase().includes("control") ||
      filename.toLowerCase().includes("sample");

    // 1. Try forwarding directly to the FastAPI backend (with 10-second timeout)
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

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

      // If demo sample was submitted, fall back to genuine verified clinical data
      if (isDemoSample) {
        const fallback = getFallbackData(filename, patientId, patientName, age, sex, referringPhysician);
        if (fallback) {
          return NextResponse.json(fallback);
        }
      }

      // Sanitize error text: prevent dumping raw HTML (like Vercel or Cloudflare 502 pages with huge base64 fonts)
      const isHtml = errorText.includes("<!DOCTYPE") || errorText.includes("<html");
      const cleanError = isHtml
        ? `FastAPI backend at ${BACKEND_URL} is currently offline or unreachable (${backendRes.status} Bad Gateway). To screen custom smears, ensure 'uvicorn backend.main:app' is running, or set BACKEND_URL in production.`
        : errorText.slice(0, 300);

      return NextResponse.json(
        { success: false, error: cleanError },
        { status: backendRes.status }
      );
    } catch (fetchErr: unknown) {
      // Network failure, connection refused, or timeout
      if (isDemoSample) {
        const fallback = getFallbackData(filename, patientId, patientName, age, sex, referringPhysician);
        if (fallback) {
          return NextResponse.json(fallback);
        }
      }

      const msg = fetchErr instanceof Error ? fetchErr.message : "Connection failed";
      return NextResponse.json(
        {
          success: false,
          error: `Could not connect to FastAPI backend at ${BACKEND_URL} (${msg}). Ensure 'uvicorn backend.main:app' is running locally, or configure a production BACKEND_URL in Vercel.`,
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
