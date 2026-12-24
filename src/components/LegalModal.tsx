import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

export type LegalDocType = 'terms' | 'privacy' | null;

interface LegalModalProps {
  doc: LegalDocType;
  onClose: () => void;
}

const LEGAL_CONTENT: Record<
  'terms' | 'privacy',
  { title: string; updated: string; sections: { heading: string; body: string }[] }
> = {
  terms: {
    title: 'Terms of Service',
    updated: 'Updated 2026',
    sections: [
      {
        heading: '1. Licensing & Access',
        body: 'Each license issued on the Ketamine platform is personal, non-transferable, and hardware-bound (HWID) for account security. Sharing license keys or credentials may result in automatic suspension.',
      },
      {
        heading: '2. Updates & Uptime',
        body: 'Our engineering team continuously monitors supported titles to ship compatible cloud updates after game patches. During scheduled maintenance windows, active license time may be compensated according to our server policy.',
      },
      {
        heading: '3. Support & Resolution',
        body: 'Because digital license keys are delivered immediately upon confirmation, all technical assistance or account requests must be opened via ticket on discord.gg/ketamine.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Policy',
    updated: 'Updated 2026',
    sections: [
      {
        heading: '1. Minimal Data Collection',
        body: 'We collect only the technical data strictly necessary for license verification, cloud configuration sync, and Discord ticket support.',
      },
      {
        heading: '2. End-to-End Security',
        body: 'All traffic between Ketamine Loader and our infrastructure is encrypted. We never sell, rent, or expose user data to third parties.',
      },
      {
        heading: '3. Data Removal',
        body: 'You may request deletion of your synced cloud profiles or support ticket history at any time by opening a ticket in our official Discord.',
      },
    ],
  },
};

export function LegalModal({ doc, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [doc, onClose]);

  const content = doc ? LEGAL_CONTENT[doc] : null;

  return (
    <AnimatePresence>
      {content && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl"
          role="dialog"
          aria-modal="true"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="rim-top relative max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-white/[0.1] bg-[#08080C] p-6 shadow-[0_32px_90px_rgba(0,0,0,0.85)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/[0.07] pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-white">{content.title}</h3>
                <p className="mt-1 font-mono text-[11px] text-[#7D7D85]">{content.updated}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.03] text-[#C8C3DA] transition-colors hover:border-[#7B3FE4]/50 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {content.sections.map((section) => (
                <div key={section.heading}>
                  <h4 className="font-display text-sm font-semibold text-white">
                    {section.heading}
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#8E8E93]">{section.body}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
