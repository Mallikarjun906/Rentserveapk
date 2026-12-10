import { NavLink } from 'react-router-dom';
import { Home, Building, Wrench, MessageSquare, User, LayoutDashboard } from 'lucide-react';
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
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#E5E7EB] py-1 px-2"
    >
      <div className="flex items-center justify-around h-14">
        {navItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
                isActive ? 'text-[#C8102E] font-bold' : 'text-[#64748B] font-medium'
              }`
            }
          >
            <Icon size={19} strokeWidth={2.1} />
            <span className="text-[10px] mt-0.5 tracking-tight">{label}</span>
          </NavLink>
        ))}

        <NavLink
          to={dashboardPath}
          className={({ isActive }) =>
            `flex flex-col items-center justify-center flex-1 py-1 transition-colors ${
              isActive ? 'text-[#C8102E] font-bold' : 'text-[#64748B] font-medium'
            }`
          }
        >
          {activeUser ? (
            <LayoutDashboard size={19} strokeWidth={2.2} />
          ) : (
            <User size={19} strokeWidth={2.2} />
          )}
          <span className="text-[10px] mt-0.5 tracking-tight">
            {activeUser ? 'Dashboard' : 'Sign In'}
          </span>
        </NavLink>
      </div>
    </nav>
  );
}
