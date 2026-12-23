import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth";

// ~10MB file limit (base64 is ~33% larger than binary)
const MAX_BASE64_LENGTH = 14 * 1024 * 1024;

/**
 * Sanitize a filename: remove special chars, replace spaces with underscores.
 * Keeps only letters, numbers, underscores, and hyphens.
 */
function sanitizeFilename(name: string): string {
  return name
    .trim()
    .replace(/\s+/g, "_")           // spaces → underscores
    .replace(/[^a-zA-Z0-9_-]/g, "") // remove special chars
    .slice(0, 100);                  // limit length
}

export async function POST(request: NextRequest) {
  // ── Auth check ──
  const authError = await requireAdmin(request);
  if (authError) return authError;

  const cloudinaryUrl = process.env.CLOUDINARY_UPLOAD_URL;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;

  if (!cloudinaryUrl || !uploadPreset) {
    return NextResponse.json(
      { success: false, error: "Cloudinary is not configured." },
      { status: 500 }
    );
  }

  try {
    const { file, filename } = await request.json();

    // ── Validate file exists ──
    if (!file || typeof file !== "string") {
      return NextResponse.json(
        { success: false, error: "No file provided." },
        { status: 400 }
      );
    }

    // ── Validate file type (images + PDF) ──
    const isImage = file.startsWith("data:image/");
    const isPdf = file.startsWith("data:application/pdf");

    if (!isImage && !isPdf) {
      return NextResponse.json(
        { success: false, error: "Only image and PDF files are allowed." },
        { status: 400 }
      );
    }

    // ── Validate file size ──
    if (file.length > MAX_BASE64_LENGTH) {
      return NextResponse.json(
        { success: false, error: "File too large (max 10 MB)." },
        { status: 400 }
      );
    }

    // ── Build custom public_id from filename ──
    const baseName = filename
      ? sanitizeFilename(filename)
      : `upload-${Date.now()}`;
    // Keep exact custom name for resume PDFs; add short suffix for images so
    // uploading two images with the same filename never overwrites the first.
    const uniqueSuffix = Math.random().toString(36).slice(2, 7);
    const customName = isPdf
      ? baseName || `resume-${Date.now()}`
      : `${baseName || "image"}-${Date.now().toString(36)}-${uniqueSuffix}`;

    // ── Determine Cloudinary upload endpoint ──
    const uploadUrl = cloudinaryUrl;

    // ── Upload using FormData ──
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", uploadPreset);
    formData.append("public_id", customName);
    formData.append("resource_type", "image"); // Keep as "image" even for PDFs for transformations

    // This is the key: when someone downloads the file,
    // Cloudinary will use this as the download filename
    if (isPdf) {
      formData.append(
        "context",
        `alt=${customName}.pdf|caption=${customName}`
      );
    }

    const cloudinaryResponse = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
    });

    if (!cloudinaryResponse.ok) {
      const errBody = await cloudinaryResponse.json().catch(() => ({}));
      console.error("Cloudinary error:", errBody);
      return NextResponse.json(
        { success: false, error: "Cloudinary upload failed." },
        { status: 502 }
      );
    }

    const result = await cloudinaryResponse.json();

    // For PDFs (or images intended as resumes), append fl_attachment to force download with the custom filename
    let fileUrl = result.secure_url;
    if (isPdf && fileUrl) {
      // Ensure the delivery URL ends with .pdf so browsers/Cloudinary treat it correctly
      if (!fileUrl.toLowerCase().endsWith(".pdf")) {
        fileUrl += ".pdf";
      }

      // For image resource type, we use fl_attachment for download
      fileUrl = fileUrl.replace(
        "/upload/",
        `/upload/fl_attachment:${customName}/`
      );
    }

    return NextResponse.json({
      success: true,
      url: fileUrl,
      originalUrl: result.secure_url, // Direct link (opens in browser)
      downloadUrl: isPdf ? fileUrl : result.secure_url, // Forces download with name
      filename: isPdf ? `${customName}.pdf` : customName,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { success: false, error: "Upload failed." },
      { status: 500 }
    );
  }
}