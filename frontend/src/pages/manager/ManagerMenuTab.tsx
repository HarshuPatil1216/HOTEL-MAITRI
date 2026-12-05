import React, { useState } from 'react';
import { Plus, Search, Trash2, Edit3, Upload, Check, X } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatCurrency } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { VegBadge } from '../../components/VegBadge';
import { Category, DietaryType, MenuGroup, MenuItem } from '../../types';

export function ManagerMenuTab({
  categories,
  items,
  currency,
  onRefresh,
}: {
  categories: Category[];
  items: MenuItem[];
  currency: string;
  onRefresh: () => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<number | 'ALL'>('ALL');

  // New Category form (bilingual + mainGroup + parent subcategory support)
  const [newCatName, setNewCatName] = useState('');
  const [newCatNameMr, setNewCatNameMr] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatGroup, setNewCatGroup] = useState<MenuGroup>('VEG');
  const [newCatParentId, setNewCatParentId] = useState<string>('');

  // Item Modal (create/edit bilingual)
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const { showToast } = useToast();

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/manager/categories', {
        name: newCatName,
        nameMr: newCatNameMr || null,
        description: newCatDesc,
        descriptionMr: null,
        mainGroup: newCatGroup,
        parentCategoryId: newCatParentId ? Number(newCatParentId) : null,
        sortOrder: categories.length + 1,
        active: true,
      });
      setNewCatName('');
      setNewCatNameMr('');
      setNewCatDesc('');
      setNewCatParentId('');
      showToast('Category added', 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create category'), 'error');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      await api.delete(`/api/manager/categories/${id}`);
      showToast('Category deleted', 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Cannot delete category'), 'error');
    }
  };

  const handleToggleStock = async (item: MenuItem) => {
    try {
      await api.patch(`/api/manager/menu-items/${item.id}/availability`, {
        available: !item.available,
      });
      showToast(`${item.name} marked ${!item.available ? 'Available' : 'Out of Stock'}`, 'info');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update stock'), 'error');
    }
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.post<{ imageUrl: string }>('/api/manager/menu-items/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setEditingItem((prev) => (prev ? { ...prev, imageUrl: res.data.imageUrl } : prev));
      showToast('Image uploaded to cloud storage', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Cloud upload not configured; paste an HTTPS image URL instead'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSaving(true);
    try {
      const payload = {
        categoryId: editingItem.categoryId || categories[0]?.id,
        name: editingItem.name,
        nameMr: editingItem.nameMr || '',
        description: editingItem.description || '',
        descriptionMr: editingItem.descriptionMr || '',
        price: Number(editingItem.price),
        halfPrice: editingItem.halfPrice ? Number(editingItem.halfPrice) : null,
        halfOptionLabel: editingItem.halfOptionLabel?.trim() || null,
        fullOptionLabel: editingItem.fullOptionLabel?.trim() || null,
        imageUrl: editingItem.imageUrl || '',
        dietaryType: (editingItem.dietaryType || 'VEG') as DietaryType,
        available: editingItem.available ?? true,
        preparationTimeMins: Number(editingItem.preparationTimeMins || 15),
        featured: Boolean(editingItem.featured),
      };
      if (editingItem.id) {
        await api.put(`/api/manager/menu-items/${editingItem.id}`, payload);
        showToast('Menu item updated', 'success');
      } else {
        await api.post('/api/manager/menu-items', payload);
        showToast('Menu item added', 'success');
      }
      setEditingItem(null);
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save menu item'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (id: number) => {
    try {
      await api.delete(`/api/manager/menu-items/${id}`);
      showToast('Menu item deleted', 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Item updated'), 'info');
      await onRefresh();
    }
  };

  const filteredItems = items.filter((it) => {
    if (catFilter !== 'ALL' && it.categoryId !== catFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      if (!it.name.toLowerCase().includes(q) && !(it.nameMr || '').toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const parentCandidates = categories.filter((c) => !c.parentCategoryId);

  return (
    <div className="space-y-6">
      {/* Categories Manager */}
      <section className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4">
        <div>
          <h2 className="font-serif text-lg font-bold">Food &amp; Drinks Categories (Bilingual)</h2>
          <p className="text-xs text-stone-500">
            Supports main groups (VEG, NON-VEG, DRINKS) and Drinks subcategories (Cold Drinks, Juices, Water, Mocktails).
          </p>
        </div>

        <form onSubmit={handleCreateCategory} className="grid sm:grid-cols-6 gap-3">
          <input
            type="text"
            required
            value={newCatName}
            onChange={(e) => setNewCatName(e.target.value)}
            placeholder="Category (English)"
            className="px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
          <input
            type="text"
            value={newCatNameMr}
            onChange={(e) => setNewCatNameMr(e.target.value)}
            placeholder="नाव (मराठी)"
            className="px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
          <select
            value={newCatGroup}
            onChange={(e) => setNewCatGroup(e.target.value as MenuGroup)}
            className="px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
          >
            <option value="VEG">Group: VEG</option>
            <option value="NON_VEG">Group: NON-VEG</option>
            <option value="DRINKS">Group: DRINKS</option>
          </select>
          <select
            value={newCatParentId}
            onChange={(e) => setNewCatParentId(e.target.value)}
            className="px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
          >
            <option value="">No Parent (Top-Level)</option>
            {parentCandidates.map((p) => (
              <option key={p.id} value={p.id}>Subcategory of {p.name}</option>
            ))}
          </select>
          <input
            type="text"
            value={newCatDesc}
            onChange={(e) => setNewCatDesc(e.target.value)}
            placeholder="Short description"
            className="px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
          <button
            type="submit"
            className="py-2 px-4 rounded-xl bg-cardamom text-sand text-sm font-semibold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Category
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          {categories.map((c) => (
            <div
              key={c.id}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-stone-100 text-xs font-semibold"
            >
              <span className="px-1.5 py-0.5 rounded bg-white text-[10px] font-bold text-stone-600">
                {c.mainGroup}
              </span>
              <span>
                {c.name}
                {c.nameMr ? ` (${c.nameMr})` : ''}
                {c.parentCategoryName ? ` → ${c.parentCategoryName}` : ''}
              </span>
              <button
                onClick={() => handleDeleteCategory(c.id)}
                className="text-stone-400 hover:text-chili"
                title="Delete empty category"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Menu Items Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 items-center flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search English or Marathi..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-stone-200 text-sm"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
            className="px-3 py-2 rounded-xl bg-white border border-stone-200 text-sm"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} {c.nameMr ? `(${c.nameMr})` : ''}
              </option>
            ))}
          </select>
        </div>

        <button
          onClick={() =>
            setEditingItem({
              categoryId: categories[0]?.id,
              dietaryType: 'VEG',
              available: true,
              preparationTimeMins: 15,
              featured: false,
            })
          }
          className="px-4 py-2.5 rounded-xl bg-saffron hover:bg-orange-700 text-white text-sm font-semibold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add Dish
        </button>
      </div>

      {/* Menu Items List */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredItems.map((item) => (
          <div
            key={item.id}
            className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm flex flex-col justify-between gap-3"
          >
            <div className="flex gap-3">
              {item.imageUrl ? (
                <img src={item.imageUrl} alt={item.name} className="w-20 h-20 rounded-xl object-cover shrink-0" />
              ) : (
                <div className="w-20 h-20 rounded-xl bg-stone-100 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <VegBadge type={item.dietaryType} />
                  <span className="text-[11px] text-stone-500">{item.categoryName}</span>
                </div>
                <h3 className="font-bold text-sm truncate mt-0.5">{item.name}</h3>
                {item.nameMr && (
                  <div className="text-xs font-medium text-saffron truncate">{item.nameMr}</div>
                )}
                <p className="text-xs text-stone-500 line-clamp-2 mt-0.5">{item.description}</p>
                <div className="font-mono font-bold text-sm mt-1 tabular-nums">
                  {item.halfPrice ? (
                    <span>
                      {item.halfOptionLabel || 'Half'} {formatCurrency(item.halfPrice, currency)} •{' '}
                      {item.fullOptionLabel || 'Full'} {formatCurrency(item.price, currency)}
                    </span>
                  ) : (
                    formatCurrency(item.price, currency)
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-stone-100">
              <button
                onClick={() => handleToggleStock(item)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold inline-flex items-center gap-1 ${
                  item.available
                    ? 'bg-emerald-50 text-basil border border-emerald-200'
                    : 'bg-red-50 text-chili border border-red-200'
                }`}
              >
                <Check className="w-3 h-3" />
                {item.available ? 'Available' : 'Out of Stock'}
              </button>

              <div className="flex gap-1.5">
                <button
                  onClick={() => setEditingItem(item)}
                  className="p-2 rounded-lg bg-stone-100 hover:bg-stone-200 text-stone-700"
                  title="Edit"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleDeleteItem(item.id)}
                  className="p-2 rounded-lg bg-red-50 hover:bg-red-100 text-chili"
                  title="Delete"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add / Edit Item Modal (Bilingual English + Marathi) */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveItem}
            className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold">
                {editingItem.id ? 'Edit Dish (English & मराठी)' : 'Add New Dish (English & मराठी)'}
              </h3>
              <button type="button" onClick={() => setEditingItem(null)} className="p-1.5 rounded-lg bg-stone-100">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Dish Name (English)</label>
                <input
                  type="text"
                  required
                  value={editingItem.name || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, name: e.target.value })}
                  placeholder="e.g. Paneer Masala"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">पदार्थाचे नाव (मराठी)</label>
                <input
                  type="text"
                  value={editingItem.nameMr || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, nameMr: e.target.value })}
                  placeholder="उदा. पनीर मसाला"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Category</label>
                <select
                  value={editingItem.categoryId || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, categoryId: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Full / Option 2 Price ({currency})</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={editingItem.price ?? ''}
                  onChange={(e) => setEditingItem({ ...editingItem, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Half / Option 1 Price (Opt)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={editingItem.halfPrice ?? ''}
                  onChange={(e) =>
                    setEditingItem({
                      ...editingItem,
                      halfPrice: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  placeholder="Optional"
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Dietary</label>
                <select
                  value={editingItem.dietaryType || 'VEG'}
                  onChange={(e) => setEditingItem({ ...editingItem, dietaryType: e.target.value as DietaryType })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
                >
                  <option value="VEG">Veg</option>
                  <option value="NON_VEG">Non-Veg</option>
                </select>
              </div>
            </div>

            {(editingItem.halfPrice != null || editingItem.halfOptionLabel || editingItem.fullOptionLabel) && (
              <div className="grid sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Option 1 / Half Label (Editable)
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={editingItem.halfOptionLabel || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, halfOptionLabel: e.target.value })}
                    placeholder="e.g. Option 1, Half, or 250 ml"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Option 2 / Full Label (Editable)
                  </label>
                  <input
                    type="text"
                    maxLength={60}
                    value={editingItem.fullOptionLabel || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, fullOptionLabel: e.target.value })}
                    placeholder="e.g. Option 2, Full, or 750 ml"
                    className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  />
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Description (English)</label>
                <textarea
                  rows={2}
                  value={editingItem.description || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">वर्णन (मराठी)</label>
                <textarea
                  rows={2}
                  value={editingItem.descriptionMr || ''}
                  onChange={(e) => setEditingItem({ ...editingItem, descriptionMr: e.target.value })}
                  placeholder="पदार्थाचे मराठी वर्णन..."
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 items-end">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-600 mb-1">
                  Image URL (or Upload to Cloud Storage)
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={editingItem.imageUrl || ''}
                    onChange={(e) => setEditingItem({ ...editingItem, imageUrl: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 px-3 py-2 rounded-xl border border-stone-200 text-sm"
                  />
                  <label className="px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    {uploading ? '...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleImageUpload(f);
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1">Prep Time (mins)</label>
                <input
                  type="number"
                  min={1}
                  value={editingItem.preparationTimeMins ?? 15}
                  onChange={(e) => setEditingItem({ ...editingItem, preparationTimeMins: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-5 text-sm">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={editingItem.available ?? true}
                  onChange={(e) => setEditingItem({ ...editingItem, available: e.target.checked })}
                />
                Available in Menu
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(editingItem.featured)}
                  onChange={(e) => setEditingItem({ ...editingItem, featured: e.target.checked })}
                />
                Featured / Best Seller
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl bg-saffron hover:bg-orange-700 text-white font-bold text-sm"
            >
              {saving ? 'Saving...' : 'Save Food Item'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
