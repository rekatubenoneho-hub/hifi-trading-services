import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { 
  LayoutDashboard, 
  Building2, 
  Users, 
  MapPin, 
  LogOut,
  Menu,
  Settings
} from 'lucide-react';
import { cn } from '../../lib/utils';

export default function Layout() {
  const { appUser, signOut } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);

  const isAdminOrCeo = appUser?.role === 'SYSTEM_ADMIN' || appUser?.role === 'CEO';

  const navItems = [
    { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/organizations', icon: Building2, label: 'Organizations' },
    { to: '/contacts', icon: Users, label: 'Contacts' },
    { to: '/field/my-day', icon: MapPin, label: 'My Day' },
    ...(appUser?.role === 'MARKETING_MANAGER' || isAdminOrCeo ? [{ to: '/field/team-planning', icon: Users, label: 'Team Planning' }] : []),
    ...(isAdminOrCeo ? [{ to: '/settings/users', icon: Settings, label: 'User Management' }] : [])
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0E] flex flex-col md:flex-row font-sans">
      {/* Mobile Header */}
      <div className="md:hidden bg-[#15151A] border-b border-[#2A2A35] text-gray-100 p-4 flex items-center justify-between">
        <span className="font-bold tracking-tighter text-xl">HIFI ONE</span>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
          <Menu className="w-6 h-6" />
        </button>
      </div>

      {/* Sidebar */}
      <div className={cn(
        "w-64 bg-[#15151A] border-r border-[#2A2A35] text-gray-100 flex-col transition-all duration-300 z-50",
        isMobileMenuOpen ? "flex fixed inset-y-0 left-0" : "hidden md:flex sticky top-0 h-screen"
      )}>
        <div className="p-6">
          <div className="text-2xl font-bold tracking-tighter text-gray-100 mb-1">HIFI ONE</div>
          <div className="text-xs text-gray-400 uppercase tracking-widest">{appUser?.role.replace('_', ' ')}</div>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-4">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setIsMobileMenuOpen(false)}
              className={({ isActive }) => cn(
                "flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                isActive 
                  ? "bg-purple-500/10 text-purple-400" 
                  : "text-gray-400 hover:bg-[#2A2A35] hover:text-gray-100"
              )}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 mt-auto border-t border-[#2A2A35]">
          <div className="flex items-center gap-3 px-4 py-3">
            <div className="w-8 h-8 rounded-full bg-[#2A2A35] border border-[#3A3A45] flex items-center justify-center text-sm font-bold text-gray-100">
              {appUser?.name?.charAt(0) || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-100 truncate">{appUser?.name}</div>
              <div className="text-xs text-gray-400 truncate">{appUser?.email}</div>
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full mt-2 flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
        <main className="flex-1 overflow-auto p-4 md:p-8 bg-[#0B0B0E] text-gray-100">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
