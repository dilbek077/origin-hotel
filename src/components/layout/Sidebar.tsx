import { NavLink } from 'react-router-dom';
import {
  Hotel,
  LayoutDashboard,
  BedDouble,
  Users,
  CalendarCheck,
  Wallet,
  BarChart3,
  Settings,
} from 'lucide-react';
import { useTranslation } from '@/i18n';
import { normalizeRole, useAuthStore } from '@/store/authStore';

interface SidebarProps {
  mobileMenuOpen: boolean;
  onNavigate: () => void;
  onClose: () => void;
}

interface NavItem {
  labelKey: string;
  path: string;
  icon: React.ReactNode;
}

export default function Sidebar({ mobileMenuOpen, onNavigate, onClose }: SidebarProps) {
  const userRole = useAuthStore((s) => s.user?.role);
  const role = normalizeRole(userRole) || 'RECEPTIONIST';
  const { t } = useTranslation();
  const isAdmin = role === 'ADMIN';
  const isManager = role === 'MANAGER';
  const basePath = isAdmin ? '/admin' : isManager ? '/manager' : '/staff';
  const mainNavItems: NavItem[] = [
    { labelKey: 'nav.dashboard', path: basePath, icon: <LayoutDashboard size={17} /> },
  ];
  const hotelNavItems: NavItem[] = [
    { labelKey: 'nav.rooms', path: `${basePath}/xonalar`, icon: <BedDouble size={17} /> },
    { labelKey: 'nav.guests', path: `${basePath}/mehmonlar`, icon: <Users size={17} /> },
    { labelKey: 'nav.bookings', path: `${basePath}/bronlar`, icon: <CalendarCheck size={17} /> },
  ];
  const financeNavItems: NavItem[] = [
    { labelKey: 'nav.finance', path: `${basePath}/moliya`, icon: <Wallet size={17} /> },
    { labelKey: 'nav.reports', path: `${basePath}/hisobotlar`, icon: <BarChart3 size={17} /> },
  ];
  const hasFinanceAccess = isAdmin || isManager;

  const renderNavGroup = (title: string, items: NavItem[]) => (
    <div className="space-y-1">
      <div className="px-3 py-1">
        <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
          {title}
        </span>
      </div>
      {items.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          onClick={onNavigate}
          end={
            item.path === '/admin' ||
            item.path === '/manager' ||
            item.path === '/staff' ||
            item.labelKey === 'nav.bookings'
          }
          className={({ isActive }) =>
            [
              'flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors',
              isActive
                ? 'bg-foreground text-background font-semibold shadow-xs'
                : 'text-muted-foreground hover:bg-muted hover:text-foreground',
            ].join(' ')
          }
        >
          {item.icon}
          <span className="truncate">{t(item.labelKey)}</span>
        </NavLink>
      ))}
    </div>
  );

  return (
    <>
      {mobileMenuOpen && (
        <button
          type="button"
          aria-label={t('common.close')}
          className="fixed inset-0 z-50 bg-black/45 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        aria-label={t('nav.main')}
        className={`app-sidebar fixed inset-y-0 left-0 z-[60] flex h-full min-h-0 w-[min(18rem,calc(100vw-3rem))] shrink-0 flex-col border-r border-border bg-card text-card-foreground select-none transition-transform duration-300 md:static md:z-auto md:w-64 md:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
      {/* Brand Header */}
      <div className="flex items-center justify-between px-4 h-16 border-b border-border">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center justify-center w-8 h-8 rounded-md bg-foreground text-background shrink-0">
            <Hotel size={18} />
          </div>
          <div className="min-w-0">
            <span className="text-sm font-bold tracking-tight text-foreground block truncate">
              Origin Hotel
            </span>
            <span className="text-[10px] text-muted-foreground block truncate">
              Admin & PMS
            </span>
          </div>
        </div>
      </div>

      {/* Navigation Sections */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-3">
        <>
          {renderNavGroup(t(isAdmin || isManager ? 'nav.main' : 'nav.staffPanel'), mainNavItems)}
          {renderNavGroup(t('nav.hotel'), hotelNavItems)}
          {hasFinanceAccess && renderNavGroup(t('nav.financeAnalytics'), financeNavItems)}

          {isAdmin && (
            <>
              <div className="space-y-1 pt-1">
                <div className="px-3 py-1">
                  <span className="text-[10px] font-semibold tracking-wider text-muted-foreground uppercase">
                    {t('nav.system')}
                  </span>
                </div>
                <NavLink
                  to="/admin/sozlamalar"
                  onClick={onNavigate}
                  className={({ isActive }) =>
                    [
                      'flex items-center gap-2.5 w-full px-3 py-2 rounded-md text-xs font-medium transition-colors',
                      isActive
                        ? 'bg-foreground text-background font-semibold shadow-xs'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    ].join(' ')
                  }
                >
                  <Settings size={17} />
                  <span>{t('nav.settings')}</span>
                </NavLink>
              </div>
            </>
          )}
        </>
      </div>
      </aside>
    </>
  );
}
