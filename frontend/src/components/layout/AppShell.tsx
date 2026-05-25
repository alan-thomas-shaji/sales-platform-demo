import { useState } from 'react';
import { Outlet, useMatches } from 'react-router-dom';
import { PanelLeftClose, PanelLeft, Bell, Search } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { cn } from '@/lib/utils';

interface RouteHandle {
  title?: string;
  breadcrumb?: string;
}

export function AppShell() {
  const [collapsed, setCollapsed] = useState(false);
  const matches = useMatches();

  // Derive page title from route handle
  const currentMatch = matches[matches.length - 1];
  const handle = currentMatch?.handle as RouteHandle | undefined;
  const pageTitle = handle?.title ?? 'Dashboard';

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar */}
      <Sidebar collapsed={collapsed} />

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="flex items-center justify-between h-16 px-6 bg-card border-b border-border shrink-0">
          <div className="flex items-center gap-4">
            <button
              id="sidebar-toggle"
              onClick={() => setCollapsed((c) => !c)}
              className="flex items-center justify-center w-8 h-8 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              aria-label="Toggle sidebar"
            >
              {collapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>

            {/* Breadcrumb / Title */}
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-semibold text-foreground">{pageTitle}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Search */}
            <button
              id="global-search"
              className="flex items-center gap-2 h-8 px-3 rounded-md border border-input bg-background text-xs text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              aria-label="Search"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:block">Search...</span>
              <kbd className="hidden sm:flex items-center gap-0.5 text-[10px] font-mono border border-border rounded px-1">
                ⌘K
              </kbd>
            </button>

            {/* Notifications */}
            <button
              id="notifications"
              className="relative flex items-center justify-center w-8 h-8 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-primary" />
            </button>

            {/* Avatar */}
            <button
              id="user-menu"
              className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-blue-400 flex items-center justify-center hover:opacity-90 transition-opacity"
              aria-label="User menu"
            >
              <span className="text-[10px] font-bold text-white">AJ</span>
            </button>
          </div>
        </header>

        {/* Page content */}
        <main
          className={cn(
            'flex-1 overflow-y-auto',
            'bg-background',
          )}
        >
          <Outlet />
        </main>
      </div>
    </div>
  );
}
