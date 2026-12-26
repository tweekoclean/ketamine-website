import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Ban,
  Check,
  Copy,
  Database,
  Download,
  ImagePlus,
  KeyRound,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  ScrollText,
  Shield,
  ShieldCheck,
  Terminal,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { DISCORD_URL } from '../data/products';
import { KetamineLogo } from './KetamineLogo';

type AuthMode = 'login' | 'register' | 'admin' | 'reseller';
type SessionRole = 'user' | 'admin' | 'reseller';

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

export function KetamineDashboard({ initialAuthMode = 'login' }: KetamineDashboardProps) {
  const [loading, setLoading] = useState(true);
  const [dbReady, setDbReady] = useState(true);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [authMode, setAuthMode] = useState<AuthMode>(initialAuthMode);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Auth form
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [regKey, setRegKey] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // User portal state
  const [userProducts, setUserProducts] = useState<UserProduct[]>([]);
  const [hasLoader, setHasLoader] = useState(false);
  const [redeemInput, setRedeemInput] = useState('');

  // Admin portal state
  const [adminTab, setAdminTab] = useState<'products' | 'keys' | 'resellers' | 'logs' | 'loader'>('products');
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
    const data = await apiJson<{ products: UserProduct[]; has_loader: boolean }>('/api/user/dashboard');
    if (data.ok) {
      setUserProducts(data.products || []);
      setHasLoader(Boolean(data.has_loader));
    }
  }, []);

  const loadAdminPortal = useCallback(async (prodFilter = '', logTyp = '') => {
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
  }, [genProdId]);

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

  const refreshSession = useCallback(async () => {
    setLoading(true);
    try {
      const me = await apiJson<{ database_ready: boolean; session: SessionInfo | null }>('/api/auth/me');
      setDbReady(Boolean(me.database_ready));
      setSession(me.session || null);
      if (me.session?.role === 'user') await loadUserPortal();
      if (me.session?.role === 'admin') await loadAdminPortal();
      if (me.session?.role === 'reseller') await loadResellerPortal();
    } catch {
      setDbReady(false);
      setSession(null);
    } finally {
      setLoading(false);
    }
  }, [loadAdminPortal, loadResellerPortal, loadUserPortal]);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setSubmitting(true);
    try {
      const endpoint =
        authMode === 'register'
          ? '/api/auth/register'
          : authMode === 'admin'
            ? '/api/auth/admin/login'
            : authMode === 'reseller'
              ? '/api/auth/reseller/login'
              : '/api/auth/login';

      const payload =
        authMode === 'register'
          ? { username, password, key: regKey }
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
      setPassword('');
      setRegKey('');
      await refreshSession();
      flash('ok', 'Signed in successfully');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await apiJson('/api/auth/logout', { method: 'POST' });
    setSession(null);
    setGeneratedKeys([]);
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
    flash('ok', 'Product icon updated (used in website and C++ loader atlas)');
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
    await loadAdminPortal(keyProductFilter, logFilter);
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

  const downloadPinnedHeader = () => {
    const blob = new Blob([pinnedHeader], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'PinnedKeys.h';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="min-h-screen bg-transparent pt-24 pb-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        {/* Global Notice Banner */}
        {notice && (
          <div
            className={`mb-5 flex items-center justify-between rounded-xl border px-4 py-3 text-xs font-medium backdrop-blur-xl ${
              notice.kind === 'ok'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            <span>{notice.text}</span>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-[11px] font-semibold tracking-[0.06em] opacity-70 hover:opacity-100"
            >
              DISMISS
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[420px] items-center justify-center rounded-2xl border border-white/[0.08] bg-[#08070F]/80 backdrop-blur-xl">
            <RefreshCw className="h-5 w-5 animate-spin text-[#A77BFF]" />
          </div>
        ) : !session ? (
          /* =============================================================
             AUTH PORTAL (CLIENT / REGISTER / ADMIN / RESELLER)
          ============================================================= */
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto max-w-md"
          >
            <div className="rim-top overflow-hidden rounded-2xl border border-white/[0.09] bg-[#08070F]/90 p-7 shadow-[0_36px_110px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
              <div className="mb-6 flex flex-col items-center text-center">
                <KetamineLogo size={54} floating />
                <h1 className="mt-4 font-display text-2xl font-bold text-white">Ketamine Portal</h1>
                <p className="mt-1 text-xs text-[#8E8E93]">
                  Sign in to manage licenses, download the loader, or access staff panels.
                </p>
              </div>

              {!dbReady && (
                <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                  <Database className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <div>
                    <p className="font-semibold">PostgreSQL not connected yet</p>
                    <p className="mt-0.5 text-[11px] text-amber-200/80">
                      Link <code className="font-mono">DATABASE_URL</code> in Square Cloud environment
                      variables to enable live accounts, keys, and Loader API.
                    </p>
                  </div>
                </div>
              )}

              {/* Role / Mode Tabs */}
              <div className="mb-6 grid grid-cols-4 gap-1 rounded-xl border border-white/[0.08] bg-black/50 p-1">
                {(
                  [
                    { id: 'login', label: 'Client' },
                    { id: 'register', label: 'Register' },
                    { id: 'admin', label: 'Admin' },
                    { id: 'reseller', label: 'Reseller' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      setAuthMode(t.id);
                      setNotice(null);
                    }}
                    className={`rounded-lg py-2 text-[11px] font-semibold transition-colors ${
                      authMode === t.id
                        ? 'bg-[#7B3FE4] text-white'
                        : 'text-[#8E8E93] hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.1em] text-[#8E8E93] uppercase">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder={authMode === 'admin' ? 'admin' : 'Enter username'}
                    className="w-full rounded-xl border border-white/[0.1] bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder-[#5E5E66] focus:border-[#7B3FE4] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.1em] text-[#8E8E93] uppercase">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full rounded-xl border border-white/[0.1] bg-black/50 px-3.5 py-2.5 text-sm text-white placeholder-[#5E5E66] focus:border-[#7B3FE4] focus:outline-none"
                  />
                </div>

                {authMode === 'register' && (
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.1em] text-[#8E8E93] uppercase">
                      License Key
                    </label>
                    <input
                      type="text"
                      required
                      value={regKey}
                      onChange={(e) => setRegKey(e.target.value)}
                      placeholder="KEY-XXXX-XXXX-XXXX-XXXX"
                      className="w-full rounded-xl border border-white/[0.1] bg-black/50 px-3.5 py-2.5 font-mono text-xs text-white uppercase placeholder-[#5E5E66] focus:border-[#7B3FE4] focus:outline-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || !dbReady}
                  className="btn-sheen mt-2 w-full rounded-xl bg-[#7B3FE4] py-3 text-sm font-semibold text-white transition-all hover:bg-[#8B52F2] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitting
                    ? 'Authenticating...'
                    : authMode === 'register'
                      ? 'Create Account & Redeem Key'
                      : `Sign In (${authMode})`}
                </button>
              </form>

              <p className="mt-5 text-center text-xs text-[#6E6E77]">
                Need a license key?{' '}
                <a
                  href={DISCORD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#A77BFF] hover:text-white"
                >
                  Discord
                </a>
              </p>
            </div>
          </motion.div>
        ) : session.role === 'user' ? (
          /* =============================================================
             CLIENT DASHBOARD (AUTHENTICATED USER)
          ============================================================= */
          <div className="space-y-6">
            <div className="rim-top flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-6 backdrop-blur-xl">
              <div className="flex items-center gap-4">
                <KetamineLogo size={42} />
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#A77BFF] uppercase">
                    Client Dashboard
                  </p>
                  <h1 className="font-display text-2xl font-bold text-white">
                    Welcome, {session.username}
                  </h1>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {hasLoader && (
                  <a
                    href="/download/loader"
                    className="btn-sheen inline-flex items-center gap-2 rounded-xl bg-[#7B3FE4] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download KetamineLoader.exe</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-[#D1D1D6] hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {/* Redeem Another Key */}
            <form
              onSubmit={handleRedeem}
              className="flex flex-col gap-3 rounded-2xl border border-white/[0.08] bg-[#08070F]/80 p-5 backdrop-blur-xl sm:flex-row"
            >
              <input
                type="text"
                value={redeemInput}
                onChange={(e) => setRedeemInput(e.target.value)}
                placeholder="Redeem another license key (KEY-XXXX-XXXX-XXXX-XXXX)..."
                className="flex-1 rounded-xl border border-white/[0.1] bg-black/50 px-4 py-2.5 font-mono text-xs text-white uppercase placeholder-[#6E6E77] focus:border-[#7B3FE4] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#7B3FE4] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>Redeem Key</span>
              </button>
            </form>

            {/* User Licenses */}
            <div className="grid gap-4 md:grid-cols-2">
              {userProducts.map((p) => (
                <div
                  key={`${p.pid}-${p.key}`}
                  className="rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-5 backdrop-blur-xl"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-white">{p.name}</h2>
                      <p className="text-xs font-medium text-[#7D7D85]">
                        v{p.version} · {p.status.toUpperCase()}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        p.key_status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      {p.label}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between rounded-xl border border-white/[0.07] bg-black/45 px-3.5 py-2.5 font-mono text-xs">
                    <span className="truncate text-[#D6C2FF]">{p.key}</span>
                    <button
                      type="button"
                      onClick={() => copyText(p.key, p.key)}
                      className="ml-2 inline-flex shrink-0 items-center gap-1 text-[11px] text-[#8E8E93] hover:text-white"
                    >
                      {copiedText === p.key ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  <p className="mt-3 font-mono text-[11px] text-[#6E6E77]">
                    HWID: <span className="text-[#A1A1AA]">{p.hwid ? `${p.hwid.slice(0, 16)}...` : 'Binds on first loader login'}</span>
                  </p>
                </div>
              ))}
              {userProducts.length === 0 && (
                <p className="col-span-full rounded-2xl border border-white/[0.07] bg-[#08070F]/70 p-8 text-center text-sm text-[#8E8E93]">
                  No active licenses yet. Redeem a key above to unlock products.
                </p>
              )}
            </div>
          </div>
        ) : session.role === 'reseller' ? (
          /* =============================================================
             RESELLER PANEL
          ============================================================= */
          <div className="space-y-6">
            <div className="rim-top flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-6 backdrop-blur-xl">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.14em] text-[#A77BFF] uppercase">
                  Reseller Panel · {resellerMe?.product_name}
                </p>
                <h1 className="font-display text-2xl font-bold text-white">
                  {resellerMe?.username} —{' '}
                  <span className="text-[#C4B5FD]">
                    {resellerMe?.credits === -1 ? 'Unlimited credits' : `${resellerMe?.credits} credits`}
                  </span>
                </h1>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3.5 py-2.5 text-xs font-medium text-[#D1D1D6] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>

            {/* Reseller Key Generator */}
            <form
              onSubmit={(e) => handleGenerateKeys('reseller', e)}
              className="grid gap-3 rounded-2xl border border-white/[0.08] bg-[#08070F]/80 p-5 backdrop-blur-xl sm:grid-cols-4"
            >
              <input
                type="number"
                min={1}
                max={100}
                value={genCount}
                onChange={(e) => setGenCount(e.target.value)}
                placeholder="Count"
                className="rounded-xl border border-white/[0.1] bg-black/50 px-3.5 py-2.5 text-xs text-white"
              />
              <input
                type="number"
                min={0}
                disabled={genLifetime}
                value={genDays}
                onChange={(e) => setGenDays(e.target.value)}
                placeholder="Days"
                className="rounded-xl border border-white/[0.1] bg-black/50 px-3.5 py-2.5 text-xs text-white disabled:opacity-40"
              />
              <label className="flex items-center gap-2 rounded-xl border border-white/[0.1] bg-black/40 px-3.5 py-2.5 text-xs text-[#D1D1D6]">
                <input
                  type="checkbox"
                  checked={genLifetime}
                  onChange={(e) => setGenLifetime(e.target.checked)}
                />
                <span>Lifetime</span>
              </label>
              <button
                type="submit"
                className="rounded-xl bg-[#7B3FE4] py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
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

            {/* Reseller Keys Table */}
            <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#08070F]/85 backdrop-blur-xl">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/[0.07] text-[11px] font-semibold text-[#7D7D85] uppercase">
                  <tr>
                    <th className="px-4 py-3">Key</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Time</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {resellerKeys.map((k) => (
                    <tr key={k.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono text-[#D6C2FF]">{k.key}</td>
                      <td className="px-4 py-3 text-[#A1A1AA]">{k.owner || 'Unclaimed'}</td>
                      <td className="px-4 py-3 font-medium tabular-nums text-[#D1D1D6]">{k.label}</td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleKeyAction('reseller', k.id, 'resethwid')}
                            className="rounded-md border border-white/[0.1] px-2 py-1 text-[11px] hover:border-[#7B3FE4]"
                          >
                            Reset HWID
                          </button>
                          <button
                            type="button"
                            onClick={() => handleKeyAction('reseller', k.id, 'extend', { days: 7 })}
                            className="rounded-md border border-white/[0.1] px-2 py-1 text-[11px] hover:border-[#7B3FE4]"
                          >
                            +7d
                          </button>
                          <button
                            type="button"
                            onClick={() => handleKeyAction('reseller', k.id, k.banned ? 'unban' : 'ban')}
                            className="rounded-md border border-rose-500/30 px-2 py-1 text-[11px] text-rose-300"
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
        ) : (
          /* =============================================================
             ADMIN PANEL (FULL KETAMINE LICENSING CONTROL)
          ============================================================= */
          <div className="space-y-6">
            {/* Admin Header */}
            <div className="rim-top flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-6 backdrop-blur-xl">
              <div className="flex items-center gap-4">
                <KetamineLogo size={40} />
                <div>
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-[#A77BFF] uppercase">
                    Ketamine Admin Panel · https://ketamine.win
                  </p>
                  <h1 className="font-display text-2xl font-bold text-white">
                    Licensing & Distribution Control
                  </h1>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => loadAdminPortal(keyProductFilter, logFilter)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3 py-2 text-xs text-[#D1D1D6] hover:text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3.5 py-2 text-xs font-medium text-[#D1D1D6] hover:text-white"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Products', value: adminCounts.products },
                { label: 'Total Keys', value: adminCounts.keys },
                { label: 'Active Keys', value: adminCounts.active },
                { label: 'Users', value: adminCounts.users },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-xl border border-white/[0.08] bg-[#08070F]/80 p-4 backdrop-blur-xl"
                >
                  <p className="text-[11px] font-semibold tracking-[0.08em] text-[#7D7D85] uppercase">{kpi.label}</p>
                  <p className="mt-1 font-display text-2xl font-bold text-white">{kpi.value}</p>
                </div>
              ))}
            </div>

            {/* Admin Nav Tabs */}
            <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.08] bg-[#08070F]/80 p-1.5 backdrop-blur-xl">
              {(
                [
                  { id: 'products', label: 'Products & DLLs', icon: Package },
                  { id: 'keys', label: 'License Keys', icon: KeyRound },
                  { id: 'resellers', label: 'Resellers', icon: UserPlus },
                  { id: 'logs', label: 'Users & Logs', icon: ScrollText },
                  { id: 'loader', label: 'Loader & Pin', icon: Shield },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAdminTab(t.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                    adminTab === t.id
                      ? 'bg-[#7B3FE4] text-white'
                      : 'text-[#8E8E93] hover:text-white'
                  }`}
                >
                  <t.icon className="h-3.5 w-3.5" />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {/* TAB: PRODUCTS & DLL UPLOADS */}
            {adminTab === 'products' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleCreateProduct}
                  className="grid gap-3 rounded-2xl border border-white/[0.08] bg-[#08070F]/80 p-5 backdrop-blur-xl md:grid-cols-4"
                >
                  <input
                    required
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="Product Name"
                    className="rounded-xl border border-white/[0.1] bg-black/50 px-3.5 py-2.5 text-xs text-white"
                  />
                  <input
                    required
                    value={newProdSlug}
                    onChange={(e) => setNewProdSlug(e.target.value)}
                    placeholder="slug (e.g. valorant)"
                    className="rounded-xl border border-white/[0.1] bg-black/50 px-3.5 py-2.5 font-mono text-xs text-white"
                  />
                  <input
                    value={newProdDesc}
                    onChange={(e) => setNewProdDesc(e.target.value)}
                    placeholder="Short description"
                    className="rounded-xl border border-white/[0.1] bg-black/50 px-3.5 py-2.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#7B3FE4] py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create Product</span>
                  </button>
                </form>

                <div className="space-y-3">
                  {adminProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-5 backdrop-blur-xl lg:flex-row lg:items-center"
                    >
                      <div className="flex items-center gap-3.5">
                        <img
                          src={`/media/product/${p.id}`}
                          alt={p.name}
                          className="h-12 w-12 shrink-0 rounded-xl border border-white/[0.1] bg-black object-cover"
                        />
                        <div>
                          <div className="flex items-center gap-2.5">
                            <h3 className="font-display text-base font-bold text-white">{p.name}</h3>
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
                          className="rounded-lg border border-white/[0.12] bg-black/70 px-3 py-1.5 text-xs font-medium text-white"
                        >
                          <option value="working">working (Undetected)</option>
                          <option value="testing">testing</option>
                          <option value="update">update</option>
                          <option value="outdated">outdated</option>
                        </select>

                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/[0.12] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#E5E5EA] hover:border-[#7B3FE4]">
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

                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#7B3FE4]/50 bg-[#7B3FE4]/15 px-3 py-1.5 text-xs font-semibold text-[#E5DAFF] hover:bg-[#7B3FE4]/30">
                          <Upload className="h-3.5 w-3.5" />
                          <span>Upload DLL</span>
                          <input
                            type="file"
                            accept=".dll"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                const ver = window.prompt('Build version:', p.version) || p.version;
                                handleDllUpload(p.id, file, ver);
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>

                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p.id, p.name)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 px-2.5 py-1.5 text-xs text-rose-300 hover:bg-rose-500/15"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: KEYS */}
            {adminTab === 'keys' && (
              <div className="space-y-5">
                <form
                  onSubmit={(e) => handleGenerateKeys('admin', e)}
                  className="grid gap-3 rounded-2xl border border-white/[0.08] bg-[#08070F]/80 p-5 backdrop-blur-xl md:grid-cols-5"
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
                    placeholder="Qty"
                    className="rounded-xl border border-white/[0.1] bg-black/50 px-3 py-2.5 text-xs text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    disabled={genLifetime}
                    value={genDays}
                    onChange={(e) => setGenDays(e.target.value)}
                    placeholder="Days"
                    className="rounded-xl border border-white/[0.1] bg-black/50 px-3 py-2.5 text-xs text-white disabled:opacity-40"
                  />
                  <label className="flex items-center gap-2 rounded-xl border border-white/[0.1] bg-black/40 px-3 py-2.5 text-xs text-[#D1D1D6]">
                    <input
                      type="checkbox"
                      checked={genLifetime}
                      onChange={(e) => setGenLifetime(e.target.checked)}
                    />
                    <span>Lifetime</span>
                  </label>
                  <button
                    type="submit"
                    className="rounded-xl bg-[#7B3FE4] py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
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
                    className="rounded-lg border border-white/[0.1] bg-black/60 px-3 py-1.5 text-xs text-white"
                  >
                    <option value="">All products</option>
                    {adminProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#08070F]/85 backdrop-blur-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.07] text-[11px] font-semibold text-[#7D7D85] uppercase">
                      <tr>
                        <th className="px-4 py-3">Key</th>
                        <th className="px-4 py-3">Product</th>
                        <th className="px-4 py-3">Owner / HWID</th>
                        <th className="px-4 py-3">Time</th>
                        <th className="px-4 py-3 text-right">Actions</th>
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
                          <td className="px-4 py-3 font-medium tabular-nums text-[#D1D1D6]">{k.label}</td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex flex-wrap justify-end gap-1">
                              <button
                                type="button"
                                onClick={() => handleKeyAction('admin', k.id, 'resethwid')}
                                className="rounded border border-white/[0.1] px-2 py-1 text-[10px] hover:border-[#7B3FE4]"
                                title="Reset HWID"
                              >
                                <RotateCcw className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleKeyAction('admin', k.id, 'reset')}
                                className="rounded border border-white/[0.1] px-2 py-1 text-[11px] font-medium hover:border-[#7B3FE4]"
                                title="Full reset (unbind user, HWID & timer)"
                              >
                                Reset
                              </button>
                              <button
                                type="button"
                                onClick={() => handleKeyAction('admin', k.id, 'extend', { days: 7 })}
                                className="rounded border border-white/[0.1] px-2 py-1 text-[11px] font-medium hover:border-[#7B3FE4]"
                              >
                                +7d
                              </button>
                              <button
                                type="button"
                                onClick={() => handleKeyAction('admin', k.id, k.banned ? 'unban' : 'ban')}
                                className="rounded border border-amber-500/30 px-2 py-1 text-[10px] text-amber-300"
                                title={k.banned ? 'Unban' : 'Ban'}
                              >
                                <Ban className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleKeyAction('admin', k.id, 'delete')}
                                className="rounded border border-rose-500/30 px-2 py-1 text-[10px] text-rose-300"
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

            {/* TAB: RESELLERS */}
            {adminTab === 'resellers' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleCreateReseller}
                  className="grid gap-3 rounded-2xl border border-white/[0.08] bg-[#08070F]/80 p-5 backdrop-blur-xl md:grid-cols-5"
                >
                  <input
                    required
                    value={newResUser}
                    onChange={(e) => setNewResUser(e.target.value)}
                    placeholder="Reseller username"
                    className="rounded-xl border border-white/[0.1] bg-black/50 px-3 py-2.5 text-xs text-white"
                  />
                  <input
                    required
                    type="password"
                    value={newResPass}
                    onChange={(e) => setNewResPass(e.target.value)}
                    placeholder="Password (6+)"
                    className="rounded-xl border border-white/[0.1] bg-black/50 px-3 py-2.5 text-xs text-white"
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
                    className="rounded-xl border border-white/[0.1] bg-black/50 px-3 py-2.5 text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-[#7B3FE4] py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                  >
                    Create Reseller
                  </button>
                </form>

                <div className="grid gap-3 md:grid-cols-2">
                  {adminResellers.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-4"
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

            {/* TAB: USERS & AUDIT LOGS */}
            {adminTab === 'logs' && (
              <div className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-5 lg:col-span-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Users className="h-4 w-4 text-[#A77BFF]" />
                    <h3 className="font-display text-sm font-bold text-white">
                      Registered Users ({adminUsers.length})
                    </h3>
                  </div>
                  <div className="max-h-96 space-y-2 overflow-y-auto">
                    {adminUsers.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-white">{u.username}</p>
                          <p className="text-[11px] text-[#7D7D85]">
                            {u.last_ip || '—'} · {fmtDate(u.created_at)}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#C4B5FD]">
                          {u.keys} key(s)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-5 lg:col-span-7">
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
                      className="rounded-lg border border-white/[0.1] bg-black/60 px-2.5 py-1 text-xs text-white"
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
                          {l.actor_type}:{l.actor} {l.ip ? `· ${l.ip}` : ''} {l.detail ? `· ${l.detail}` : ''}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: LOADER BUILD & PINNEDKEYS.H FOR KETAMINE.WIN */}
            {adminTab === 'loader' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-6 backdrop-blur-xl">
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
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#7B3FE4] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#8B52F2]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Download PinnedKeys.h</span>
                      </button>
                    </div>
                  </div>

                  <pre className="mt-4 max-h-64 overflow-x-auto rounded-xl border border-white/[0.07] bg-black/60 p-4 font-mono text-[11px] text-[#D1D1D6]">
                    {pinnedHeader}
                  </pre>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#08070F]/85 p-6 backdrop-blur-xl">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      KetamineLoader.exe Build
                    </h3>
                    <p className="mt-1 text-xs text-[#8E8E93]">
                      Upload your production loader compiled with the PinnedKeys.h above (stored in
                      PostgreSQL so it persists across Square Cloud deploys).
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <a
                      href="/download/loader"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/[0.12] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#7B3FE4]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Download Current</span>
                    </a>
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#7B3FE4] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#8B52F2]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>Upload New Loader</span>
                      <input
                        type="file"
                        accept=".exe"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleLoaderUpload(f);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
