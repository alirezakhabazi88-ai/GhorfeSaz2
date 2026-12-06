"use client";

import { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Message = {
  id: string;
  content: string;
  sender_id: string;
  is_read: boolean;
  created_at: string;
};

type Conversation = {
  id: string;
  project_id: string;
  exhibitor_id: string;
  company_id: string;
  project: {
    title: string;
  } | null;
  company: {
    company_name: string;
  } | null;
};

export default function ChatPage() {
  const { id } = useParams();
  const router = useRouter();
  const supabase = createClient();
  const bottomRef = useRef<HTMLDivElement>(null);

  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const scrollToBottom = () => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    const fetchData = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      setUserId(user.id);

      // گرفتن گفتگو
      const { data: conv, error: convError } = await supabase
        .from("conversations")
        .select(
          `
          id,
          project_id,
          exhibitor_id,
          company_id,
          project:projects(title),
          company:companies(company_name)
        `
        )
        .eq("id", id)
        .single();

      if (convError || !conv) {
        setError("گفتگو یافت نشد");
        setLoading(false);
        return;
      }

      setConversation(conv as any);

      // گرفتن پیام‌ها
      const { data: msgs } = await supabase
        .from("messages")
        .select("*")
        .eq("conversation_id", id)
        .order("created_at", { ascending: true });

      if (msgs) {
        setMessages(msgs);
      }

      // علامت‌گذاری پیام‌های دریافتی به عنوان خوانده‌شده
      await supabase
        .from("messages")
        .update({ is_read: true })
        .eq("conversation_id", id)
        .neq("sender_id", user.id)
        .eq("is_read", false);

      setLoading(false);
    };

    fetchData();
  }, [id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Realtime
  useEffect(() => {
    if (!id) return;

    const channel = supabase
      .channel(`messages:${id}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${id}`,
        },
        (payload) => {
          const newMsg = payload.new as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !userId || sending) return;

    setSending(true);
    setError("");

    const content = newMessage.trim();
    setNewMessage("");

    const { data, error } = await supabase
      .from("messages")
      .insert({
        conversation_id: id as string,
        sender_id: userId,
        content,
      })
      .select()
      .single();

    if (error) {
      setError(error.message);
      setNewMessage(content);
      setSending(false);
      return;
    }

    // به‌روزرسانی last_message_at
    await supabase
      .from("conversations")
      .update({ last_message_at: new Date().toISOString() })
      .eq("id", id);

    if (data) {
      setMessages((prev) => {
        if (prev.some((m) => m.id === data.id)) return prev;
        return [...prev, data];
      });
    }

    setSending(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-gray-500">
        در حال بارگذاری...
      </div>
    );
  }

  if (!conversation) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">{error || "گفتگو یافت نشد"}</p>
          <Link href="/messages" className="text-blue-600 hover:underline">
            بازگشت به پیام‌ها
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* هدر چت */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/messages" className="text-gray-500 hover:text-gray-700">
              ←
            </Link>
            <div>
              <h1 className="font-semibold text-sm">
                {conversation.project?.title || "گفتگو"}
              </h1>
              <p className="text-xs text-gray-500">
                {conversation.company?.company_name || ""}
              </p>
            </div>
          </div>

          <Link
            href={`/report?company=${conversation.company_id}&project=${conversation.project_id}`}
            className="text-xs text-red-500 hover:underline"
          >
            گزارش
          </Link>
        </div>
      </header>

      {/* پیام‌ها */}
      <div className="flex-1 overflow-y-auto max-w-3xl w-full mx-auto px-4 py-4 space-y-3">
        {messages.length === 0 && (
          <p className="text-center text-gray-400 text-sm py-10">
            هنوز پیامی ارسال نشده. اولین پیام را بنویسید.
          </p>
        )}

        {messages.map((msg) => {
          const isMine = msg.sender_id === userId;

          return (
            <div
              key={msg.id}
              className={`flex ${isMine ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                  isMine
                    ? "bg-blue-600 text-white rounded-bl-md"
                    : "bg-white border text-gray-800 rounded-br-md"
                }`}
              >
                <p className="whitespace-pre-wrap">{msg.content}</p>
                <p
                  className={`text-[10px] mt-1 ${
                    isMine ? "text-blue-200" : "text-gray-400"
                  }`}
                >
                  {new Date(msg.created_at).toLocaleTimeString("fa-IR", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* ورودی پیام */}
      <div className="bg-white border-t sticky bottom-0">
        <form
          onSubmit={handleSend}
          className="max-w-3xl mx-auto px-4 py-3 flex gap-2"
        >
          <input
            type="text"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="پیام خود را بنویسید..."
            className="flex-1 border rounded-full px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !newMessage.trim()}
            className="bg-blue-600 text-white px-5 py-2.5 rounded-full text-sm hover:bg-blue-700 disabled:opacity-50 transition"
          >
            ارسال
          </button>
        </form>
        {error && (
          <p className="text-center text-red-500 text-xs pb-2">{error}</p>
        )}
      </div>
    </div>
  );
}