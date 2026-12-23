import { NextRequest } from "next/server";
import { ImageResponse } from "next/og";
import { getPortfolioData } from "@/lib/data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function optimizeProfileUrlForIcon(url: string, pixelSize: number): string {
  const target = Math.min(512, Math.max(64, pixelSize * 2));
  if (url.includes("res.cloudinary.com") && url.includes("/image/upload/")) {
    return url.replace(
      "/image/upload/",
      `/image/upload/f_png,c_fill,g_face,w_${target},h_${target},q_auto/`
    );
  }
  return url;
}

async function fetchImageAsDataUri(url: string): Promise<string | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(url, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);

    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "image/png";
    // Satori (ImageResponse) supports png, jpeg, gif, svg
    if (!/image\/(png|jpe?g|gif|svg\+xml)/i.test(contentType)) {
      return null;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    return `data:${contentType.split(";")[0]};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawSize = Number(searchParams.get("size") || "48");
  const size = Number.isFinite(rawSize)
    ? Math.min(512, Math.max(32, Math.round(rawSize)))
    : 48;

  const data = await getPortfolioData();
  const name = data.name || "Arnob Dey";
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  let avatarDataUri: string | null = null;
  if (data.profileImageUrl?.trim()) {
    const optimizedUrl = optimizeProfileUrlForIcon(
      data.profileImageUrl.trim(),
      size
    );
    avatarDataUri = await fetchImageAsDataUri(optimizedUrl);
    // Fallback to raw URL if Cloudinary transformation failed
    if (!avatarDataUri && optimizedUrl !== data.profileImageUrl.trim()) {
      avatarDataUri = await fetchImageAsDataUri(data.profileImageUrl.trim());
    }
  }

  const borderWidth = Math.max(2, Math.round(size * 0.04));

  const response = new ImageResponse(
    avatarDataUri ? (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "50%",
          overflow: "hidden",
          background: "#09090b",
          border: `${borderWidth}px solid #e4ff75`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatarDataUri}
          alt={name}
          width={size}
          height={size}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            objectPosition: "center",
          }}
        />
      </div>
    ) : (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: "50%",
          background: "#09090b",
          border: `${borderWidth}px solid #e4ff75`,
          color: "#e4ff75",
          fontSize: Math.round(size * 0.44),
          fontWeight: 800,
          letterSpacing: "-0.04em",
          fontFamily: "sans-serif",
        }}
      >
        {initials || "AD"}
      </div>
    ),
    {
      width: size,
      height: size,
    }
  );

  response.headers.set(
    "Cache-Control",
    "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400"
  );
  return response;
}
