"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Stats = {
  users: number;
  companies: number;
  projects: number;
  openProjects: number;
  offers: number;
  transactions: number;
  violations: number;
  blockedUsers: number;
};

export default function AdminDashboard() {
  const supabase = createClient();
  const router = useRouter();

  const [stats, setStats] = useState<Stats | null>(null);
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

      // چک نقش ادمین
      const { data: profile } = await supabase
        .from("users")
        .select("role, is_blocked")
        .eq("id", user.id)
        .single();

      if (!profile || profile.role !== "admin" || profile.is_blocked) {
        router.push("/");
        return;
      }

      // آمار
      const [
        usersRes,
        companiesRes,
        projectsRes,
        openProjectsRes,
        offersRes,
        transactionsRes,
        violationsRes,
        blockedRes,
      ] = await Promise.all([
        supabase.from("users").select("id", { count: "exact", head: true }),
        supabase.from("companies").select("id", { count: "exact", head: true }),
        supabase.from("projects").select("id", { count: "exact", head: true }),
        supabase
          .from("projects")
          .select("id", { count: "exact", head: true })
          .eq("status", "open"),
        supabase.from("offers").select("id", { count: "exact", head: true }),
        supabase
          .from("transactions")
          .select("id", { count: "exact", head: true }),
        supabase
          .from("violations")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending"),
        supabase
          .from("users")
          .select("id", { count: "exact", head: true })
          .eq("is_blocked", true),
      ]);

      setStats({
        users: usersRes.count || 0,
        companies: companiesRes.count || 0,
        projects: projectsRes.count || 0,
        openProjects: openProjectsRes.count || 0,
        offers: offersRes.count || 0,
        transactions: transactionsRes.count || 0,
        violations: violationsRes.count || 0,
        blockedUsers: blockedRes.count || 0,
      });

      setLoading(false);
    };

    fetchData();
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        در حال بارگذاری...
      </div>
    );
  }

  const cards = [
    { label: "کل کاربران", value: stats?.users, href: "/admin/users" },
    { label: "شرکت‌ها", value: stats?.companies, href: "/admin/users" },
    { label: "کل پروژه‌ها", value: stats?.projects, href: "#" },
    { label: "پروژه‌های باز", value: stats?.openProjects, href: "#" },
    { label: "پیشنهادها", value: stats?.offers, href: "#" },
    { label: "تراکنش‌ها", value: stats?.transactions, href: "#" },
    {
      label: "تخلفات در انتظار",
      value: stats?.violations,
      href: "/admin/violations",
      danger: true,
    },
    {
      label: "کاربران مسدود",
      value: stats?.blockedUsers,
      href: "/admin/users",
      danger: true,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-4 py-4 flex justify-between items-center">
          <div>
            <h1 className="text-xl font-bold text-blue-600">پنل مدیریت</h1>
            <p className="text-sm text-gray-500">غرفه‌بازار</p>
          </div>
          <div className="flex items-center gap-4">
            <Link
              href="/admin/users"
              className="text-sm text-gray-600 hover:text-blue-600"
            >
              کاربران
            </Link>
            <Link
              href="/admin/violations"
              className="text-sm text-gray-600 hover:text-blue-600"
            >
              تخلفات
            </Link>
            <button
              onClick={handleLogout}
              className="text-sm text-gray-500 hover:text-red-600"
            >
              خروج
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <h2 className="text-lg font-semibold mb-5">آمار کلی</h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {cards.map((card) => (
            <Link
              key={card.label}
              href={card.href}
              className="bg-white border rounded-xl p-5 hover:border-blue-300 transition"
            >
              <p className="text-sm text-gray-500 mb-1">{card.label}</p>
              <p
                className={`text-2xl font-bold ${
                  card.danger ? "text-red-600" : "text-gray-900"
                }`}
              >
                {(card.value || 0).toLocaleString("fa-IR")}
              </p>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}