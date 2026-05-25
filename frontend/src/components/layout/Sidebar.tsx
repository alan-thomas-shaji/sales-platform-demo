import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Users,
  TrendingUp,
  ClipboardList,
  Plug,
  ChevronRight,
  Zap,
  Settings,
  Bell,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface NavItem {
  label: string;
  to: string;
  icon: React.ElementType;
  badge?: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',     to: '/',               icon: LayoutDashboard },
  { label: 'Accounts',      to: '/accounts',        icon: Building2 },
  { label: 'Leads',         to: '/leads',           icon: Users,       badge: 'New' },
  { label: 'Opportunities', to: '/opportunities',   icon: TrendingUp },
  { label: 'Deliverables',  to: '/deliverables',    icon: ClipboardList },
  { label: 'Integrations',  to: '/integrations',    icon: Plug },
];

interface SidebarProps {
  collapsed?: boolean;
}

export function Sidebar({ collapsed = false }: SidebarProps) {
  const location = useLocation();

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-card border-r border-border transition-all duration-300 ease-in-out',
        collapsed ? 'w-16' : 'w-64',
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center gap-3 px-4 h-16 border-b border-border shrink-0', collapsed && 'justify-center px-0')}>
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary shadow-md">
          <Zap className="w-4 h-4 text-primary-foreground" />
        </div>
        {!collapsed && (
          <div className="flex flex-col">
            <span className="text-sm font-bold text-foreground leading-none">SalesFlow</span>
            <span className="text-[10px] text-muted-foreground tracking-wide uppercase">CRM Platform</span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-1">
        {!collapsed && (
          <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
            Main Menu
          </p>
        )}

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.to === '/'
              ? location.pathname === '/'
              : location.pathname.startsWith(item.to);

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive: routerActive }) =>
                cn(
                  'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150',
                  (isActive || routerActive)
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  collapsed && 'justify-center px-0 w-10 h-10 mx-auto',
                )
              }
              title={collapsed ? item.label : undefined}
            >
              <Icon
                className={cn(
                  'shrink-0 transition-colors',
                  collapsed ? 'w-5 h-5' : 'w-4 h-4',
                  isActive ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground',
                )}
              />
              {!collapsed && (
                <>
                  <span className="flex-1">{item.label}</span>
                  {item.badge && (
                    <span className="inline-flex items-center rounded-full bg-primary/10 text-primary border border-primary/20 px-1.5 py-0.5 text-[10px] font-medium">
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <ChevronRight className="w-3 h-3 text-primary opacity-60" />
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      {/* Bottom Section */}
      <div className={cn('border-t border-border p-2 space-y-1', collapsed && 'flex flex-col items-center')}>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            cn(
              'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150',
              isActive
                ? 'bg-primary/10 text-primary'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
              collapsed && 'justify-center px-0 w-10 h-10',
            )
          }
          title={collapsed ? 'Settings' : undefined}
        >
          <Settings className={cn('shrink-0', collapsed ? 'w-5 h-5' : 'w-4 h-4')} />
          {!collapsed && <span>Settings</span>}
        </NavLink>

        {/* User Avatar */}
        <div className={cn('flex items-center gap-3 rounded-lg px-3 py-2 cursor-pointer hover:bg-accent transition-colors', collapsed && 'justify-center px-0 w-10 h-10')}>
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary to-blue-400 flex items-center justify-center shrink-0">
            <span className="text-[10px] font-bold text-white">AJ</span>
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium text-foreground truncate">Alex Johnson</p>
              <p className="text-[10px] text-muted-foreground truncate">Sales Manager</p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
