import { motion } from "framer-motion";
import { Bot } from "lucide-react";

export function TypingIndicator() {
  return (
    <div className="flex w-full gap-4 px-4 py-8 bg-zinc-50/50 dark:bg-zinc-900/50 transition-colors duration-300">
      <div className="mx-auto flex w-full max-w-3xl gap-4 md:gap-6">
        <div className="flex h-8 w-8 shrink-0 select-none items-center justify-center rounded-sm border border-primary bg-primary text-primary-foreground shadow-sm">
          <Bot className="h-4 w-4" />
        </div>
        <div className="flex items-center">
          <div className="flex space-x-1.5 p-2 rounded-lg bg-zinc-200/50 dark:bg-zinc-800/50">
            <motion.div
              className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500"
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
            />
            <motion.div
              className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500"
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
            />
            <motion.div
              className="h-2 w-2 rounded-full bg-zinc-400 dark:bg-zinc-500"
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
