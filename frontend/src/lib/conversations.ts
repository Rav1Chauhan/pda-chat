
import type { ChatMessage } from "@/lib/messages";

export type Conversation = {
  address: string;
  messages: ChatMessage[];
  lastMessage: ChatMessage;
};

export function getConversations(
  messages: ChatMessage[],
  wallet: string,
): Conversation[] {
  const grouped = new Map<string, ChatMessage[]>();

  for (const message of messages) {
    const otherWallet =
      message.sender === wallet
        ? message.recipient
        : message.sender;

    // Legacy plaintext messages have no recipient.
    if (!otherWallet || otherWallet === wallet) continue;

    const conversation = grouped.get(otherWallet) ?? [];
    conversation.push(message);

    grouped.set(otherWallet, conversation);
  }

  return Array.from(grouped.entries())
    .map(([address, conversationMessages]) => {
      const sorted = [...conversationMessages].sort(
        (a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0),
      );

      return {
        address,
        messages: sorted,
        lastMessage: sorted[sorted.length - 1],
      };
    })
    .sort(
      (a, b) =>
        (b.lastMessage.timestamp ?? 0) -
        (a.lastMessage.timestamp ?? 0),
    );
}
