import { createFileRoute } from "@tanstack/react-router";
import { AppShell } from "@/components/AppShell";
import { PageHeader } from "@/components/PageHeader";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [
      { title: "Chatbot — Rural Roots" },
      { name: "description", content: "Ask for simple help with farming, health, education, schemes or selling." },
      { property: "og:title", content: "Chatbot — Rural Roots" },
      { property: "og:description", content: "Ask for simple help with farming, health, education, schemes or selling." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ChatPage,
});

function ChatPage() {
  const t = useT();
  return (
    <AppShell>
      <PageHeader title={t("chat.title")} subtitle={t("chat.subtitle")} />
    </AppShell>
  );
}