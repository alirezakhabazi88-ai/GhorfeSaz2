"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Project = {
  id: string;
  title: string;
  description: string;
  exhibition_name: string | null;
  booth_size: string | null;
  budget_min: number | null;
  budget_max: number | null;
  city: string | null;
  province: string | null;
  status: string;
  is_urgent: boolean;
  created_at: string;
};

type Offer = {
  id: string;
  price: number;
  delivery_days: number | null;
  description: string | null;
  status: string;
  created_at: string;
  company: {
    id: string;
    company_name: string;
    city: string | null;
  } | null;
};

export default function ExhibitorProjectDetail() {
  const params = useParams();
  const router = useRouter();
  const supabase = createClient();
  const projectId = params.id as string;

  const [project, setProject] = useState<Project | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  const loadData = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    // گرفتن پروژه
    const { data: projectData, error: projectError } = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .eq("exhibitor_id", user.id)
      .single();

    if (projectError || !projectData) {
      setError("پروژه یافت نشد");
      setLoading(false);
      return;
    }

    setProject(projectData);

    // گرفتن پیشنهادها همراه با اطلاعات شرکت
    const { data: offersData } = await supabase
      .from("offers")
      .select(
        `
        id,
        price,
        delivery_days,
        description,
        status,
        created_at,
        company:companies (
          id,
          company_name,
          city
        )
      `
      )
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (offersData) {
      setOffers(offersData as any);
    }

    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, [projectId]);

  const handleAcceptOffer = async (offerId: string) => {
    if (!confirm("آیا از قبول این پیشنهاد مطمئن هستید؟")) return;

    setActionLoading(offerId);
    setError("");

    // قبول کردن پیشنهاد
    const { error: offerError } = await supabase
      .from("offers")
      .update({ status: "accepted" })
      .eq("id", offerId);

    if (offerError) {
      setError(offerError.message);
      setActionLoading(null);
      return;
    }

    // رد کردن بقیه پیشنهادها
    await supabase
      .from("offers")
      .update({ status: "rejected" })
      .eq("project_id", projectId)
      .neq("id", offerId);

    // تغییر وضعیت پروژه
    await supabase
      .from("projects")
      .update({ status: "in_progress" })
      .eq("id", projectId);

    // رفرش داده‌ها
    await loadData();
    setActionLoading(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        در حال بارگذاری...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">{error || "پروژه یافت نشد"}</p>
          <Link href="/exhibitor/dashboard" className="text-blue-600">
            بازگشت به پنل
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <Link
          href="/exhibitor/dashboard"
          className="inline-block text-sm text-gray-500 hover:text-gray-700 mb-4"
        >
          ← بازگشت به پنل
        </Link>

        {/* اطلاعات پروژه */}
        <div className="bg-white rounded-xl shadow p-6 mb-6">
          <div className="flex items-center gap-2 mb-2">
            <h1 className="text-2xl font-bold">{project.title}</h1>
            {project.is_urgent && (
              <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded">
                فوری
              </span>
            )}
            <span className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded">
              {project.status === "open"
                ? "باز"
                : project.status === "in_progress"
                ? "در حال انجام"
                : project.status}
            </span>
          </div>

          <p className="text-gray-700 whitespace-pre-line mb-4">
            {project.description}
          </p>

          <div className="flex flex-wrap gap-4 text-sm text-gray-500">
            {project.exhibition_name && <span>نمایشگاه: {project.exhibition_name}</span>}
            {project.booth_size && <span>ابعاد: {project.booth_size}</span>}
            {(project.province || project.city) && (
              <span>
                {project.province} {project.city && `- ${project.city}`}
              </span>
            )}
          </div>
        </div>

        {/* لیست پیشنهادها */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-lg font-bold mb-4">
            پیشنهادهای دریافتی ({offers.length})
          </h2>

          {error && (
            <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {offers.length === 0 ? (
            <p className="text-gray-500 text-center py-6">
              هنوز پیشنهادی برای این پروژه ثبت نشده است.
            </p>
          ) : (
            <div className="space-y-4">
              {offers.map((offer) => (
                <div
                  key={offer.id}
                  className="border rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-medium mb-1">
                      {offer.company?.company_name || "شرکت ناشناس"}
                      {offer.company?.city && (
                        <span className="text-gray-400 text-sm mr-2">
                          ({offer.company.city})
                        </span>
                      )}
                    </div>

                    <div className="text-lg font-bold text-blue-600 mb-1">
                      {Number(offer.price).toLocaleString()} تومان
                    </div>

                    <div className="text-sm text-gray-500 space-x-3 space-x-reverse">
                      {offer.delivery_days && (
                        <span>زمان تحویل: {offer.delivery_days} روز</span>
                      )}
                      <span>
                        وضعیت:{" "}
                        {offer.status === "pending"
                          ? "در انتظار"
                          : offer.status === "accepted"
                          ? "قبول شده"
                          : offer.status === "rejected"
                          ? "رد شده"
                          : offer.status}
                      </span>
                    </div>

                    {offer.description && (
                      <p className="text-sm text-gray-600 mt-2">{offer.description}</p>
                    )}
                  </div>

                  {project.status === "open" && offer.status === "pending" && (
                    <button
                      onClick={() => handleAcceptOffer(offer.id)}
                      disabled={actionLoading === offer.id}
                      className="shrink-0 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50"
                    >
                      {actionLoading === offer.id ? "در حال ثبت..." : "قبول پیشنهاد"}
                    </button>
                  )}

                  {offer.status === "accepted" && (
                    <span className="text-green-600 font-medium text-sm">✓ قبول شده</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}