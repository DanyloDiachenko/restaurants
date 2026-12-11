'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/store/auth';
import {
  LayoutDashboard, UtensilsCrossed, Warehouse, ShoppingCart,
  Users, Clock, BarChart3, Monitor, Table2, LogOut,
} from 'lucide-react';

const managerLinks = [
  { href: '/dashboard', label: 'Дашборд', icon: LayoutDashboard },
  { href: '/pos', label: 'POS / Каса', icon: Monitor },
  { href: '/menu', label: 'Меню', icon: UtensilsCrossed },
  { href: '/inventory', label: 'Склад', icon: Warehouse },
  { href: '/purchases', label: 'Закупівлі', icon: ShoppingCart },
  { href: '/tables', label: 'Столи', icon: Table2 },
  { href: '/staff', label: 'Персонал', icon: Users },
  { href: '/shifts', label: 'Зміни', icon: Clock },
  { href: '/reports', label: 'Звіти', icon: BarChart3 },
];

const waiterLinks = [
  { href: '/pos', label: 'POS / Каса', icon: Monitor },
  { href: '/menu', label: 'Меню', icon: UtensilsCrossed },
  { href: '/tables', label: 'Столи', icon: Table2 },
  { href: '/shifts', label: 'Мої зміни', icon: Clock },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const links = user?.role === 'manager' ? managerLinks : waiterLinks;

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col h-screen sticky top-0">
      <div className="p-4 border-b border-gray-200">
        <h2 className="font-bold text-lg">RestaurantOS</h2>
        <div className="flex items-center justify-between mt-0.5">
          <p className="text-xs text-gray-500">{user?.name} · {user?.role === 'manager' ? 'Менеджер' : 'Офіціант'}</p>
          <button
            onClick={() => { logout(); window.location.href = '/login'; }}
            className="text-gray-400 hover:text-red-500 transition"
            title="Вийти"
          >
            <LogOut size={14} />
          </button>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + '/');
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
                active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <Icon size={18} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-gray-200">
        <button
          onClick={() => { logout(); window.location.href = '/login'; }}
          className="flex items-center gap-3 px-3 py-2 w-full rounded-lg text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition"
        >
          <LogOut size={18} />
          Вийти
        </button>
      </div>
    </aside>
  );
}
