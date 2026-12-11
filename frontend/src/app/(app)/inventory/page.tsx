'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, AlertTriangle } from 'lucide-react';

interface Supplier { id: string; name: string; contactInfo: string; address: string }
interface Ingredient { id: string; name: string; unit: string; pricePerUnit: string; currentStock: string; minThreshold: string; supplier?: Supplier }
interface StockMovement { id: string; type: string; quantity: string; reason: string; createdAt: string; ingredient: { name: string } }

export default function InventoryPage() {
  const [tab, setTab] = useState<'ingredients' | 'suppliers' | 'movements'>('ingredients');
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [showIngForm, setShowIngForm] = useState(false);
  const [editIng, setEditIng] = useState<Ingredient | null>(null);
  const [showSupForm, setShowSupForm] = useState(false);
  const [editSup, setEditSup] = useState<Supplier | null>(null);
  const [showMoveForm, setShowMoveForm] = useState(false);

  const load = useCallback(() => {
    api.get('/inventory/ingredients').then((r) => setIngredients(r.data));
    api.get('/inventory/suppliers').then((r) => setSuppliers(r.data));
    api.get('/inventory/movements').then((r) => setMovements(r.data)).catch(() => {});
  }, []);

  useEffect(() => { load(); }, [load]);

  const deleteIng = async (id: string) => {
    if (!confirm('Видалити інгредієнт?')) return;
    await api.delete(`/inventory/ingredients/${id}`).catch(() => toast.error('Помилка'));
    load();
  };
  const deleteSup = async (id: string) => {
    if (!confirm('Видалити постачальника?')) return;
    await api.delete(`/inventory/suppliers/${id}`).catch(() => toast.error('Помилка'));
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Склад</h1>
        <div className="flex gap-2">
          {['ingredients', 'suppliers', 'movements'].map((t) => (
            <button key={t} onClick={() => setTab(t as typeof tab)} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === t ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>
              {t === 'ingredients' ? 'Інгредієнти' : t === 'suppliers' ? 'Постачальники' : 'Рух товарів'}
            </button>
          ))}
        </div>
      </div>

      {tab === 'ingredients' && (
        <>
          <button onClick={() => { setEditIng(null); setShowIngForm(true); }} className="mb-4 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> Додати інгредієнт
          </button>
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Назва</th>
                  <th className="text-left px-4 py-3 font-medium">Одиниця</th>
                  <th className="text-right px-4 py-3 font-medium">Ціна/од</th>
                  <th className="text-right px-4 py-3 font-medium">Залишок</th>
                  <th className="text-right px-4 py-3 font-medium">Мін. поріг</th>
                  <th className="text-left px-4 py-3 font-medium">Постачальник</th>
                  <th className="text-right px-4 py-3 font-medium">Дії</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {ingredients.map((ing) => {
                  const low = parseFloat(ing.currentStock) <= parseFloat(ing.minThreshold);
                  return (
                    <tr key={ing.id} className={`hover:bg-gray-50 ${low ? 'bg-red-50' : ''}`}>
                      <td className="px-4 py-3 font-medium flex items-center gap-1">
                        {low && <AlertTriangle size={14} className="text-red-500" />}
                        {ing.name}
                      </td>
                      <td className="px-4 py-3 text-gray-500">{ing.unit}</td>
                      <td className="px-4 py-3 text-right">{ing.pricePerUnit} ₴</td>
                      <td className={`px-4 py-3 text-right font-medium ${low ? 'text-red-600' : ''}`}>{ing.currentStock}</td>
                      <td className="px-4 py-3 text-right text-gray-500">{ing.minThreshold}</td>
                      <td className="px-4 py-3 text-gray-500">{ing.supplier?.name ?? '—'}</td>
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => { setEditIng(ing); setShowIngForm(true); }} className="p-1.5 hover:bg-gray-100 rounded"><Pencil size={14} /></button>
                        <button onClick={() => deleteIng(ing.id)} className="p-1.5 hover:bg-red-50 text-red-500 rounded"><Trash2 size={14} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'suppliers' && (
        <>
          <button onClick={() => { setEditSup(null); setShowSupForm(true); }} className="mb-4 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> Додати постачальника
          </button>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {suppliers.map((s) => (
              <div key={s.id} className="bg-white rounded-xl border p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{s.name}</p>
                    <p className="text-sm text-gray-500">{s.contactInfo}</p>
                    <p className="text-sm text-gray-400">{s.address}</p>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditSup(s); setShowSupForm(true); }} className="p-1.5 hover:bg-gray-100 rounded"><Pencil size={14} /></button>
                    <button onClick={() => deleteSup(s.id)} className="p-1.5 hover:bg-red-50 text-red-500 rounded"><Trash2 size={14} /></button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {tab === 'movements' && (
        <>
          <button onClick={() => setShowMoveForm(true)} className="mb-4 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> Додати рух
          </button>
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Дата</th>
                  <th className="text-left px-4 py-3 font-medium">Інгредієнт</th>
                  <th className="text-left px-4 py-3 font-medium">Тип</th>
                  <th className="text-right px-4 py-3 font-medium">Кількість</th>
                  <th className="text-left px-4 py-3 font-medium">Причина</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {movements.map((m) => (
                  <tr key={m.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-500">{new Date(m.createdAt).toLocaleString('uk')}</td>
                    <td className="px-4 py-3">{m.ingredient?.name}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-xs font-medium ${m.type === 'PURCHASE' ? 'bg-green-100 text-green-700' : m.type === 'SALE_WRITEOFF' ? 'bg-red-100 text-red-700' : 'bg-gray-100'}`}>
                        {m.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">{m.quantity}</td>
                    <td className="px-4 py-3 text-gray-500">{m.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {showIngForm && <IngredientFormModal ingredient={editIng} suppliers={suppliers} onClose={() => setShowIngForm(false)} onSaved={() => { setShowIngForm(false); load(); }} />}
      {showSupForm && <SupplierFormModal supplier={editSup} onClose={() => setShowSupForm(false)} onSaved={() => { setShowSupForm(false); load(); }} />}
      {showMoveForm && <MovementFormModal ingredients={ingredients} onClose={() => setShowMoveForm(false)} onSaved={() => { setShowMoveForm(false); load(); }} />}
    </div>
  );
}

function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-4">{title}</h2>
        {children}
      </div>
    </div>
  );
}

function IngredientFormModal({ ingredient: ing, suppliers, onClose, onSaved }: { ingredient: Ingredient | null; suppliers: Supplier[]; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(ing?.name ?? '');
  const [unit, setUnit] = useState(ing?.unit ?? 'kg');
  const [pricePerUnit, setPricePerUnit] = useState(ing?.pricePerUnit ?? '');
  const [currentStock, setCurrentStock] = useState(ing?.currentStock ?? '0');
  const [minThreshold, setMinThreshold] = useState(ing?.minThreshold ?? '0');
  const [supplierId, setSupplierId] = useState(ing?.supplier?.id ?? '');

  const save = async () => {
    const body = { name, unit, pricePerUnit: parseFloat(pricePerUnit), currentStock: parseFloat(currentStock), minThreshold: parseFloat(minThreshold), supplierId: supplierId || undefined };
    if (ing) await api.patch(`/inventory/ingredients/${ing.id}`, body);
    else await api.post('/inventory/ingredients', body);
    toast.success('Збережено');
    onSaved();
  };

  return (
    <Modal title={ing ? 'Редагувати інгредієнт' : 'Новий інгредієнт'} onClose={onClose}>
      <div className="space-y-3">
        <Input label="Назва" value={name} onChange={setName} />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Одиниця</label>
            <select value={unit} onChange={(e) => setUnit(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              <option value="kg">кг</option><option value="l">л</option><option value="pcs">шт</option>
            </select>
          </div>
          <Input label="Ціна/од (₴)" type="number" value={pricePerUnit} onChange={setPricePerUnit} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Залишок" type="number" value={currentStock} onChange={setCurrentStock} />
          <Input label="Мін. поріг" type="number" value={minThreshold} onChange={setMinThreshold} />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Постачальник</label>
          <select value={supplierId} onChange={(e) => setSupplierId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
            <option value="">—</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <button onClick={save} className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">Зберегти</button>
      </div>
    </Modal>
  );
}

function SupplierFormModal({ supplier: sup, onClose, onSaved }: { supplier: Supplier | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(sup?.name ?? '');
  const [contactInfo, setContactInfo] = useState(sup?.contactInfo ?? '');
  const [address, setAddress] = useState(sup?.address ?? '');

  const save = async () => {
    if (sup) await api.patch(`/inventory/suppliers/${sup.id}`, { name, contactInfo, address });
    else await api.post('/inventory/suppliers', { name, contactInfo, address });
    toast.success('Збережено');
    onSaved();
  };

  return (
    <Modal title={sup ? 'Редагувати постачальника' : 'Новий постачальник'} onClose={onClose}>
      <div className="space-y-3">
        <Input label="Назва" value={name} onChange={setName} />
        <Input label="Контакт" value={contactInfo} onChange={setContactInfo} />
        <Input label="Адреса" value={address} onChange={setAddress} />
        <button onClick={save} className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">Зберегти</button>
      </div>
    </Modal>
  );
}

function MovementFormModal({ ingredients, onClose, onSaved }: { ingredients: Ingredient[]; onClose: () => void; onSaved: () => void }) {
  const [ingredientId, setIngredientId] = useState('');
  const [type, setType] = useState('MANUAL_ADJUSTMENT');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');

  const save = async () => {
    await api.post('/inventory/movements', { ingredientId, type, quantity: parseFloat(quantity), reason });
    toast.success('Рух зареєстровано');
    onSaved();
  };

  return (
    <Modal title="Новий рух товарів" onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Інгредієнт</label>
          <select value={ingredientId} onChange={(e) => setIngredientId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
            <option value="">Оберіть</option>
            {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Тип</label>
          <select value={type} onChange={(e) => setType(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
            <option value="MANUAL_ADJUSTMENT">Корекція</option>
            <option value="WRITEOFF">Списання</option>
            <option value="INVENTORY">Інвентаризація</option>
          </select>
        </div>
        <Input label="Кількість" type="number" value={quantity} onChange={setQuantity} />
        <Input label="Причина" value={reason} onChange={setReason} />
        <button onClick={save} className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">Зберегти</button>
      </div>
    </Modal>
  );
}

function Input({ label, value, onChange, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; type?: string }) {
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <input type={type} value={value} onChange={(e) => onChange(e.target.value)} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent" />
    </div>
  );
}
