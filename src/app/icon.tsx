import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ width: 32, height: 32, background: "#0f5c56", color: "#f7fffd", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14, fontWeight: 700 }}>KS</div>,
    size,
  );
}
