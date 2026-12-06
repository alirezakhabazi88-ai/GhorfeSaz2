"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Offer = {
  id: string;
  price: number;
  status: string;
  created_at: string;
  project: {
    title: string;
  } | null;
};

export default function CompanyDashboard() {
  const supabase = createClient();
  const router = useRouter();

  const [companyName, setCompanyName] = useState("");
  const [hasProfile, setHasProfile] = useState(false);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      const { data: company } = await supabase
        .from("companies")
        .select("id, company_name")
        .eq("user_id", user.id)
        .maybeSingle();

      if (company) {
        setHasProfile(true);
        setCompanyName(company.company_name);

        const { data: offersData } = await supabase
          .from("offers")
          .select(
            `
            id,
            price,
            status,
            created_at,
            project:projects(title)
          `
          )
          .eq("company_id", company.id)
          .order("created_at", { ascending: false })
          .limit(10);

        if (offersData) {
          setOffers(offersData as any);
        }
      }

      setLoading(false);
    };

    fetchData();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const statusMap: Record<string, { label: string; color: string }> = {
    pending: { label: "در انتظار", color: "bg-yellow-100 text-yellow-700" },
    accepted: { label: "پذیرفته شده", color: "bg-green-100 text-green-700" },
    rejected: { label: "رد شده", color: "bg-red-100 text-red-700" },
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        در حال بارگذاری...
      </div>
    );
  }

  if (!hasProfile) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="bg-white p-8 rounded-xl shadow-sm border max-w-md w-full text-center">
          <h1 className="text-xl font-bold mb-3">پروفایل شرکت یافت نشد</h1>
          <p className="text-gray-600 mb-6">
            برای شروع کار، ابتدا باید پروفایل شرکت خود را بسازید.
          </p>
          <Link
            href="/company/profile"
            className="inline-block bg-blue-600 text-white px-6 py-2.5 rounded-lg hover:bg-blue-700 transition"
          >
            ساخت پروفایل شرکت
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* هدر */}
      <header className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-blue-600">غرفه‌بازار</h1>
            <p className="text-sm text-gray-500">{companyName}</p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <Link
              href="/company/projects"
              className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-blue-700 transition"
            >
              مشاهده درخواست‌ها
            </Link>

            <Link
              href="/company/credits"
              className="text-sm text-gray-600 hover:text-blue-600 transition"
            >
              اعتبار
            </Link>

            <Link
              href="/company/subscription"
              className="text-sm text-gray-600 hover:text-blue-600 transition"
            >
              اشتراک
            </Link>

            <Link
              href="/company/services"
              className="text-sm text-gray-600 hover:text-blue-600 transition"
            >
              خدمات
            </Link>

            <Link
              href="/company/portfolio"
              className="text-sm text-gray-600 hover:text-blue-600 transition"
            >
              نمونه‌کارها
            </Link>

            <Link
              href="/messages"
              className="text-sm text-gray-600 hover:text-blue-600 transition"
            >
              پیام‌ها
            </Link>

            <Link
              href="/company/profile"
              className="text-sm text-gray-600 hover:text-blue-600 transition"
            >
              پروفایل
            </Link>

            <button
              onClick={handleLogout}
              className="text-sm text-gray-500 hover:text-red-600 transition"
            >
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        {/* کارت‌های خلاصه */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border p-5">
            <p className="text-sm text-gray-500 mb-1">پیشنهادهای من</p>
            <p className="text-2xl font-bold">{offers.length}</p>
          </div>
          <div className="bg-white rounded-xl border p-5">
            <p className="text-sm text-gray-500 mb-1">پذیرفته شده</p>
            <p className="text-2xl font-bold text-green-600">
              {offers.filter((o) => o.status === "accepted").length}
            </p>
          </div>
          <div className="bg-white rounded-xl border p-5">
            <p className="text-sm text-gray-500 mb-1">در انتظار</p>
            <p className="text-2xl font-bold text-yellow-600">
              {offers.filter((o) => o.status === "pending").length}
            </p>
          </div>
        </div>

        {/* لیست پیشنهادها */}
        <div className="bg-white rounded-xl shadow-sm border p-6">
          <div className="flex justify-between items-center mb-5">
            <h2 className="text-lg font-semibold">آخرین پیشنهادها</h2>
            <Link
              href="/company/projects"
              className="text-sm text-blue-600 hover:underline"
            >
              مشاهده همه درخواست‌ها
            </Link>
          </div>

          {offers.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-gray-500 mb-4">هنوز پیشنهادی ارسال نکرده‌اید.</p>
              <Link
                href="/company/projects"
                className="inline-block bg-blue-600 text-white px-5 py-2.5 rounded-lg hover:bg-blue-700 transition"
              >
                مشاهده درخواست‌های باز
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {offers.map((offer) => {
                const status = statusMap[offer.status] || {
                  label: offer.status,
                  color: "bg-gray-100 text-gray-700",
                };

                return (
                  <div
                    key={offer.id}
                    className="border rounded-xl p-4 flex justify-between items-center"
                  >
                    <div>
                      <h3 className="font-medium">
                        {offer.project?.title || "پروژه"}
                      </h3>
                      <p className="text-sm text-gray-500 mt-0.5">
                        {Number(offer.price).toLocaleString("fa-IR")} تومان
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full ${status.color}`}
                      >
                        {status.label}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Date(offer.created_at).toLocaleDateString("fa-IR")}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}