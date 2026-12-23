import React, { useEffect, useRef, useState } from 'react';
import { Header, AppTab } from './components/Header';
import { RadarDashboard } from './components/RadarDashboard';
import { GuestSimulator } from './components/GuestSimulator';
import { SmartCopilotView } from './components/SmartCopilotView';
import { GuestSurveyPage } from './components/GuestSurveyPage';
import { AnalyticsView } from './components/AnalyticsView';
import { DatabaseSchemaView } from './components/DatabaseSchemaView';
import { WorkflowView } from './components/WorkflowView';
import { AlertDetailModal } from './components/AlertDetailModal';
import { INITIAL_MESSAGES } from './mockData';
import { GuestMessage } from './types';
import { Radio, ShieldCheck, Cloud, HardDrive, BellRing, X } from 'lucide-react';

const LOCAL_STORAGE_KEY = 'ai_hotel_emotion_radar_messages_v1';

function playAlertChime(level: 'red' | 'orange' | 'yellow') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = level === 'red' ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(level === 'red' ? 784 : level === 'orange' ? 659 : 523, ctx.currentTime);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.38);
  } catch {
    // ignore audio errors
  }
}

export default function App() {
  const [messages, setMessages] = useState<GuestMessage[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return INITIAL_MESSAGES;
  });

  const [activeTab, setActiveTab] = useState<AppTab>('radar');
  const [isSurveyView, setIsSurveyView] = useState<boolean>(() => {
    try {
      const p = new URLSearchParams(window.location.search);
      return p.get('view') === 'survey' || window.location.pathname === '/survey';
    } catch {
      return false;
    }
  });
  const [selectedMessage, setSelectedMessage] = useState<GuestMessage | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [syncMode, setSyncMode] = useState<'cloud' | 'local'>('local');
  const [engineMode, setEngineMode] = useState<string>('heuristic-engine');
  const [toastAlert, setToastAlert] = useState<GuestMessage | null>(null);
  const toastTimer = useRef<number | null>(null);

  // Save to localStorage on every update
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages]);

  // Initial load from Cloudflare Worker KV API (if available)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const healthRes = await fetch('/api/health');
        if (healthRes.ok) {
          const health = await healthRes.json();
          if (!cancelled) {
            if (health.kvConnected) setSyncMode('cloud');
            if (health.aiEngine) setEngineMode(health.aiEngine);
          }
        }
        const msgRes = await fetch('/api/messages');
        if (msgRes.ok) {
          const data = await msgRes.json();
          if (!cancelled && data.success && Array.isArray(data.messages) && data.messages.length > 0) {
            setMessages(data.messages);
            setSyncMode('cloud');
          }
        }
      } catch {
        // Fallback to localStorage seamlessly
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const persistMessagesToCloud = async (nextMessages: GuestMessage[]) => {
    try {
      const res = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: nextMessages }),
      });
      if (res.ok) setSyncMode('cloud');
    } catch {
      // keep localStorage copy
    }
  };

  // Calculate active and critical alerts
  const activeAlertCount = messages.filter(
    (m) => m.analysis?.alertLevel !== 'green' && m.status !== 'resolved'
  ).length;

  const criticalAlertCount = messages.filter(
    (m) => m.analysis?.alertLevel === 'red' && m.status !== 'resolved'
  ).length;

  // Handle new message from GuestSimulator
  const handleNewMessageAnalyzed = (newMsg: GuestMessage) => {
    setMessages((prev) => {
      const next = [newMsg, ...prev];
      void persistMessagesToCloud(next);
      return next;
    });

    const lvl = newMsg.analysis?.alertLevel;
    if (lvl === 'red' || lvl === 'orange' || lvl === 'yellow') {
      if (soundEnabled) playAlertChime(lvl);
      setToastAlert(newMsg);
      if (toastTimer.current) window.clearTimeout(toastTimer.current);
      toastTimer.current = window.setTimeout(() => setToastAlert(null), 6500);
    }
  };

  // Update status (e.g. claim, resolve)
  const handleUpdateStatus = (
    messageId: string,
    newStatus: 'pending' | 'investigating' | 'action_taken' | 'resolved',
    resolutionNotes?: string,
    compensationApplied?: string
  ) => {
    setMessages((prev) => {
      const next = prev.map((msg) => {
        if (msg.id === messageId) {
          return {
            ...msg,
            status: newStatus,
            resolutionNotes: resolutionNotes || msg.resolutionNotes,
            compensationApplied: compensationApplied || msg.compensationApplied,
            resolutionTime: newStatus === 'resolved' ? '剛剛' : msg.resolutionTime,
          };
        }
        return msg;
      });
      void persistMessagesToCloud(next);
      return next;
    });

    setSelectedMessage((prev) => {
      if (prev && prev.id === messageId) {
        return {
          ...prev,
          status: newStatus,
          resolutionNotes: resolutionNotes || prev.resolutionNotes,
          compensationApplied: compensationApplied || prev.compensationApplied,
        };
      }
      return prev;
    });
  };

  const handleResetDemo = () => {
    setMessages(INITIAL_MESSAGES);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(INITIAL_MESSAGES));
    } catch {
      // ignore
    }
    void persistMessagesToCloud(INITIAL_MESSAGES);
  };

  const handleOpenSurvey = () => {
    setIsSurveyView(true);
    try {
      window.history.pushState({}, '', '/?view=survey');
    } catch {
      // ignore
    }
  };

  const handleCloseSurvey = () => {
    setIsSurveyView(false);
    setActiveTab('radar');
    try {
      window.history.pushState({}, '', '/');
    } catch {
      // ignore
    }
  };

  const handleImportExternalReviews = (imported: GuestMessage[]) => {
    setMessages((prev) => {
      const existingIds = new Set(prev.map((m) => m.id));
      const fresh = imported.filter((m) => !existingIds.has(m.id));
      if (fresh.length === 0) return prev;
      const next = [...fresh, ...prev];
      void persistMessagesToCloud(next);
      return next;
    });
  };

  if (isSurveyView) {
    return (
      <GuestSurveyPage
        onSubmitted={handleNewMessageAnalyzed}
        onGoToDashboard={handleCloseSurvey}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        activeAlertCount={activeAlertCount}
        criticalAlertCount={criticalAlertCount}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled((v) => !v)}
        onOpenSurvey={handleOpenSurvey}
      />

      {/* Live Push Alert Toast */}
      {toastAlert && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm w-[calc(100%-2.5rem)] animate-in slide-in-from-bottom-4 duration-200">
          <div
            onClick={() => {
              setSelectedMessage(toastAlert);
              setToastAlert(null);
            }}
            className={`p-4 rounded-2xl border shadow-2xl cursor-pointer backdrop-blur-md ${
              toastAlert.analysis?.alertLevel === 'red'
                ? 'bg-red-950/95 border-red-500/60'
                : toastAlert.analysis?.alertLevel === 'orange'
                ? 'bg-orange-950/95 border-orange-500/60'
                : 'bg-amber-950/95 border-amber-500/60'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <BellRing className="w-4 h-4 text-amber-300 animate-bounce shrink-0" />
                <span>
                  新預警推播 · Room {toastAlert.roomNumber}（{toastAlert.analysis?.category}）
                </span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setToastAlert(null);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-slate-200 mt-1.5 line-clamp-2">
              「{toastAlert.text}」
            </p>
            <div className="text-[10px] text-amber-300 font-semibold mt-2">
              點擊立即開啟處置與多語系話術 →
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'radar' && (
          <RadarDashboard
            messages={messages}
            onSelectMessage={(msg) => setSelectedMessage(msg)}
            onOpenSimulator={() => setActiveTab('simulator')}
            onResetDemo={handleResetDemo}
          />
        )}

        {activeTab === 'simulator' && (
          <GuestSimulator
            onNewMessageAnalyzed={handleNewMessageAnalyzed}
            onGoToRadar={() => setActiveTab('radar')}
          />
        )}

        {activeTab === 'copilot' && (
          <SmartCopilotView
            messages={messages}
            onSelectMessage={(msg) => setSelectedMessage(msg)}
            onUpdateStatus={handleUpdateStatus}
            onOpenSurvey={handleOpenSurvey}
            onImportExternalReviews={handleImportExternalReviews}
          />
        )}

        {activeTab === 'analytics' && <AnalyticsView messages={messages} />}

        {activeTab === 'database' && <DatabaseSchemaView />}

        {activeTab === 'workflow' && <WorkflowView />}
      </main>

      {/* Detail Modal */}
      <AlertDetailModal
        message={selectedMessage}
        onClose={() => setSelectedMessage(null)}
        onUpdateStatus={handleUpdateStatus}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950/80 py-4 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            <span className="font-semibold text-slate-300">AI 旅館情緒雷達系統</span>
            <span>·</span>
            <span>從被動處理客訴，轉變成主動關心旅客</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-[11px] text-slate-400">
            <span className="flex items-center gap-1">
              {syncMode === 'cloud' ? (
                <Cloud className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <HardDrive className="w-3.5 h-3.5 text-amber-400" />
              )}
              {syncMode === 'cloud' ? 'Cloudflare KV 已同步' : '本機儲存模式'}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              {engineMode}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
