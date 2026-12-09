import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ExternalLink,
  FolderOpen,
  Home,
  Layers,
  LayoutTemplate,
  LogOut,
  Sparkles,
  Square,
  SunMoon,
  Trash2,
  User,
} from 'lucide-react';
import { authApi, designsApi } from '../api/client';
import useRoomStore from '../store/useRoomStore';
import { FALLBACK_TEMPLATES, HOUSE_PRESETS } from '../data/fallbackData';
import AuthModal from '../components/AuthModal';

export default function HomePage() {
  const navigate = useNavigate();
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [loadingDesigns, setLoadingDesigns] = useState(false);

  const templates = useRoomStore((s) => s.templates);
  const user = useRoomStore((s) => s.user);
  const savedDesigns = useRoomStore((s) => s.savedDesigns);
  const toast = useRoomStore((s) => s.toast);

  const setUser = useRoomStore((s) => s.setUser);
  const setSavedDesigns = useRoomStore((s) => s.setSavedDesigns);
  const loadDesign = useRoomStore((s) => s.loadDesign);
  const resetRoom = useRoomStore((s) => s.resetRoom);
  const showToast = useRoomStore((s) => s.showToast);

  const activeTemplates = templates.length > 0 ? templates : FALLBACK_TEMPLATES;

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('roomcraft_token');
    if (!token) return;

    const loadProfile = async () => {
      setLoadingDesigns(true);
      try {
        const meRes = await authApi.me();
        if (!active) return;
        setUser(meRes.data.user);
        const desRes = await designsApi.getAll();
        if (active) setSavedDesigns(desRes.data || []);
      } catch {
        localStorage.removeItem('roomcraft_token');
      } finally {
        if (active) setLoadingDesigns(false);
      }
    };
    loadProfile();
    return () => {
      active = false;
    };
  }, [setUser, setSavedDesigns]);

  const handleStartBlank = () => {
    resetRoom();
    navigate('/studio');
  };

  const handleOpenDesign = (design, isTemplate = true) => {
    loadDesign(design, isTemplate);
    navigate('/studio');
  };

  const handleLogout = () => {
    localStorage.removeItem('roomcraft_token');
    setUser(null);
    setSavedDesigns([]);
    showToast('Signed out');
  };

  const handleDeleteDesign = async (id) => {
    try {
      await designsApi.remove(id);
      setSavedDesigns(savedDesigns.filter((d) => d._id !== id));
      showToast('Design deleted');
    } catch {
      showToast('Failed to delete design', 'error');
    }
  };

  const handleCopyShareLink = async (design) => {
    try {
      if (!design.isPublic) {
        const updated = await designsApi.update(design._id, { isPublic: true });
        setSavedDesigns(savedDesigns.map((d) => (d._id === design._id ? updated.data : d)));
      }
      const url = `${window.location.origin}/share/${design._id}`;
      await navigator.clipboard.writeText(url);
      showToast('Shareable link copied to clipboard!');
    } catch {
      showToast('Could not generate share link', 'error');
    }
  };

  const getInitials = (name) =>
    (name || 'U')
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

  return (
    <div className="h-screen w-screen overflow-y-auto bg-stone-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <img src="/novacraft-logo.png" alt="NovaCraft" className="h-9 w-9 object-contain" />
            <div className="leading-tight">
              <span className="text-base font-bold tracking-tight text-slate-900">
                Nova<span className="text-emerald-700">Craft</span>
              </span>
              <p className="text-[10px] font-medium text-slate-500">Craft Your Dream Space.</p>
            </div>
          </div>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <a href="#profile" className="transition hover:text-emerald-700">
              Profile
            </a>
            <a href="#houses" className="transition hover:text-emerald-700">
              2BHK &amp; 3BHK Houses
            </a>
            <a href="#templates" className="transition hover:text-emerald-700">
              Room Templates
            </a>
            <a href="#features" className="transition hover:text-emerald-700">
              Features
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {user ? (
              <div className="flex items-center gap-2">
                <a
                  href="#profile"
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                    {getInitials(user.name)}
                  </span>
                  <span className="hidden max-w-[100px] truncate sm:inline">{user.name}</span>
                </a>
                <button
                  onClick={handleLogout}
                  title="Sign out"
                  className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setAuthModalOpen(true)}
                className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <User className="h-3.5 w-3.5 text-emerald-600" />
                Sign In
              </button>
            )}

            <button
              onClick={() => navigate('/studio')}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              Open Studio
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="mx-auto max-w-6xl px-6 pb-14 pt-14 md:pt-16">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            2D Floor Planner + Real-Time 3D Studio
          </div>
          <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            Design rooms &amp; connected{' '}
            <span className="text-emerald-600">2BHK / 3BHK homes</span> in minutes.
          </h1>
          <p className="mt-4 text-base leading-relaxed text-slate-600">
            Plan exact meter layouts in 2D, drag furniture directly with your cursor in 3D, connect
            multiple rooms into full apartment floor plans, and track your live budget—no login
            required to start.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={handleStartBlank}
              className="flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <Home className="h-4 w-4" />
              Create Blank Room
            </button>
            <a
              href="#houses"
              className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
            >
              <Building2 className="h-4 w-4 text-emerald-600" />
              Try 2BHK / 3BHK House View
            </a>
          </div>
        </div>
      </section>

      {/* User Profile & Saved Projects Section */}
      <section id="profile" className="mx-auto max-w-6xl px-6 pb-12">
        {user ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600 text-base font-bold text-white shadow-sm">
                  {getInitials(user.name)}
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{user.name}</h2>
                  <p className="text-xs text-slate-500">
                    {user.email} · {savedDesigns.length} saved{' '}
                    {savedDesigns.length === 1 ? 'design' : 'designs'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleStartBlank}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  New Design
                </button>
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-stone-50 px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Your Saved Projects
              </h3>

              {loadingDesigns ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  Loading your saved rooms...
                </p>
              ) : savedDesigns.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  You haven&apos;t saved any rooms to the cloud yet. Open the studio and click{' '}
                  <span className="font-semibold text-emerald-700">Save</span> to store your
                  designs here.
                </p>
              ) : (
                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {savedDesigns.map((design) => (
                    <div
                      key={design._id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-stone-50/60 p-4 transition hover:border-emerald-400 hover:bg-white"
                    >
                      <div>
                        <h4 className="truncate text-sm font-bold text-slate-900">
                          {design.title}
                        </h4>
                        <p className="mt-1 text-xs text-slate-500">
                          {design.rooms?.length > 1
                            ? `${design.rooms.length} connected rooms`
                            : `${design.room?.width}m × ${design.room?.length}m`}{' '}
                          · {design.items?.length || 0} items
                        </p>
                        <p className="mt-1 text-xs font-semibold text-emerald-700">
                          ₹{(design.totalCost || 0).toLocaleString('en-IN')}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenDesign(design, false)}
                          className="flex-1 rounded-lg bg-emerald-600 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                        >
                          Open
                        </button>
                        <button
                          onClick={() => handleCopyShareLink(design)}
                          title="Copy share link"
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 transition hover:bg-slate-100"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteDesign(design._id)}
                          title="Delete design"
                          className="rounded-lg border border-red-200 bg-white p-1.5 text-red-500 transition hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <User className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Your NovaCraft Profile &amp; Cloud Saves
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Sign in to access your saved room designs, 2BHK/3BHK layouts, and shareable links.
                </p>
              </div>
            </div>
            <button
              onClick={() => setAuthModalOpen(true)}
              className="shrink-0 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-600"
            >
              Sign In / Create Account
            </button>
          </div>
        )}
      </section>

      {/* Connected House Presets (2BHK & 3BHK) */}
      <section id="houses" className="border-t border-slate-200/80 bg-white py-14">
        <div className="mx-auto max-w-6xl px-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
                Multi-Room House View
              </span>
              <h2 className="mt-1 text-2xl font-bold text-slate-900">
                Connected 2BHK &amp; 3BHK Floor Plans
              </h2>
            </div>
            <p className="text-xs text-slate-500">
              Load a full connected house or attach new rooms in any direction inside the studio.
            </p>
          </div>

          <div className="mt-7 grid gap-6 md:grid-cols-2">
            {HOUSE_PRESETS.map((house) => {
              const totalCost = house.items.reduce((s, i) => s + (Number(i.price) || 0), 0);
              return (
                <div
                  key={house._id}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-stone-50/70 p-6 transition hover:border-emerald-400 hover:bg-white hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-bold text-white">
                        {house.badge}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        {house.rooms.length} Connected Rooms · {house.items.length} Items
                      </span>
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-slate-900">{house.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-600">{house.description}</p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {house.rooms.map((r) => (
                        <span
                          key={r.id}
                          className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600"
                        >
                          {r.name} ({r.width}×{r.length}m)
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-slate-200/80 pt-4">
                    <div>
                      <span className="text-[11px] text-slate-400">Estimated Budget</span>
                      <p className="text-sm font-bold text-emerald-700">
                        ₹{totalCost.toLocaleString('en-IN')}
                      </p>
                    </div>
                    <button
                      onClick={() => handleOpenDesign(house, true)}
                      className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition group-hover:bg-emerald-600"
                    >
                      Open House in Studio
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Starter Room Templates */}
      <section id="templates" className="mx-auto max-w-6xl px-6 py-14">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600">
            Single Room Starters
          </span>
          <h2 className="mt-1 text-2xl font-bold text-slate-900">Starter Room Templates</h2>
        </div>

        <div className="mt-7 grid gap-5 md:grid-cols-3">
          {activeTemplates.map((tpl) => {
            const cost =
              tpl.totalCost ||
              (tpl.items || []).reduce((sum, i) => sum + (Number(i.price) || 0), 0);
            return (
              <div
                key={tpl._id || tpl.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-emerald-400 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <LayoutTemplate className="h-5 w-5 text-emerald-600" />
                    <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                      {tpl.room?.width}m × {tpl.room?.length}m
                    </span>
                  </div>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{tpl.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    {tpl.items?.length || 0} pre-arranged items · Est. ₹{cost.toLocaleString('en-IN')}
                  </p>
                </div>

                <button
                  onClick={() => handleOpenDesign(tpl, true)}
                  className="mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-600 hover:text-white"
                >
                  Customize in Studio
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Features Strip */}
      <section id="features" className="border-t border-slate-200/80 bg-white py-12">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 sm:grid-cols-3">
          <div className="rounded-xl border border-slate-200/80 bg-stone-50/50 p-5">
            <Square className="h-5 w-5 text-emerald-600" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">Synced 2D &amp; 3D Cursor Drag</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Move furniture directly with your cursor in both the 2D floor planner and the 3D
              perspective viewport with 0.1m grid snapping.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-stone-50/50 p-5">
            <Layers className="h-5 w-5 text-emerald-600" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">Connect Rooms Freely</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Attach new rooms North, South, East, or West of any room to build custom 2BHK, 3BHK,
              or studio apartment layouts.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200/80 bg-stone-50/50 p-5">
            <SunMoon className="h-5 w-5 text-emerald-600" />
            <h3 className="mt-3 text-sm font-bold text-slate-900">Day &amp; Night 3D Lighting</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Switch to Night mode to test warm ambient lighting from your placed floor lamps, then
              export high-res PNGs or share a public link.
            </p>
          </div>
        </div>
      </section>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthSuccess={async () => {
          try {
            const res = await designsApi.getAll();
            setSavedDesigns(res.data || []);
          } catch {
            // ignore
          }
        }}
      />

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-lg transition ${
            toast.type === 'error'
              ? 'border-red-200 bg-red-600 text-white'
              : 'border-emerald-700/20 bg-slate-900 text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
