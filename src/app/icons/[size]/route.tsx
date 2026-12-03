import { ImageResponse } from "next/og";

export const runtime = "nodejs";

export async function GET(_request: Request, context: { params: Promise<{ size: string }> }) {
  const { size } = await context.params;
  const px = size === "512" ? 512 : 192;
  return new ImageResponse(
    (
      <div style={{ width: px, height: px, background: "#0f5c56", color: "#f7fffd", display: "flex", alignItems: "center", justifyContent: "center", fontSize: Math.round(px * 0.28), fontWeight: 700 }}>
        KS
      </div>
    ),
    { width: px, height: px },
  );
}
