import React, { useState } from 'react';
import { Plus, Trash2, Star, Shield, UserCheck, UserX } from 'lucide-react';
import { api, getApiErrorMessage } from '../../lib/api';
import { formatDateTime } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import {
  DiscountType, FeedbackEntry, Offer, RestaurantSettings, RoleName, StaffActivity, StaffMember
} from '../../types';

export function ManagerStaffSection({
  staff,
  activity,
  onRefresh,
}: {
  staff: StaffMember[];
  activity: StaffActivity[];
  onRefresh: () => Promise<void>;
}) {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [role, setRole] = useState<RoleName>('WAITER');
  const { showToast } = useToast();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/manager/staff', {
        fullName,
        username,
        password,
        pin: pin || null,
        role,
        active: true,
      });
      setFullName('');
      setUsername('');
      setPassword('');
      setPin('');
      showToast('Staff member created', 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create staff'), 'error');
    }
  };

  const toggleActive = async (member: StaffMember) => {
    try {
      await api.put(`/api/manager/staff/${member.id}`, {
        fullName: member.fullName,
        email: member.email,
        phone: member.phone,
        role: member.role,
        active: !member.active,
      });
      showToast(`${member.username} ${!member.active ? 'activated' : 'deactivated'}`, 'info');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update staff'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm grid sm:grid-cols-6 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Username</label>
          <input
            type="text"
            required
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Waiter PIN (opt)</label>
          <input
            type="text"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
            placeholder="4-8 digits"
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Role</label>
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as RoleName)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
          >
            <option value="WAITER">Waiter</option>
            <option value="CHEF">Chef</option>
            <option value="MANAGER">Manager</option>
          </select>
        </div>
        <button
          type="submit"
          className="py-2.5 px-4 rounded-xl bg-saffron text-white font-semibold text-sm flex items-center justify-center gap-1"
        >
          <Plus className="w-4 h-4" /> Add Staff
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm overflow-x-auto">
        <h3 className="font-serif text-lg font-bold mb-3">Team Members</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-stone-200 text-left text-xs text-stone-500">
              <th className="pb-2">Name</th>
              <th className="pb-2">Username</th>
              <th className="pb-2">Role</th>
              <th className="pb-2">PIN</th>
              <th className="pb-2">Status</th>
              <th className="pb-2 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {staff.map((m) => (
              <tr key={m.id}>
                <td className="py-2.5 font-semibold">{m.fullName}</td>
                <td className="py-2.5 font-mono text-xs">{m.username}</td>
                <td className="py-2.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold bg-stone-100">
                    <Shield className="w-3 h-3 text-saffron" /> {m.role}
                  </span>
                </td>
                <td className="py-2.5 text-xs">{m.hasPin ? 'Configured' : '-'}</td>
                <td className="py-2.5">
                  <span
                    className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                      m.active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {m.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-2.5 text-right">
                  <button
                    onClick={() => toggleActive(m)}
                    className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-lg border border-stone-200 hover:bg-stone-50"
                  >
                    {m.active ? <UserX className="w-3.5 h-3.5 text-chili" /> : <UserCheck className="w-3.5 h-3.5 text-basil" />}
                    {m.active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm overflow-x-auto">
        <h3 className="font-serif text-lg font-bold mb-3">Recent Audit &amp; Activity Logs</h3>
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-stone-200 text-left text-stone-500">
              <th className="pb-2">Time</th>
              <th className="pb-2">Staff</th>
              <th className="pb-2">Action</th>
              <th className="pb-2">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {activity.slice(0, 25).map((a) => (
              <tr key={a.id}>
                <td className="py-2 text-stone-500 whitespace-nowrap">{formatDateTime(a.createdAt)}</td>
                <td className="py-2 font-mono font-semibold">{a.username}</td>
                <td className="py-2 font-bold text-cardamom">{a.actionType}</td>
                <td className="py-2 text-stone-600">{a.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ManagerOffersSection({
  offers,
  onRefresh,
}: {
  offers: Offer[];
  onRefresh: () => Promise<void>;
}) {
  const [title, setTitle] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('PERCENTAGE');
  const [discountValue, setDiscountValue] = useState('10');
  const [daysValid, setDaysValid] = useState('30');
  const { showToast } = useToast();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date();
    const end = new Date(now.getTime() + Number(daysValid) * 86400000);
    try {
      await api.post('/api/manager/offers', {
        title,
        description,
        code: code || null,
        discountType,
        discountValue: Number(discountValue),
        minOrderAmount: 0,
        startDate: now.toISOString(),
        endDate: end.toISOString(),
        active: true,
      });
      setTitle('');
      setCode('');
      setDescription('');
      showToast('Offer created', 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create offer'), 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/api/manager/offers/${id}`);
      showToast('Offer deleted', 'info');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to delete offer'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm grid sm:grid-cols-6 gap-3 items-end"
      >
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-stone-600 mb-1">Offer Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Weekend 10% Off"
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Promo Code</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="MAITRI10"
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Type</label>
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as DiscountType)}
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
          >
            <option value="PERCENTAGE">Percentage (%)</option>
            <option value="FLAT">Flat Amount</option>
            <option value="BOGO">Buy 1 Get 1</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Value / Days</label>
          <div className="flex gap-1.5">
            <input
              type="number"
              min="1"
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="w-1/2 px-2.5 py-2 rounded-xl border border-stone-200 text-sm"
            />
            <input
              type="number"
              min="1"
              required
              value={daysValid}
              onChange={(e) => setDaysValid(e.target.value)}
              title="Valid days"
              className="w-1/2 px-2.5 py-2 rounded-xl border border-stone-200 text-sm"
            />
          </div>
        </div>
        <button type="submit" className="py-2.5 px-4 rounded-xl bg-saffron text-white font-semibold text-sm">
          Create Offer
        </button>
        <div className="sm:col-span-6">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description visible on QR menu..."
            className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
      </form>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {offers.map((o) => (
          <div key={o.id} className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-2">
            <div className="flex items-start justify-between">
              <div>
                <h4 className="font-bold text-base">{o.title}</h4>
                {o.code && <span className="font-mono text-xs bg-amber-100 text-amber-900 px-2 py-0.5 rounded">{o.code}</span>}
              </div>
              <button onClick={() => handleDelete(o.id)} className="text-stone-400 hover:text-chili">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-stone-500">{o.description}</p>
            <div className="text-xs font-semibold text-basil">
              {o.discountType}: {o.discountValue}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ManagerFeedbackSection({ feedback }: { feedback: FeedbackEntry[] }) {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {feedback.length === 0 ? (
        <div className="col-span-full bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-400 text-sm">
          No customer feedback submitted yet.
        </div>
      ) : (
        feedback.map((f) => (
          <div key={f.id} className="bg-white rounded-2xl border border-stone-200 p-4 shadow-sm space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm">
                {f.customerName || 'Guest'} (Table #{f.tableNumber})
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-saffron">
                <Star className="w-3.5 h-3.5 fill-saffron" /> {f.overallRating}/5
              </span>
            </div>
            <div className="text-xs text-stone-500 flex gap-3">
              <span>Food: {f.foodRating}/5</span>
              <span>Service: {f.serviceRating}/5</span>
            </div>
            {f.comment && <p className="text-sm text-stone-700 bg-stone-50 rounded-xl p-2.5">{f.comment}</p>}
            <div className="text-[11px] text-stone-400">{formatDateTime(f.createdAt)}</div>
          </div>
        ))
      )}
    </div>
  );
}

export function ManagerSettingsSection({
  settings,
  onRefresh,
}: {
  settings: RestaurantSettings | null;
  onRefresh: () => Promise<void>;
}) {
  const [form, setForm] = useState<RestaurantSettings | null>(settings);
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();

  if (!form) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/manager/settings', form);
      showToast('Restaurant settings saved', 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save settings'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm max-w-3xl space-y-4">
      <h2 className="font-serif text-xl font-bold">Restaurant Branding &amp; Tax Settings</h2>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Restaurant Name</label>
          <input
            type="text"
            required
            value={form.restaurantName}
            onChange={(e) => setForm({ ...form, restaurantName: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Tagline</label>
          <input
            type="text"
            value={form.tagline || ''}
            onChange={(e) => setForm({ ...form, tagline: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Contact Number</label>
          <input
            type="text"
            required
            value={form.contactNumber}
            onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Opening Hours</label>
          <input
            type="text"
            value={form.openingHours || ''}
            onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold text-stone-600 mb-1">Address</label>
          <input
            type="text"
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">GSTIN</label>
          <input
            type="text"
            value={form.gstNumber || ''}
            onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">GST Percentage (%)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            max="40"
            required
            value={form.gstPercentage}
            onChange={(e) => setForm({ ...form, gstPercentage: Number(e.target.value) })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm font-mono"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">UPI ID (for Bills)</label>
          <input
            type="text"
            value={form.upiId || ''}
            onChange={(e) => setForm({ ...form, upiId: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Logo URL (HTTPS)</label>
          <input
            type="url"
            value={form.logoUrl || ''}
            onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="px-6 py-2.5 rounded-xl bg-saffron hover:bg-orange-700 text-white font-semibold text-sm"
      >
        {saving ? 'Saving...' : 'Save Restaurant Settings'}
      </button>
    </form>
  );
}
