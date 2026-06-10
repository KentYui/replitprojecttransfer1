import React, { useState } from 'react';
import { Sidebar } from './Sidebar';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex h-[100dvh] bg-black text-white overflow-hidden">
      <Sidebar isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />
      <div className="flex-1 flex flex-col min-w-0 relative">
        <header className="h-14 border-b border-white/10 flex items-center px-4 shrink-0 bg-black/50 backdrop-blur-md z-10">
          {!sidebarOpen && (
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} className="mr-2 text-zinc-400 hover:text-white hover:bg-white/10">
              <Menu className="w-5 h-5" />
            </Button>
          )}
          <div className="font-semibold tracking-wide text-sm">KENT AI</div>
        </header>
        <main className="flex-1 overflow-hidden relative">
          {children}
        </main>
      </div>
    </div>
  );
}
