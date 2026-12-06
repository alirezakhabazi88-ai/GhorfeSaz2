"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Offer = {
  id: string;
  price: number;
  status: string;
  created_at: string;
  project: {
    title: string;
  } | null;
  company: {
    company_name: string;
  } | null;
};

export default function AdminOffersPage() {
  const supabase = createClient();
  const router = useRouter();
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login");
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile?.role !== "admin") {
        router.push("/");
        return;
      }

      const { data } = await supabase
        .from("offers")
        .select(
          `
          id,
          price,
          status,
          created_at,
          project:projects(title),
          company:companies(company_name)
        `
        )
        .order("created_at", { ascending: false })
        .limit(100);

      if (data) setOffers(data as any);
      setLoading(false);
    };

    load();
  }, []);

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;

  const statusMap: Record<string, string> = {
    pending: "در انتظار",
    accepted: "پذیرفته",
    rejected: "رد شده",
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-5xl mx-auto px-4 py-4 flex items-center gap-4">
          <Link href="/admin/dashboard" className="text-blue-600 text-sm">
            ← بازگشت
          </Link>
          <h1 className="text-lg font-bold">پیشنهادها</h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8">
        {offers.length === 0 ? (
          <p className="text-center text-gray-500">پیشنهادی وجود ندارد.</p>
        ) : (
          <div className="space-y-3">
            {offers.map((o) => (
              <div
                key={o.id}
                className="bg-white border rounded-xl p-4 flex justify-between items-center"
              >
                <div>
                  <p className="font-medium">{o.project?.title || "پروژه"}</p>
                  <p className="text-sm text-gray-500">
                    شرکت: {o.company?.company_name || "—"}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(o.created_at).toLocaleDateString("fa-IR")}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold">
                    {Number(o.price).toLocaleString("fa-IR")} تومان
                  </p>
                  <span className="text-xs bg-gray-100 px-2 py-0.5 rounded">
                    {statusMap[o.status] || o.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}