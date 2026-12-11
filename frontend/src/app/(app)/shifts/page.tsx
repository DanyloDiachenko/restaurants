'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/store/auth';
import toast from 'react-hot-toast';
import { Play, Square } from 'lucide-react';

interface Shift { id: string; startTime: string; endTime: string | null; hoursWorked: string | null; user: { name: string } }

export default function ShiftsPage() {
  const { user } = useAuth();
  const isManager = user?.role === 'manager';
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [myActive, setMyActive] = useState<Shift | null>(null);

  const load = useCallback(() => {
    if (isManager) {
      api.get('/shifts').then((r) => setShifts(r.data));
    } else {
      api.get('/shifts/my').then((r) => {
        setShifts(r.data);
        setMyActive(r.data.find((s: Shift) => !s.endTime) || null);
      });
    }
  }, [isManager]);

  useEffect(() => { load(); }, [load]);

  const startShift = async () => {
    try {
      await api.post('/shifts/start');
      toast.success('Зміну розпочато');
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Помилка');
    }
  };

  const endShift = async () => {
    try {
      await api.post('/shifts/end');
      toast.success('Зміну завершено');
      load();
    } catch (err: unknown) {
      toast.error((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Помилка');
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">{isManager ? 'Зміни персоналу' : 'Мої зміни'}</h1>
        {!isManager && (
          <div>
            {myActive ? (
              <button onClick={endShift} className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700">
                <Square size={16} /> Завершити зміну
              </button>
            ) : (
              <button onClick={startShift} className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">
                <Play size={16} /> Почати зміну
              </button>
            )}
          </div>
        )}
      </div>

      {myActive && !isManager && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6">
          <p className="font-medium text-green-800">Зміна активна</p>
          <p className="text-sm text-green-600">Початок: {new Date(myActive.startTime).toLocaleString('uk')}</p>
        </div>
      )}

      <div className="bg-white rounded-xl border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {isManager && <th className="text-left px-4 py-3 font-medium">Працівник</th>}
              <th className="text-left px-4 py-3 font-medium">Початок</th>
              <th className="text-left px-4 py-3 font-medium">Кінець</th>
              <th className="text-right px-4 py-3 font-medium">Годин</th>
              <th className="text-center px-4 py-3 font-medium">Статус</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {shifts.map((s) => (
              <tr key={s.id} className="hover:bg-gray-50">
                {isManager && <td className="px-4 py-3">{s.user?.name}</td>}
                <td className="px-4 py-3">{new Date(s.startTime).toLocaleString('uk')}</td>
                <td className="px-4 py-3">{s.endTime ? new Date(s.endTime).toLocaleString('uk') : '—'}</td>
                <td className="px-4 py-3 text-right">{s.hoursWorked ?? '—'}</td>
                <td className="px-4 py-3 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${s.endTime ? 'bg-gray-100 text-gray-500' : 'bg-green-100 text-green-700'}`}>
                    {s.endTime ? 'Завершена' : 'Активна'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shifts.length === 0 && <p className="text-center py-8 text-gray-400">Змін поки немає</p>}
      </div>
    </div>
  );
}
