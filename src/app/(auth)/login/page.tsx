"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

/* ──────────────────────────────────────────────────────────────
   ثابت‌ها
   ────────────────────────────────────────────────────────────── */

const DASHBOARD = {
  admin: "/admin/dashboard",
  company: "/company/dashboard",
  exhibitor: "/exhibitor/dashboard",
} as const;

type Role = keyof typeof DASHBOARD;

// hasOwnProperty: جلوگیری از مقدارهای ارثی مثل "constructor" یا "__proto__"
const isKnownRole = (role: unknown): role is Role =>
  typeof role === "string" && Object.prototype.hasOwnProperty.call(DASHBOARD, role);

function authErrorMessage(message: string, status?: number) {
  if (status === 429) return "تعداد تلاش‌ها زیاد است. چند دقیقه بعد دوباره امتحان کنید";
  if (message.includes("Invalid login credentials")) return "ایمیل یا رمز عبور نادرست است";
  if (message.includes("Email not confirmed")) return "لطفاً ابتدا ایمیل خود را تأیید کنید";
  return "خطایی رخ داد. لطفاً دوباره تلاش کنید";
}

const ENTER_MS = 800;
// اگر هر اتفاقی ناوبری را متوقف کرد، فرم برای همیشه قفل نمی‌ماند
const NAVIGATION_FALLBACK_MS = 10_000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PERSIAN_RE = /[\u0600-\u06FF]/;
const EMAIL_MAX = 254;
const PASSWORD_MAX = 128;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const GRID_BG = {
  backgroundImage:
    "linear-gradient(rgba(255,255,255,.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.04) 1px, transparent 1px)",
  backgroundSize: "32px 32px",
};

/* ──────────────────────────────────────────────────────────────
   صحنهٔ ایزومتریک: «پروژهٔ شما» ← «پیشنهاد غرفه‌سازها» ← «پذیرفته شد»

   یک زمین خالی (پروژهٔ غرفه‌دار) در مرکز است. سه غرفه‌ساز سه طرح مختلف پیشنهاد
   می‌دهند و بعد یکی پذیرفته می‌شود (زرد) و بقیه کمرنگ می‌شوند. این چرخه تکرار می‌شود.
   همهٔ مختصات روی صفحهٔ شبکه‌ای (x, y, z) تعریف شده و با iso() به صفحه نگاشت می‌شود.
   اگر چیدمان را خواستی عوض کنی، فقط ثابت‌های PLOT / A / B / C و VIEW را تغییر بده.
   ────────────────────────────────────────────────────────────── */

type P = [number, number, number?];
type Tone = { top: string; left: string; right: string; line: string };

const C = 0.866;
const S = 0.5;
const OX = 540;
const OY = 70;
const iso = (x: number, y: number, z = 0): [number, number] => [
  (x - y) * C + OX,
  (x + y) * S + OY - z,
];
const fmt = (p: [number, number]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;
const poly = (pts: P[]) => pts.map(([x, y, z = 0]) => fmt(iso(x, y, z))).join(" ");
const line = (pts: P[]) =>
  pts.map(([x, y, z = 0], i) => `${i ? "L" : "M"}${fmt(iso(x, y, z))}`).join(" ");

const FLOOR_W = 480;
const FLOOR_H = 420;

const GHOST: Tone = {
  top: "rgba(255,255,255,.1)",
  left: "rgba(255,255,255,.06)",
  right: "rgba(255,255,255,.035)",
  line: "rgba(255,255,255,.28)",
};
const BLUE: Tone = {
  top: "rgba(96,132,255,.5)",
  left: "rgba(70,104,235,.38)",
  right: "rgba(40,70,200,.32)",
  line: "rgba(160,185,255,.7)",
};
const BLUE_LIGHT: Tone = {
  top: "rgba(150,185,255,.34)",
  left: "rgba(120,160,250,.24)",
  right: "rgba(90,130,230,.18)",
  line: "rgba(190,210,255,.6)",
};
const GOLD: Tone = { top: "#f2c230", left: "#d6a61a", right: "#b38710", line: "#f2c230" };

// زمین پروژه‌ای که غرفه‌دار ثبت کرده
const PLOT = { x: 170, y: 150, w: 140, h: 120 };
const PLOT_CENTER: [number, number] = [PLOT.x + PLOT.w / 2, PLOT.y + PLOT.h / 2];

// مرکز پایهٔ هر پیشنهاد و ارتفاع بالاترین نقطه‌اش (برای جای برچسب)
const PITCH_A = { base: [70, 380] as [number, number], top: 64 };
const PITCH_B = { base: [410, 40] as [number, number], top: 44 }; // پیشنهاد پذیرفته‌شده
const PITCH_C = { base: [190, 90] as [number, number], top: 40, label: [165, 90] as [number, number] };

const VIEW = {
  wide: { base: [120, 10, 900, 540], zoom: [470, 150, 480, 288] },
  crop: { base: [360, 130, 560, 336], zoom: [560, 190, 380, 228] },
};

function Box({
  x,
  y,
  w,
  h,
  z0 = 0,
  z1,
  t,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  z0?: number;
  z1: number;
  t: Tone;
}) {
  return (
    <>
      <polygon
        points={poly([[x + w, y, z1], [x + w, y + h, z1], [x + w, y + h, z0], [x + w, y, z0]])}
        fill={t.right}
        stroke={t.line}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <polygon
        points={poly([[x, y + h, z1], [x + w, y + h, z1], [x + w, y + h, z0], [x, y + h, z0]])}
        fill={t.left}
        stroke={t.line}
        strokeWidth="1"
        strokeLinejoin="round"
      />
      <polygon
        points={poly([[x, y, z1], [x + w, y, z1], [x + w, y + h, z1], [x, y + h, z1]])}
        fill={t.top}
        stroke={t.line}
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </>
  );
}

// سه طرح پیشنهادی؛ هر کدام در دو رنگ (آبی و زرد) رسم می‌شود تا بشود بین‌شان محو کرد
function DesignA({ t }: { t: Tone }) {
  return (
    <>
      <Box x={40} y={350} w={60} h={60} z1={50} t={t} />
      <Box x={55} y={365} w={30} h={30} z0={50} z1={64} t={t} />
    </>
  );
}
function DesignB({ t }: { t: Tone }) {
  return (
    <>
      <Box x={370} y={10} w={80} h={60} z1={24} t={t} />
      <Box x={385} y={25} w={50} h={30} z0={24} z1={44} t={t} />
    </>
  );
}
function DesignC({ t }: { t: Tone }) {
  return (
    <>
      <Box x={150} y={50} w={80} h={80} z1={18} t={t} />
      <Box x={150} y={50} w={30} h={80} z0={18} z1={40} t={t} />
    </>
  );
}

function Pill({
  cx,
  cy,
  text,
  gold = false,
}: {
  cx: number;
  cy: number;
  text: string;
  gold?: boolean;
}) {
  const w = 108;
  return (
    <g>
      <line
        x1={cx}
        y1={cy + 14}
        x2={cx}
        y2={cy + 34}
        stroke={gold ? "#f2c230" : "rgba(255,255,255,.6)"}
        strokeWidth="1.5"
      />
      <rect x={cx - w / 2} y={cy - 14} width={w} height="28" rx="14" fill={gold ? "#f2c230" : "#ffffff"} />
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize="14"
        fontWeight="700"
        fill="#0e1a33"
        style={{ fontFamily: "inherit" }}
      >
        {text}
      </text>
    </g>
  );
}

const pillPos = (base: [number, number], top: number): [number, number] => {
  const [px, py] = iso(base[0], base[1], top);
  return [px, py - 34];
};

function ProjectScene({
  busy,
  entering,
  ready,
  variant,
}: {
  busy: boolean;
  entering: boolean;
  ready: boolean;
  variant: "wide" | "crop";
}) {
  const crop = variant === "crop";
  const { base, zoom } = VIEW[variant];
  const svgRef = useRef<SVGSVGElement>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  // بعد از ورود موفق دوربین روی پیشنهاد پذیرفته‌شده زوم می‌کند.
  // وقتی entering خاموش شد (مثلاً بعد از خروج از حساب) نما حتماً به حالت اول برمی‌گردد؛
  // چون viewBox مستقیم روی DOM تغییر می‌کند و React خودش آن را برنمی‌گرداند.
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return undefined;

    if (!entering) {
      el.setAttribute("viewBox", base.join(" "));
      return undefined;
    }
    if (reduced) return undefined;

    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / ENTER_MS);
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      el.setAttribute("viewBox", base.map((v, i) => v + (zoom[i] - v) * e).join(" "));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [entering, reduced, base, zoom]);

  const pa = pillPos(PITCH_A.base, PITCH_A.top);
  const pb = pillPos(PITCH_B.base, PITCH_B.top);
  const pc = pillPos(PITCH_C.label, PITCH_C.top);
  const [plotPx, plotPy] = iso(PLOT.x + PLOT.w, PLOT.y + PLOT.h, 0);

  const plotOutline: P[] = [
    [PLOT.x, PLOT.y],
    [PLOT.x + PLOT.w, PLOT.y],
    [PLOT.x + PLOT.w, PLOT.y + PLOT.h],
    [PLOT.x, PLOT.y + PLOT.h],
  ];
  const grow = (n: number): P[] => [
    [PLOT.x - n, PLOT.y - n],
    [PLOT.x + PLOT.w + n, PLOT.y - n],
    [PLOT.x + PLOT.w + n, PLOT.y + PLOT.h + n],
    [PLOT.x - n, PLOT.y + PLOT.h + n],
  ];

  const gridPath = (() => {
    const parts: string[] = [];
    for (let x = 0; x <= FLOOR_W; x += 60) parts.push(line([[x, 0], [x, FLOOR_H]]));
    for (let y = 0; y <= FLOOR_H; y += 60) parts.push(line([[0, y], [FLOOR_W, y]]));
    return parts.join(" ");
  })();

  return (
    <svg
      ref={svgRef}
      viewBox={base.join(" ")}
      preserveAspectRatio={crop ? "xMidYMid slice" : "xMidYMid meet"}
      className={`h-full w-full${entering ? " lp-lock" : ""}`}
      aria-hidden="true"
      focusable="false"
    >
      {/* کف سالن به‌همراه ضخامت */}
      <polygon
        points={poly([[0, 0], [FLOOR_W, 0], [FLOOR_W, FLOOR_H], [0, FLOOR_H]])}
        fill="rgba(255,255,255,.04)"
      />
      <polygon
        points={poly([[FLOOR_W, 0, 0], [FLOOR_W, FLOOR_H, 0], [FLOOR_W, FLOOR_H, -10], [FLOOR_W, 0, -10]])}
        fill="rgba(255,255,255,.08)"
      />
      <polygon
        points={poly([[0, FLOOR_H, 0], [FLOOR_W, FLOOR_H, 0], [FLOOR_W, FLOOR_H, -10], [0, FLOOR_H, -10]])}
        fill="rgba(255,255,255,.1)"
      />
      <path d={gridPath} fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="1" />
      <path
        d={line([[0, 0], [FLOOR_W, 0], [FLOOR_W, FLOOR_H], [0, FLOOR_H], [0, 0]])}
        fill="none"
        stroke="rgba(255,255,255,.4)"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />

      {/* غرفه‌های پس‌زمینه برای حس یک سالن نمایشگاه (تزئینی) */}
      <Box x={30} y={40} w={70} h={60} z1={10} t={GHOST} />

      {/* خطوط ارتباط هر پیشنهاد با پروژه */}
      <path
        d={[PITCH_A.base, PITCH_B.base, PITCH_C.base]
          .map((b) => line([[b[0], b[1]], PLOT_CENTER]))
          .join(" ")}
        fill="none"
        stroke="rgba(255,255,255,.18)"
        strokeWidth="1"
        strokeDasharray="3 7"
      />
      <path
        d={line([[PITCH_B.base[0], PITCH_B.base[1]], PLOT_CENTER])}
        pathLength={1}
        className={`lp-route${ready || entering ? " on" : ""}`}
        fill="none"
        stroke="#f2c230"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* پیشنهاد ج (پشت) */}
      <g className="lp-drop" style={{ animationDelay: "0.9s" }}>
        <g className="lp-dim">
          <DesignC t={BLUE_LIGHT} />
          <Pill cx={pc[0]} cy={pc[1]} text="پیشنهاد ۳" />
        </g>
      </g>

      {/* زمین پروژه: خالی و خط‌چین؛ بعد از پذیرش پیشنهاد زرد می‌شود */}
      <polygon
        className="lp-halo"
        points={poly(grow(16))}
        fill="#f2c230"
        fillOpacity=".1"
      />
      <polygon points={poly(plotOutline)} fill="rgba(255,255,255,.03)" />
      <polygon className="lp-acc" points={poly(plotOutline)} fill="rgba(242,194,48,.2)" />
      <polygon
        points={poly(plotOutline)}
        fill="none"
        stroke="rgba(255,255,255,.6)"
        strokeWidth="1.5"
        strokeDasharray="6 6"
      />
      {busy && !entering && (
        <polygon
          className="lp-ring"
          points={poly(grow(10))}
          fill="none"
          stroke="#f2c230"
          strokeWidth="1.5"
        />
      )}
      <g>
        <rect x={plotPx - 54} y={plotPy + 18} width="108" height="28" rx="14" fill="#ffffff" />
        <text
          x={plotPx}
          y={plotPy + 32}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize="14"
          fontWeight="700"
          fill="#0e1a33"
          style={{ fontFamily: "inherit" }}
        >
          پروژهٔ شما
        </text>
      </g>

      {/* پیشنهاد الف (چپ) */}
      <g className="lp-drop" style={{ animationDelay: "0s" }}>
        <g className="lp-dim">
          <DesignA t={BLUE} />
          <Pill cx={pa[0]} cy={pa[1]} text="پیشنهاد ۱" />
        </g>
      </g>

      {/* پیشنهاد ب (راست) که پذیرفته می‌شود */}
      <g className="lp-drop" style={{ animationDelay: "0.45s" }}>
        <DesignB t={BLUE} />
        <g className="lp-acc">
          <DesignB t={GOLD} />
        </g>
        <g className="lp-pre">
          <Pill cx={pb[0]} cy={pb[1]} text="پیشنهاد ۲" />
        </g>
        <g className="lp-acc">
          <Pill cx={pb[0]} cy={pb[1]} text={entering ? "خوش آمدید" : "پذیرفته شد"} gold />
        </g>
      </g>

      {/* غرفه‌های پیش‌زمینه (تزئینی) */}
      <Box x={200} y={330} w={80} h={60} z1={8} t={GHOST} />
      <Box x={410} y={320} w={60} h={70} z1={10} t={GHOST} />
    </svg>
  );
}

/* ──────────────────────────────────────────────────────────────
   آیکن‌ها
   ────────────────────────────────────────────────────────────── */

const iconProps = {
  width: 18,
  height: 18,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
};

function MailIcon() {
  return (
    <svg {...iconProps}>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7.5 8 6 8-6" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg {...iconProps}>
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg {...iconProps} strokeWidth={2.4}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className="mt-[3px] shrink-0"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M12 7.5v5.5M12 16.5v.01" />
    </svg>
  );
}

function Mark() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <polygon points="14,2 25,8 14,14 3,8" fill="#f2c230" />
      <polygon points="3,8 14,14 14,26 3,20" fill="#2342d6" />
      <polygon points="25,8 14,14 14,26 25,20" fill="#0e1a33" />
    </svg>
  );
}

/* ──────────────────────────────────────────────────────────────
   صفحهٔ ورود
   ────────────────────────────────────────────────────────────── */

export default function LoginPage() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());
  const mapRef = useRef<HTMLDivElement>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [entering, setEntering] = useState(false);
  const [error, setError] = useState("");

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const [blurred, setBlurred] = useState({ email: false, password: false });
  const [attempted, setAttempted] = useState(false);
  const [capsLock, setCapsLock] = useState(false);

  // قفل همزمانی با ref (state در closure ممکن است قدیمی باشد و دو بار ارسال شود)
  const submitLock = useRef(false);
  const alive = useRef(true);
  const fallbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /**
   * بازگرداندن صفحه به حالت اولیه.
   *
   * علت باگ «خوش آمدید» بعد از خروج: بعد از ورود موفق، loading و entering عمداً true می‌مانند
   * تا صفحه عوض شود. اما اگر با دکمهٔ برگشت یا بعد از خروج دوباره به /login برگردی،
   * ممکن است همان نمونهٔ قبلی صفحه بازیابی شود (bfcache مرورگر، یا نگه‌داشتن state توسط
   * Next/React در ناوبری برگشت) و state قدیمی دست‌نخورده بماند.
   */
  const resetForm = useCallback(() => {
    clearTimeout(fallbackTimer.current);
    submitLock.current = false;
    setLoading(false);
    setEntering(false);
    setError("");
    setPassword("");
    setShowPassword(false);
    setAttempted(false);
    setBlurred({ email: false, password: false });
    setCapsLock(false);
  }, []);

  useEffect(() => {
    alive.current = true;
    // روی mount و هر بار که صفحه دوباره فعال می‌شود اجرا می‌شود
    resetForm();

    // بازیابی از bfcache: کامپوننت دوباره mount نمی‌شود، فقط pageshow می‌آید
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) resetForm();
    };
    window.addEventListener("pageshow", onPageShow);

    return () => {
      alive.current = false;
      clearTimeout(fallbackTimer.current);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [resetForm]);

  // اعتبارسنجی با پیام فارسی (به‌جای پیام‌های پیش‌فرض مرورگر)
  const emailValue = email.trim();
  const persianInEmail = PERSIAN_RE.test(emailValue);
  const emailProblem = !emailValue
    ? "ایمیل را وارد کنید"
    : persianInEmail
    ? "ایمیل را با حروف انگلیسی بنویسید؛ احتمالاً کیبورد روی فارسی است"
    : !EMAIL_RE.test(emailValue)
    ? "ایمیل معتبر نیست"
    : "";
  const passwordProblem = password ? "" : "رمز عبور را وارد کنید";
  const showEmailError = !!emailProblem && (attempted || blurred.email || persianInEmail);
  const showPasswordError = !!passwordProblem && (attempted || blurred.password);
  const emailInvalid = showEmailError || !!error;
  const passwordInvalid = showPasswordError || !!error;
  const ready = !emailProblem && !passwordProblem;

  const handleLogin = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitLock.current) return;

    setAttempted(true);
    if (emailProblem || passwordProblem) {
      (emailProblem ? emailRef : passwordRef).current?.focus();
      return;
    }

    submitLock.current = true;
    setLoading(true);
    setError("");
    let navigating = false;

    try {
      const { data: auth, error: authError } = await supabase.auth.signInWithPassword({
        email: emailValue.toLowerCase(),
        password,
      });

      if (authError) {
        setError(authErrorMessage(authError.message, authError.status));
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("users")
        .select("role, is_blocked")
        .eq("id", auth.user.id)
        .single();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        setError("اطلاعات حساب در دسترس نیست");
        return;
      }

      if (profile.is_blocked) {
        await supabase.auth.signOut();
        setError("این حساب مسدود شده است");
        return;
      }

      // نقش ناشناخته = خطا (به‌جای افتادن بی‌صدا روی یک داشبورد پیش‌فرض)
      if (!isKnownRole(profile.role)) {
        await supabase.auth.signOut();
        setError("نقش حساب شما معتبر نیست. با پشتیبانی تماس بگیرید");
        return;
      }

      const destination = DASHBOARD[profile.role];
      navigating = true;
      router.prefetch(destination);
      setEntering(true);

      // شبکهٔ اطمینان: اگر ناوبری انجام نشد (مثلاً middleware برگرداند) فرم قفل نماند
      fallbackTimer.current = setTimeout(() => {
        if (alive.current) resetForm();
      }, NAVIGATION_FALLBACK_MS);

      // دوربین روی پیشنهاد پذیرفته‌شده زوم می‌کند و بعد وارد داشبورد می‌شویم
      await sleep(prefersReducedMotion() ? 0 : ENTER_MS + 100);
      if (!alive.current) return; // کاربر در این فاصله صفحه را ترک کرده

      router.replace(destination);
      router.refresh();
    } catch {
      setError("ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید");
    } finally {
      // در حالت موفق، دکمه تا تغییر صفحه غیرفعال می‌ماند
      if (!navigating) {
        submitLock.current = false;
        if (alive.current) setLoading(false);
      }
    }
  };

  const inputBase =
    "h-12 w-full rounded-lg border bg-white px-4 text-[15px] text-slate-900 placeholder:text-slate-400 transition focus:outline-none focus:ring-4 disabled:bg-slate-50 disabled:text-slate-500";
  const inputOk = "border-slate-300 focus:border-[#2342d6] focus:ring-[#2342d6]/15";
  const inputBad = "border-red-500 focus:border-red-600 focus:ring-red-600/15";

  return (
    <div className="flex min-h-screen flex-col bg-white lg:grid lg:grid-cols-[minmax(440px,5fr)_7fr]">
      <style>{`
        /* چرخهٔ ۱۲ ثانیه‌ای: پیشنهادها می‌رسند ← یکی پذیرفته می‌شود ← بقیه کمرنگ می‌شوند.
           مقدار پایه‌ی هر کلاس همان حالت «پذیرفته‌شده» است؛ پس در reduced-motion و
           هنگام ورود (lp-lock) همین حالت ثابت می‌ماند. */
        .lp-drop { animation: lp-drop 12s ease-out infinite both; }
        @keyframes lp-drop {
          0% { opacity: 0; transform: translateY(-26px); }
          5% { opacity: 1; transform: translateY(0); }
          94% { opacity: 1; transform: translateY(0); }
          100% { opacity: 0; transform: translateY(0); }
        }
        .lp-dim { opacity: .28; animation: lp-dim 12s ease-in-out infinite; }
        @keyframes lp-dim { 0%, 46% { opacity: 1; } 56%, 94% { opacity: .28; } 100% { opacity: 1; } }
        .lp-acc { opacity: 1; animation: lp-acc 12s ease-in-out infinite; }
        @keyframes lp-acc { 0%, 46% { opacity: 0; } 56%, 94% { opacity: 1; } 100% { opacity: 0; } }
        .lp-pre { opacity: 0; animation: lp-pre 12s ease-in-out infinite; }
        @keyframes lp-pre { 0%, 46% { opacity: 1; } 54%, 96% { opacity: 0; } 100% { opacity: 1; } }
        .lp-lock .lp-drop, .lp-lock .lp-dim, .lp-lock .lp-acc, .lp-lock .lp-pre { animation: none; }

        .lp-halo { animation: lp-halo 3.2s ease-in-out infinite alternate; }
        @keyframes lp-halo { from { opacity: .35; } to { opacity: 1; } }
        .lp-ring { stroke-dasharray: 7 7; animation: lp-march 1s linear infinite; }
        @keyframes lp-march { to { stroke-dashoffset: -28; } }
        .lp-route { stroke-dasharray: 1 2; stroke-dashoffset: 1; transition: stroke-dashoffset 1.1s cubic-bezier(.4,0,.2,1); }
        .lp-route.on { stroke-dashoffset: 0; }
        .lp-shake { animation: lp-shake .4s ease-in-out; }
        @keyframes lp-shake {
          20% { transform: translateX(-6px); }
          40% { transform: translateX(5px); }
          60% { transform: translateX(-3px); }
          80% { transform: translateX(2px); }
        }
        .lp-input:-webkit-autofill {
          -webkit-box-shadow: 0 0 0 1000px #fff inset;
          -webkit-text-fill-color: #0f172a;
        }
        @media (prefers-reduced-motion: reduce) {
          .lp-drop, .lp-dim, .lp-acc, .lp-pre { animation: none; }
          .lp-route { transition: none; }
          .lp-shake { animation: none; }
          .lp-ring { animation: none; }
          .lp-halo { animation: none; }
        }
        /* گوشی در حالت افقی: ارتفاع کم است، بنر را حذف کن */
        @media (max-height: 480px) and (max-width: 1023px) {
          .lp-banner { display: none !important; }
          .lp-sheet { margin-top: 0 !important; border-radius: 0 !important; }
        }
      `}</style>

      {/* ───── بنر صحنه (فقط موبایل و تبلت) ───── */}
      <div
        className="lp-banner relative h-[232px] shrink-0 overflow-hidden bg-[#0e1a33] sm:h-[280px] lg:hidden"
        style={GRID_BG}
      >
        <ProjectScene busy={loading} entering={entering} ready={ready} variant="crop" />
      </div>

      {/* ───── ستون فرم (در RTL سمت راست) ───── */}
      <main className="lp-sheet relative -mt-7 flex flex-1 flex-col items-center justify-start rounded-t-[28px] bg-white px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-10 sm:justify-center sm:px-10 lg:mt-0 lg:min-h-screen lg:rounded-none lg:px-12 lg:py-12 xl:px-16">
        <div className="w-full max-w-[400px] sm:max-w-[420px]">
          <Link
            href="/"
            className="mx-auto mb-8 flex w-fit items-center gap-2.5 rounded-md text-xl font-extrabold text-[#0e1a33] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2342d6]/30 sm:mb-10"
          >
            <Mark />
            غرفه‌بازار
          </Link>

          <h1 className="text-center text-[28px] font-extrabold leading-[1.4] text-[#0e1a33] sm:text-[32px]">
            ورود به حساب
          </h1>
          <p className="mt-2 text-center text-[15px] leading-7 text-slate-600">
            ایمیل و رمز عبور خود را وارد کنید تا به داشبوردتان برسید.
          </p>

          <form onSubmit={handleLogin} noValidate className="mt-8 space-y-6 sm:mt-10">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-800">
                ایمیل
              </label>
              <div className="group relative">
                <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-400 transition group-focus-within:text-[#2342d6]">
                  <MailIcon />
                </span>
                <input
                  ref={emailRef}
                  id="email"
                  name="email"
                  type="email"
                  inputMode="email"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  maxLength={EMAIL_MAX}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setError("");
                  }}
                  onBlur={() => setBlurred((b) => ({ ...b, email: true }))}
                  required
                  disabled={loading}
                  dir="ltr"
                  placeholder="name@example.com"
                  aria-invalid={emailInvalid}
                  aria-describedby={showEmailError ? "email-error" : error ? "login-error" : undefined}
                  className={`lp-input ${inputBase} ${emailInvalid ? inputBad : inputOk} pl-11`}
                />
              </div>
              <div aria-live="polite">
                {showEmailError && (
                  <p id="email-error" className="mt-2 flex items-start gap-1.5 text-[13px] leading-5 text-red-700">
                    <AlertIcon />
                    {emailProblem}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-800">
                رمز عبور
              </label>
              <div className="group relative">
                <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-slate-400 transition group-focus-within:text-[#2342d6]">
                  <LockIcon />
                </span>
                <input
                  ref={passwordRef}
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  maxLength={PASSWORD_MAX}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError("");
                  }}
                  onBlur={() => {
                    setBlurred((b) => ({ ...b, password: true }));
                    setCapsLock(false);
                  }}
                  onKeyDown={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                  onKeyUp={(e) => setCapsLock(e.getModifierState("CapsLock"))}
                  required
                  disabled={loading}
                  dir="ltr"
                  placeholder="••••••••"
                  aria-invalid={passwordInvalid}
                  aria-describedby={
                    showPasswordError ? "password-error" : capsLock ? "caps-hint" : error ? "login-error" : undefined
                  }
                  className={`lp-input ${inputBase} ${passwordInvalid ? inputBad : inputOk} pl-11 pr-20`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  disabled={loading}
                  aria-controls="password"
                  aria-pressed={showPassword}
                  aria-label={showPassword ? "پنهان کردن رمز عبور" : "نمایش رمز عبور"}
                  className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-4 text-[13px] font-medium text-slate-600 transition hover:text-[#0e1a33] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2342d6]/30"
                >
                  {showPassword ? "پنهان" : "نمایش"}
                </button>
              </div>
              <div aria-live="polite">
                {showPasswordError ? (
                  <p id="password-error" className="mt-2 flex items-start gap-1.5 text-[13px] leading-5 text-red-700">
                    <AlertIcon />
                    {passwordProblem}
                  </p>
                ) : capsLock ? (
                  <p id="caps-hint" className="mt-2 flex items-start gap-1.5 text-[13px] leading-5 text-amber-700">
                    <AlertIcon />
                    کلید Caps Lock روشن است
                  </p>
                ) : null}
              </div>
            </div>

            {error && (
              <div
                key={error}
                id="login-error"
                role="alert"
                className="lp-shake rounded-lg border border-red-200 border-r-4 border-r-red-600 bg-red-50 px-4 py-3 text-sm leading-6 text-red-800"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              aria-busy={loading}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-[#2342d6] text-[15px] font-bold text-white transition hover:bg-[#1b36b8] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2342d6]/30 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-70"
            >
              {loading && !entering && (
                <svg
                  className="h-4 w-4 animate-spin motion-reduce:animate-none"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  focusable="false"
                >
                  <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".3" strokeWidth="3" />
                  <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              )}
              {entering && <CheckIcon />}
              {entering ? "خوش آمدید" : loading ? "در حال ورود…" : "ورود"}
            </button>
          </form>

          <p className="mt-8 text-center text-[15px] text-slate-600 sm:mt-10">
            حساب کاربری ندارید؟{" "}
            <Link
              href="/register"
              className="rounded font-bold text-[#0e1a33] underline decoration-slate-300 decoration-2 underline-offset-[6px] transition hover:decoration-[#2342d6] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#2342d6]/30"
            >
              ثبت‌نام
            </Link>
          </p>
        </div>
      </main>

      {/* ───── پنل صحنه (دسکتاپ، در RTL سمت چپ) ───── */}
      <aside
        className="relative hidden overflow-hidden bg-[#0e1a33] p-12 lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col lg:items-center xl:p-16"
        style={GRID_BG}
        onMouseMove={(e) => {
          const el = mapRef.current;
          if (!el || prefersReducedMotion()) return;
          const r = e.currentTarget.getBoundingClientRect();
          const dx = ((e.clientX - r.left) / r.width - 0.5) * -16;
          const dy = ((e.clientY - r.top) / r.height - 0.5) * -10;
          el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        }}
        onMouseLeave={() => {
          if (mapRef.current) mapRef.current.style.transform = "";
        }}
      >
        <p className="max-w-[460px] text-center text-[26px] font-bold leading-[1.7] text-white xl:text-[30px]">
          پروژهٔ غرفه‌تان را ثبت کنید، بهترین پیشنهاد غرفه‌ساز را انتخاب کنید.
        </p>

        <div
          ref={mapRef}
          className="min-h-0 w-full flex-1 py-8 transition-transform duration-300 ease-out motion-reduce:transition-none"
        >
          <ProjectScene busy={loading} entering={entering} ready={ready} variant="wide" />
        </div>

        <ul
          className="flex flex-wrap justify-center gap-x-8 gap-y-3 text-[13px] text-white/70"
          aria-label="راهنمای تصویر"
        >
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-[3px] border border-dashed border-white/60" />
            پروژهٔ شما
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-[3px] border border-[#a0b9ff]/70 bg-[#4668eb]/40" />
            پیشنهاد غرفه‌ساز
          </li>
          <li className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-[3px] bg-[#f2c230]" />
            پیشنهاد پذیرفته‌شده
          </li>
        </ul>
      </aside>
    </div>
  );
}