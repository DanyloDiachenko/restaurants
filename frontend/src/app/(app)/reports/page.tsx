'use client';

import { useEffect, useState } from 'react';
import api from '@/lib/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { Download, FileText } from 'lucide-react';

interface RevenueData { totalRevenue: number; totalChecks: number; avgCheck: number; byMethod: { paymentMethod: string; total: number; count: number }[] }
interface PopularDish { dishName: string; totalQuantity: number; totalRevenue: number }
interface FoodCostData { avgFoodCostPct: number; dishes: { name: string; foodCostPct: string }[] }
interface StaffPerf { waiterName: string; totalRevenue: number; checksCount: number; avgCheck: number }
interface InvValue { name: string; stock: string; price_per_unit: string; value: string }
interface InvReport { totalValue: number; items: InvValue[] }

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316', '#ec4899'];
const fmt = (n: number | string) => parseFloat(String(n)).toFixed(2);

export default function ReportsPage() {
  const [tab, setTab] = useState<'revenue' | 'popular' | 'foodcost' | 'staff' | 'inventory'>('revenue');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [revenue, setRevenue] = useState<RevenueData | null>(null);
  const [popular, setPopular] = useState<PopularDish[]>([]);
  const [foodCost, setFoodCost] = useState<FoodCostData | null>(null);
  const [staffPerf, setStaffPerf] = useState<StaffPerf[]>([]);
  const [invReport, setInvReport] = useState<InvReport | null>(null);

  const params = from || to ? `?${from ? `from=${from}` : ''}${from && to ? '&' : ''}${to ? `to=${to}` : ''}` : '';

  useEffect(() => {
    api.get(`/reports/revenue${params}`).then((r) => setRevenue(r.data)).catch(() => {});
    api.get(`/reports/popular-dishes${params}`).then((r) => setPopular(r.data)).catch(() => {});
    api.get(`/reports/food-cost`).then((r) => setFoodCost(r.data)).catch(() => {});
    api.get(`/reports/staff-performance${params}`).then((r) => setStaffPerf(r.data)).catch(() => {});
    api.get(`/reports/inventory-value`).then((r) => setInvReport(r.data)).catch(() => {});
  }, [params]);

  const exportCsv = async (type: 'revenue' | 'inventory') => {
    const { data } = await api.get(`/reports/export/${type}${params}`, { responseType: 'text' });
    const blob = new Blob([data], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${type}-report.csv`; a.click();
  };

  const exportPdf = async (type: 'revenue' | 'inventory') => {
    const { data } = await api.get(`/reports/export/${type}-pdf${params}`, { responseType: 'arraybuffer' });
    const blob = new Blob([data], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${type}-report.pdf`; a.click();
  };

  const tabs = [
    { key: 'revenue' as const, label: 'Виручка' },
    { key: 'popular' as const, label: 'Популярні страви' },
    { key: 'foodcost' as const, label: 'Food Cost' },
    { key: 'staff' as const, label: 'Персонал' },
    { key: 'inventory' as const, label: 'Залишки' },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Звіти</h1>
        <div className="flex items-center gap-3">
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="px-3 py-1.5 border rounded-lg text-sm" />
          <span className="text-gray-400">—</span>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="px-3 py-1.5 border rounded-lg text-sm" />
        </div>
      </div>

      <div className="flex gap-2 mb-6 flex-wrap">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === t.key ? 'bg-blue-600 text-white' : 'bg-gray-100 hover:bg-gray-200'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'revenue' && revenue && (
        <div className="space-y-6">
          <div className="grid grid-cols-3 gap-4">
            <StatBox label="Загальна виручка" value={`${fmt(revenue.totalRevenue)} ₴`} />
            <StatBox label="Кількість чеків" value={revenue.totalChecks.toString()} />
            <StatBox label="Середній чек" value={`${fmt(revenue.avgCheck)} ₴`} />
          </div>
          {(revenue.byMethod?.length ?? 0) > 0 && (
            <div className="bg-white rounded-xl border p-5">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold">Виручка за методом оплати</h3>
                <div className="flex gap-3">
                  <button onClick={() => exportCsv('revenue')} className="flex items-center gap-1 text-sm text-blue-600 hover:underline"><Download size={14} /> CSV</button>
                  <button onClick={() => exportPdf('revenue')} className="flex items-center gap-1 text-sm text-red-600 hover:underline"><FileText size={14} /> PDF</button>
                </div>
              </div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={revenue.byMethod}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="paymentMethod" />
                  <YAxis />
                  <Tooltip formatter={(v) => `${v} ₴`} />
                  <Bar dataKey="total" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {tab === 'popular' && (
        <div className="bg-white rounded-xl border p-5">
          <h3 className="font-semibold mb-4">Топ страв за кількістю замовлень</h3>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={popular} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="dishName" type="category" width={150} />
              <Tooltip />
              <Bar dataKey="totalQuantity" fill="#10b981" radius={[0, 4, 4, 0]} name="Кількість" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {tab === 'foodcost' && foodCost && (
        <div className="space-y-6">
          <StatBox label="Середній Food Cost" value={`${foodCost.avgFoodCostPct}%`} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl border p-5">
              <h3 className="font-semibold mb-4">Food Cost по стравах</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={foodCost.dishes.map((d) => ({ ...d, pct: parseFloat(d.foodCostPct) }))}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis unit="%" />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="pct" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="bg-white rounded-xl border p-5">
              <h3 className="font-semibold mb-4">Розподіл</h3>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={foodCost.dishes.map((d) => ({ ...d, pct: parseFloat(d.foodCostPct) }))} dataKey="pct" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, value }) => `${name}: ${value}%`}>
                    {foodCost.dishes.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {tab === 'staff' && (
        <div className="bg-white rounded-xl border overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Працівник</th>
                <th className="text-right px-4 py-3 font-medium">Виручка</th>
                <th className="text-right px-4 py-3 font-medium">Чеків</th>
                <th className="text-right px-4 py-3 font-medium">Сер. чек</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {staffPerf.map((s, idx) => (
                <tr key={idx} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{s.waiterName}</td>
                  <td className="px-4 py-3 text-right">{fmt(s.totalRevenue)} ₴</td>
                  <td className="px-4 py-3 text-right">{s.checksCount}</td>
                  <td className="px-4 py-3 text-right">{fmt(s.avgCheck)} ₴</td>
                </tr>
              ))}
            </tbody>
          </table>
          {staffPerf.length === 0 && <p className="text-center py-8 text-gray-400">Немає даних</p>}
        </div>
      )}

      {tab === 'inventory' && invReport && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <StatBox label="Загальна вартість залишків" value={`${fmt(invReport.totalValue)} ₴`} />
            <div className="flex gap-3">
              <button onClick={() => exportCsv('inventory')} className="flex items-center gap-1 text-sm text-blue-600 hover:underline"><Download size={14} /> CSV</button>
              <button onClick={() => exportPdf('inventory')} className="flex items-center gap-1 text-sm text-red-600 hover:underline"><FileText size={14} /> PDF</button>
            </div>
          </div>
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Інгредієнт</th>
                  <th className="text-right px-4 py-3 font-medium">Залишок</th>
                  <th className="text-right px-4 py-3 font-medium">Ціна/од</th>
                  <th className="text-right px-4 py-3 font-medium">Вартість</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {invReport.items.map((i, idx) => (
                  <tr key={idx} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{i.name}</td>
                    <td className="px-4 py-3 text-right">{fmt(i.stock)}</td>
                    <td className="px-4 py-3 text-right">{fmt(i.price_per_unit)} ₴</td>
                    <td className="px-4 py-3 text-right font-medium">{fmt(i.value)} ₴</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white rounded-xl border p-5">
      <p className="text-sm text-gray-500 mb-1">{label}</p>
      <p className="text-2xl font-bold">{value}</p>
    </div>
  );
}
