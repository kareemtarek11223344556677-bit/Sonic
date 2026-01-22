import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { type Message } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface RateLimitStatus {
  messagesRemaining: number;
  resetAt: string | null;
}

export function useRateLimit() {
  return useQuery<RateLimitStatus>({
    queryKey: ["/api/rate-limit"],
    queryFn: async () => {
      const res = await fetch("/api/rate-limit");
      if (!res.ok) throw new Error("Failed to fetch rate limit status");
      return res.json();
    },
    refetchInterval: 60000, // Refetch every minute to update countdown
  });
}

export function useChatHistory() {
  return useQuery({
    queryKey: [api.chat.history.path],
    queryFn: async () => {
      const res = await fetch(api.chat.history.path);
      if (!res.ok) throw new Error("Failed to fetch chat history");
      const data = await res.json();
      return api.chat.history.responses[200].parse(data);
    },
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ content, attachments }: { content: string, attachments?: { url: string, type: string, name: string }[] }) => {
      const res = await fetch(api.chat.send.path, {
        method: api.chat.send.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, attachments }),
      });

      if (!res.ok) {
        if (res.status === 429) {
          const data = await res.json();
          throw new Error(data.message || "Rate limit exceeded. Please wait before sending more messages.");
        }
        throw new Error("Failed to send message");
      }
      
      const data = await res.json();
      return api.chat.send.responses[200].parse(data);
    },
    onMutate: async ({ content, attachments }) => {
      await queryClient.cancelQueries({ queryKey: [api.chat.history.path] });
      const previousMessages = queryClient.getQueryData<Message[]>([api.chat.history.path]);

      if (previousMessages) {
        const optimisticMessage: Message = {
          id: -Date.now(),
          content,
          role: "user",
          attachments: attachments || [],
          createdAt: new Date(),
          userId: "optimistic",
        };

        queryClient.setQueryData<Message[]>(
          [api.chat.history.path],
          [...previousMessages, optimisticMessage]
        );
      }

      return { previousMessages };
    },
    onError: (err, _content, context) => {
      if (context?.previousMessages) {
        queryClient.setQueryData(
          [api.chat.history.path],
          context.previousMessages
        );
      }
      // Invalidate rate limit on any error (especially 429)
      queryClient.invalidateQueries({ queryKey: ["/api/rate-limit"] });
      
      toast({
        title: "Error sending message",
        description: err.message,
        variant: "destructive",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.chat.history.path] });
      queryClient.invalidateQueries({ queryKey: ["/api/rate-limit"] });
    },
  });
}

export function useClearChat() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.chat.history.path, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to clear chat history");
    },
    onSuccess: () => {
      queryClient.setQueryData([api.chat.history.path], []);
      toast({
        title: "Chat cleared",
        description: "Your conversation has been reset.",
      });
    },
    onError: (err) => {
      toast({
        title: "Error clearing chat",
        description: err.message,
        variant: "destructive",
      });
    },
  });
}
