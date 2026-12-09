import React, { useCallback, useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { authApi, catalogApi, designsApi, templatesApi } from '../api/client';
import useRoomStore from '../store/useRoomStore';
import TopBar from '../components/TopBar';
import LeftSidebar from '../components/LeftSidebar';
import RightInspector from '../components/RightInspector';
import Canvas2D from '../components/Canvas2D';
import Canvas3D from '../components/Canvas3D';
import AuthModal from '../components/AuthModal';
import DesignsModal from '../components/DesignsModal';
import ImportBlueprintModal from '../components/ImportBlueprintModal';

export default function StudioPage() {
  const stageRef = useRef(null);
  const threeCanvasRef = useRef(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authPrompt, setAuthPrompt] = useState('');
  const [pendingAction, setPendingAction] = useState(null); // 'save' | 'share' | null
  const [designsModalOpen, setDesignsModalOpen] = useState(false);
  const [importModalOpen, setImportModalOpen] = useState(false);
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
  const duplicateItem = useRoomStore((s) => s.duplicateItem);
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

  // Keyboard shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+D, Delete)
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
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedItemId) {
        e.preventDefault();
        duplicateItem(selectedItemId);
        showToast('Item duplicated');
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedItemId) {
        e.preventDefault();
        deleteItem(selectedItemId);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, duplicateItem, deleteItem, selectedItemId, showToast]);

  const handleExportPng = useCallback(() => {
    let dataUrl = null;
    if (viewMode === '2d' && stageRef.current) {
      dataUrl = stageRef.current.toDataURL({ pixelRatio: 2 });
    } else if ((viewMode === '3d' || viewMode === 'split') && threeCanvasRef.current) {
      dataUrl = threeCanvasRef.current.toDataURL('image/png');
    }

    if (!dataUrl) {
      showToast('Canvas not ready for export', 'error');
      return;
    }

    const link = document.createElement('a');
    const safeName = (projectTitle || 'novacraft-design').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `${safeName}-${viewMode}.png`;
    link.href = dataUrl;
    link.click();
    showToast(`Exported ${viewMode.toUpperCase()} PNG!`);
  }, [viewMode, projectTitle, showToast]);

  const handleDownloadPdf = useCallback(() => {
    try {
      const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const margin = 15;
      let y = 18;

      // Header
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(18);
      doc.setTextColor(5, 150, 105);
      doc.text('NovaCraft', margin, y);

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text(`Generated ${new Date().toLocaleDateString('en-IN')}`, pageW - margin, y, {
        align: 'right',
      });

      y += 8;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(15, 23, 42);
      doc.text(projectTitle || 'Untitled Room', margin, y);

      y += 6;
      const totalArea = rooms.reduce((s, r) => s + r.width * r.length, 0).toFixed(1);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.text(
        `${rooms.length} ${rooms.length === 1 ? 'Room' : 'Connected Rooms'}  |  Total Area: ${totalArea} sq.m  |  Items: ${items.length}`,
        margin,
        y
      );

      // Snapshot Image (prefer 3D canvas if mounted, else 2D stage)
      let snapUrl = null;
      let snapW = 16;
      let snapH = 9;
      if (threeCanvasRef.current && (viewMode === '3d' || viewMode === 'split')) {
        snapUrl = threeCanvasRef.current.toDataURL('image/png');
        snapW = threeCanvasRef.current.width || 16;
        snapH = threeCanvasRef.current.height || 9;
      } else if (stageRef.current) {
        snapUrl = stageRef.current.toDataURL({ pixelRatio: 2 });
        snapW = stageRef.current.width() || 16;
        snapH = stageRef.current.height() || 9;
      }

      y += 6;
      if (snapUrl) {
        const maxImgW = pageW - margin * 2;
        const maxImgH = 85;
        const ratio = Math.min(maxImgW / snapW, maxImgH / snapH);
        const drawW = snapW * ratio;
        const drawH = snapH * ratio;
        const drawX = margin + (maxImgW - drawW) / 2;
        doc.setDrawColor(226, 232, 240);
        doc.rect(margin, y, maxImgW, drawH + 2);
        doc.addImage(snapUrl, 'PNG', drawX, y + 1, drawW, drawH);
        y += drawH + 10;
      }

      // Itemized Budget Table Header
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(15, 23, 42);
      doc.text('Itemized Budget Summary (INR)', margin, y);
      y += 5;

      doc.setFillColor(241, 245, 249);
      doc.rect(margin, y, pageW - margin * 2, 7, 'F');
      doc.setFontSize(9);
      doc.setTextColor(51, 65, 85);
      doc.text('#', margin + 2, y + 5);
      doc.text('Item', margin + 10, y + 5);
      doc.text('Size (W x D x H)', margin + 78, y + 5);
      doc.text('Finish', margin + 122, y + 5);
      doc.text('Price (INR)', pageW - margin - 2, y + 5, { align: 'right' });
      y += 9;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      let totalCost = 0;

      items.forEach((item, idx) => {
        if (y > 272) {
          doc.addPage();
          y = 18;
        }
        const price = Number(item.price) || 0;
        totalCost += price;
        doc.setTextColor(30, 41, 59);
        doc.text(String(idx + 1), margin + 2, y);
        doc.text(item.name.slice(0, 32), margin + 10, y);
        doc.text(
          `${item.dimensions.w.toFixed(2)} x ${item.dimensions.d.toFixed(2)} x ${item.dimensions.h.toFixed(2)}m`,
          margin + 78,
          y
        );
        doc.text((item.finish || 'matte').toUpperCase(), margin + 122, y);
        doc.text(`INR ${price.toLocaleString('en-IN')}`, pageW - margin - 2, y, { align: 'right' });
        y += 6;
      });

      y += 2;
      doc.setDrawColor(203, 213, 225);
      doc.line(margin, y, pageW - margin, y);
      y += 6;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.setTextColor(5, 150, 105);
      doc.text('Total Estimated Budget:', margin, y);
      doc.text(`INR ${totalCost.toLocaleString('en-IN')}`, pageW - margin - 2, y, {
        align: 'right',
      });

      const safeName = (projectTitle || 'novacraft-design').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      doc.save(`${safeName}-budget-snapshot.pdf`);
      showToast('Downloaded Snapshot & Budget PDF!');
    } catch {
      showToast('Failed to generate PDF report', 'error');
    }
  }, [projectTitle, rooms, items, viewMode, showToast]);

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
    [projectTitle, room, rooms, items, currentDesignId, setDesignMeta, showToast]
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
        onDownloadPdf={handleDownloadPdf}
        onOpenImportBlueprint={() => setImportModalOpen(true)}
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

        <main className="relative flex min-w-0 flex-1 overflow-hidden">
          {viewMode === '2d' && <Canvas2D stageRef={stageRef} />}

          {viewMode === '3d' && (
            <Canvas3D
              onCanvasCreated={(canvasEl) => {
                threeCanvasRef.current = canvasEl;
              }}
            />
          )}

          {viewMode === 'split' && (
            <div className="grid h-full w-full grid-cols-2">
              <div className="h-full min-w-0 border-r border-slate-200">
                <Canvas2D stageRef={stageRef} />
              </div>
              <div className="h-full min-w-0">
                <Canvas3D
                  onCanvasCreated={(canvasEl) => {
                    threeCanvasRef.current = canvasEl;
                  }}
                />
              </div>
            </div>
          )}

          {/* Floating Object / Wall / Floor Inspector */}
          <RightInspector />
        </main>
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

      <ImportBlueprintModal isOpen={importModalOpen} onClose={() => setImportModalOpen(false)} />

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
