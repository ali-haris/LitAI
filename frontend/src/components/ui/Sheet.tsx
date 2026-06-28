import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface SheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export const Sheet: React.FC<SheetProps> = ({ isOpen, onClose, children }) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.4 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black z-40"
          />
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-[var(--bg-elevated)] 
                       rounded-t-[20px] max-h-[90vh] overflow-y-auto pb-safe
                       shadow-[0_-10px_40px_rgba(0,0,0,0.1)] dark:border-t dark:border-[var(--separator)]"
          >
            <div className="flex justify-center pt-3 pb-2 w-full sticky top-0 bg-[var(--bg-elevated)] z-10"
                 onClick={onClose}
                 style={{ cursor: 'pointer' }}>
              <div className="w-[36px] h-[5px] rounded-full bg-[var(--fill-tertiary)]" />
            </div>
            <div className="p-4 pt-2">
              {children}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
