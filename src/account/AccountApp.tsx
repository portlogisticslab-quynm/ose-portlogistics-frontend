// Customer account (Hub v1.6.0): one login for the paid *.ose.vn apps. The API sets the shared HttpOnly cookie
// ose_pass (Domain .ose.vn); this page never sees the token, it only sends the cookie (credentials: "include").
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { ApiError, apiFetch } from "../lib/api";
import { errorText, safeNext } from "./helpers";
import { Logo } from "../components/Icons";

interface Me { id: number; email: string; full_name: string; apps: string[]; expires: number }
type View = "login" | "register" | "forgot" | "reset" | "sent" | "me" | "loading";

const APP_NAMES: Record<string, string> = {
  "scdp.ose.vn": "OSE Smart Container Discharge Planner",
  "ctplanner.ose.vn": "OSE Container Terminal Planner",
};

const call = <T,>(path: string, body?: unknown) =>
  apiFetch<T>(path, { method: body === undefined ? "GET" : "POST", credentials: "include",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }), timeoutMs: 15000 });

const input = "mt-1 w-full rounded-lg border border-line px-3 py-2.5 outline-none focus:border-sonar";

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-7 shadow-2xl">
        <a href="/" className="mb-6 flex items-center gap-3"><Logo size={36} /><div>
          <p className="font-semibold text-ink">{title}</p>
          <p className="font-mono text-xs text-mute">Port &amp; Logistics AI Hub</p></div></a>
        {children}
      </div>
    </div>
  );
}

export default function AccountApp() {
  const q = new URLSearchParams(location.search);
  const next = safeNext(q.get("next"));
  const [view, setView] = useState<View>("loading");
  const [me, setMe] = useState<Me | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [info, setInfo] = useState("");
  const [busy, setBusy] = useState(false);

  const done = (m: Me) => {
    setMe(m); setView("me"); history.replaceState(null, "", location.pathname + (next ? `?next=${encodeURIComponent(next)}` : ""));
  };

  const started = useRef(false);                     // a one-time link must be sent once (React StrictMode runs effects twice)
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    (async () => {
      const verify = q.get("verify"), reset = q.get("reset");
      if (verify) {
        try { done(await call<Me>("/api/v1/account/verify", { token: verify })); setInfo("Email đã được xác nhận."); }
        catch (e) {
          try { done(await call<Me>("/api/v1/account/me")); }       // link already used but the cookie is there
          catch { setErr(errorText(e)); setView("login"); }
        }
        return;
      }
      if (reset) { setView("reset"); return; }
      try { done(await call<Me>("/api/v1/account/me")); } catch { setView("login"); }
    })();
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  const act = (f: () => Promise<void>) => async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setErr(""); setInfo("");
    try { await f(); } catch (x) {
      const d = x instanceof ApiError ? (x.detail as { code?: string } | undefined) : undefined;
      setErr(errorText(x));
      if (d && typeof d === "object" && d.code === "EMAIL_NOT_VERIFIED") setInfo("resend");
    } finally { setBusy(false); }
  };
  const go = (v: View) => () => { setErr(""); setInfo(""); setView(v); };
  const msg = (
    <>
      {err && <p className="mt-4 rounded-md bg-signal-100 px-3 py-2 text-sm text-signal-600" role="alert">{err}</p>}
      {info && info !== "resend" && <p className="mt-4 rounded-md bg-sonar-100 px-3 py-2 text-sm text-ink" role="status">{info}</p>}
      {info === "resend" && (
        <button type="button" className="mt-2 text-sm text-sonar underline" onClick={async () => {
          try { await call("/api/v1/account/resend", { email }); setErr(""); setInfo("Đã gửi lại thư xác nhận – kiểm tra hộp thư (kể cả mục Spam)."); }
          catch (x) { setErr(errorText(x)); }
        }}>Gửi lại thư xác nhận</button>
      )}
    </>
  );
  const pwHint = <span className="mt-1 block text-xs text-mute">Tối thiểu 10 ký tự, có cả chữ và số.</span>;

  if (view === "loading") return <Card title="Tài khoản"><p className="text-sm text-mute">Đang tải…</p></Card>;

  if (view === "me" && me) return (
    <Card title="Tài khoản của bạn">
      <p className="text-sm text-mute">Đã đăng nhập</p>
      <p className="text-lg font-semibold text-ink">{me.full_name || me.email}</p>
      {me.full_name && <p className="text-sm text-mute">{me.email}</p>}
      {info && <p className="mt-4 rounded-md bg-sonar-100 px-3 py-2 text-sm text-ink">{info}</p>}
      <p className="mt-5 text-sm font-medium text-ink">Phần mềm dùng bản đầy đủ</p>
      <ul className="mt-2 space-y-2">
        {me.apps.map((h) => (
          <li key={h}><a href={`https://${h}/`} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-sm hover:border-sonar">
            <span>{APP_NAMES[h] ?? h}</span><span className="font-mono text-xs text-mute">{h} →</span></a></li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-mute">Thời gian thử nghiệm: miễn phí cho mọi tài khoản đã xác nhận email. Phiên đăng nhập có hiệu lực đến
        {" "}{new Date(me.expires * 1000).toLocaleDateString("vi-VN")} và tự gia hạn khi bạn quay lại trang này.</p>
      {next && <a href={next} className="mt-5 block w-full rounded-lg bg-ink py-2.5 text-center font-semibold text-white hover:bg-ink-700">Tiếp tục tới {new URL(next).hostname} →</a>}
      <button onClick={async () => { await call("/api/v1/account/logout", {}).catch(() => undefined); setMe(null); setView("login"); }}
        className="mt-3 w-full rounded-lg border border-line py-2 text-sm text-ink hover:border-ink/40">Đăng xuất</button>
    </Card>
  );

  if (view === "sent") return (
    <Card title="Kiểm tra hộp thư">
      <p className="text-sm text-ink">Nếu địa chỉ <b>{email}</b> hợp lệ, chúng tôi vừa gửi thư kèm liên kết. Mở thư và bấm liên kết để tiếp tục
        (kiểm tra cả mục Spam/Quảng cáo).</p>
      <button onClick={go("login")} className="mt-6 w-full rounded-lg bg-ink py-2.5 font-semibold text-white hover:bg-ink-700">Về đăng nhập</button>
    </Card>
  );

  if (view === "register") return (
    <Card title="Tạo tài khoản">
      <form onSubmit={act(async () => { await call("/api/v1/account/register", { email, password, full_name: name }); setView("sent"); })}>
        <label className="block text-sm font-medium text-ink">Họ tên<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={input} /></label>
        <label className="mt-4 block text-sm font-medium text-ink">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={input} /></label>
        <label className="mt-4 block text-sm font-medium text-ink">Mật khẩu<input type="password" required minLength={10} value={password}
          onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={input} />{pwHint}</label>
        {msg}
        <button disabled={busy} className="mt-6 w-full rounded-lg bg-ink py-2.5 font-semibold text-white hover:bg-ink-700 disabled:opacity-60">{busy ? "Đang gửi…" : "Đăng ký"}</button>
        <p className="mt-3 text-xs text-mute">Chúng tôi chỉ lưu email, họ tên và mật khẩu đã mã hoá; dùng để đăng nhập các phần mềm *.ose.vn.</p>
        <button type="button" onClick={go("login")} className="mt-4 block w-full text-center text-sm text-mute hover:text-ink">Đã có tài khoản? Đăng nhập</button>
      </form>
    </Card>
  );

  if (view === "forgot") return (
    <Card title="Quên mật khẩu">
      <form onSubmit={act(async () => { await call("/api/v1/account/forgot", { email }); setView("sent"); })}>
        <label className="block text-sm font-medium text-ink">Email đã đăng ký<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={input} /></label>
        {msg}
        <button disabled={busy} className="mt-6 w-full rounded-lg bg-ink py-2.5 font-semibold text-white hover:bg-ink-700 disabled:opacity-60">Gửi liên kết đặt lại</button>
        <button type="button" onClick={go("login")} className="mt-4 block w-full text-center text-sm text-mute hover:text-ink">← Đăng nhập</button>
      </form>
    </Card>
  );

  if (view === "reset") return (
    <Card title="Đặt mật khẩu mới">
      <form onSubmit={act(async () => { done(await call<Me>("/api/v1/account/reset", { token: q.get("reset"), password })); setInfo("Đã đổi mật khẩu."); })}>
        <label className="block text-sm font-medium text-ink">Mật khẩu mới<input type="password" required minLength={10} value={password}
          onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" className={input} />{pwHint}</label>
        {msg}
        <button disabled={busy} className="mt-6 w-full rounded-lg bg-ink py-2.5 font-semibold text-white hover:bg-ink-700 disabled:opacity-60">Lưu mật khẩu</button>
      </form>
    </Card>
  );

  return (
    <Card title="Đăng nhập">
      <p className="mb-4 text-sm text-mute">Một tài khoản cho các phần mềm *.ose.vn (SCDP, Container Terminal Planner…).</p>
      <form onSubmit={act(async () => { done(await call<Me>("/api/v1/account/login", { email, password })); })}>
        <label className="block text-sm font-medium text-ink">Email<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={input} /></label>
        <label className="mt-4 block text-sm font-medium text-ink">Mật khẩu<input type="password" required value={password}
          onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" className={input} /></label>
        {msg}
        <button disabled={busy} className="mt-6 w-full rounded-lg bg-ink py-2.5 font-semibold text-white hover:bg-ink-700 disabled:opacity-60">{busy ? "Đang đăng nhập…" : "Đăng nhập"}</button>
        <div className="mt-4 flex justify-between text-sm">
          <button type="button" onClick={go("register")} className="text-sonar hover:underline">Tạo tài khoản</button>
          <button type="button" onClick={go("forgot")} className="text-mute hover:text-ink">Quên mật khẩu?</button>
        </div>
      </form>
    </Card>
  );
}
