'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/store/auth';
import toast from 'react-hot-toast';
import { Plus, CreditCard, Banknote, Trash2, AlertTriangle, XCircle } from 'lucide-react';

interface Table { id: string; number: number; capacity: number; status: string }
interface Dish { id: string; name: string; price: string; status: string; category: { name: string } }
interface CheckItem { id: string; dish: { name: string }; quantity: number; priceAtSale: string }
interface Check {
  id: string; status: string; total: string; paymentMethod: string;
  table: { number: number }; waiter: { name: string }; items: CheckItem[];
  openedAt: string; closedAt: string;
}

export default function POSPage() {
  const { user } = useAuth();
  const isManager = user?.role === 'manager';
  const [tables, setTables] = useState<Table[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [checks, setChecks] = useState<Check[]>([]);
  const [stopList, setStopList] = useState<string[]>([]);
  const [activeCheck, setActiveCheck] = useState<Check | null>(null);
  const [showAddItems, setShowAddItems] = useState(false);

  const load = useCallback(() => {
    api.get('/tables').then((r) => setTables(r.data));
    api.get('/menu/dishes/active').then((r) => setDishes(r.data)).catch(() => api.get('/menu/dishes').then((r) => setDishes(r.data.filter((d: Dish) => d.status === 'active'))));
    api.get('/checks/stop-list').then((r) => setStopList(r.data.map((d: { id: string }) => d.id))).catch(() => {});
    if (isManager) {
      api.get('/checks').then((r) => setChecks(r.data));
    } else {
      api.get('/checks/my').then((r) => setChecks(r.data));
    }
  }, [isManager]);

  useEffect(() => { load(); }, [load]);

  const openCheck = async (tableId: string) => {
    try {
      const { data } = await api.post('/checks', { tableId });
      setActiveCheck(data);
      toast.success(`Чек відкрито (стіл ${data.table?.number})`);
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Помилка');
    }
  };

  const loadCheck = async (id: string) => {
    const { data } = await api.get(`/checks/${id}`);
    setActiveCheck(data);
  };

  const removeItem = async (checkId: string, itemId: string) => {
    await api.delete(`/checks/${checkId}/items/${itemId}`);
    loadCheck(checkId);
  };

  const payCheck = async (method: 'cash' | 'card') => {
    if (!activeCheck) return;
    try {
      await api.post(`/checks/${activeCheck.id}/pay`, { paymentMethod: method });
      toast.success('Оплачено!');
      setActiveCheck(null);
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Помилка');
    }
  };

  const cancelCheck = async (checkId: string) => {
    if (!confirm('Скасувати цей чек? Усі позиції буде видалено.')) return;
    try {
      await api.delete(`/checks/${checkId}`);
      toast.success('Чек скасовано');
      setActiveCheck(null);
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Помилка');
    }
  };

  const openChecks = checks.filter((c) => c.status === 'open');
  const closedChecks = checks.filter((c) => c.status === 'paid');

  return (
    <div className="flex gap-6 h-[calc(100vh-4rem)]">
      {/* Left: tables + open checks */}
      <div className="w-80 flex flex-col gap-4 overflow-y-auto">
        <div>
          <h2 className="font-semibold mb-3">Столи</h2>
          <div className="grid grid-cols-3 gap-2">
            {tables.map((t) => (
              <button
                key={t.id}
                onClick={() => t.status === 'free' ? openCheck(t.id) : undefined}
                className={`p-3 rounded-xl border text-center text-sm font-medium transition ${
                  t.status === 'free'
                    ? 'bg-green-50 border-green-200 hover:bg-green-100 cursor-pointer'
                    : 'bg-orange-50 border-orange-200 cursor-default'
                }`}
              >
                <span className="block text-lg">#{t.number}</span>
                <span className="text-xs text-gray-500">{t.status === 'free' ? 'Вільний' : 'Зайнятий'}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="font-semibold mb-3">Відкриті чеки ({openChecks.length})</h2>
          <div className="space-y-2">
            {openChecks.map((c) => (
              <button
                key={c.id}
                onClick={() => loadCheck(c.id)}
                className={`w-full text-left p-3 rounded-xl border hover:bg-gray-50 transition ${activeCheck?.id === c.id ? 'border-blue-500 bg-blue-50' : ''}`}
              >
                <div className="flex justify-between">
                  <span className="font-medium">Стіл #{c.table?.number}</span>
                  <span className="text-sm font-medium">{c.total} ₴</span>
                </div>
                <span className="text-xs text-gray-500">{c.waiter?.name}</span>
              </button>
            ))}
            {openChecks.length === 0 && <p className="text-sm text-gray-400">Немає відкритих чеків</p>}
          </div>
        </div>

        <div className="flex-1 min-h-0 flex flex-col">
          <h2 className="font-semibold mb-3">Оплачені ({closedChecks.length})</h2>
          <div className="space-y-2 flex-1 overflow-y-auto">
            {closedChecks.map((c) => (
              <div key={c.id} className="p-2 rounded-lg bg-gray-50 text-sm">
                <div className="flex justify-between">
                  <span>Стіл #{c.table?.number}</span>
                  <span className="font-medium">{c.total} ₴</span>
                </div>
                <span className="text-xs text-gray-400">{c.paymentMethod} · {new Date(c.closedAt).toLocaleTimeString('uk')}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: active check details */}
      <div className="flex-1 bg-white rounded-xl border p-5 flex flex-col">
        {!activeCheck ? (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            Оберіть чек або відкрийте новий (клік на вільний стіл)
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-lg font-semibold">Чек — Стіл #{activeCheck.table?.number}</h2>
                <p className="text-sm text-gray-500">Статус: {activeCheck.status === 'open' ? 'Відкритий' : 'Оплачений'}</p>
              </div>
              {activeCheck.status === 'open' && (
                <div className="flex gap-2">
                  {isManager && (
                    <button onClick={() => cancelCheck(activeCheck.id)} className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700">
                      <XCircle size={16} /> Скасувати чек
                    </button>
                  )}
                  <button onClick={() => setShowAddItems(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                    <Plus size={16} /> Додати страви
                  </button>
                </div>
              )}
            </div>

            <div className="flex-1 overflow-y-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left px-4 py-2 font-medium">Страва</th>
                    <th className="text-center px-4 py-2 font-medium">К-ть</th>
                    <th className="text-right px-4 py-2 font-medium">Ціна</th>
                    <th className="text-right px-4 py-2 font-medium">Сума</th>
                    {activeCheck.status === 'open' && <th className="w-10"></th>}
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {activeCheck.items?.map((item) => (
                    <tr key={item.id}>
                      <td className="px-4 py-2">{item.dish?.name}</td>
                      <td className="px-4 py-2 text-center">{item.quantity}</td>
                      <td className="px-4 py-2 text-right">{item.priceAtSale} ₴</td>
                      <td className="px-4 py-2 text-right font-medium">{(item.quantity * parseFloat(item.priceAtSale)).toFixed(2)} ₴</td>
                      {activeCheck.status === 'open' && (
                        <td className="px-1">
                          <button onClick={() => removeItem(activeCheck.id, item.id)} className="p-1 hover:bg-red-50 text-red-500 rounded"><Trash2 size={14} /></button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="border-t pt-4 mt-4">
              <div className="flex items-center justify-between mb-4">
                <span className="text-lg font-semibold">Всього:</span>
                <span className="text-2xl font-bold">{activeCheck.total} ₴</span>
              </div>
              {activeCheck.status === 'open' && (
                <div className="flex gap-3">
                  <button onClick={() => payCheck('cash')} className="flex-1 flex items-center justify-center gap-2 py-3 bg-green-600 text-white rounded-xl font-medium hover:bg-green-700">
                    <Banknote size={18} /> Готівка
                  </button>
                  <button onClick={() => payCheck('card')} className="flex-1 flex items-center justify-center gap-2 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700">
                    <CreditCard size={18} /> Картка
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Add items modal */}
      {showAddItems && activeCheck && (
        <AddItemsModal
          checkId={activeCheck.id}
          dishes={dishes}
          stopList={stopList}
          onClose={() => setShowAddItems(false)}
          onAdded={() => { setShowAddItems(false); loadCheck(activeCheck.id); load(); }}
        />
      )}
    </div>
  );
}

function AddItemsModal({ checkId, dishes, stopList, onClose, onAdded }: {
  checkId: string; dishes: Dish[]; stopList: string[]; onClose: () => void; onAdded: () => void;
}) {
  const [cart, setCart] = useState<Record<string, number>>({});

  const toggle = (id: string, delta: number) => {
    setCart((prev) => {
      const n = (prev[id] || 0) + delta;
      if (n <= 0) { const { [id]: _, ...rest } = prev; return rest; }
      return { ...prev, [id]: n };
    });
  };

  const submit = async () => {
    const items = Object.entries(cart).map(([dishId, quantity]) => ({ dishId, quantity }));
    if (!items.length) return;
    try {
      await api.post(`/checks/${checkId}/items`, { items });
      toast.success('Страви додано');
      onAdded();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Помилка');
    }
  };

  const grouped: Record<string, Dish[]> = {};
  dishes.forEach((d) => {
    const cat = d.category?.name || 'Інше';
    if (!grouped[cat]) grouped[cat] = [];
    grouped[cat].push(d);
  });

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-4">Додати страви</h2>

        {Object.entries(grouped).map(([cat, items]) => (
          <div key={cat} className="mb-4">
            <h3 className="text-sm font-medium text-gray-500 mb-2">{cat}</h3>
            <div className="grid grid-cols-2 gap-2">
              {items.map((d) => {
                const stopped = stopList.includes(d.id);
                const qty = cart[d.id] || 0;
                return (
                  <div key={d.id} className={`flex items-center justify-between p-3 rounded-xl border ${stopped ? 'opacity-50 bg-red-50' : ''}`}>
                    <div>
                      <p className="text-sm font-medium flex items-center gap-1">
                        {stopped && <AlertTriangle size={12} className="text-red-500" />}
                        {d.name}
                      </p>
                      <p className="text-xs text-gray-500">{d.price} ₴</p>
                    </div>
                    {!stopped && (
                      <div className="flex items-center gap-2">
                        {qty > 0 && (
                          <>
                            <button onClick={() => toggle(d.id, -1)} className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-sm font-bold hover:bg-gray-200">−</button>
                            <span className="w-6 text-center text-sm font-medium">{qty}</span>
                          </>
                        )}
                        <button onClick={() => toggle(d.id, 1)} className="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-bold hover:bg-blue-200">+</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}

        <div className="flex gap-3 mt-4">
          <button onClick={onClose} className="flex-1 py-2 border rounded-lg font-medium hover:bg-gray-50">Скасувати</button>
          <button onClick={submit} disabled={!Object.keys(cart).length} className="flex-1 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50">
            Додати ({Object.values(cart).reduce((s, v) => s + v, 0)} шт)
          </button>
        </div>
      </div>
    </div>
  );
}
