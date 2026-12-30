import { NavLink } from 'react-router-dom';
import { Home, Building, Wrench, MessageSquare, User, LayoutDashboard } from 'lucide-react';
import { m } from 'motion/react';
import { readUser } from '../services/api';

const roleDashboardMap = {
  admin: '/admin',
  provider: '/provider/dashboard',
  driver: '/driver/dashboard',
  student: '/student/dashboard',
  owner: '/owner/dashboard',
  customer: '/dashboard'
};

export function MobileBottomNav({ user }) {
  const activeUser = user || readUser();
  const dashboardPath = activeUser ? roleDashboardMap[activeUser.role] || '/dashboard' : '/login';

  const navItems = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/rentals', label: 'Rentals', icon: Building },
    { to: '/services', label: 'Services', icon: Wrench },
    { to: activeUser ? '/messages' : '/about', label: activeUser ? 'Chat' : 'About', icon: MessageSquare }
  ];

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-sm border-t border-[#E5E7EB] py-1 px-2"
    >
      <div className="flex items-center justify-around h-14">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
                isActive ? 'text-[#C8102E] font-bold' : 'text-[#4B5563] font-medium'
              }`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <m.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute -top-1 w-8 h-0.5 rounded-full bg-[#C8102E]"
                  />
                )}
                <Icon size={19} strokeWidth={isActive ? 2.3 : 1.9} />
                <span className="text-[10px] mt-0.5 tracking-tight">{label}</span>
              </>
            )}
          </NavLink>
        ))}

        <NavLink
          to={dashboardPath}
          className={({ isActive }) =>
            `relative flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
              isActive ? 'text-[#C8102E] font-bold' : 'text-[#4B5563] font-medium'
            }`
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <m.span
                  layoutId="mobile-nav-pill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute -top-1 w-8 h-0.5 rounded-full bg-[#C8102E]"
                />
              )}
              {activeUser ? (
                <LayoutDashboard size={19} strokeWidth={isActive ? 2.3 : 1.9} />
              ) : (
                <User size={19} strokeWidth={isActive ? 2.3 : 1.9} />
              )}
              <span className="text-[10px] mt-0.5 tracking-tight">
                {activeUser ? 'Dashboard' : 'Sign In'}
              </span>
            </>
          )}
        </NavLink>
      </div>
    </nav>
  );
}
