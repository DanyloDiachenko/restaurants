'use client';

import { useEffect, useState, useCallback } from 'react';
import api from '@/lib/api';
import { useAuth } from '@/store/auth';
import toast from 'react-hot-toast';
import { Plus, Pencil, Trash2, ChefHat } from 'lucide-react';

interface Category { id: string; name: string; sortOrder: number }
interface Ingredient { id: string; name: string; unit: string; pricePerUnit: string }
interface RecipeItem { ingredientId: string; weightGross: number; weightNet: number; ingredient?: Ingredient }
interface Dish {
  id: string; name: string; description: string; price: string; status: string;
  foodCost: string; foodCostPct: string; category: Category; recipeItems: RecipeItem[];
}

export default function MenuPage() {
  const { user } = useAuth();
  const isManager = user?.role === 'manager';
  const [categories, setCategories] = useState<Category[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [tab, setTab] = useState<'dishes' | 'categories'>('dishes');
  const [showDishForm, setShowDishForm] = useState(false);
  const [editDish, setEditDish] = useState<Dish | null>(null);
  const [showCatForm, setShowCatForm] = useState(false);
  const [editCat, setEditCat] = useState<Category | null>(null);

  const load = useCallback(() => {
    api.get('/menu/dishes').then((r) => setDishes(r.data));
    api.get('/menu/categories').then((r) => setCategories(r.data));
    if (isManager) api.get('/inventory/ingredients').then((r) => setIngredients(r.data));
  }, [isManager]);

  useEffect(() => { load(); }, [load]);

  const deleteDish = async (id: string) => {
    if (!confirm('Видалити страву?')) return;
    await api.delete(`/menu/dishes/${id}`);
    toast.success('Страву видалено');
    load();
  };

  const deleteCat = async (id: string) => {
    if (!confirm('Видалити категорію?')) return;
    try {
      await api.delete(`/menu/categories/${id}`);
      toast.success('Категорію видалено');
      load();
    } catch { toast.error('Не вдалося видалити (є страви?)'); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Меню</h1>
        <div className="flex gap-2">
          <button onClick={() => setTab('dishes')} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'dishes' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>Страви</button>
          <button onClick={() => setTab('categories')} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === 'categories' ? 'bg-blue-600 text-white' : 'bg-gray-100'}`}>Категорії</button>
        </div>
      </div>

      {tab === 'dishes' && (
        <>
          {isManager && (
            <button onClick={() => { setEditDish(null); setShowDishForm(true); }} className="mb-4 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              <Plus size={16} /> Додати страву
            </button>
          )}
          <div className="bg-white rounded-xl border overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Назва</th>
                  <th className="text-left px-4 py-3 font-medium">Категорія</th>
                  <th className="text-right px-4 py-3 font-medium">Ціна</th>
                  <th className="text-right px-4 py-3 font-medium">Food Cost</th>
                  <th className="text-center px-4 py-3 font-medium">Статус</th>
                  {isManager && <th className="text-right px-4 py-3 font-medium">Дії</th>}
                </tr>
              </thead>
              <tbody className="divide-y">
                {dishes.map((d) => (
                  <tr key={d.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium">{d.name}</td>
                    <td className="px-4 py-3 text-gray-500">{d.category?.name}</td>
                    <td className="px-4 py-3 text-right">{d.price} ₴</td>
                    <td className="px-4 py-3 text-right">{d.foodCost} ₴ ({d.foodCostPct}%)</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${d.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                        {d.status === 'active' ? 'Активна' : 'Прихована'}
                      </span>
                    </td>
                    {isManager && (
                      <td className="px-4 py-3 text-right">
                        <button onClick={() => { setEditDish(d); setShowDishForm(true); }} className="p-1.5 hover:bg-gray-100 rounded"><Pencil size={14} /></button>
                        <button onClick={() => deleteDish(d.id)} className="p-1.5 hover:bg-red-50 text-red-500 rounded"><Trash2 size={14} /></button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
            {dishes.length === 0 && <p className="text-center py-8 text-gray-400">Страв поки немає</p>}
          </div>
        </>
      )}

      {tab === 'categories' && (
        <>
          {isManager && (
            <button onClick={() => { setEditCat(null); setShowCatForm(true); }} className="mb-4 flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
              <Plus size={16} /> Додати категорію
            </button>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {categories.map((c) => (
              <div key={c.id} className="bg-white rounded-xl border p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">{c.name}</p>
                  <p className="text-xs text-gray-400">Порядок: {c.sortOrder}</p>
                </div>
                {isManager && (
                  <div className="flex gap-1">
                    <button onClick={() => { setEditCat(c); setShowCatForm(true); }} className="p-1.5 hover:bg-gray-100 rounded"><Pencil size={14} /></button>
                    <button onClick={() => deleteCat(c.id)} className="p-1.5 hover:bg-red-50 text-red-500 rounded"><Trash2 size={14} /></button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      {showDishForm && (
        <DishFormModal
          dish={editDish}
          categories={categories}
          ingredients={ingredients}
          onClose={() => setShowDishForm(false)}
          onSaved={() => { setShowDishForm(false); load(); }}
        />
      )}
      {showCatForm && (
        <CategoryFormModal
          category={editCat}
          onClose={() => setShowCatForm(false)}
          onSaved={() => { setShowCatForm(false); load(); }}
        />
      )}
    </div>
  );
}

function CategoryFormModal({ category, onClose, onSaved }: { category: Category | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(category?.name ?? '');
  const [sortOrder, setSortOrder] = useState(category?.sortOrder ?? 0);

  const save = async () => {
    if (category) {
      await api.patch(`/menu/categories/${category.id}`, { name, sortOrder });
    } else {
      await api.post('/menu/categories', { name, sortOrder });
    }
    toast.success(category ? 'Оновлено' : 'Створено');
    onSaved();
  };

  return (
    <Modal title={category ? 'Редагувати категорію' : 'Нова категорія'} onClose={onClose}>
      <div className="space-y-4">
        <Input label="Назва" value={name} onChange={setName} />
        <Input label="Порядок" type="number" value={sortOrder.toString()} onChange={(v) => setSortOrder(Number(v))} />
        <button onClick={save} className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">Зберегти</button>
      </div>
    </Modal>
  );
}

function DishFormModal({ dish, categories, ingredients, onClose, onSaved }: {
  dish: Dish | null; categories: Category[]; ingredients: Ingredient[]; onClose: () => void; onSaved: () => void;
}) {
  const [name, setName] = useState(dish?.name ?? '');
  const [description, setDescription] = useState(dish?.description ?? '');
  const [price, setPrice] = useState(dish?.price ?? '');
  const [categoryId, setCategoryId] = useState(dish?.category?.id ?? '');
  const [status, setStatus] = useState(dish?.status ?? 'active');
  const [recipe, setRecipe] = useState<{ ingredientId: string; weightGross: number; weightNet: number }[]>(
    dish?.recipeItems?.map((r) => ({ ingredientId: r.ingredientId || (r as unknown as { ingredient: { id: string } }).ingredient?.id, weightGross: r.weightGross, weightNet: r.weightNet })) ?? [],
  );

  const addRecipeItem = () => setRecipe([...recipe, { ingredientId: '', weightGross: 0, weightNet: 0 }]);
  const removeRecipeItem = (i: number) => setRecipe(recipe.filter((_, idx) => idx !== i));

  const save = async () => {
    const body = { name, description, price: parseFloat(price), categoryId, status, recipeItems: recipe };
    if (dish) {
      await api.patch(`/menu/dishes/${dish.id}`, body);
    } else {
      await api.post('/menu/dishes', body);
    }
    toast.success(dish ? 'Оновлено' : 'Створено');
    onSaved();
  };

  return (
    <Modal title={dish ? 'Редагувати страву' : 'Нова страва'} onClose={onClose} wide>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Input label="Назва" value={name} onChange={setName} />
          <Input label="Ціна (₴)" type="number" value={price} onChange={setPrice} />
        </div>
        <Input label="Опис" value={description} onChange={setDescription} />
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Категорія</label>
            <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              <option value="">Оберіть</option>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Статус</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full px-3 py-2 border rounded-lg">
              <option value="active">Активна</option>
              <option value="hidden">Прихована</option>
            </select>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-gray-700 flex items-center gap-1"><ChefHat size={14} /> Калькуляційна картка</label>
            <button onClick={addRecipeItem} className="text-xs text-blue-600 hover:underline">+ Додати інгредієнт</button>
          </div>
          {recipe.map((r, i) => (
            <div key={i} className="flex gap-2 mb-2 items-end">
              <div className="flex-1">
                <select value={r.ingredientId} onChange={(e) => { const n = [...recipe]; n[i].ingredientId = e.target.value; setRecipe(n); }} className="w-full px-2 py-1.5 border rounded text-sm">
                  <option value="">Інгредієнт</option>
                  {ingredients.map((ing) => <option key={ing.id} value={ing.id}>{ing.name} ({ing.unit})</option>)}
                </select>
              </div>
              <input type="number" step="0.001" placeholder="Брутто" value={r.weightGross || ''} onChange={(e) => { const n = [...recipe]; n[i].weightGross = parseFloat(e.target.value) || 0; setRecipe(n); }} className="w-24 px-2 py-1.5 border rounded text-sm" />
              <input type="number" step="0.001" placeholder="Нетто" value={r.weightNet || ''} onChange={(e) => { const n = [...recipe]; n[i].weightNet = parseFloat(e.target.value) || 0; setRecipe(n); }} className="w-24 px-2 py-1.5 border rounded text-sm" />
              <button onClick={() => removeRecipeItem(i)} className="p-1 text-red-500 hover:bg-red-50 rounded"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>

        <button onClick={save} className="w-full py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700">Зберегти</button>
      </div>
    </Modal>
  );
}

function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={onClose}>
      <div className={`bg-white rounded-2xl p-6 ${wide ? 'max-w-2xl' : 'max-w-md'} w-full max-h-[90vh] overflow-y-auto`} onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-semibold mb-4">{title}</h2>
        {children}
      </div>
    </div>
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
