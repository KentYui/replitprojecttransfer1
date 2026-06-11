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
        <header className="h-14 border-b border-white/8 flex items-center px-3 md:px-4 shrink-0 bg-black/60 backdrop-blur-md z-10">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setSidebarOpen(v => !v)}
            className="mr-2 text-zinc-400 hover:text-white hover:bg-white/8 w-8 h-8 rounded-lg shrink-0"
          >
            <Menu className="w-4 h-4" />
          </Button>
          <div className="font-bold tracking-[0.15em] text-xs text-zinc-200 uppercase">KENT AI</div>
        </header>
        <main className="flex-1 overflow-hidden relative">
          {children}
        </main>
      </div>
    </div>
  );
}
