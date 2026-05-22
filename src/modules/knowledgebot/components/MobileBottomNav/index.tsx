/**
 * MobileBottomNav - Bottom navigation bar for mobile devices
 * Quick access to Home, Units, Chat, Upload, and Studio
 */
import React, { useMemo } from 'react';
import { useTranslation } from '@/context/LanguageContext';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  BookOpen,
  MessageSquare,
  Sparkles,
  Plus,
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  path: string;
  badge?: number;
  isAction?: boolean;
}

interface MobileBottomNavProps {
  /** Number of pending uploads/processing items */
  pendingCount?: number;
  /** Number of active generations */
  activeGenerations?: number;
  /** Callback when upload action is triggered */
  onUploadClick?: () => void;
  className?: string;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  pendingCount = 0,
  activeGenerations = 0,
  onUploadClick,
  className = '',
}) => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();

  // Navigation items
  const navItems: NavItem[] = useMemo(
    () => [
      {
        id: 'home',
        label: t('knowledgehub.nav.home', 'Home'),
        icon: <Home className="w-5 h-5" />,
        path: '/knowledgehub/dashboard',
      },
      {
        id: 'units',
        label: t('knowledgehub.nav.units', 'Units'),
        icon: <BookOpen className="w-5 h-5" />,
        path: '/knowledgehub/units',
      },
      {
        id: 'upload',
        label: t('knowledgehub.nav.upload', 'Upload'),
        icon: <Plus className="w-5 h-5" />,
        path: '/knowledgehub/upload',
        badge: pendingCount > 0 ? pendingCount : undefined,
        isAction: true,
      },
      {
        id: 'chat',
        label: t('knowledgehub.nav.chat', 'Chat'),
        icon: <MessageSquare className="w-5 h-5" />,
        path: '/knowledgehub/chat',
      },
      {
        id: 'studio',
        label: t('knowledgehub.nav.studio', 'Studio'),
        icon: <Sparkles className="w-5 h-5" />,
        path: '/knowledgehub/content-studio',
        badge: activeGenerations > 0 ? activeGenerations : undefined,
      },
    ],
    [t, pendingCount, activeGenerations]
  );

  // Check if current path matches nav item
  const isActive = (path: string) => {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  };

  // Handle nav item click
  const handleNavClick = (item: NavItem) => {
    if (item.id === 'upload' && onUploadClick) {
      onUploadClick();
    } else {
      navigate(item.path);
    }
  };

  return (
    <nav
      className={`fixed bottom-0 left-0 right-0 z-50 md:hidden bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 safe-area-pb ${className}`}
    >
      <div className="flex items-center justify-around h-16 px-2">
        {navItems.map((item) => {
          const active = isActive(item.path);

          if (item.isAction) {
            // Center action button (Upload)
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item)}
                className="relative -mt-6 flex flex-col items-center justify-center"
              >
                <div className="w-14 h-14 rounded-full bg-primary-500 hover:bg-primary-600 shadow-lg flex items-center justify-center text-white transition-colors">
                  {item.icon}
                </div>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-500 text-white text-2xs font-bold flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
                <span className="text-2xs font-medium text-primary-600 dark:text-primary-400 mt-1">
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <button
              key={item.id}
              onClick={() => handleNavClick(item)}
              className={`relative flex flex-col items-center justify-center flex-1 h-full transition-colors ${
                active
                  ? 'text-primary-600 dark:text-primary-400'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              {/* Active indicator */}
              {active && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-12 h-0.5 rounded-full bg-primary-500" />
              )}

              {/* Icon with badge */}
              <div className="relative">
                {item.icon}
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-primary-500 text-white text-2xs font-bold flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>

              {/* Label */}
              <span className={`text-2xs mt-1 font-medium ${active ? 'font-semibold' : ''}`}>
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Safe area spacer for devices with home indicator */}
      <style>{`
        .safe-area-pb {
          padding-bottom: env(safe-area-inset-bottom, 0px);
        }
      `}</style>
    </nav>
  );
};

// Hook to detect if mobile bottom nav should be shown
export const useMobileNav = () => {
  const [isMobile, setIsMobile] = React.useState(false);

  React.useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  return { isMobile };
};

export default MobileBottomNav;
