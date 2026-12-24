import { motion } from 'framer-motion';

interface KetamineLogoProps {
  size?: number;
  showWordmark?: boolean;
  floating?: boolean;
  className?: string;
}

/**
 * Photorealistic 3D purple ceramic pill emblem with inlaid K on clean transparency.
 */
export function KetamineLogo({
  size = 34,
  showWordmark = false,
  floating = false,
  className = '',
}: KetamineLogoProps) {
  const pillImg = (
    <img
      src="/images/ketamine-pill.png"
      alt="Ketamine 3D Pill Logo"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain drop-shadow-[0_10px_24px_rgba(123,63,228,0.48)] transition-transform duration-300 group-hover:scale-[1.06]"
    />
  );

  return (
    <span className={`group relative inline-flex items-center gap-3 select-none ${className}`}>
      {floating ? (
        <span className="relative inline-flex items-center justify-center">
          {/* Subtle studio violet ambient glow behind the floating 3D pill */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 scale-125 rounded-full bg-[radial-gradient(circle,rgba(139,82,242,0.36)_0%,transparent_70%)] blur-xl"
          />
          <motion.span
            animate={{ y: [0, -5, 0] }}
            transition={{ duration: 4.6, repeat: Infinity, ease: 'easeInOut' }}
            className="relative inline-flex"
          >
            {pillImg}
          </motion.span>
        </span>
      ) : (
        pillImg
      )}

      {showWordmark && (
        <span className="bg-gradient-to-b from-white via-[#F5F2FF] to-[#B9AED6] bg-clip-text font-display text-[15px] font-extrabold tracking-[0.24em] text-transparent">
          KETAMINE
        </span>
      )}
    </span>
  );
}
