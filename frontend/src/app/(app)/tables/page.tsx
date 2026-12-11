'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/store/auth';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2 } from 'lucide-react';

interface Table { id: string; number: number; capacity: number; status: string }

export default function TablesPage() {
  const { user } = useAuth();
  const isManager = user?.role === 'manager';
  const [tables, setTables] = useState<Table[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editTable, setEditTable] = useState<Table | null>(null);

  const load = useCallback(() => { api.get('/tables').then((r) => setTables(r.data)); }, []);
  useEffect(() => { load(); }, [load]);

  const deleteTable = async (id: string) => {
    if (!confirm('Видалити стіл?')) return;
    await api.delete(`/tables/${id}`);
    toast.success('Видалено');
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Столи</h1>
        {isManager && (
          <button onClick={() => { setEditTable(null); setShowForm(true); }} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> Додати стіл
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {tables.map((t) => (
          <div key={t.id} className={`relative p-5 rounded-2xl border text-center ${
            t.status === 'free' ? 'bg-green-50 border-green-200' : 'bg-orange-50 border-orange-200'
          }`}>
            <p className="text-3xl font-bold mb-1">#{t.number}</p>
            <p className="text-sm text-gray-500">Місць: {t.capacity}</p>
            <span className={`mt-2 inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
              t.status === 'free' ? 'bg-green-200 text-green-800' : 'bg-orange-200 text-orange-800'
            }`}>
              {t.status === 'free' ? 'Вільний' : 'Зайнятий'}
            </span>
            {isManager && (
              <div className="absolute top-2 right-2 flex gap-1">
                <button onClick={() => { setEditTable(t); setShowForm(true); }} className="p-1 hover:bg-white/60 rounded"><Pencil size={12} /></button>
                <button onClick={() => deleteTable(t.id)} className="p-1 hover:bg-red-100 text-red-500 rounded"><Trash2 size={12} /></button>
              </div>
            )}
          </div>
        ))}
      </div>

      {showForm && (
        <TableFormModal table={editTable} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />
      )}
    </div>
  );
}

function TableFormModal({ table, onClose, onSaved }: { table: Table | null; onClose: () => void; onSaved: () => void }) {
  const [number, setNumber] = useState(table?.number?.toString() ?? '');
  const [capacity, setCapacity] = useState(table?.capacity?.toString() ?? '4');

  const save = async () => {
    const body = { number: parseInt(number), capacity: parseInt(capacity) };
    if (table) await api.patch(`/tables/${table.id}`, body);
    else await api.post('/tables', body);
    toast.success('Збережено');
    onSaved();
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 max-w-sm w-full" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-4">{table ? 'Редагувати стіл' : 'Новий стіл'}</h2>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Номер</label>
            <input type="number" value={number} onChange={(e) => setNumber(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Місткість</label>
            <input type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <button onClick={save} className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">Зберегти</button>
        </div>
      </div>
    </div>
  );
}
