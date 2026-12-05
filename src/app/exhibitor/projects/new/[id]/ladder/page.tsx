"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

const LADDER_PACKAGES = [
  {
    id: 1,
    level: 1,
    days: 3,
    price: 150000,
    label: "نردبان پایه",
    description: "۳ روز نمایش بالاتر",
  },
  {
    id: 2,
    level: 2,
    days: 7,
    price: 300000,
    label: "نردبان حرفه‌ای",
    description: "۷ روز نمایش بالاتر + برجسته",
  },
  {
    id: 3,
    level: 3,
    days: 14,
    price: 500000,
    label: "نردبان ویژه",
    description: "۱۴ روز نمایش در بالای لیست",
  },
];

export default function LadderPage() {
  const { id } = useParams();
  const router = useRouter();
  const supabase = createClient();

  const [projectTitle, setProjectTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchProject = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: project } = await supabase
        .from("projects")
        .select("id, title, exhibitor_id")
        .eq("id", id)
        .eq("exhibitor_id", user.id)
        .single();

      if (!project) {
        setError("پروژه یافت نشد");
        setLoading(false);
        return;
      }

      setProjectTitle(project.title);
      setLoading(false);
    };

    fetchProject();
  }, [id]);

  const handleBuy = async (pkg: (typeof LADDER_PACKAGES)[0]) => {
    setBuying(pkg.id);
    setMessage("");
    setError("");

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("لطفاً دوباره وارد شوید");
      setBuying(null);
      return;
    }

    const ladderUntil = new Date();
    ladderUntil.setDate(ladderUntil.getDate() + pkg.days);

    // آپدیت پروژه
    const { error: updateError } = await supabase
      .from("projects")
      .update({
        ladder_level: pkg.level,
        ladder_until: ladderUntil.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .eq("exhibitor_id", user.id);

    if (updateError) {
      setError(updateError.message);
      setBuying(null);
      return;
    }

    // ثبت تراکنش (آزمایشی)
    await supabase.from("transactions").insert({
      user_id: user.id,
      type: "ladder_purchase",
      amount: pkg.price,
      status: "completed",
      description: `خرید ${pkg.label} برای پروژه (${pkg.days} روز)`,
    });

    setMessage(`${pkg.label} با موفقیت فعال شد تا ${ladderUntil.toLocaleDateString("fa-IR")}`);
    setBuying(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        در حال بارگذاری...
      </div>
    );
  }

  if (error && !projectTitle) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">{error}</p>
          <Link href="/exhibitor/dashboard" className="text-blue-600 hover:underline">
            بازگشت
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-lg font-bold">خرید نردبان</h1>
            <p className="text-sm text-gray-500">{projectTitle}</p>
          </div>
          <Link
            href={`/exhibitor/projects/${id}`}
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← بازگشت
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 space-y-6">
        <div className="bg-blue-50 text-blue-800 text-sm p-4 rounded-xl">
          با خرید نردبان، پروژه شما در بالای لیست درخواست‌های باز نمایش داده می‌شود
          و شانس دریافت پیشنهاد بیشتر می‌شود.
        </div>

        {message && (
          <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg text-center">
            {message}
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg text-center">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {LADDER_PACKAGES.map((pkg) => (
            <div
              key={pkg.id}
              className="bg-white border rounded-xl p-5 text-center hover:border-blue-300 transition"
            >
              <p className="text-lg font-bold mb-1">{pkg.label}</p>
              <p className="text-sm text-gray-500 mb-3">{pkg.description}</p>
              <p className="text-xl font-bold text-blue-600 mb-4">
                {pkg.price.toLocaleString("fa-IR")} تومان
              </p>
              <button
                onClick={() => handleBuy(pkg)}
                disabled={buying === pkg.id}
                className="w-full bg-blue-600 text-white py-2 rounded-lg text-sm hover:bg-blue-700 disabled:opacity-50 transition"
              >
                {buying === pkg.id ? "در حال فعال‌سازی..." : "خرید و فعال‌سازی"}
              </button>
            </div>
          ))}
        </div>

        <p className="text-xs text-gray-400 text-center">
          پرداخت فعلاً به‌صورت آزمایشی است و درگاه واقعی متصل نیست.
        </p>
      </main>
    </div>
  );
}