"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Conversation = {
  id: string;
  project_id: string;
  last_message_at: string | null;
  created_at: string;
  project: {
    title: string;
  } | null;
  company: {
    company_name: string;
  } | null;
};

export default function MessagesPage() {
  const supabase = createClient();
  const router = useRouter();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      // گرفتن نقش
      const { data: profile } = await supabase
        .from("users")
        .select("role")
        .eq("id", user.id)
        .single();

      if (profile) setRole(profile.role);

      let query = supabase
        .from("conversations")
        .select(
          `
          id,
          project_id,
          last_message_at,
          created_at,
          project:projects(title),
          company:companies(company_name)
        `
        )
        .order("last_message_at", { ascending: false, nullsFirst: false });

      if (profile?.role === "exhibitor") {
        query = query.eq("exhibitor_id", user.id);
      } else if (profile?.role === "company") {
        // گرفتن company_id
        const { data: company } = await supabase
          .from("companies")
          .select("id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (company) {
          query = query.eq("company_id", company.id);
        }
      }

      const { data } = await query;

      if (data) {
        setConversations(data as any);
      }

      setLoading(false);
    };

    fetchData();
  }, []);

  const backLink =
    role === "company" ? "/company/dashboard" : "/exhibitor/dashboard";

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-4 flex justify-between items-center">
          <h1 className="text-lg font-bold">پیام‌ها</h1>
          <Link href={backLink} className="text-sm text-gray-500 hover:text-gray-700">
            ← بازگشت
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        {loading ? (
          <p className="text-center text-gray-500 py-10">در حال بارگذاری...</p>
        ) : conversations.length === 0 ? (
          <div className="text-center py-16">
            <p className="text-gray-500">هنوز گفتگویی وجود ندارد.</p>
            <p className="text-sm text-gray-400 mt-2">
              بعد از قبول پیشنهاد، گفتگو اینجا نمایش داده می‌شود.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {conversations.map((conv) => (
              <Link
                key={conv.id}
                href={`/messages/${conv.id}`}
                className="block bg-white border rounded-xl p-4 hover:bg-gray-50 transition"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-medium">
                      {conv.project?.title || "پروژه"}
                    </h3>
                    <p className="text-sm text-gray-500 mt-0.5">
                      {role === "exhibitor"
                        ? conv.company?.company_name || "شرکت"
                        : "غرفه‌دار"}
                    </p>
                  </div>
                  {conv.last_message_at && (
                    <span className="text-xs text-gray-400">
                      {new Date(conv.last_message_at).toLocaleDateString("fa-IR")}
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}