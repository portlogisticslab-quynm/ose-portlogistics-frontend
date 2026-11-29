// Customer accounts (Hub v1.6.0): who registered, verified, last login; deactivate an account.
import { useCallback, useEffect, useState } from "react";
import { ApiError, apiFetch } from "../lib/api";
import type { Session } from "./AdminApp";
import { Notice, Panel, btn } from "./ui";

interface Row { id: number; email: string; full_name: string; active: boolean; verified_at: string | null; created_at: string | null; last_login: string | null }
const d = (s: string | null) => (s ? new Date(s).toLocaleString("vi-VN") : "—");

export default function CustomersPanel({ session, onAuthError }: { session: Session; onAuthError: (e: unknown) => void }) {
  const [data, setData] = useState<{ total: number; verified: number; items: Row[] } | null>(null);
  const [err, setErr] = useState("");
  const call = useCallback(<T,>(p: string, i: RequestInit = {}) => apiFetch<T>(p, { ...i, token: session.token }), [session.token]);
  const load = useCallback(async () => {
    try { setData(await call("/api/v1/admin/customers")); setErr(""); }
    catch (e) { onAuthError(e); setErr(e instanceof ApiError && e.status === 503 ? "Tài khoản khách chưa bật (GATE_SECRET)." : e instanceof Error ? e.message : String(e)); }
  }, [call, onAuthError]);
  useEffect(() => { load(); }, [load]);
  const toggle = async (r: Row) => {
    try { await call(`/api/v1/admin/customers/${r.id}`, { method: "PATCH", body: JSON.stringify({ active: !r.active }) }); await load(); }
    catch (e) { onAuthError(e); setErr(e instanceof Error ? e.message : String(e)); }
  };
  return (
    <Panel title={`Khách hàng${data ? ` · ${data.total} tài khoản, ${data.verified} đã xác nhận` : ""}`} actions={<button className={btn.ghost} onClick={load}>Tải lại</button>}>
      {err && <Notice kind="error">{err}</Notice>}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-mute"><tr><th className="py-2 pr-3">Email</th><th className="pr-3">Họ tên</th><th className="pr-3">Xác nhận</th>
            <th className="pr-3">Tạo lúc</th><th className="pr-3">Đăng nhập gần nhất</th><th /></tr></thead>
          <tbody>{data?.items.map((r) => (
            <tr key={r.id} className={`border-t border-line ${r.active ? "" : "text-mute line-through"}`}>
              <td className="py-2 pr-3">{r.email}</td><td className="pr-3">{r.full_name}</td><td className="pr-3">{r.verified_at ? "✓" : "chưa"}</td>
              <td className="pr-3">{d(r.created_at)}</td><td className="pr-3">{d(r.last_login)}</td>
              <td><button className={r.active ? btn.danger : btn.ghost} onClick={() => toggle(r)}>{r.active ? "Khoá" : "Mở lại"}</button></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </Panel>
  );
}
