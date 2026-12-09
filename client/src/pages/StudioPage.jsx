import React, { useCallback, useEffect, useRef, useState } from 'react';
import { authApi, catalogApi, designsApi, templatesApi } from '../api/client';
import useRoomStore from '../store/useRoomStore';
import TopBar from '../components/TopBar';
import LeftSidebar from '../components/LeftSidebar';
import RightInspector from '../components/RightInspector';
import Canvas2D from '../components/Canvas2D';
import Canvas3D from '../components/Canvas3D';
import AuthModal from '../components/AuthModal';
import DesignsModal from '../components/DesignsModal';

export default function StudioPage() {
  const stageRef = useRef(null);
  const threeCanvasRef = useRef(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authPrompt, setAuthPrompt] = useState('');
  const [pendingAction, setPendingAction] = useState(null); // 'save' | 'share' | null
  const [designsModalOpen, setDesignsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const viewMode = useRoomStore((s) => s.viewMode);
  const selectedItemId = useRoomStore((s) => s.selectedItemId);
  const projectTitle = useRoomStore((s) => s.projectTitle);
  const currentDesignId = useRoomStore((s) => s.currentDesignId);
  const room = useRoomStore((s) => s.room);
  const rooms = useRoomStore((s) => s.rooms);
  const items = useRoomStore((s) => s.items);
  const user = useRoomStore((s) => s.user);
  const toast = useRoomStore((s) => s.toast);

  const setCatalog = useRoomStore((s) => s.setCatalog);
  const setTemplates = useRoomStore((s) => s.setTemplates);
  const setBackendConnected = useRoomStore((s) => s.setBackendConnected);
  const setUser = useRoomStore((s) => s.setUser);
  const setDesignMeta = useRoomStore((s) => s.setDesignMeta);
  const showToast = useRoomStore((s) => s.showToast);
  const undo = useRoomStore((s) => s.undo);
  const redo = useRoomStore((s) => s.redo);
  const deleteItem = useRoomStore((s) => s.deleteItem);

  // Hydrate catalog, templates, and auth session on mount
  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const [catRes, tplRes] = await Promise.all([catalogApi.getAll(), templatesApi.getAll()]);
        if (!active) return;
        if (Array.isArray(catRes.data) && catRes.data.length > 0) {
          setCatalog(catRes.data);
        }
        if (Array.isArray(tplRes.data) && tplRes.data.length > 0) {
          setTemplates(tplRes.data);
        }
        setBackendConnected(true);
      } catch {
        // Fallback in-memory catalog & templates remain active
        if (active) setBackendConnected(false);
      }

      const token = localStorage.getItem('roomcraft_token');
      if (token) {
        try {
          const meRes = await authApi.me();
          if (active) setUser(meRes.data.user);
        } catch {
          localStorage.removeItem('roomcraft_token');
        }
      }
    };
    init();
    return () => {
      active = false;
    };
  }, [setCatalog, setTemplates, setBackendConnected, setUser]);

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Delete)
  useEffect(() => {
    const handleKeyDown = (e) => {
      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedItemId) {
        e.preventDefault();
        deleteItem(selectedItemId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, deleteItem, selectedItemId]);

  const handleExportPng = useCallback(() => {
    let dataUrl = null;
    if (viewMode === '2d' && stageRef.current) {
      dataUrl = stageRef.current.toDataURL({ pixelRatio: 2 });
    } else if (viewMode === '3d' && threeCanvasRef.current) {
      dataUrl = threeCanvasRef.current.toDataURL('image/png');
    }

    if (!dataUrl) {
      showToast('Canvas not ready for export', 'error');
      return;
    }

    const link = document.createElement('a');
    const safeName = (projectTitle || 'roomcraft-design').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `${safeName}-${viewMode}.png`;
    link.href = dataUrl;
    link.click();
    showToast(`Exported ${viewMode.toUpperCase()} PNG!`);
  }, [viewMode, projectTitle, showToast]);

  const performSave = useCallback(
    async (makePublic = false) => {
      setIsSaving(true);
      try {
        const payload = {
          title: projectTitle || 'Untitled Room',
          room,
          rooms,
          items,
          isPublic: makePublic ? true : undefined,
        };

        const res = currentDesignId
          ? await designsApi.update(currentDesignId, payload)
          : await designsApi.create(payload);

        setDesignMeta({
          currentDesignId: res.data._id,
          isPublic: res.data.isPublic,
          projectTitle: res.data.title,
        });

        if (makePublic) {
          const shareUrl = `${window.location.origin}/share/${res.data._id}`;
          await navigator.clipboard.writeText(shareUrl);
          showToast('Saved & shareable link copied to clipboard!');
        } else {
          showToast('Design saved to cloud!');
        }
      } catch (err) {
        showToast(
          err.response?.data?.message || 'Could not save design. Check server connection.',
          'error'
        );
      } finally {
        setIsSaving(false);
      }
    },
    [projectTitle, room, items, currentDesignId, setDesignMeta, showToast]
  );

  const handleSaveClick = () => {
    if (!user) {
      setAuthPrompt('Sign in or create a free account to save your design to the cloud.');
      setPendingAction('save');
      setAuthModalOpen(true);
      return;
    }
    performSave(false);
  };

  const handleShareClick = () => {
    if (!user) {
      setAuthPrompt('Sign in to publish and copy a shareable read-only link for your room.');
      setPendingAction('share');
      setAuthModalOpen(true);
      return;
    }
    performSave(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('roomcraft_token');
    setUser(null);
    setDesignMeta({ currentDesignId: null, isPublic: false });
    showToast('Signed out');
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-stone-50">
      <TopBar
        onExportPng={handleExportPng}
        onSaveDesign={handleSaveClick}
        onShareDesign={handleShareClick}
        onOpenAuth={() => {
          setAuthPrompt('');
          setPendingAction(null);
          setAuthModalOpen(true);
        }}
        onOpenSavedDesigns={() => setDesignsModalOpen(true)}
        onLogout={handleLogout}
        isSaving={isSaving}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <LeftSidebar />

        <main className="relative min-w-0 flex-1 overflow-hidden">
          {viewMode === '2d' ? (
            <Canvas2D stageRef={stageRef} />
          ) : (
            <Canvas3D
              onCanvasCreated={(canvasEl) => {
                threeCanvasRef.current = canvasEl;
              }}
            />
          )}
        </main>

        <RightInspector />
      </div>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        promptMessage={authPrompt}
        onAuthSuccess={() => {
          if (pendingAction === 'save') performSave(false);
          else if (pendingAction === 'share') performSave(true);
          setPendingAction(null);
        }}
      />

      <DesignsModal isOpen={designsModalOpen} onClose={() => setDesignsModalOpen(false)} />

      {/* Toast Notification */}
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
