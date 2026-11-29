import { ApiError } from "../lib/api";

export function errorText(e: unknown): string {
  if (e instanceof ApiError) {
    const d = e.detail as { message?: string } | undefined;
    if (d && typeof d === "object" && "message" in d && d.message) return d.message;
    if (e.status === 503) return "Máy chủ chính đang bảo trì – đăng ký và đặt lại mật khẩu tạm dừng, thử lại sau ít phút.";
    return e.message;
  }
  return "Không kết nối được máy chủ.";
}

/** Where to go after login: only *.ose.vn addresses (never an open redirect). */
export function safeNext(raw: string | null): string | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && (u.hostname === "ose.vn" || u.hostname.endsWith(".ose.vn")) ? u.toString() : null;
  } catch { return null; }
}
