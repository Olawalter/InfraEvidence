"use client";

import * as Toast from "@radix-ui/react-toast";
import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { X } from "lucide-react";

interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant?: "default" | "error" | "success";
}

interface ToastContextValue {
  toast: (msg: Omit<ToastMessage, "id">) => void;
}

const ToastCtx = createContext<ToastContextValue>({ toast: () => {} });

export function useToast() {
  return useContext(ToastCtx);
}

export function Toaster({ children }: { children?: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);

  const toast = useCallback((msg: Omit<ToastMessage, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setMessages((prev) => [...prev, { ...msg, id }]);
    setTimeout(() => setMessages((prev) => prev.filter((m) => m.id !== id)), 5000);
  }, []);

  const variantStyles: Record<string, string> = {
    default: "border-grid-cyan/40 bg-steel",
    error: "border-hazard-red/40 bg-steel",
    success: "border-repair-green/40 bg-steel",
  };

  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <Toast.Provider swipeDirection="right">
        {messages.map((m) => (
          <Toast.Root
            key={m.id}
            open={true}
            className={`fixed bottom-4 right-4 z-50 flex items-start gap-3 rounded-lg border p-4 shadow-xl ${variantStyles[m.variant ?? "default"]}`}
          >
            <div className="flex-1">
              <Toast.Title className="font-display font-semibold text-survey-white text-sm">
                {m.title}
              </Toast.Title>
              {m.description && (
                <Toast.Description className="mt-1 text-xs text-concrete">
                  {m.description}
                </Toast.Description>
              )}
            </div>
            <Toast.Close className="text-concrete hover:text-survey-white">
              <X size={14} />
            </Toast.Close>
          </Toast.Root>
        ))}
        <Toast.Viewport />
      </Toast.Provider>
    </ToastCtx.Provider>
  );
}
