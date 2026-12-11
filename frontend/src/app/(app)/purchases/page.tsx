'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Plus, Truck, Trash2 } from 'lucide-react';

interface Supplier { id: string; name: string }
interface Ingredient { id: string; name: string; unit: string }
interface PurchaseItem { id: string; ingredient: Ingredient; quantity: string; price: string }
interface PurchaseOrder { id: string; status: string; totalAmount: string; createdAt: string; supplier: Supplier; items: PurchaseItem[] }

export default function PurchasesPage() {
  const [orders, setOrders] = useState<PurchaseOrder[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(() => {
    api.get('/purchases').then((r) => setOrders(r.data));
    api.get('/inventory/suppliers').then((r) => setSuppliers(r.data));
    api.get('/inventory/ingredients').then((r) => setIngredients(r.data));
  }, []);

  useEffect(() => { load(); }, [load]);

  const deliver = async (id: string) => {
    try {
      await api.post(`/purchases/${id}/deliver`);
      toast.success('Доставку прийнято, залишки оновлено');
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Помилка');
    }
  };

  const deleteOrder = async (id: string) => {
    if (!confirm('Видалити замовлення?')) return;
    await api.delete(`/purchases/${id}`);
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Закупівлі</h1>
        <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> Нове замовлення
        </button>
      </div>

      <div className="space-y-4">
        {orders.map((o) => (
          <div key={o.id} className="bg-white rounded-xl border p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-semibold">{o.supplier?.name}</p>
                <p className="text-sm text-gray-500">{new Date(o.createdAt).toLocaleString('uk')}</p>
              </div>
              <div className="flex items-center gap-3">
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  o.status === 'pending' ? 'bg-yellow-100 text-yellow-700' : 'bg-green-100 text-green-700'
                }`}>
                  {o.status === 'pending' ? 'Очікується' : 'Доставлено'}
                </span>
                <span className="font-semibold">{o.totalAmount} ₴</span>
                {o.status === 'pending' && (
                  <>
                    <button onClick={() => deliver(o.id)} className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700">
                      <Truck size={14} /> Прийняти
                    </button>
                    <button onClick={() => deleteOrder(o.id)} className="p-1.5 hover:bg-red-50 text-red-500 rounded"><Trash2 size={14} /></button>
                  </>
                )}
              </div>
            </div>
            <table className="w-full text-sm">
              <thead className="text-gray-500">
                <tr>
                  <th className="text-left py-1">Інгредієнт</th>
                  <th className="text-right py-1">К-ть</th>
                  <th className="text-right py-1">Ціна</th>
                  <th className="text-right py-1">Сума</th>
                </tr>
              </thead>
              <tbody>
                {o.items?.map((it) => (
                  <tr key={it.id}>
                    <td className="py-1">{it.ingredient?.name}</td>
                    <td className="py-1 text-right">{it.quantity}</td>
                    <td className="py-1 text-right">{it.price} ₴</td>
                    <td className="py-1 text-right font-medium">{(parseFloat(it.quantity) * parseFloat(it.price)).toFixed(2)} ₴</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
        {orders.length === 0 && <p className="text-center py-8 text-gray-400">Замовлень поки немає</p>}
      </div>

      {showForm && (
        <PurchaseFormModal suppliers={suppliers} ingredients={ingredients} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />
      )}
    </div>
  );
}

function PurchaseFormModal({ suppliers, ingredients, onClose, onSaved }: {
  suppliers: Supplier[]; ingredients: Ingredient[]; onClose: () => void; onSaved: () => void;
}) {
  const [supplierId, setSupplierId] = useState('');
  const [items, setItems] = useState<{ ingredientId: string; quantity: number; price: number }[]>([{ ingredientId: '', quantity: 0, price: 0 }]);

  const addItem = () => setItems([...items, { ingredientId: '', quantity: 0, price: 0 }]);
  const removeItem = (i: number) => setItems(items.filter((_, idx) => idx !== i));

  const save = async () => {
    try {
      await api.post('/purchases', { supplierId, items: items.filter((it) => it.ingredientId) });
      toast.success('Замовлення створено');
      onSaved();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Помилка');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-4">Нове замовлення постачальнику</h2>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Постачальник</label>
            <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              <option value="">Оберіть</option>
              {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>

          <div>
            <div className="flex justify-between mb-2">
              <label className="text-sm font-medium text-gray-700">Позиції</label>
              <button onClick={addItem} className="text-xs text-blue-600 hover:underline">+ Додати</button>
            </div>
            {items.map((it, i) => (
              <div key={i} className="flex gap-2 mb-2">
                <select value={it.ingredientId} onChange={(e) => { const n = [...items]; n[i].ingredientId = e.target.value; setItems(n); }} className="flex-1 px-2 py-1.5 border rounded text-sm">
                  <option value="">Інгредієнт</option>
                  {ingredients.map((ing) => <option key={ing.id} value={ing.id}>{ing.name}</option>)}
                </select>
                <input type="number" placeholder="К-ть" value={it.quantity || ''} onChange={(e) => { const n = [...items]; n[i].quantity = parseFloat(e.target.value) || 0; setItems(n); }} className="w-20 px-2 py-1.5 border rounded text-sm" />
                <input type="number" placeholder="Ціна" value={it.price || ''} onChange={(e) => { const n = [...items]; n[i].price = parseFloat(e.target.value) || 0; setItems(n); }} className="w-24 px-2 py-1.5 border rounded text-sm" />
                {items.length > 1 && <button onClick={() => removeItem(i)} className="p-1 text-red-500"><Trash2 size={14} /></button>}
              </div>
            ))}
          </div>

          <button onClick={save} className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">Створити замовлення</button>
        </div>
      </div>
    </div>
  );
}
