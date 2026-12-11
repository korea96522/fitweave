import { NextResponse } from "next/server";
import { ClothsyError, FRIENDLY_ERRORS, hasApiKey, uploadImage } from "@/lib/clothsy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_BYTES = 4 * 1024 * 1024;
const ALLOWED = ["image/jpeg", "image/png"];

/**
 * Upload a shopper photo or a garment shot and get an id that can be reused for
 * 24 hours. Doing this on the server keeps the API key out of the browser and
 * lets us reject oversized or wrong-format files before they cost a round trip.
 */
export async function POST(request: Request) {
  let file: File | null = null;
  try {
    const form = await request.formData();
    const value = form.get("file");
    if (value instanceof File) file = value;
  } catch {
    return NextResponse.json(
      { error: "Send the image as multipart/form-data under the field 'file'.", code: "BAD_REQUEST" },
      { status: 400 },
    );
  }

  if (!file) {
    return NextResponse.json({ error: "No file received.", code: "BAD_REQUEST" }, { status: 400 });
  }
  if (!ALLOWED.includes(file.type)) {
    return NextResponse.json(
      { error: FRIENDLY_ERRORS.UNSUPPORTED_IMAGE, code: "UNSUPPORTED_IMAGE" },
      { status: 415 },
    );
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: FRIENDLY_ERRORS.IMAGE_TOO_LARGE, code: "IMAGE_TOO_LARGE" },
      { status: 413 },
    );
  }

  const bytes = new Uint8Array(await file.arrayBuffer());

  if (!hasApiKey()) {
    return NextResponse.json({
      id: `demo_img_${Buffer.from(bytes.slice(0, 32)).toString("hex").slice(0, 24)}`,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      simulated: true,
    });
  }

  try {
    const uploaded = await uploadImage(bytes, file.type);
    return NextResponse.json({ ...uploaded, simulated: false });
  } catch (error) {
    if (error instanceof ClothsyError) {
      return NextResponse.json(
        { error: FRIENDLY_ERRORS[error.code] ?? error.message, code: error.code },
        { status: error.status || 502 },
      );
    }
    return NextResponse.json(
      { error: "Upload failed.", code: "UNKNOWN" },
      { status: 502 },
    );
  }
}
