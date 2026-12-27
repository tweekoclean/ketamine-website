import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Ban,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  Database,
  Download,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Mail,
  Package,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Shield,
  ShieldCheck,
  Sparkles,
  Tag,
  Terminal,
  Trash2,
  Upload,
  User,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { DISCORD_URL } from '../data/products';
import { KetamineLogo } from './KetamineLogo';

type AuthMode = 'login' | 'register';
type SessionRole = 'user' | 'admin' | 'reseller';
type WorkspaceSection =
  | 'member-licenses'
  | 'member-loader'
  | 'reseller-hub'
  | 'admin-overview'
  | 'admin-products'
  | 'admin-keys'
  | 'admin-resellers'
  | 'admin-logs'
  | 'admin-loader';

interface SessionInfo {
  role: SessionRole;
  id: number;
  username: string;
}

interface UserProduct {
  pid: number;
  slug: string;
  name: string;
  description: string;
  status: string;
  version: string;
  has_file: boolean;
  key: string;
  hwid: string | null;
  key_status: string;
  label: string;
}

interface AdminProduct {
  id: number;
  slug: string;
  name: string;
  description: string;
  status: string;
  version: string;
  file_id: number | null;
  file_name: string | null;
  file_size: number | null;
}

interface AdminKey {
  id: number;
  key: string;
  product_id: number;
  product_name?: string;
  owner: string | null;
  hwid: string | null;
  banned: boolean;
  status: string;
  label: string;
  created_at: number;
  extras?: { id: number; name: string }[];
}

interface AdminReseller {
  id: number;
  username: string;
  product_name: string;
  credits: number;
  active: boolean;
}

interface AdminUser {
  id: number;
  username: string;
  email?: string | null;
  role: SessionRole;
  hwid: string | null;
  last_ip: string | null;
  keys: number;
  created_at: number;
}

interface AuditLog {
  id: number;
  ts: number;
  type: string;
  actor_type: string;
  actor: string;
  ip: string;
  hwid: string;
  detail: string;
}

interface KetamineDashboardProps {
  initialAuthMode?: AuthMode;
}

async function apiJson<T = Record<string, unknown>>(
  url: string,
  opts?: RequestInit
): Promise<{ ok: boolean; error?: string } & T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...opts,
    headers: {
      ...(opts?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(opts?.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
  return data;
}

function fmtDate(ts?: number) {
  if (!ts) return '—';
  return new Date(ts * 1000).toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function roleBadgeConfig(role: SessionRole) {
  if (role === 'admin') {
    return {
      label: 'Administrator',
      icon: Crown,
      classes: 'border-[#A77BFF]/40 bg-[#7B3FE4]/20 text-[#E5DAFF]',
    };
  }
  if (role === 'reseller') {
    return {
      label: 'Reseller',
      icon: Tag,
      classes: 'border-sky-400/35 bg-sky-500/15 text-sky-200',
    };
  }
  return {
    label: 'Member',
    icon: User,
    classes: 'border-emerald-400/30 bg-emerald-500/12 text-emerald-300',
  };
}

export function KetamineDashboard({ initialAuthMode = 'login' }: KetamineDashboardProps) {
  const [loading, setLoading] = useState(true);
  const [dbReady, setDbReady] = useState(true);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>(initialAuthMode);
  const [activeSection, setActiveSection] = useState<WorkspaceSection>('member-licenses');
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Auth form
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailCode, setEmailCode] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Member portal state (available to ALL roles)
  const [userProducts, setUserProducts] = useState<UserProduct[]>([]);
  const [hasLoader, setHasLoader] = useState(false);
  const [canDownloadLoader, setCanDownloadLoader] = useState(false);
  const [redeemInput, setRedeemInput] = useState('');

  // Admin portal state
  const [adminCounts, setAdminCounts] = useState({ users: 0, keys: 0, active: 0, products: 0 });
  const [adminProducts, setAdminProducts] = useState<AdminProduct[]>([]);
  const [adminResellers, setAdminResellers] = useState<AdminReseller[]>([]);
  const [adminKeys, setAdminKeys] = useState<AdminKey[]>([]);
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [adminLogs, setAdminLogs] = useState<AuditLog[]>([]);
  const [logTypes, setLogTypes] = useState<string[]>([]);
  const [logFilter, setLogFilter] = useState('');
  const [keyProductFilter, setKeyProductFilter] = useState('');
  const [fingerprint, setFingerprint] = useState('');
  const [pinnedHeader, setPinnedHeader] = useState('');
  const [generatedKeys, setGeneratedKeys] = useState<string[]>([]);
  const [copiedText, setCopiedText] = useState('');

  // Admin create forms
  const [newProdName, setNewProdName] = useState('');
  const [newProdSlug, setNewProdSlug] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [genProdId, setGenProdId] = useState('');
  const [genCount, setGenCount] = useState('1');
  const [genDays, setGenDays] = useState('30');
  const [genLifetime, setGenLifetime] = useState(false);
  const [newResUser, setNewResUser] = useState('');
  const [newResPass, setNewResPass] = useState('');
  const [newResProd, setNewResProd] = useState('');
  const [newResCredits, setNewResCredits] = useState('-1');

  // Reseller state
  const [resellerMe, setResellerMe] = useState<{
    username: string;
    product_name: string;
    credits: number;
  } | null>(null);
  const [resellerKeys, setResellerKeys] = useState<AdminKey[]>([]);

  useEffect(() => {
    setAuthMode(initialAuthMode);
  }, [initialAuthMode]);

  const flash = (kind: 'ok' | 'err', text: string) => {
    setNotice({ kind, text });
  };

  const copyText = (text: string, label = 'copied') => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedText(label);
    window.setTimeout(() => setCopiedText(''), 1800);
  };

  const loadUserPortal = useCallback(async () => {
    const data = await apiJson<{
      products: UserProduct[];
      has_loader: boolean;
      can_download_loader?: boolean;
    }>('/api/user/dashboard');
    if (data.ok) {
      setUserProducts(data.products || []);
      setHasLoader(Boolean(data.has_loader));
      setCanDownloadLoader(Boolean(data.can_download_loader));
    }
  }, []);

  const loadAdminPortal = useCallback(
    async (prodFilter = '', logTyp = '') => {
      const [ov, ks, us, lg] = await Promise.all([
        apiJson<{
          counts: { users: number; keys: number; active: number; products: number };
          products: AdminProduct[];
          resellers: AdminReseller[];
          fingerprint: string;
          pinned_header: string;
        }>('/api/admin/overview'),
        apiJson<{ keys: AdminKey[] }>(
          prodFilter ? `/api/admin/keys?product=${encodeURIComponent(prodFilter)}` : '/api/admin/keys'
        ),
        apiJson<{ users: AdminUser[] }>('/api/admin/users'),
        apiJson<{ logs: AuditLog[]; types: string[] }>(
          logTyp ? `/api/admin/logs?type=${encodeURIComponent(logTyp)}` : '/api/admin/logs'
        ),
      ]);
      if (ov.ok) {
        setAdminCounts(ov.counts);
        setAdminProducts(ov.products || []);
        setAdminResellers(ov.resellers || []);
        setFingerprint(ov.fingerprint || '');
        setPinnedHeader(ov.pinned_header || '');
        if (ov.products?.length && !genProdId) {
          setGenProdId(String(ov.products[0].id));
          setNewResProd(String(ov.products[0].id));
        }
      }
      if (ks.ok) setAdminKeys(ks.keys || []);
      if (us.ok) setAdminUsers(us.users || []);
      if (lg.ok) {
        setAdminLogs(lg.logs || []);
        setLogTypes(lg.types || []);
      }
    },
    [genProdId]
  );

  const loadResellerPortal = useCallback(async () => {
    const data = await apiJson<{
      me: { username: string; product_name: string; credits: number };
      keys: AdminKey[];
    }>('/api/reseller/overview');
    if (data.ok) {
      setResellerMe(data.me);
      setResellerKeys(data.keys || []);
    }
  }, []);

  const refreshSession = useCallback(
    async (pickDefaultTab = false) => {
      setLoading(true);
      try {
        const me = await apiJson<{ database_ready: boolean; session: SessionInfo | null }>(
          '/api/auth/me'
        );
        setDbReady(Boolean(me.database_ready));
        setSession(me.session || null);
        if (me.session) {
          const jobs: Promise<void>[] = [loadUserPortal()];
          if (me.session.role === 'admin') jobs.push(loadAdminPortal());
          if (me.session.role === 'reseller') jobs.push(loadResellerPortal());
          await Promise.all(jobs);

          if (pickDefaultTab) {
            if (me.session.role === 'admin') setActiveSection('admin-overview');
            else if (me.session.role === 'reseller') setActiveSection('reseller-hub');
            else setActiveSection('member-licenses');
          }
        }
      } catch {
        setDbReady(false);
        setSession(null);
      } finally {
        setLoading(false);
      }
    },
    [loadAdminPortal, loadResellerPortal, loadUserPortal]
  );

  useEffect(() => {
    refreshSession(true);
  }, [refreshSession]);

  // Support clicking the email verification button (?code=123456&email=...)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramCode = (params.get('code') || '').replace(/\D/g, '').slice(0, 6);
    const paramEmail = (params.get('email') || '').trim();
    if (paramCode || paramEmail) {
      setAuthMode('register');
      if (paramEmail) setEmail(paramEmail);
      if (paramCode) {
        setEmailCode(paramCode);
        setCodeSent(true);
        navigator.clipboard?.writeText(paramCode).catch(() => {});
        setNotice({ kind: 'ok', text: `Verification code ${paramCode} filled & copied!` });
      }
      window.history.replaceState({}, '', window.location.pathname);
    }
  }, []);

  // Keep UI synchronized with the 15-minute session expiration
  useEffect(() => {
    if (!session) return;
    const id = window.setInterval(async () => {
      const me = await apiJson<{ session: SessionInfo | null }>('/api/auth/me').catch(() => null);
      if (me?.ok && !me.session) {
        setSession(null);
        setUserProducts([]);
        setCanDownloadLoader(false);
        setNotice({ kind: 'err', text: 'Your 15-minute session expired. Please sign in again.' });
      }
    }, 60_000);
    return () => window.clearInterval(id);
  }, [session]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const id = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [resendCooldown]);

  const handleSendCode = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      flash('err', 'Enter a valid email address first');
      return;
    }
    setNotice(null);
    setSendingCode(true);
    try {
      const res = await apiJson<{ cooldown?: number; retry_after?: number; message?: string }>(
        '/api/auth/send-code',
        {
          method: 'POST',
          body: JSON.stringify({ email: cleanEmail, username: username.trim() }),
        }
      );
      if (!res.ok) {
        if (res.retry_after) setResendCooldown(res.retry_after);
        flash('err', res.error || 'Could not send verification code');
        return;
      }
      setCodeSent(true);
      setResendCooldown(res.cooldown || 45);
      flash('ok', res.message || 'Verification code sent to your email');
    } finally {
      setSendingCode(false);
    }
  };

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSubmitting(true);
    try {
      const endpoint = authMode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        authMode === 'register'
          ? { username, email, password, code: emailCode }
          : { username, password };

      const res = await apiJson<{ session?: SessionInfo }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        flash('err', res.error || 'Authentication failed');
        return;
      }

      setUsername('');
      setEmail('');
      setPassword('');
      setEmailCode('');
      setCodeSent(false);
      setResendCooldown(0);
      await refreshSession(true);
      flash(
        'ok',
        authMode === 'register'
          ? 'Account created! You can redeem your license key in the dashboard.'
          : 'Signed in successfully'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await apiJson('/api/auth/logout', { method: 'POST' });
    setSession(null);
    setGeneratedKeys([]);
    setUserProducts([]);
    flash('ok', 'Signed out');
  };

  const handleRedeem = async (e: FormEvent) => {
    e.preventDefault();
    if (!redeemInput.trim()) return;
    const res = await apiJson('/api/user/redeem', {
      method: 'POST',
      body: JSON.stringify({ key: redeemInput }),
    });
    if (!res.ok) {
      flash('err', res.error || 'Could not redeem key');
      return;
    }
    setRedeemInput('');
    flash('ok', 'License key redeemed');
    await loadUserPortal();
    if (session?.role === 'admin') await loadAdminPortal(keyProductFilter, logFilter);
  };

  const handleCreateProduct = async (e: FormEvent) => {
    e.preventDefault();
    const form = new FormData();
    form.append('name', newProdName);
    form.append('slug', newProdSlug);
    form.append('description', newProdDesc);
    const res = await apiJson('/api/admin/products', { method: 'POST', body: form });
    if (!res.ok) return flash('err', res.error || 'Failed to create product');
    setNewProdName('');
    setNewProdSlug('');
    setNewProdDesc('');
    flash('ok', 'Product created');
    await loadAdminPortal(keyProductFilter, logFilter);
  };

  const handleStatusChange = async (pid: number, status: string) => {
    const res = await apiJson(`/api/admin/products/${pid}/status`, {
      method: 'POST',
      body: JSON.stringify({ status }),
    });
    if (!res.ok) return flash('err', res.error || 'Status update failed');
    flash('ok', `Status updated to ${status}`);
    await loadAdminPortal(keyProductFilter, logFilter);
  };

  const handleDllUpload = async (pid: number, file: File, version: string) => {
    const form = new FormData();
    form.append('dll', file);
    form.append('version', version);
    const res = await apiJson<{ filename?: string }>(`/api/admin/products/${pid}/upload`, {
      method: 'POST',
      body: form,
    });
    if (!res.ok) return flash('err', res.error || 'DLL upload failed');
    flash('ok', `Uploaded ${res.filename} (AES-256-GCM encrypted in PostgreSQL)`);
    await loadAdminPortal(keyProductFilter, logFilter);
  };

  const handleImageUpload = async (pid: number, file: File) => {
    const form = new FormData();
    form.append('image', file);
    const res = await apiJson(`/api/admin/products/${pid}/image`, {
      method: 'POST',
      body: form,
    });
    if (!res.ok) return flash('err', res.error || 'Image upload failed');
    flash('ok', 'Product icon updated');
    await loadAdminPortal(keyProductFilter, logFilter);
  };

  const handleFetchTlsPin = async () => {
    const res = await apiJson<{ header?: string; cert_pin_hex?: string | null }>(
      '/api/admin/pinned-header?pin_cert=1'
    );
    if (!res.ok || !res.header) return flash('err', res.error || 'Could not fetch TLS pin');
    setPinnedHeader(res.header);
    flash(
      'ok',
      res.cert_pin_hex
        ? `Fetched live TLS SPKI pin for https://ketamine.win (${res.cert_pin_hex.slice(0, 16)}...)`
        : 'Generated PinnedKeys.h (TLS pin unavailable while offline)'
    );
  };

  const handleLoaderUpload = async (file: File) => {
    const form = new FormData();
    form.append('loader', file);
    const res = await apiJson<{ filename?: string }>('/api/admin/loader/upload', {
      method: 'POST',
      body: form,
    });
    if (!res.ok) return flash('err', res.error || 'Loader upload failed');
    flash('ok', `Uploaded ${res.filename} to PostgreSQL`);
    await Promise.all([loadAdminPortal(keyProductFilter, logFilter), loadUserPortal()]);
  };

  const handleDeleteProduct = async (pid: number, name: string) => {
    if (!window.confirm(`Delete product "${name}" and its keys?`)) return;
    const res = await apiJson(`/api/admin/products/${pid}`, { method: 'DELETE' });
    if (!res.ok) return flash('err', res.error || 'Delete failed');
    flash('ok', `Deleted ${name}`);
    await loadAdminPortal(keyProductFilter, logFilter);
  };

  const handleGenerateKeys = async (scope: 'admin' | 'reseller', e: FormEvent) => {
    e.preventDefault();
    const url = scope === 'admin' ? '/api/admin/keys/generate' : '/api/reseller/keys/generate';
    const res = await apiJson<{ keys?: string[] }>(url, {
      method: 'POST',
      body: JSON.stringify({
        product_id: Number(genProdId),
        count: Number(genCount),
        days: Number(genDays),
        lifetime: genLifetime,
      }),
    });
    if (!res.ok) return flash('err', res.error || 'Key generation failed');
    setGeneratedKeys(res.keys || []);
    flash('ok', `Generated ${res.keys?.length || 0} key(s)`);
    if (scope === 'admin') await loadAdminPortal(keyProductFilter, logFilter);
    else await loadResellerPortal();
  };

  const handleKeyAction = async (
    scope: 'admin' | 'reseller',
    keyId: number,
    action: string,
    extra: Record<string, unknown> = {}
  ) => {
    const url = scope === 'admin' ? '/api/admin/keys/action' : '/api/reseller/keys/action';
    const res = await apiJson(url, {
      method: 'POST',
      body: JSON.stringify({ key_id: keyId, action, ...extra }),
    });
    if (!res.ok) return flash('err', res.error || 'Action failed');
    flash('ok', `Applied "${action}"`);
    if (scope === 'admin') await loadAdminPortal(keyProductFilter, logFilter);
    else await loadResellerPortal();
  };

  const handleCreateReseller = async (e: FormEvent) => {
    e.preventDefault();
    const res = await apiJson('/api/admin/resellers', {
      method: 'POST',
      body: JSON.stringify({
        username: newResUser,
        password: newResPass,
        product_id: Number(newResProd),
        credits: Number(newResCredits),
      }),
    });
    if (!res.ok) return flash('err', res.error || 'Could not create reseller');
    setNewResUser('');
    setNewResPass('');
    flash('ok', 'Reseller account created');
    await loadAdminPortal(keyProductFilter, logFilter);
  };

  const handleUserRoleChange = async (uid: number, username: string, role: SessionRole) => {
    const res = await apiJson(`/api/admin/users/${uid}/role`, {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
    if (!res.ok) return flash('err', res.error || 'Could not update role');
    flash('ok', `${username} is now ${role}`);
    await loadAdminPortal(keyProductFilter, logFilter);
  };

  const handleUserResetHwid = async (uid: number, username: string) => {
    const res = await apiJson(`/api/admin/users/${uid}/reset-hwid`, {
      method: 'POST',
    });
    if (!res.ok) return flash('err', res.error || 'Could not reset HWID');
    flash('ok', `Reset HWID for ${username}`);
    await loadAdminPortal(keyProductFilter, logFilter);
  };

  const downloadPinnedHeader = () => {
    const blob = new Blob([pinnedHeader], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'PinnedKeys.h';
    a.click();
    URL.revokeObjectURL(url);
  };

  // ========================================================================= //
  // LOADING STATE                                                             //
  // ========================================================================= //
  if (loading) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-transparent pt-20 pb-16">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-6 w-6 animate-spin text-[#A77BFF]" />
          <p className="text-xs font-medium text-[#8E8E93]">Loading workspace…</p>
        </div>
      </section>
    );
  }

  // ========================================================================= //
  // AUTH PORTAL — COMPACT MINIMALIST LOGIN & REGISTER                         //
  // ========================================================================= //
  if (!session) {
    return (
      <section className="relative flex min-h-screen items-center justify-center bg-transparent px-4 pt-20 pb-12">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full max-w-[400px]"
        >
          {/* Subtle violet studio halo */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(123,63,228,0.26)_0%,transparent_70%)] blur-2xl"
          />

          <div className="rim-top relative overflow-hidden rounded-3xl border border-white/[0.09] bg-[#08070F]/88 p-7 shadow-[0_32px_90px_rgba(0,0,0,0.85)] backdrop-blur-2xl sm:p-8">
            {/* Compact Centered Brand Lockup */}
            <div className="mb-6 flex flex-col items-center text-center">
              <KetamineLogo size={50} floating />
              <h1 className="mt-4 font-display text-xl font-bold tracking-[-0.025em] text-white">
                <span>{authMode === 'login' ? 'Sign in to Ketamine' : 'Create account'}</span>
              </h1>
              <p className="mt-1 text-xs text-[#8E8E9A]">
                <span>
                  {authMode === 'login'
                    ? 'Enter your credentials to continue.'
                    : 'Verify your email to create your account.'}
                </span>
              </p>
            </div>

            {/* Minimal 2-Tab Switcher: Sign In / Register */}
            <div className="relative mb-6 grid grid-cols-2 rounded-xl border border-white/[0.08] bg-black/55 p-1">
              {(
                [
                  { id: 'login', label: 'Sign In' },
                  { id: 'register', label: 'Register' },
                ] as const
              ).map((tab) => {
                const active = authMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setAuthMode(tab.id);
                      setNotice(null);
                    }}
                    className={`relative z-10 rounded-lg py-2 text-xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#A77BFF]/50 ${
                      active ? 'text-white' : 'text-[#8E8E9A] hover:text-white'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="ketamineAuthPill"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                        className="absolute inset-0 -z-10 rounded-lg bg-[#7B3FE4] shadow-[0_4px_16px_rgba(123,63,228,0.45)]"
                      />
                    )}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {!dbReady && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-[11px] text-amber-200">
                <Database className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span>
                  PostgreSQL not connected. Link <code className="font-mono">DATABASE_URL</code> in
                  environment variables.
                </span>
              </div>
            )}

            {notice && (
              <div
                className={`mb-4 flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                  notice.kind === 'ok'
                    ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                    : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                }`}
              >
                <span>{notice.text}</span>
                <button
                  type="button"
                  onClick={() => setNotice(null)}
                  className="ml-2 opacity-75 hover:opacity-100"
                  aria-label="Dismiss"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-[#A1A1AA]">
                  <span>{authMode === 'login' ? 'Username or Email' : 'Username'}</span>
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E7A]" />
                  <input
                    type="text"
                    required
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={authMode === 'login' ? 'Username or email' : 'Username'}
                    className="w-full rounded-xl border border-white/[0.09] bg-black/55 py-2.5 pr-3.5 pl-9 text-sm text-white placeholder-[#5E5E6A] transition-all focus:border-[#8B52F2] focus:bg-black/75 focus:ring-2 focus:ring-[#7B3FE4]/20 focus:outline-none"
                  />
                </div>
              </div>

              <AnimatePresence initial={false}>
                {authMode === 'register' && (
                  <motion.div
                    key="reg-email"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <label className="mb-1.5 block text-[11px] font-medium text-[#A1A1AA]">
                      Email
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E7A]" />
                        <input
                          type="email"
                          required
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full rounded-xl border border-white/[0.09] bg-black/55 py-2.5 pr-3 pl-9 text-sm text-white placeholder-[#5E5E6A] transition-all focus:border-[#8B52F2] focus:bg-black/75 focus:ring-2 focus:ring-[#7B3FE4]/20 focus:outline-none"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={handleSendCode}
                        disabled={sendingCode || resendCooldown > 0 || !dbReady}
                        className="shrink-0 rounded-xl border border-[#8B52F2]/45 bg-[#7B3FE4]/18 px-3.5 py-2.5 text-xs font-semibold text-[#E5DAFF] transition-all hover:bg-[#7B3FE4]/35 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <span>
                          {sendingCode
                            ? 'Sending…'
                            : resendCooldown > 0
                              ? `${resendCooldown}s`
                              : codeSent
                                ? 'Resend'
                                : 'Send Code'}
                        </span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div>
                <label className="mb-1.5 block text-[11px] font-medium text-[#A1A1AA]">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6E6E7A]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={authMode === 'register' ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/[0.09] bg-black/55 py-2.5 pr-10 pl-9 text-sm text-white placeholder-[#5E5E6A] transition-all focus:border-[#8B52F2] focus:bg-black/75 focus:ring-2 focus:ring-[#7B3FE4]/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 text-[#6E6E7A] transition-colors hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>

              <AnimatePresence initial={false}>
                {authMode === 'register' && (
                  <motion.div
                    key="reg-code"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <label className="mb-1.5 block text-[11px] font-medium text-[#A1A1AA]">
                      Verification Code
                    </label>
                    <div className="relative">
                      <ShieldCheck className="pointer-events-none absolute top-1/2 left-3.5 h-3.5 w-3.5 -translate-y-1/2 text-[#A77BFF]" />
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        required
                        value={emailCode}
                        onPaste={(e) => {
                          const pasted = e.clipboardData.getData('text');
                          const digits = pasted.replace(/\D/g, '').slice(0, 6);
                          if (digits) {
                            e.preventDefault();
                            setEmailCode(digits);
                          }
                        }}
                        onChange={(e) => setEmailCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        placeholder="6-digit code from email"
                        className="w-full rounded-xl border border-white/[0.09] bg-black/55 py-2.5 pr-3.5 pl-9 font-mono text-sm tracking-[0.2em] text-white placeholder:font-sans placeholder:tracking-normal placeholder:text-[#5E5E6A] transition-all focus:border-[#8B52F2] focus:bg-black/75 focus:ring-2 focus:ring-[#7B3FE4]/20 focus:outline-none"
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="submit"
                disabled={submitting || !dbReady}
                className="btn-sheen mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#7B3FE4] py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(123,63,228,0.4)] transition-all hover:bg-[#8B52F2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>
                  {submitting
                    ? 'Authenticating…'
                    : authMode === 'register'
                      ? 'Create Account'
                      : 'Sign In'}
                </span>
                {!submitting && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-center border-t border-white/[0.07] pt-4 text-xs text-[#7D7D8A]">
              <span>Forgot your password?</span>
              <a
                href={DISCORD_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-1.5 inline-flex items-center gap-0.5 font-semibold text-[#A77BFF] transition-colors hover:text-white"
              >
                <span>Discord</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </motion.div>
      </section>
    );
  }

  // ========================================================================= //
  // AUTHENTICATED ROLE-AWARE WORKSPACE (MEMBER + ROLE PERMISSIONS)            //
  // ========================================================================= //
  const badge = roleBadgeConfig(session.role);
  const BadgeIcon = badge.icon;

  const memberNav: { id: WorkspaceSection; label: string; icon: typeof KeyRound; count?: number }[] = [
    { id: 'member-licenses', label: 'My Licenses', icon: KeyRound, count: userProducts.length },
    { id: 'member-loader', label: 'Loader & Redeem', icon: Download },
  ];

  const resellerNav: { id: WorkspaceSection; label: string; icon: typeof Sparkles; count?: string }[] =
    session.role === 'reseller'
      ? [
          {
            id: 'reseller-hub',
            label: 'Reseller Hub',
            icon: Tag,
            count: resellerMe?.credits === -1 ? '∞' : String(resellerMe?.credits ?? 0),
          },
        ]
      : [];

  const adminNav: { id: WorkspaceSection; label: string; icon: typeof LayoutDashboard }[] =
    session.role === 'admin'
      ? [
          { id: 'admin-overview', label: 'Overview', icon: LayoutDashboard },
          { id: 'admin-products', label: 'Products & Builds', icon: Package },
          { id: 'admin-keys', label: 'License Keys', icon: Layers },
          { id: 'admin-resellers', label: 'Resellers', icon: UserPlus },
          { id: 'admin-logs', label: 'Users & Logs', icon: ScrollText },
          { id: 'admin-loader', label: 'Loader & Pinning', icon: Shield },
        ]
      : [];

  const allNavFlat = [...memberNav, ...resellerNav, ...adminNav];

  return (
    <section className="min-h-screen bg-transparent pt-24 pb-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Global Notice */}
        <AnimatePresence>
          {notice && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className={`mb-5 flex items-center justify-between rounded-2xl border px-4 py-3 text-xs font-medium backdrop-blur-xl ${
                notice.kind === 'ok'
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="ml-3 opacity-70 hover:opacity-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Section Switcher */}
        <div className="mb-5 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {allNavFlat.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveSection(item.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-all ${
                  active
                    ? 'border-[#8B52F2]/60 bg-[#7B3FE4] text-white shadow-[0_6px_18px_rgba(123,63,228,0.35)]'
                    : 'border-white/[0.08] bg-[#08070F]/85 text-[#9A9AA4]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          {/* ===============================================================
              LEFT SIDEBAR (USER PROFILE + ROLE-BASED NAV GROUPS)
          =============================================================== */}
          <aside className="hidden w-64 shrink-0 lg:sticky lg:top-24 lg:block">
            <div className="rim-top overflow-hidden rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-4 shadow-[0_28px_80px_rgba(0,0,0,0.65)] backdrop-blur-2xl">
              {/* Identity Card */}
              <div className="rounded-2xl border border-white/[0.07] bg-gradient-to-br from-[#140E26]/80 to-[#090811]/90 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#8B52F2] to-[#5B21B6] font-display text-base font-bold text-white shadow-[0_8px_24px_rgba(123,63,228,0.45)]">
                    {session.username.slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-display text-sm font-bold text-white">
                      {session.username}
                    </p>
                    <span
                      className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.classes}`}
                    >
                      <BadgeIcon className="h-2.5 w-2.5" />
                      {badge.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Member Group (Always accessible to every role) */}
              <div className="mt-5">
                <p className="px-3 text-[10px] font-semibold tracking-[0.16em] text-[#6E6E7A] uppercase">
                  Member
                </p>
                <div className="mt-2 space-y-1">
                  {memberNav.map((item) => {
                    const Icon = item.icon;
                    const active = activeSection === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setActiveSection(item.id)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                          active
                            ? 'bg-[#7B3FE4]/20 text-white shadow-[inset_0_0_0_1px_rgba(167,123,255,0.35)]'
                            : 'text-[#9A9AA4] hover:bg-white/[0.04] hover:text-white'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={`h-4 w-4 ${active ? 'text-[#C4B5FD]' : 'text-[#7D7D8A]'}`}
                          />
                          {item.label}
                        </span>
                        {typeof item.count === 'number' && (
                          <span className="rounded-full bg-white/[0.07] px-2 py-0.5 text-[10px] tabular-nums text-[#CFCBE0]">
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reseller Group (Unlocked by Reseller role) */}
              {resellerNav.length > 0 && (
                <div className="mt-5 border-t border-white/[0.07] pt-5">
                  <p className="px-3 text-[10px] font-semibold tracking-[0.16em] text-sky-400/80 uppercase">
                    Reseller
                  </p>
                  <div className="mt-2 space-y-1">
                    {resellerNav.map((item) => {
                      const Icon = item.icon;
                      const active = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveSection(item.id)}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                            active
                              ? 'bg-[#7B3FE4]/20 text-white shadow-[inset_0_0_0_1px_rgba(167,123,255,0.35)]'
                              : 'text-[#9A9AA4] hover:bg-white/[0.04] hover:text-white'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon
                              className={`h-4 w-4 ${active ? 'text-[#C4B5FD]' : 'text-[#7D7D8A]'}`}
                            />
                            {item.label}
                          </span>
                          {item.count && (
                            <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[10px] text-sky-300">
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Admin Group (Unlocked by Admin role) */}
              {adminNav.length > 0 && (
                <div className="mt-5 border-t border-white/[0.07] pt-5">
                  <p className="px-3 text-[10px] font-semibold tracking-[0.16em] text-[#A77BFF] uppercase">
                    Administration
                  </p>
                  <div className="mt-2 space-y-1">
                    {adminNav.map((item) => {
                      const Icon = item.icon;
                      const active = activeSection === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveSection(item.id)}
                          className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-semibold transition-all ${
                            active
                              ? 'bg-[#7B3FE4]/20 text-white shadow-[inset_0_0_0_1px_rgba(167,123,255,0.35)]'
                              : 'text-[#9A9AA4] hover:bg-white/[0.04] hover:text-white'
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 ${active ? 'text-[#C4B5FD]' : 'text-[#7D7D8A]'}`}
                          />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Bottom Actions */}
              <div className="mt-6 space-y-1.5 border-t border-white/[0.07] pt-4">
                <a
                  href={DISCORD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[#9A9AA4] transition-colors hover:bg-white/[0.04] hover:text-white"
                >
                  <span>Discord Support</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-[#A77BFF]" />
                </a>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-rose-300/85 transition-colors hover:bg-rose-500/10 hover:text-rose-200"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          </aside>

          {/* ===============================================================
              MAIN WORKSPACE CONTENT
          =============================================================== */}
          <div className="min-w-0 flex-1 space-y-6">
            {/* Compact Mobile Account Bar */}
            <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-4 backdrop-blur-xl lg:hidden">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#8B52F2] to-[#5B21B6] font-display text-sm font-bold text-white">
                  {session.username.slice(0, 1).toUpperCase()}
                </div>
                <div>
                  <p className="font-display text-sm font-bold text-white">{session.username}</p>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.classes}`}
                  >
                    <BadgeIcon className="h-2.5 w-2.5" />
                    {badge.label}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-xs font-medium text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>

            {/* =============================================================
                MEMBER SECTION 1: MY LICENSES (ALL ROLES)
            ============================================================= */}
            {activeSection === 'member-licenses' && (
              <div className="space-y-6">
                <div className="rim-top relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#120C22]/90 via-[#090812]/90 to-[#08070F]/90 p-6 backdrop-blur-2xl sm:p-7">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 right-0 h-56 w-56 rounded-full bg-[radial-gradient(circle,rgba(123,63,228,0.28)_0%,transparent_70%)] blur-2xl"
                  />
                  <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.16em] text-[#A77BFF] uppercase">
                        Member Workspace
                      </p>
                      <h1 className="mt-1 font-display text-2xl font-bold tracking-[-0.025em] text-white sm:text-3xl">
                        Welcome back, {session.username}
                      </h1>
                      <p className="mt-1 text-sm text-[#9898A6]">
                        Manage your active subscriptions, copy license keys, and launch Ketamine
                        Loader.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      {hasLoader && canDownloadLoader && (
                        <a
                          href="/download/loader"
                          className="btn-sheen inline-flex items-center gap-2 rounded-xl bg-[#7B3FE4] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(123,63,228,0.4)] hover:bg-[#8B52F2]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download Loader</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setActiveSection('member-loader')}
                        className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#7B3FE4]/60 hover:bg-[#7B3FE4]/15"
                      >
                        <KeyRound className="h-3.5 w-3.5 text-[#A77BFF]" />
                        <span>Redeem Key</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Member Quick Stats */}
                <div className="grid gap-4 sm:grid-cols-3">
                  <div className="rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-5 backdrop-blur-xl">
                    <p className="text-xs font-medium text-[#8E8E9A]">Active Licenses</p>
                    <p className="mt-2 font-display text-2xl font-bold tabular-nums text-white">
                      {userProducts.filter((p) => p.key_status === 'active').length}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-5 backdrop-blur-xl">
                    <p className="text-xs font-medium text-[#8E8E9A]">Account Role</p>
                    <p className="mt-2 font-display text-2xl font-bold text-[#D6C2FF]">
                      {badge.label}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-5 backdrop-blur-xl">
                    <p className="text-xs font-medium text-[#8E8E9A]">Loader Access</p>
                    {canDownloadLoader ? (
                      <p className="mt-2 flex items-center gap-2 font-display text-2xl font-bold text-emerald-400">
                        <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                        Unlocked
                      </p>
                    ) : (
                      <p className="mt-2 flex items-center gap-2 font-display text-2xl font-bold text-amber-300">
                        <Lock className="h-5 w-5" />
                        License Required
                      </p>
                    )}
                  </div>
                </div>

                {/* License Cards Grid */}
                <div className="grid gap-4 md:grid-cols-2">
                  {userProducts.map((p) => (
                    <div
                      key={`${p.pid}-${p.key}`}
                      className="group relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#08070F]/88 p-5 backdrop-blur-xl transition-all hover:border-[#7B3FE4]/45"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3.5">
                          <img
                            src={`/media/product/${p.pid}`}
                            alt={p.name}
                            className="h-12 w-12 shrink-0 rounded-xl border border-white/[0.1] bg-black object-cover"
                          />
                          <div>
                            <h2 className="font-display text-base font-bold text-white">
                              {p.name}
                            </h2>
                            <p className="mt-0.5 text-xs font-medium text-[#7D7D8A]">
                              v{p.version} · {p.status.toUpperCase()}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                            p.key_status === 'active'
                              ? 'border border-emerald-500/25 bg-emerald-500/12 text-emerald-300'
                              : 'border border-rose-500/25 bg-rose-500/12 text-rose-300'
                          }`}
                        >
                          {p.label}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/50 px-3.5 py-2.5 font-mono text-xs">
                        <span className="truncate text-[#D6C2FF]">{p.key}</span>
                        <button
                          type="button"
                          onClick={() => copyText(p.key, p.key)}
                          className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 font-sans text-[11px] font-semibold text-[#9A9AA4] transition-colors hover:bg-white/[0.06] hover:text-white"
                        >
                          {copiedText === p.key ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      <p className="mt-3 text-xs text-[#6E6E7A]">
                        HWID:{' '}
                        <span className="font-mono text-[#A1A1AA]">
                          {p.hwid ? `${p.hwid.slice(0, 18)}…` : 'Binds on first loader login'}
                        </span>
                      </p>
                    </div>
                  ))}

                  {userProducts.length === 0 && (
                    <div className="col-span-full flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/[0.12] bg-[#08070F]/65 px-6 py-14 text-center backdrop-blur-xl">
                      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#A77BFF]/30 bg-[#7B3FE4]/15 text-[#C4B5FD]">
                        <KeyRound className="h-5 w-5" />
                      </div>
                      <h3 className="mt-4 font-display text-lg font-bold text-white">
                        No active licenses yet
                      </h3>
                      <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-[#8E8E9A]">
                        Redeem a Ketamine license key to bind a supported game to your account and
                        unlock instant loader access.
                      </p>
                      <button
                        type="button"
                        onClick={() => setActiveSection('member-loader')}
                        className="btn-sheen mt-5 inline-flex items-center gap-2 rounded-xl bg-[#7B3FE4] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>Redeem a Key</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* =============================================================
                MEMBER SECTION 2: LOADER DOWNLOAD & KEY REDEMPTION (ALL ROLES)
            ============================================================= */}
            {activeSection === 'member-loader' && (
              <div className="space-y-6">
                {/* Loader Download Hero Card */}
                <div className="rim-top relative overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#140D27]/90 via-[#090812]/92 to-[#07060D]/95 p-6 backdrop-blur-2xl sm:p-8">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-20 -right-10 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(123,63,228,0.34)_0%,transparent_70%)] blur-2xl"
                  />
                  <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A77BFF]/30 bg-[#7B3FE4]/15 px-3 py-1 text-[11px] font-semibold text-[#D6C2FF]">
                        <Sparkles className="h-3 w-3" />
                        Official Desktop Client
                      </span>
                      <h2 className="mt-3 font-display text-2xl font-bold text-white">
                        KetamineLoader.exe
                      </h2>
                      <p className="mt-1.5 max-w-md text-sm text-[#9898A6]">
                        Signed desktop client for Windows 10 & 11 (x64). Streams encrypted builds
                        directly in memory with silent cloud updates.
                      </p>
                    </div>

                    {hasLoader && canDownloadLoader ? (
                      <a
                        href="/download/loader"
                        className="btn-sheen inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#7B3FE4] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_12px_32px_rgba(123,63,228,0.45)] hover:bg-[#8B52F2]"
                      >
                        <Download className="h-4 w-4" />
                        <span>Download Loader</span>
                      </a>
                    ) : !canDownloadLoader ? (
                      <div className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-3 text-xs font-semibold text-amber-200">
                        <Lock className="h-4 w-4 text-amber-300" />
                        <span>Active License Required</span>
                      </div>
                    ) : (
                      <span className="rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-2.5 text-xs text-[#8E8E9A]">
                        Build uploading soon
                      </span>
                    )}
                  </div>

                  {/* Quick 3-step launch strip */}
                  <div className="relative z-10 mt-7 grid gap-3 border-t border-white/[0.08] pt-6 sm:grid-cols-3">
                    {[
                      { icon: Download, title: '1. Launch Loader', desc: 'Run KetamineLoader.exe as Administrator.' },
                      { icon: User, title: '2. Sign In', desc: 'Log in with your Ketamine website username (or email) and password.' },
                      { icon: Play, title: '3. Start Game', desc: 'Launch your title and press INSERT for the menu.' },
                    ].map((s) => (
                      <div
                        key={s.title}
                        className="flex items-start gap-3 rounded-2xl border border-white/[0.06] bg-black/35 p-4"
                      >
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#7B3FE4]/15 text-[#C4B5FD]">
                          <s.icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-white">{s.title}</p>
                          <p className="mt-0.5 text-[11px] text-[#8E8E9A]">{s.desc}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Redeem License Key Card */}
                <form
                  onSubmit={handleRedeem}
                  className="rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-6 backdrop-blur-xl sm:p-7"
                >
                  <h3 className="font-display text-lg font-bold text-white">Redeem a License Key</h3>
                  <p className="mt-1 text-xs text-[#8E8E9A]">
                    Bind a new license key to your account. Time starts upon first loader activation.
                  </p>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <KeyRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#A77BFF]" />
                      <input
                        type="text"
                        value={redeemInput}
                        onChange={(e) => setRedeemInput(e.target.value)}
                        placeholder="KEY-XXXX-XXXX-XXXX-XXXX"
                        className="w-full rounded-xl border border-white/[0.1] bg-black/55 py-3 pr-4 pl-10 font-mono text-xs text-white uppercase placeholder-[#6E6E77] focus:border-[#8B52F2] focus:ring-2 focus:ring-[#7B3FE4]/25 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="btn-sheen inline-flex items-center justify-center gap-2 rounded-xl bg-[#7B3FE4] px-6 py-3 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Activate Key</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* =============================================================
                RESELLER HUB (UNLOCKED FOR RESELLER ROLE)
            ============================================================= */}
            {activeSection === 'reseller-hub' && session.role === 'reseller' && (
              <div className="space-y-6">
                <div className="rim-top rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#0F1326]/90 via-[#090812]/90 to-[#08070F]/90 p-6 backdrop-blur-xl">
                  <p className="text-[11px] font-semibold tracking-[0.16em] text-sky-400 uppercase">
                    Reseller Hub · {resellerMe?.product_name}
                  </p>
                  <h1 className="mt-1 font-display text-2xl font-bold text-white">
                    {resellerMe?.credits === -1
                      ? 'Unlimited Key Credits'
                      : `${resellerMe?.credits ?? 0} Credits Remaining`}
                  </h1>
                  <p className="mt-1 text-sm text-[#8E8E9A]">
                    Generate and manage customer keys scoped to your assigned product.
                  </p>
                </div>

                <form
                  onSubmit={(e) => handleGenerateKeys('reseller', e)}
                  className="grid gap-3 rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-5 backdrop-blur-xl sm:grid-cols-4"
                >
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#8E8E9A]">
                      Count
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={genCount}
                      onChange={(e) => setGenCount(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-black/55 px-3 py-2.5 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#8E8E9A]">
                      Duration (days)
                    </label>
                    <input
                      type="number"
                      min={0}
                      disabled={genLifetime}
                      value={genDays}
                      onChange={(e) => setGenDays(e.target.value)}
                      className="w-full rounded-xl border border-white/[0.1] bg-black/55 px-3 py-2.5 text-xs text-white disabled:opacity-40"
                    />
                  </div>
                  <label className="flex items-center gap-2 self-end rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2.5 text-xs font-medium text-[#D1D1D6]">
                    <input
                      type="checkbox"
                      checked={genLifetime}
                      onChange={(e) => setGenLifetime(e.target.checked)}
                    />
                    <span>Lifetime</span>
                  </label>
                  <button
                    type="submit"
                    className="btn-sheen self-end rounded-xl bg-[#7B3FE4] py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                  >
                    Generate Keys
                  </button>
                </form>

                {generatedKeys.length > 0 && (
                  <div className="rounded-2xl border border-[#7B3FE4]/40 bg-[#100C1E]/90 p-5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#D6C2FF]">Generated Keys</span>
                      <button
                        type="button"
                        onClick={() => copyText(generatedKeys.join('\n'), 'gen-keys')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#7B3FE4] px-3 py-1 text-xs font-semibold text-white"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedText === 'gen-keys' ? 'Copied!' : 'Copy All'}</span>
                      </button>
                    </div>
                    <pre className="max-h-40 overflow-y-auto font-mono text-xs text-white">
                      {generatedKeys.join('\n')}
                    </pre>
                  </div>
                )}

                <div className="overflow-x-auto rounded-3xl border border-white/[0.08] bg-[#08070F]/88 backdrop-blur-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.07] text-[11px] font-semibold text-[#7D7D85] uppercase">
                      <tr>
                        <th className="px-5 py-3.5">Key</th>
                        <th className="px-5 py-3.5">Owner</th>
                        <th className="px-5 py-3.5">Time</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {resellerKeys.map((k) => (
                        <tr key={k.id} className="hover:bg-white/[0.02]">
                          <td className="px-5 py-3.5 font-mono text-[#D6C2FF]">{k.key}</td>
                          <td className="px-5 py-3.5 text-[#A1A1AA]">{k.owner || 'Unclaimed'}</td>
                          <td className="px-5 py-3.5 font-medium tabular-nums text-[#D1D1D6]">
                            {k.label}
                          </td>
                          <td className="px-5 py-3.5 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleKeyAction('reseller', k.id, 'resethwid')}
                                className="rounded-lg border border-white/[0.1] px-2.5 py-1 text-[11px] font-medium hover:border-[#7B3FE4]"
                              >
                                Reset HWID
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleKeyAction('reseller', k.id, 'extend', { days: 7 })
                                }
                                className="rounded-lg border border-white/[0.1] px-2.5 py-1 text-[11px] font-medium hover:border-[#7B3FE4]"
                              >
                                +7d
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleKeyAction('reseller', k.id, k.banned ? 'unban' : 'ban')
                                }
                                className="rounded-lg border border-rose-500/30 px-2.5 py-1 text-[11px] font-medium text-rose-300"
                              >
                                {k.banned ? 'Unban' : 'Ban'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* =============================================================
                ADMIN: OVERVIEW (UNLOCKED FOR ADMIN ROLE)
            ============================================================= */}
            {activeSection === 'admin-overview' && session.role === 'admin' && (
              <div className="space-y-6">
                <div className="rim-top flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/[0.08] bg-gradient-to-br from-[#140D27]/90 via-[#090812]/92 to-[#08070F]/92 p-6 backdrop-blur-2xl sm:p-7">
                  <div>
                    <p className="text-[11px] font-semibold tracking-[0.16em] text-[#A77BFF] uppercase">
                      Administration · https://ketamine.win
                    </p>
                    <h1 className="mt-1 font-display text-2xl font-bold text-white sm:text-3xl">
                      Licensing & Distribution Control
                    </h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadAdminPortal(keyProductFilter, logFilter)}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition-all hover:border-[#7B3FE4]/60 hover:bg-[#7B3FE4]/15"
                  >
                    <RefreshCw className="h-3.5 w-3.5 text-[#A77BFF]" />
                    <span>Refresh Data</span>
                  </button>
                </div>

                {/* Elevated KPI Cards */}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {[
                    { label: 'Products', value: adminCounts.products, icon: Package },
                    { label: 'Total Keys', value: adminCounts.keys, icon: KeyRound },
                    { label: 'Active Keys', value: adminCounts.active, icon: CheckCircle2 },
                    { label: 'Registered Users', value: adminCounts.users, icon: Users },
                  ].map((kpi) => (
                    <div
                      key={kpi.label}
                      className="rounded-2xl border border-white/[0.08] bg-[#08070F]/88 p-5 backdrop-blur-xl"
                    >
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-medium text-[#8E8E9A]">{kpi.label}</p>
                        <kpi.icon className="h-4 w-4 text-[#A77BFF]" />
                      </div>
                      <p className="mt-3 font-display text-3xl font-bold tabular-nums text-white">
                        {kpi.value}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Quick Admin Actions + Live Product Snapshot */}
                <div className="grid gap-6 lg:grid-cols-12">
                  <div className="rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-6 backdrop-blur-xl lg:col-span-7">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="font-display text-base font-bold text-white">
                        Product Status Snapshot
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveSection('admin-products')}
                        className="text-xs font-semibold text-[#A77BFF] hover:text-white"
                      >
                        Manage all →
                      </button>
                    </div>
                    <div className="space-y-2.5">
                      {adminProducts.map((p) => (
                        <div
                          key={p.id}
                          className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={`/media/product/${p.id}`}
                              alt={p.name}
                              className="h-9 w-9 rounded-lg border border-white/[0.1] bg-black object-cover"
                            />
                            <div>
                              <p className="text-sm font-semibold text-white">{p.name}</p>
                              <p className="text-[11px] text-[#7D7D8A]">
                                v{p.version} · {p.file_name ? p.file_name : 'No DLL uploaded'}
                              </p>
                            </div>
                          </div>
                          <span className="rounded-full border border-emerald-500/25 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300 uppercase">
                            {p.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-6 backdrop-blur-xl lg:col-span-5">
                    <h2 className="font-display text-base font-bold text-white">Quick Actions</h2>
                    <p className="mt-1 text-xs text-[#8E8E9A]">
                      Jump directly to common administrative workflows.
                    </p>
                    <div className="mt-4 space-y-2.5">
                      {[
                        {
                          label: 'Generate License Keys',
                          desc: 'Mint single or batch keys with multi-product grants.',
                          target: 'admin-keys' as WorkspaceSection,
                          icon: KeyRound,
                        },
                        {
                          label: 'Upload Encrypted DLL Build',
                          desc: 'Update product versions, status, and loader icons.',
                          target: 'admin-products' as WorkspaceSection,
                          icon: Upload,
                        },
                        {
                          label: 'Export PinnedKeys.h & Loader',
                          desc: 'Fetch live TLS pin and publish KetamineLoader.exe.',
                          target: 'admin-loader' as WorkspaceSection,
                          icon: Shield,
                        },
                      ].map((a) => (
                        <button
                          key={a.label}
                          type="button"
                          onClick={() => setActiveSection(a.target)}
                          className="group flex w-full items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-3.5 text-left transition-all hover:border-[#7B3FE4]/50 hover:bg-[#7B3FE4]/10"
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#7B3FE4]/15 text-[#C4B5FD]">
                              <a.icon className="h-4 w-4" />
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-white">{a.label}</p>
                              <p className="mt-0.5 text-[11px] text-[#8E8E9A]">{a.desc}</p>
                            </div>
                          </div>
                          <ArrowRight className="h-4 w-4 shrink-0 text-[#6E6E7A] transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* =============================================================
                ADMIN: PRODUCTS & DLL UPLOADS
            ============================================================= */}
            {activeSection === 'admin-products' && session.role === 'admin' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleCreateProduct}
                  className="grid gap-3 rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-5 backdrop-blur-xl md:grid-cols-4"
                >
                  <input
                    required
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="Product Name"
                    className="rounded-xl border border-white/[0.1] bg-black/55 px-3.5 py-2.5 text-xs text-white"
                  />
                  <input
                    required
                    value={newProdSlug}
                    onChange={(e) => setNewProdSlug(e.target.value)}
                    placeholder="slug (e.g. rob-run)"
                    className="rounded-xl border border-white/[0.1] bg-black/55 px-3.5 py-2.5 font-mono text-xs text-white"
                  />
                  <input
                    value={newProdDesc}
                    onChange={(e) => setNewProdDesc(e.target.value)}
                    placeholder="Short description"
                    className="rounded-xl border border-white/[0.1] bg-black/55 px-3.5 py-2.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="btn-sheen inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7B3FE4] py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create Product</span>
                  </button>
                </form>

                <div className="space-y-3">
                  {adminProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#08070F]/88 p-5 backdrop-blur-xl xl:flex-row xl:items-center"
                    >
                      <div className="flex items-center gap-3.5">
                        <img
                          src={`/media/product/${p.id}`}
                          alt={p.name}
                          className="h-12 w-12 shrink-0 rounded-xl border border-white/[0.1] bg-black object-cover"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-bold text-white">
                              {p.name}
                            </h3>
                            <span className="text-xs font-medium text-[#A77BFF]">/{p.slug}</span>
                            <span className="text-xs font-medium text-[#7D7D85]">v{p.version}</span>
                          </div>
                          <p className="mt-1 text-xs text-[#8E8E93]">
                            {p.file_name
                              ? `Encrypted build: ${p.file_name} (${Math.round((p.file_size || 0) / 1024)} KB)`
                              : 'No DLL build uploaded yet'}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={p.status}
                          onChange={(e) => handleStatusChange(p.id, e.target.value)}
                          className="rounded-xl border border-white/[0.12] bg-black/70 px-3 py-2 text-xs font-medium text-white"
                        >
                          <option value="working">working (Undetected)</option>
                          <option value="testing">testing</option>
                          <option value="update">update</option>
                          <option value="outdated">outdated</option>
                        </select>

                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#E5E5EA] hover:border-[#7B3FE4]">
                          <ImagePlus className="h-3.5 w-3.5 text-[#A77BFF]" />
                          <span>Icon</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleImageUpload(p.id, file);
                              e.target.value = '';
                            }}
                          />
                        </label>

                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#7B3FE4]/50 bg-[#7B3FE4]/15 px-3 py-2 text-xs font-semibold text-[#E5DAFF] hover:bg-[#7B3FE4]/30">
                          <Upload className="h-3.5 w-3.5" />
                          <span>Upload .dll</span>
                          <input
                            type="file"
                            accept=".dll"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const ver =
                                  window.prompt('Version label for this DLL build:', p.version) ||
                                  p.version;
                                handleDllUpload(p.id, file, ver);
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20"
                          title="Delete product"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* =============================================================
                ADMIN: LICENSE KEYS
            ============================================================= */}
            {activeSection === 'admin-keys' && session.role === 'admin' && (
              <div className="space-y-5">
                <form
                  onSubmit={(e) => handleGenerateKeys('admin', e)}
                  className="grid gap-3 rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-5 backdrop-blur-xl sm:grid-cols-2 lg:grid-cols-5"
                >
                  <select
                    value={genProdId}
                    onChange={(e) => setGenProdId(e.target.value)}
                    className="rounded-xl border border-white/[0.1] bg-black/60 px-3 py-2.5 text-xs text-white"
                  >
                    {adminProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={genCount}
                    onChange={(e) => setGenCount(e.target.value)}
                    placeholder="Count"
                    className="rounded-xl border border-white/[0.1] bg-black/55 px-3 py-2.5 text-xs text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    disabled={genLifetime}
                    value={genDays}
                    onChange={(e) => setGenDays(e.target.value)}
                    placeholder="Days"
                    className="rounded-xl border border-white/[0.1] bg-black/55 px-3 py-2.5 text-xs text-white disabled:opacity-40"
                  />
                  <label className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-black/40 px-3 py-2.5 text-xs font-medium text-[#D1D1D6]">
                    <input
                      type="checkbox"
                      checked={genLifetime}
                      onChange={(e) => setGenLifetime(e.target.checked)}
                    />
                    <span>Lifetime</span>
                  </label>
                  <button
                    type="submit"
                    className="btn-sheen rounded-xl bg-[#7B3FE4] py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                  >
                    Generate Keys
                  </button>
                </form>

                {generatedKeys.length > 0 && (
                  <div className="rounded-2xl border border-[#7B3FE4]/40 bg-[#100C1E]/90 p-5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#D6C2FF]">Generated Keys</span>
                      <button
                        type="button"
                        onClick={() => copyText(generatedKeys.join('\n'), 'admin-gen')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#7B3FE4] px-3 py-1 text-xs font-semibold text-white"
                      >
                        <Copy className="h-3 w-3" />
                        <span>{copiedText === 'admin-gen' ? 'Copied!' : 'Copy All'}</span>
                      </button>
                    </div>
                    <pre className="max-h-40 overflow-y-auto font-mono text-xs text-white">
                      {generatedKeys.join('\n')}
                    </pre>
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-white">
                    Keys ({adminKeys.length})
                  </h3>
                  <select
                    value={keyProductFilter}
                    onChange={(e) => {
                      setKeyProductFilter(e.target.value);
                      loadAdminPortal(e.target.value, logFilter);
                    }}
                    className="rounded-xl border border-white/[0.1] bg-black/60 px-3 py-1.5 text-xs text-white"
                  >
                    <option value="">All products</option>
                    {adminProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto rounded-3xl border border-white/[0.08] bg-[#08070F]/88 backdrop-blur-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.07] text-[11px] font-semibold text-[#7D7D85] uppercase">
                      <tr>
                        <th className="px-4 py-3.5">Key</th>
                        <th className="px-4 py-3.5">Product</th>
                        <th className="px-4 py-3.5">Owner / HWID</th>
                        <th className="px-4 py-3.5">Time</th>
                        <th className="px-4 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {adminKeys.map((k) => (
                        <tr key={k.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3 font-mono text-[#D6C2FF]">{k.key}</td>
                          <td className="px-4 py-3 text-white">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span>{k.product_name}</span>
                              {k.extras?.map((ex) => (
                                <span
                                  key={ex.id}
                                  className="inline-flex items-center gap-1 rounded-md border border-[#7B3FE4]/40 bg-[#7B3FE4]/15 px-1.5 py-0.5 text-[11px] font-medium text-[#E5DAFF]"
                                >
                                  <span>+{ex.name}</span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleKeyAction('admin', k.id, 'delproduct', {
                                        del_product_id: ex.id,
                                      })
                                    }
                                    title={`Remove ${ex.name}`}
                                    className="hover:text-rose-300"
                                  >
                                    <X className="h-2.5 w-2.5" />
                                  </button>
                                </span>
                              ))}
                              {adminProducts.filter(
                                (p) =>
                                  p.id !== k.product_id &&
                                  !(k.extras || []).some((ex) => ex.id === p.id)
                              ).length > 0 && (
                                <select
                                  defaultValue=""
                                  onChange={(e) => {
                                    const pid = Number(e.target.value);
                                    if (pid) {
                                      handleKeyAction('admin', k.id, 'addproduct', {
                                        add_product_id: pid,
                                      });
                                    }
                                    e.target.value = '';
                                  }}
                                  className="rounded border border-white/[0.1] bg-black/60 px-1.5 py-0.5 text-[11px] font-medium text-[#A77BFF]"
                                >
                                  <option value="">+ product</option>
                                  {adminProducts
                                    .filter(
                                      (p) =>
                                        p.id !== k.product_id &&
                                        !(k.extras || []).some((ex) => ex.id === p.id)
                                    )
                                    .map((p) => (
                                      <option key={p.id} value={p.id}>
                                        {p.name}
                                      </option>
                                    ))}
                                </select>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 font-mono text-[11px] text-[#8E8E93]">
                            {k.owner || 'Unclaimed'}
                            {k.hwid ? ` · ${k.hwid.slice(0, 10)}…` : ''}
                          </td>
                          <td className="px-4 py-3 font-medium tabular-nums text-[#D1D1D6]">
                            {k.label}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleKeyAction('admin', k.id, 'resethwid')}
                                className="rounded-lg border border-white/[0.1] px-2 py-1 text-[10px] hover:border-[#7B3FE4]"
                                title="Reset HWID"
                              >
                                <RotateCcw className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleKeyAction('admin', k.id, 'reset')}
                                className="rounded-lg border border-white/[0.1] px-2 py-1 text-[11px] font-medium hover:border-[#7B3FE4]"
                                title="Full reset (unbind user, HWID & timer)"
                              >
                                Reset
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleKeyAction('admin', k.id, 'extend', { days: 7 })
                                }
                                className="rounded-lg border border-white/[0.1] px-2 py-1 text-[11px] font-medium hover:border-[#7B3FE4]"
                              >
                                +7d
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleKeyAction('admin', k.id, k.banned ? 'unban' : 'ban')
                                }
                                className="rounded-lg border border-amber-500/30 px-2 py-1 text-[10px] text-amber-300"
                                title={k.banned ? 'Unban' : 'Ban'}
                              >
                                <Ban className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleKeyAction('admin', k.id, 'delete')}
                                className="rounded-lg border border-rose-500/30 px-2 py-1 text-[10px] text-rose-300"
                                title="Delete"
                              >
                                <Trash2 className="h-3 w-3" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* =============================================================
                ADMIN: RESELLERS
            ============================================================= */}
            {activeSection === 'admin-resellers' && session.role === 'admin' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleCreateReseller}
                  className="grid gap-3 rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-5 backdrop-blur-xl md:grid-cols-5"
                >
                  <input
                    required
                    value={newResUser}
                    onChange={(e) => setNewResUser(e.target.value)}
                    placeholder="Reseller username"
                    className="rounded-xl border border-white/[0.1] bg-black/55 px-3 py-2.5 text-xs text-white"
                  />
                  <input
                    required
                    type="password"
                    value={newResPass}
                    onChange={(e) => setNewResPass(e.target.value)}
                    placeholder="Password (6+)"
                    className="rounded-xl border border-white/[0.1] bg-black/55 px-3 py-2.5 text-xs text-white"
                  />
                  <select
                    value={newResProd}
                    onChange={(e) => setNewResProd(e.target.value)}
                    className="rounded-xl border border-white/[0.1] bg-black/60 px-3 py-2.5 text-xs text-white"
                  >
                    {adminProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={newResCredits}
                    onChange={(e) => setNewResCredits(e.target.value)}
                    placeholder="Credits (-1 = inf)"
                    className="rounded-xl border border-white/[0.1] bg-black/55 px-3 py-2.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="btn-sheen rounded-xl bg-[#7B3FE4] py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                  >
                    Create Reseller
                  </button>
                </form>

                <div className="grid gap-3 md:grid-cols-2">
                  {adminResellers.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#08070F]/88 p-4"
                    >
                      <div>
                        <p className="font-display text-sm font-bold text-white">{r.username}</p>
                        <p className="text-xs text-[#8E8E93]">{r.product_name}</p>
                      </div>
                      <span className="rounded-full bg-[#7B3FE4]/20 px-3 py-1 text-xs font-semibold text-[#D6C2FF]">
                        {r.credits === -1 ? 'Unlimited' : `${r.credits} credits`}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* =============================================================
                ADMIN: USERS & AUDIT LOGS
            ============================================================= */}
            {activeSection === 'admin-logs' && session.role === 'admin' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-5 lg:col-span-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#A77BFF]" />
                    <h3 className="font-display text-sm font-bold text-white">
                      Registered Users ({adminUsers.length})
                    </h3>
                  </div>
                  <div className="max-h-96 space-y-2 overflow-y-auto">
                    {adminUsers.map((u) => {
                      const uRole: SessionRole = u.role || 'user';
                      const isSelf = session?.id === u.id;
                      return (
                        <div
                          key={u.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <p className="truncate font-semibold text-white">{u.username}</p>
                              <span className="text-[10px] font-medium text-[#8E8E9A]">
                                {u.keys} key(s)
                              </span>
                            </div>
                            <p className="truncate text-[11px] text-[#7D7D85]">
                              {u.email ? `${u.email} · ` : ''}
                              {u.last_ip || '—'} · {fmtDate(u.created_at)}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {u.hwid && (
                              <button
                                type="button"
                                onClick={() => handleUserResetHwid(u.id, u.username)}
                                className="rounded-lg border border-white/[0.1] px-2 py-1 text-[10px] text-[#C4B5FD] hover:border-[#7B3FE4]"
                                title={`Reset HWID (${u.hwid.slice(0, 12)}...)`}
                              >
                                <RotateCcw className="h-3 w-3" />
                              </button>
                            )}
                            <select
                              value={uRole}
                              disabled={isSelf}
                              onChange={(e) =>
                                handleUserRoleChange(u.id, u.username, e.target.value as SessionRole)
                              }
                              className="rounded-lg border border-white/[0.12] bg-black/60 px-2 py-1 text-[11px] font-semibold text-[#D6C2FF] disabled:opacity-50"
                              title={isSelf ? 'Current admin account' : 'Change account role'}
                            >
                              <option value="user">user</option>
                              <option value="reseller">reseller</option>
                              <option value="admin">admin</option>
                            </select>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-5 lg:col-span-7">
                  <div className="mb-4 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Terminal className="h-4 w-4 text-[#A77BFF]" />
                      <h3 className="font-display text-sm font-bold text-white">Audit Logs</h3>
                    </div>
                    <select
                      value={logFilter}
                      onChange={(e) => {
                        setLogFilter(e.target.value);
                        loadAdminPortal(keyProductFilter, e.target.value);
                      }}
                      className="rounded-xl border border-white/[0.1] bg-black/60 px-2.5 py-1 text-xs text-white"
                    >
                      <option value="">All events</option>
                      {logTypes.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="max-h-96 space-y-2 overflow-y-auto font-mono text-[11px]">
                    {adminLogs.map((l) => (
                      <div
                        key={l.id}
                        className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[#C4B5FD]">{l.type}</span>
                          <span className="text-[#6E6E77]">{fmtDate(l.ts)}</span>
                        </div>
                        <p className="mt-1 text-[#A1A1AA]">
                          {l.actor_type}:{l.actor} {l.ip ? `· ${l.ip}` : ''}{' '}
                          {l.detail ? `· ${l.detail}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* =============================================================
                ADMIN: LOADER BUILD & PINNEDKEYS.H
            ============================================================= */}
            {activeSection === 'admin-loader' && session.role === 'admin' && (
              <div className="space-y-5">
                <div className="rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-6 backdrop-blur-xl">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 text-[#A77BFF]">
                        <ShieldCheck className="h-4 w-4" />
                        <span className="text-[11px] font-semibold tracking-[0.14em] uppercase">
                          ECDSA P-256 Server Signing Key
                        </span>
                      </div>
                      <p className="mt-2 font-mono text-xs break-all text-white">{fingerprint}</p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={handleFetchTlsPin}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#7B3FE4]/50 bg-[#7B3FE4]/15 px-3.5 py-2 text-xs font-semibold text-[#E5DAFF] hover:bg-[#7B3FE4]/30"
                      >
                        <Shield className="h-3.5 w-3.5" />
                        <span>Include Live TLS Pin</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(pinnedHeader, 'pinned')}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] bg-white/[0.04] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#7B3FE4]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        <span>{copiedText === 'pinned' ? 'Copied!' : 'Copy PinnedKeys.h'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={downloadPinnedHeader}
                        className="btn-sheen inline-flex items-center gap-1.5 rounded-xl bg-[#7B3FE4] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download PinnedKeys.h</span>
                      </button>
                    </div>
                  </div>

                  <pre className="mt-4 max-h-64 overflow-x-auto rounded-2xl border border-white/[0.07] bg-black/60 p-4 font-mono text-[11px] text-[#D1D1D6]">
                    {pinnedHeader}
                  </pre>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-white/[0.08] bg-[#08070F]/88 p-6 backdrop-blur-xl">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      KetamineLoader.exe Build
                    </h3>
                    <p className="mt-1 text-xs text-[#8E8E93]">
                      Upload your compiled loader binary to serve directly from{' '}
                      <code className="font-mono text-[#D6C2FF]">/download/loader</code>.
                    </p>
                  </div>

                  <label className="btn-sheen inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#7B3FE4] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>Upload KetamineLoader.exe</span>
                    <input
                      type="file"
                      accept=".exe"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleLoaderUpload(file);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
