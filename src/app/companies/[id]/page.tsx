"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Company = {
  id: string;
  company_name: string;
  description: string | null;
  province: string | null;
  city: string | null;
  website: string | null;
  is_verified: boolean;
  logo_url: string | null;
};

type Service = {
  id: string;
  service_type: string;
  description: string | null;
};

type Portfolio = {
  id: string;
  title: string;
  description: string | null;
  year: number | null;
  exhibition_name: string | null;
};

type Review = {
  id: string;
  quality_score: number;
  time_score: number;
  design_score: number;
  price_score: number;
  support_score: number;
  comment: string | null;
  created_at: string;
};

export default function PublicCompanyPage() {
  const { id } = useParams();
  const supabase = createClient();

  const [company, setCompany] = useState<Company | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [portfolio, setPortfolio] = useState<Portfolio[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data: comp } = await supabase
        .from("companies")
        .select(
          "id, company_name, description, province, city, website, is_verified, logo_url"
        )
        .eq("id", id)
        .eq("is_verified", true)
        .single();

      if (!comp) {
        setLoading(false);
        return;
      }

      setCompany(comp);

      const { data: serv } = await supabase
        .from("company_services")
        .select("id, service_type, description")
        .eq("company_id", id);

      if (serv) setServices(serv);

      const { data: port } = await supabase
        .from("company_portfolio")
        .select("id, title, description, year, exhibition_name")
        .eq("company_id", id)
        .order("created_at", { ascending: false });

      if (port) setPortfolio(port);

      const { data: revs } = await supabase
        .from("reviews")
        .select(
          "id, quality_score, time_score, design_score, price_score, support_score, comment, created_at"
        )
        .eq("company_id", id)
        .eq("is_visible", true)
        .order("created_at", { ascending: false })
        .limit(10);

      if (revs) setReviews(revs);

      setLoading(false);
    };

    load();
  }, [id]);

  const avgScore = (r: Review) =>
    (
      (r.quality_score +
        r.time_score +
        r.design_score +
        r.price_score +
        r.support_score) /
      5
    ).toFixed(1);

  if (loading) return <div className="p-8 text-center">در حال بارگذاری...</div>;
  if (!company)
    return (
      <div className="p-8 text-center">
        <p className="text-gray-600 mb-4">شرکت یافت نشد یا تایید نشده است.</p>
        <Link href="/" className="text-blue-600">
          بازگشت
        </Link>
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <Link href="/" className="text-sm text-blue-600">
            ← بازگشت
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        {/* هدر شرکت */}
        <div className="bg-white rounded-xl border p-6">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-2xl font-bold">{company.company_name}</h1>
            {company.is_verified && (
              <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                تایید شده
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500">
            {[company.province, company.city].filter(Boolean).join("، ")}
          </p>
          {company.description && (
            <p className="text-gray-700 mt-4 leading-relaxed">
              {company.description}
            </p>
          )}
          {company.website && (
            <a
              href={company.website}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm text-blue-600 hover:underline mt-2 inline-block"
            >
              وب‌سایت
            </a>
          )}

          <Link
            href={`/report?company=${company.id}`}
            className="text-xs text-red-600 hover:underline mt-3 inline-block"
          >
            گزارش تخلف
          </Link>
        </div>

        {/* خدمات */}
        {services.length > 0 && (
          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold mb-3">خدمات</h2>
            <div className="space-y-2">
              {services.map((s) => (
                <div key={s.id} className="border rounded-lg p-3">
                  <p className="font-medium">{s.service_type}</p>
                  {s.description && (
                    <p className="text-sm text-gray-500 mt-0.5">{s.description}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* نمونه‌کارها */}
        {portfolio.length > 0 && (
          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold mb-3">نمونه‌کارها</h2>
            <div className="space-y-2">
              {portfolio.map((p) => (
                <div key={p.id} className="border rounded-lg p-3">
                  <p className="font-medium">{p.title}</p>
                  {p.exhibition_name && (
                    <p className="text-sm text-gray-500">{p.exhibition_name}</p>
                  )}
                  {p.year && <p className="text-xs text-gray-400">سال {p.year}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* نظرات */}
        {reviews.length > 0 && (
          <div className="bg-white rounded-xl border p-6">
            <h2 className="font-semibold mb-3">نظرات</h2>
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="border rounded-lg p-3">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-yellow-500 font-bold">{avgScore(r)}</span>
                    <span className="text-xs text-gray-400">از ۵</span>
                  </div>
                  {r.comment && (
                    <p className="text-sm text-gray-600">{r.comment}</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}