import { useEffect } from "react";
import { router } from "../router";

// A tapped chat notification names one conversation and nothing else. The id is
// re-checked here so a stray event can never navigate anywhere but a thread
// route, and an older app without this listener just keeps its old behaviour.
const CHAT_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default function ChatPushRouter() {
  useEffect(() => {
    const onOpen = (event) => {
      const id = event?.detail?.conversationId;
      if (typeof id !== "string" || !CHAT_ID.test(id)) return;
      router.navigate(`/messages/${id}`);
    };
    window.addEventListener("gymak-open-chat", onOpen);
    return () => window.removeEventListener("gymak-open-chat", onOpen);
  }, []);
  return null;
}
