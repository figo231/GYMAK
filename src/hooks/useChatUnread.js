import { useEffect, useState } from "react";
import { chatUnreadCount, startChatUnread, stopChatUnread, subscribeChatUnread } from "../lib/chatUnread";

/** Live unread total for the chat tab badge. Safe to mount in every tab. */
export default function useChatUnread() {
  const [count, setCount] = useState(() => chatUnreadCount());
  useEffect(() => {
    setCount(chatUnreadCount());
    const off = subscribeChatUnread(setCount);
    startChatUnread();
    return () => { off(); stopChatUnread(); };
  }, []);
  return count;
}
