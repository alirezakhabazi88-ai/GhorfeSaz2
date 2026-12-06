"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Project = {
  id: string;
  title: string;
  description: string | null;
  exhibition_name: string | null;
  exhibition_date: string | null;
  booth_size: string | null;
  budget_min: number | null;
  budget_max: number | null;
  deadline: string | null;
  province: string | null;
  city: string | null;
  is_urgent: boolean;
  status: string;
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
    is_verified: boolean;
  } | null;
};

export default function ExhibitorProjectDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const supabase = createClient();

  const [project, setProject] = useState<Project | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const fetchData = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.push("/login");
      return;
    }

    const { data: projectData, error: projectError } = await supabase
      .from("projects")
      .select("*")
      .eq("id", id)
      .eq("exhibitor_id", user.id)
      .single();

    if (projectError || !projectData) {
      setError("پروژه یافت نشد");
      setLoading(false);
      return;
    }

    setProject(projectData);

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
        company:companies(id, company_name, city, is_verified)
      `
      )
      .eq("project_id", id)
      .order("created_at", { ascending: false });

    if (offersData) {
      setOffers(offersData as any);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [id]);

  const handleOfferAction = async (
    offerId: string,
    action: "accepted" | "rejected"
  ) => {
    setActionLoading(offerId);
    setError("");
    setSuccess("");

    const { error } = await supabase
      .from("offers")
      .update({
        status: action,
      })
      .eq("id", offerId);

    if (error) {
      setError(error.message);
      setActionLoading(null);
      return;
    }

    if (action === "accepted" && project) {
      await supabase
        .from("offers")
        .update({
          status: "rejected",
        })
        .eq("project_id", project.id)
        .eq("status", "pending")
        .neq("id", offerId);

      await supabase
        .from("projects")
        .update({
          status: "in_progress",
        })
        .eq("id", project.id);
    }

    setSuccess(
      action === "accepted"
        ? "پیشنهاد پذیرفته شد و گفتگو ایجاد گردید"
        : "پیشنهاد رد شد"
    );

    await fetchData();
    setActionLoading(null);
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

  if (!project) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">پروژه یافت نشد</p>
          <Link
            href="/exhibitor/dashboard"
            className="text-blue-600 hover:underline"
          >
            بازگشت به داشبورد
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/exhibitor/dashboard"
            className="text-sm text-gray-500 hover:text-gray-700"
          >
            ← بازگشت به داشبورد
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href={`/exhibitor/projects/${project.id}/ladder`}
              className="text-sm bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition"
            >
              خرید نردبان
            </Link>

            <Link
              href={`/exhibitor/projects/${project.id}/files`}
              className="text-sm bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 transition"
            >
              فایل‌ها
            </Link>

            {(project.status === "in_progress" ||
              project.status === "completed") && (
              <Link
                href={`/exhibitor/projects/${project.id}/review`}
                className="text-sm bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
              >
                ثبت نظر و امتیاز
              </Link>
            )}
          </div>
        </div>

        {/* اطلاعات پروژه */}
        <div className="bg-white rounded-xl border p-6">
          <div className="flex items-start justify-between gap-3 mb-4">
            <h1 className="text-xl font-bold">{project.title}</h1>
            {project.is_urgent && (
              <span className="text-xs bg-red-100 text-red-600 px-2.5 py-1 rounded-full">
                فوری
              </span>
            )}
          </div>

          {project.description && (
            <p className="text-gray-700 mb-4 leading-relaxed whitespace-pre-line">
              {project.description}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-600">
            {project.exhibition_name && (
              <p>نمایشگاه: {project.exhibition_name}</p>
            )}
            {project.booth_size && <p>ابعاد: {project.booth_size}</p>}
            {(project.province || project.city) && (
              <p>
                مکان:{" "}
                {[project.province, project.city].filter(Boolean).join("، ")}
              </p>
            )}
            <p>
              وضعیت:{" "}
              <span className="font-medium">
                {project.status === "open"
                  ? "باز"
                  : project.status === "in_progress"
                  ? "در حال اجرا"
                  : project.status}
              </span>
            </p>
          </div>
        </div>

        {error && (
          <div className="bg-red-50 text-red-600 text-sm p-3 rounded-lg">
            {error}
          </div>
        )}
        {success && (
          <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg">
            {success}
          </div>
        )}

        {/* لیست پیشنهادها */}
        <div className="bg-white rounded-xl border p-6">
          <h2 className="text-lg font-semibold mb-4">
            پیشنهادهای دریافتی ({offers.length})
          </h2>

          {offers.length === 0 ? (
            <p className="text-gray-500 text-center py-8">
              هنوز پیشنهادی برای این پروژه ارسال نشده است.
            </p>
          ) : (
            <div className="space-y-4">
              {offers.map((offer) => {
                const status = statusMap[offer.status] || {
                  label: offer.status,
                  color: "bg-gray-100 text-gray-700",
                };

                return (
                  <div key={offer.id} className="border rounded-xl p-5">
                    <div className="flex justify-between items-start gap-3 mb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">
                            {offer.company?.company_name || "شرکت"}
                          </h3>
                          {offer.company?.is_verified && (
                            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">
                              تایید شده
                            </span>
                          )}
                        </div>
                        {offer.company?.city && (
                          <p className="text-sm text-gray-500 mt-0.5">
                            {offer.company.city}
                          </p>
                        )}
                      </div>
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full ${status.color}`}
                      >
                        {status.label}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm mb-3">
                      <p>
                        <span className="text-gray-500">قیمت: </span>
                        <span className="font-bold text-gray-900">
                          {Number(offer.price).toLocaleString("fa-IR")} تومان
                        </span>
                      </p>
                      {offer.delivery_days && (
                        <p>
                          <span className="text-gray-500">زمان تحویل: </span>
                          <span className="font-medium">
                            {offer.delivery_days} روز
                          </span>
                        </p>
                      )}
                    </div>

                    {offer.description && (
                      <p className="text-sm text-gray-600 mb-4 leading-relaxed">
                        {offer.description}
                      </p>
                    )}

                    {offer.status === "pending" &&
                      project.status === "open" && (
                        <div className="flex gap-2">
                          <button
                            onClick={() =>
                              handleOfferAction(offer.id, "accepted")
                            }
                            disabled={actionLoading === offer.id}
                            className="bg-green-600 text-white text-sm px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition"
                          >
                            {actionLoading === offer.id
                              ? "..."
                              : "قبول پیشنهاد"}
                          </button>
                          <button
                            onClick={() =>
                              handleOfferAction(offer.id, "rejected")
                            }
                            disabled={actionLoading === offer.id}
                            className="bg-white border text-red-600 text-sm px-4 py-2 rounded-lg hover:bg-red-50 disabled:opacity-50 transition"
                          >
                            رد
                          </button>
                        </div>
                      )}

                    {offer.status === "accepted" && (
                      <Link
                        href="/messages"
                        className="inline-block mt-2 text-sm text-blue-600 hover:underline"
                      >
                        رفتن به گفتگو ←
                      </Link>
                    )}

                    {offer.company?.id && (
                      <Link
                        href={`/report?company=${offer.company.id}&project=${project.id}`}
                        className="inline-block mt-2 text-xs text-red-500 hover:underline"
                      >
                        گزارش شرکت
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}