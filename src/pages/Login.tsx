import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Eye, EyeOff, LogIn, Wrench, Lock, Gauge, ClipboardCheck, Zap, ShieldCheck, Moon, Sun, Fingerprint, ServerCog } from "lucide-react";
import { useStore } from "../state/store";
import { faDigits, faDate, faTime, relTime } from "../lib/util";
import { Modal, Field } from "../components/ui";

function AnimatedPanel({ accent }: { accent: string }) {
  return (
    <div className="relative hidden lg:flex flex-col justify-between h-full p-10 overflow-hidden">
      <div className="blueprint absolute inset-0" />
      <div className="absolute -top-32 -left-32 w-96 h-96 rounded-full opacity-20" style={{ background: `radial-gradient(circle, ${accent} 0%, transparent 65%)` }} />
      <div className="absolute -bottom-40 -right-24 w-[28rem] h-[28rem] rounded-full opacity-[0.12]" style={{ background: "radial-gradient(circle, #33688f 0%, transparent 65%)" }}

      />
      {/* rotating gear */}
      <svg className="absolute -left-20 top-1/3 w-72 h-72 opacity-[0.13] anim-spin-slow" viewBox="0 0 100 100" fill="white">
        <path d="M50 8l5 10a33 33 0 0 1 10 4l11-3 7 7-3 11a33 33 0 0 1 4 10l10 5-10 5a33 33 0 0 1-4 10l3 11-7 7-11-3a33 33 0 0 1-10 4l-5 10-5-10a33 33 0 0 1-10-4l-11 3-7-7 3-11a33 33 0 0 1-4-10l-10-5 10-5a33 33 0 0 1 4-10l-3-11 7-7 11 3a33 33 0 0 1 10-4z" />
        <circle cx="50" cy="50" r="14" fill="#0b2237" />
      </svg>

      <div className="relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center shadow-lg" style={{ background: accent }}>
            <Wrench size={22} className="text-deep" strokeWidth={2.4} />
          </div>
          <div>
            <div className="font-display text-2xl text-white leading-none">NIPCO CMMS/EAM</div>
            <div className="text-[11px] text-[#8fa8bc] mt-1">Enterprise Asset Management · v2.4</div>
          </div>
        </div>
      </div>

      <div className="relative z-10 space-y-5">
        <h2 className="font-display text-[34px] leading-[1.35] text-white">
          هر دارایی، یک شناسنامه.
          <br />
          هر توقف، <span style={{ color: accent }}>یک تحلیل.</span>
        </h2>
        <div className="space-y-3">
          {[
            { icon: <ClipboardCheck size={16} />, t: "کنترل روزانه با چک‌لیست پویا و ثبت آفلاین" },
            { icon: <Zap size={16} />, t: "گردش‌کار پویای PM و EM با SLA و Escalation" },
            { icon: <Gauge size={16} />, t: "KPI زنده: MTTR، MTBF، Availability و OEE" },
            { icon: <ShieldCheck size={16} />, t: "RBAC، محدوده داده و لاگ حسابرسی کامل" },
          ].map((f, i) => (
            <motion.div key={i} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.12 }}
              className="flex items-center gap-3 text-[13px] text-[#c6d6e2]">
              <span className="w-8 h-8 rounded-lg bg-white/8 border border-white/10 flex items-center justify-center shrink-0" style={{ color: accent }}>{f.icon}</span>
              {f.t}
            </motion.div>
          ))}
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-6 text-[#8fa8bc]">
        {[
          { v: "۱۴", t: "تجهیز فعال" },
          { v: "۹", t: "واحد سازمانی" },
          { v: "۹۸.۲٪", t: "دسترس‌پذیری" },
        ].map((s) => (
          <div key={s.t}>
            <div className="font-display text-2xl text-white leading-none">{s.v}</div>
            <div className="text-[10.5px] mt-1">{s.t}</div>
          </div>
        ))}
        <div className="mr-auto flex items-center gap-1.5 text-[10.5px]">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" style={{ animation: "pulseDot 2s infinite" }} /> SignalR متصل
        </div>
      </div>
    </div>
  );
}

export default function Login() {
  const { db, login, dispatch, toast } = useStore();
  const cfg = db.settings.login;
  const [username, setUsername] = useState("");
  const [pass, setPass] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [shake, setShake] = useState(0);
  const [fails, setFails] = useState<number>(() => Number(localStorage.getItem("nipco_fails") ?? 0));
  const [lockedUntil, setLockedUntil] = useState<number>(0);
  const [lockLeft, setLockLeft] = useState(0);
  const [forgot, setForgot] = useState(false);
  const [forgotMail, setForgotMail] = useState("");
  const [dark, setDark] = useState(cfg.dark);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const t = setInterval(() => setLockLeft(Math.max(0, Math.ceil((lockedUntil - Date.now()) / 1000))), 300);
    return () => clearInterval(t);
  }, [lockedUntil]);

  const locked = lockLeft > 0;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (locked) return;
    if (!username.trim() || !pass) { setError("نام کاربری و رمز عبور الزامی است"); setShake((s) => s + 1); return; }
    setLoading(true);
    setError("");
    timer.current = setTimeout(() => {
      const res = login(username.trim(), pass);
      setLoading(false);
      if (res.ok) {
        setFails(0);
        localStorage.setItem("nipco_fails", "0");
        dispatch({ type: "updateSettings", patch: (s) => s, user: username.trim(), log: `ورود موفق کاربر ${username.trim()}` });
        toast("ورود موفق — خوش آمدید", "ok");
      } else {
        const f = fails + 1;
        setFails(f);
        localStorage.setItem("nipco_fails", String(f));
        dispatch({ type: "updateSettings", patch: (s) => s, user: username.trim() || "unknown", log: `ورود ناموفق (${res.error})` });
        if (f >= 5) {
          setLockedUntil(Date.now() + 60000);
          setError("حساب به دلیل ۵ بار ورود ناموفق به مدت ۶۰ ثانیه قفل شد");
          toast("Account Lock — محافظت در برابر Brute Force فعال شد", "danger");
        } else {
          setError(`${res.error} — ${faDigits(5 - f)} تلاش باقی‌مانده`);
          setShake((s) => s + 1);
        }
      }
    }, 750);
  };

  const demos = [
    { u: "admin", p: "admin123", label: "مدیر سیستم" },
    { u: "m.rahimi", p: "manager123", label: "مدیر نت" },
    { u: "s.karimi", p: "planner123", label: "برنامه‌ریز" },
    { u: "h.amini", p: "tech123", label: "تکنسین" },
    { u: "r.user", p: "user123", label: "درخواست‌دهنده" },
  ];

  const formBg = dark ? "bg-abyss" : "bg-mist";
  const panelBg = dark ? "bg-deep" : "bg-navy";

  return (
    <div className={`min-h-screen grid lg:grid-cols-[1fr_1.15fr] ${dark ? "bg-abyss" : "bg-mist"}`}>
      {/* form side */}
      <div className={`${formBg} flex items-center justify-center p-6 transition-colors duration-500`}>
        <motion.div key={shake} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
          className={`w-full max-w-sm ${shake ? "anim-shake" : ""}`}>
          <div className="flex items-center justify-between mb-8">
            <div className="lg:hidden flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: cfg.accent }}>
                <Wrench size={20} className="text-deep" strokeWidth={2.4} />
              </div>
              <span className={`font-display text-xl ${dark ? "text-white" : "text-navy"}`}>{cfg.title}</span>
            </div>
            <button onClick={() => setDark(!dark)} className={`p-2 rounded-lg border transition cursor-pointer ${dark ? "border-white/15 text-[#8fa8bc] hover:bg-white/5" : "border-line text-steel hover:bg-paper"}`} aria-label="تغییر حالت">
              {dark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>

          <h1 className={`font-display text-[28px] leading-tight ${dark ? "text-white" : "text-ink"}`}>{cfg.subtitle}</h1>
          <p className={`text-[13px] mt-1.5 leading-6 ${dark ? "text-[#8fa8bc]" : "text-steel"}`}>{cfg.welcome}</p>

          <form onSubmit={submit} className="mt-8 space-y-4" noValidate>
            <div>
              <label className={`block text-xs font-bold mb-1.5 ${dark ? "text-[#8fa8bc]" : "text-inksoft"}`}>نام کاربری</label>
              <input className={`inp ${dark ? "!bg-white/5 !border-white/12 !text-white placeholder:!text-[#5d7689] focus:!border-[#e8a020]" : ""}`} dir="ltr"
                value={username} onChange={(e) => setUsername(e.target.value)} placeholder="username" autoComplete="username" autoFocus />
            </div>
            <div>
              <label className={`block text-xs font-bold mb-1.5 ${dark ? "text-[#8fa8bc]" : "text-inksoft"}`}>رمز عبور</label>
              <div className="relative">
                <input className={`inp ${dark ? "!bg-white/5 !border-white/12 !text-white placeholder:!text-[#5d7689] focus:!border-[#e8a020]" : ""} !pl-10`} dir="ltr"
                  type={show ? "text" : "password"} value={pass} onChange={(e) => setPass(e.target.value)} placeholder="••••••••" autoComplete="current-password" />
                <button type="button" onClick={() => setShow(!show)} className={`absolute left-2.5 top-1/2 -translate-y-1/2 cursor-pointer transition ${dark ? "text-[#8fa8bc] hover:text-white" : "text-steel hover:text-ink"}`} aria-label="نمایش رمز">
                  {show ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 bg-danger/10 border border-danger/30 text-danger rounded-lg px-3 py-2.5 text-[12px] font-medium anim-fadeUp">
                <Lock size={14} className="mt-0.5 shrink-0" />
                <span>{locked ? `${error} — ${faDigits(lockLeft)} ثانیه تا بازگشایی` : error}</span>
              </div>
            )}

            <button type="submit" disabled={loading || locked}
              className="w-full btn !py-2.5 !text-[14px] shadow-lg transition-all cursor-pointer disabled:cursor-not-allowed"
              style={{ background: cfg.accent, color: "#0b2237" }}
              onMouseEnter={(e) => (e.currentTarget.style.filter = "brightness(1.08)")}
              onMouseLeave={(e) => (e.currentTarget.style.filter = "")}>
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-deep/30 border-t-deep rounded-full animate-spin" /> در حال اعتبارسنجی…
                </span>
              ) : locked ? (
                <>قفل شده — {faDigits(lockLeft)}s</>
              ) : (
                <><LogIn size={17} /> ورود به سامانه</>
              )}
            </button>

            <div className="flex items-center justify-between text-[11.5px]">
              <label className={`flex items-center gap-1.5 cursor-pointer ${dark ? "text-[#8fa8bc]" : "text-steel"}`}>
                <input type="checkbox" defaultChecked className="accent-[#e8a020]" /> مرا به خاطر بسپار
              </label>
              <button type="button" onClick={() => setForgot(true)} className="font-bold hover:underline underline-offset-4 cursor-pointer" style={{ color: cfg.accent }}>
                فراموشی رمز عبور
              </button>
            </div>
          </form>

          <div className={`mt-7 rounded-xl border p-3 ${dark ? "border-white/10 bg-white/[0.03]" : "border-line bg-surface"}`}>
            <div className={`text-[10.5px] font-bold mb-2 flex items-center gap-1.5 ${dark ? "text-[#8fa8bc]" : "text-steel"}`}>
              <Fingerprint size={12} /> حساب‌های دمو — برای پرکردن کلیک کنید
            </div>
            <div className="flex flex-wrap gap-1.5">
              {demos.map((dmo) => (
                <button key={dmo.u} onClick={() => { setUsername(dmo.u); setPass(dmo.p); setError(""); }}
                  className={`chip !py-0.5 !text-[11px] ${dark ? "!bg-white/5 !border-white/12 !text-[#c6d6e2] hover:!border-[#e8a020] hover:!text-[#e8a020]" : ""}`}>
                  {dmo.label}
                </button>
              ))}
            </div>
          </div>

          <div className={`mt-6 space-y-2 ${dark ? "text-[#5d7689]" : "text-steel"}`}>
            {db.loginHistory.slice(0, 3).map((l) => (
              <div key={l.id} className="flex items-center gap-2 text-[10.5px]">
                <span className={`w-1.5 h-1.5 rounded-full ${l.result === "success" ? "bg-ok" : "bg-danger"}`} />
                <span className="font-mono" dir="ltr">{l.username}</span>
                <span>— {l.result === "success" ? "ورود موفق" : "ورود ناموفق"}</span>
                <span className="mr-auto">{faDate(l.date)} {faTime(l.date)}</span>
              </div>
            ))}
          </div>

          <div className={`mt-6 pt-4 border-t text-[10.5px] flex items-center justify-between ${dark ? "border-white/8 text-[#5d7689]" : "border-line text-steel"}`}>
            <span>{cfg.footer}</span>
            <span className="font-mono" dir="ltr">v{cfg.version}</span>
          </div>
        </motion.div>
      </div>

      {/* visual side */}
      <div className={`${panelBg} relative transition-colors duration-500`}>
        <AnimatedPanel accent={cfg.accent} />
      </div>

      <Modal open={forgot} onClose={() => setForgot(false)} title="بازیابی رمز عبور"
        footer={<>
          <button className="btn-ghost" onClick={() => setForgot(false)}>انصراف</button>
          <button className="btn-primary" onClick={() => { if (forgotMail.includes("@")) { setForgot(false); setForgotMail(""); toast("لینک بازیابی رمز عبور ارسال شد — صندوق ایمیل را بررسی کنید", "info"); } else toast("ایمیل سازمانی معتبر وارد کنید", "warn"); }}>
            ارسال لینک بازیابی
          </button>
        </>}>
        <div className="space-y-3">
          <p className="text-[12.5px] text-steel leading-6">ایمیل سازمانی خود را وارد کنید؛ لینک بازنشانی رمز عبور (با انقضای ۳۰ دقیقه) ارسال خواهد شد.</p>
          <Field label="ایمیل سازمانی" required><input dir="ltr" className="inp" placeholder="name@nipco.ir" value={forgotMail} onChange={(e) => setForgotMail(e.target.value)} /></Field>
        </div>
      </Modal>
    </div>
  );
}
