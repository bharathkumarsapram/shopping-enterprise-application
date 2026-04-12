"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { syncEngine } from "@/core/sync/syncEngine";
import { Wifi, WifiOff } from "lucide-react";

function subscribe(callback: () => void) {
  if (globalThis.window !== undefined) {
    globalThis.window.addEventListener("online", callback);
    globalThis.window.addEventListener("offline", callback);
    return () => {
      globalThis.window.removeEventListener("online", callback);
      globalThis.window.removeEventListener("offline", callback);
    };
  }
  return () => { };
}

function getSnapshot() {
  return typeof navigator !== "undefined" ? navigator.onLine : true;
}

function getServerSnapshot() {
  return true;
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    // Start listening to connectivity events for background sync
    syncEngine.startListening();
  }, []);

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar />
      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Topbar */}
        <header className="h-16 shrink-0 border-b bg-white flex items-center justify-between px-8 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-800">Store Management</h2>
          <div className="flex items-center gap-2 text-sm font-medium">
            {isOnline ? (
              <span className="flex items-center text-teal-600 bg-teal-50 px-3 py-1 rounded-full border border-teal-200">
                <Wifi className="w-4 h-4 mr-2" /> Online
              </span>
            ) : (
              <span className="flex items-center text-amber-600 bg-amber-50 px-3 py-1 rounded-full border border-amber-200 animate-pulse">
                <WifiOff className="w-4 h-4 mr-2" /> Offline Mode
              </span>
            )}
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-y-auto p-8 relative">
          <div className="mx-auto max-w-7xl">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
