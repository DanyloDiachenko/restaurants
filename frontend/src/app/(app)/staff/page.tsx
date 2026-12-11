'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, UserCheck, UserX } from 'lucide-react';

interface Staff { id: string; name: string; email: string; role: string; isActive: boolean }

export default function StaffPage() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editStaff, setEditStaff] = useState<Staff | null>(null);

  const load = useCallback(() => { api.get('/staff').then((r) => setStaff(r.data)); }, []);
  useEffect(() => { load(); }, [load]);

  const toggleActive = async (s: Staff) => {
    await api.patch(`/staff/${s.id}`, { isActive: !s.isActive });
    toast.success(s.isActive ? 'Деактивовано' : 'Активовано');
    load();
  };

  const deleteStaff = async (id: string) => {
    if (!confirm('Видалити працівника?')) return;
    await api.delete(`/staff/${id}`);
    toast.success('Видалено');
    load();
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Персонал</h1>
        <button onClick={() => { setEditStaff(null); setShowForm(true); }} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
          <Plus size={16} /> Додати працівника
        </button>
      </div>

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="text-left px-4 py-3 font-medium">Ім'я</th>
              <th className="text-left px-4 py-3 font-medium">Email</th>
              <th className="text-center px-4 py-3 font-medium">Роль</th>
              <th className="text-center px-4 py-3 font-medium">Статус</th>
              <th className="text-right px-4 py-3 font-medium">Дії</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {staff.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50">
                <td className="px-4 py-3 font-medium">{s.name}</td>
                <td className="px-4 py-3 text-gray-500">{s.email}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.role === 'manager' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                    {s.role === 'manager' ? 'Менеджер' : 'Офіціант'}
                  </span>
                </td>
                <td className="px-4 py-3 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.isActive ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                    {s.isActive ? 'Активний' : 'Неактивний'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button onClick={() => toggleActive(s)} className="p-1.5 hover:bg-gray-100 rounded" title={s.isActive ? 'Деактивувати' : 'Активувати'}>
                    {s.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                  </button>
                  <button onClick={() => { setEditStaff(s); setShowForm(true); }} className="p-1.5 hover:bg-gray-100 rounded"><Pencil size={14} /></button>
                  <button onClick={() => deleteStaff(s.id)} className="p-1.5 hover:bg-red-50 text-red-500 rounded"><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showForm && <StaffFormModal staff={editStaff} onClose={() => setShowForm(false)} onSaved={() => { setShowForm(false); load(); }} />}
    </div>
  );
}

function StaffFormModal({ staff, onClose, onSaved }: { staff: Staff | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(staff?.name ?? '');
  const [email, setEmail] = useState(staff?.email ?? '');
  const [role, setRole] = useState(staff?.role ?? 'waiter');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');

  const save = async () => {
    const body: Record<string, unknown> = { name, email, role };
    if (password) body.password = password;
    if (pin) body.pin = pin;
    try {
      if (staff) await api.patch(`/staff/${staff.id}`, body);
      else await api.post('/staff', body);
      toast.success('Збережено');
      onSaved();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Помилка');
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-4">{staff ? 'Редагувати' : 'Новий працівник'}</h2>
        <div className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ім'я</label>
            <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Роль</label>
            <select value={role} onChange={(e) => setRole(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              <option value="waiter">Офіціант</option>
              <option value="manager">Менеджер</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Пароль {staff ? '(залиште порожнім)' : ''}</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full px-3 py-2 border rounded-lg" />
          </div>
          {role === 'waiter' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">PIN-код {staff ? '(залиште порожнім)' : ''}</label>
              <input maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))} className="w-full px-3 py-2 border rounded-lg" />
            </div>
          )}
          <button onClick={save} className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">Зберегти</button>
        </div>
      </div>
    </div>
  );
}
