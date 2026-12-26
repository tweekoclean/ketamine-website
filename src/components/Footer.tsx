import { ArrowUpRight } from 'lucide-react';
import { DISCORD_URL, PRODUCTS, type Product } from '../data/products';
import { KetamineLogo } from './KetamineLogo';
import type { AppRoute } from './Navbar';
import type { LegalDocType } from './LegalModal';

interface FooterProps {
  onNavigate: (route: AppRoute, hash?: string) => void;
  onSelectProduct: (product: Product) => void;
  onOpenLegal: (doc: LegalDocType) => void;
}

export function Footer({ onNavigate, onSelectProduct, onOpenLegal }: FooterProps) {
  return (
    <footer className="relative z-10 border-t border-white/[0.08] bg-[#040308]/85 backdrop-blur-xl">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5">
            <button type="button" onClick={() => onNavigate('home')} className="inline-flex">
              <KetamineLogo size={30} showWordmark />
            </button>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#7D7D85]">
              Undetected. Unmatched. Ketamine — private gaming software with instant cloud updates
              and dedicated support.
            </p>
            <a
              href={DISCORD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#A77BFF] transition-colors hover:text-white"
            >
              <span>Discord</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-[11px] font-semibold tracking-[0.14em] text-[#63636B] uppercase">
              Navigation
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#8E8E93]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', '#overview')}
                  className="transition-colors hover:text-white"
                >
                  Overview
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', '#products')}
                  className="transition-colors hover:text-white"
                >
                  Products
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('status')}
                  className="transition-colors hover:text-white"
                >
                  Status
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', '#features')}
                  className="transition-colors hover:text-white"
                >
                  Features
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', '#faq')}
                  className="transition-colors hover:text-white"
                >
                  FAQ
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-[11px] font-semibold tracking-[0.14em] text-[#63636B] uppercase">
              Products
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#8E8E93]">
              {PRODUCTS.map((product) => (
                <li key={product.id}>
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    className="inline-flex items-center gap-2 transition-colors hover:text-white"
                  >
                    <span>{product.name}</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-[11px] font-semibold tracking-[0.14em] text-[#63636B] uppercase">
              Legal
            </h3>
            <ul className="mt-4 space-y-3 text-sm text-[#8E8E93]">
              <li>
                <a
                  href={DISCORD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 transition-colors hover:text-white"
                >
                  <span>Discord</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="transition-colors hover:text-white"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="transition-colors hover:text-white"
                >
                  Privacy Policy
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-14 flex flex-col items-center justify-between gap-4 border-t border-white/[0.08] pt-7 text-xs text-[#63636B] sm:flex-row">
          <p>© {new Date().getFullYear()} Ketamine. All rights reserved.</p>
          <button
            type="button"
            onClick={() => onNavigate('status')}
            className="flex items-center gap-2 text-xs font-medium text-[#8E8E93] transition-colors hover:text-white"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            All modules operational
          </button>
        </div>
      </div>
    </footer>
  );
}
