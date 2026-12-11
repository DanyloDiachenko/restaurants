'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/store/auth';
import api from '@/lib/api';
import { DollarSign, ShoppingBag, Users, AlertTriangle } from 'lucide-react';

interface RevenueData {
  totalRevenue: number;
  totalChecks: number;
  avgCheck: number;
  byMethod: { paymentMethod: string; total: number; count: number }[];
}

interface PopularDish {
  dishName: string;
  totalQuantity: number;
  totalRevenue: number;
}

const fmt = (n: number | string) => parseFloat(String(n)).toFixed(2);

export default function DashboardPage() {
  const { user } = useAuth();
  const [revenue, setRevenue] = useState<RevenueData | null>(null);
  const [popular, setPopular] = useState<PopularDish[]>([]);
  const [stopList, setStopList] = useState<{ name: string }[]>([]);
  const [lowStock, setLowStock] = useState<{ name: string; currentStock: string; minThreshold: string }[]>([]);

  useEffect(() => {
    if (user?.role === 'manager') {
      api.get('/reports/revenue').then((r) => setRevenue(r.data)).catch(() => {});
      api.get('/reports/popular-dishes').then((r) => setPopular(r.data)).catch(() => {});
      api.get('/inventory/ingredients').then((r) => {
        const low = r.data.filter((i: { currentStock: string; minThreshold: string }) =>
          parseFloat(i.currentStock) <= parseFloat(i.minThreshold),
        );
        setLowStock(low);
      }).catch(() => {});
    }
    api.get('/checks/stop-list').then((r) => setStopList(r.data)).catch(() => {});
  }, [user]);

  if (user?.role === 'waiter') {
    return (
      <div>
        <h1 className="text-2xl font-bold mb-6">Вітаємо, {user.name}!</h1>
        {stopList.length > 0 && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4">
            <h3 className="font-semibold text-red-800 flex items-center gap-2">
              <AlertTriangle size={18} /> Стоп-лист ({stopList.length})
            </h3>
            <ul className="mt-2 space-y-1">
              {stopList.map((d, idx) => (
                <li key={idx} className="text-red-700 text-sm">• {d.name}</li>
              ))}
            </ul>
          </div>
        )}
        {stopList.length === 0 && (
          <p className="text-gray-500">Усі страви доступні. Стоп-лист порожній.</p>
        )}
      </div>
    );
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Дашборд</h1>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon={<DollarSign />} label="Виручка" value={revenue ? `${fmt(revenue.totalRevenue)} ₴` : '—'} />
        <StatCard icon={<ShoppingBag />} label="Чеків" value={revenue?.totalChecks?.toString() ?? '—'} />
        <StatCard icon={<DollarSign />} label="Середній чек" value={revenue ? `${fmt(revenue.avgCheck)} ₴` : '—'} />
        <StatCard
          icon={<AlertTriangle />}
          label="Стоп-лист"
          value={stopList.length.toString()}
          warn={stopList.length > 0}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold mb-4">Популярні страви</h2>
          {popular.length === 0 && <p className="text-gray-400 text-sm">Немає даних</p>}
          <div className="space-y-3">
            {popular.map((d, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-gray-400 w-6">{i + 1}</span>
                  <span className="text-sm font-medium">{d.dishName}</span>
                </div>
                <div className="text-sm text-gray-500">
                  {d.totalQuantity} шт · {fmt(d.totalRevenue)} ₴
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border p-5">
          <h2 className="font-semibold mb-4">Низький залишок</h2>
          {lowStock.length === 0 && <p className="text-gray-400 text-sm">Усі запаси в нормі</p>}
          <div className="space-y-3">
            {lowStock.map((i, idx) => (
              <div key={idx} className="flex items-center justify-between">
                <span className="text-sm font-medium">{i.name}</span>
                <span className="text-sm text-red-600 font-medium">
                  {i.currentStock} / {i.minThreshold}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, label, value, warn }: { icon: React.ReactNode; label: string; value: string; warn?: boolean }) {
  return (
    <div className={`bg-white rounded-xl border p-5 ${warn ? 'border-red-300' : ''}`}>
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg ${warn ? 'bg-red-100 text-red-600' : 'bg-blue-100 text-blue-600'}`}>
          {icon}
        </div>
        <span className="text-sm text-gray-500">{label}</span>
      </div>
      <p className={`text-2xl font-bold ${warn ? 'text-red-600' : ''}`}>{value}</p>
    </div>
  );
}
