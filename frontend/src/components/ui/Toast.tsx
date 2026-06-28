import React, { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info';

interface Toast {
  id: string;
  title: string;
  subtitle?: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (title: string, subtitle?: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const ToastProvider: React.FC<{children: React.ReactNode}> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((title: string, subtitle?: string, type: ToastType = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, title, subtitle, type }]);

    setTimeout(() => {
      setToasts((prev) => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed top-0 left-0 right-0 z-50 flex flex-col items-center p-4 pointer-events-none gap-2">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -50, scale: 0.3 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.5, transition: { duration: 0.2 } }}
              className="bg-[var(--bg-elevated)] backdrop-blur-md rounded-[16px] p-3 shadow-lg border border-[var(--separator)] flex items-center gap-3 w-full max-w-sm pointer-events-auto"
            >
              {toast.type === 'success' && <CheckCircle2 className="text-[var(--accent-green)]" />}
              {toast.type === 'error' && <AlertCircle className="text-[var(--accent-red)]" />}
              {toast.type === 'info' && <Info className="text-[var(--accent)]" />}
              <div className="flex flex-col">
                <span className="font-semibold text-[15px]">{toast.title}</span>
                {toast.subtitle && <span className="text-[13px] text-[var(--text-secondary)]">{toast.subtitle}</span>}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (context === undefined) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
