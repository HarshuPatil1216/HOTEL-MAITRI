import React, { useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Plus, RefreshCw, Download, ExternalLink, QrCode, Users, Clock } from 'lucide-react';
import { api, API_BASE_URL, getApiErrorMessage } from '../../lib/api';
import { formatCurrency, formatTimeAgo } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { RestaurantTable } from '../../types';

export function ManagerTablesTab({
  tables,
  currency,
  restaurantName,
  onRefresh,
  onGoToBilling,
}: {
  tables: RestaurantTable[];
  currency: string;
  restaurantName: string;
  onRefresh: () => Promise<void>;
  onGoToBilling: (tableId: number) => void;
}) {
  const [tableNumber, setTableNumber] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [capacity, setCapacity] = useState('4');
  const [creating, setCreating] = useState(false);
  const [qrModalTable, setQrModalTable] = useState<RestaurantTable | null>(null);

  const { showToast } = useToast();

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api.post('/api/manager/tables', {
        tableNumber: Number(tableNumber),
        displayName,
        capacity: Number(capacity),
      });
      setTableNumber('');
      setDisplayName('');
      setCapacity('4');
      showToast('Table created with unique QR code', 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to create table'), 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleRegenerateQr = async (tableId: number) => {
    try {
      const res = await api.post<RestaurantTable>(`/api/manager/tables/${tableId}/regenerate-qr`);
      setQrModalTable(res.data);
      showToast('QR Code regenerated. Print and replace the table sticker.', 'info');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to regenerate QR'), 'error');
    }
  };

  const downloadQrFromBackend = async (table: RestaurantTable) => {
    try {
      const res = await api.get(`${API_BASE_URL}/api/manager/tables/${table.id}/qr`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `table-${table.tableNumber}-qr.png`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not download QR PNG'), 'error');
    }
  };

  // Build customer URL dynamically using current deployed frontend origin so QR works on any cloud domain
  const getLiveCustomerUrl = (t: RestaurantTable) =>
    `${window.location.origin}/menu?t=${encodeURIComponent(t.qrToken)}`;

  return (
    <div className="space-y-6">
      {/* Add Table Form */}
      <form
        onSubmit={handleCreate}
        className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm grid sm:grid-cols-4 gap-3 items-end"
      >
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Table Number</label>
          <input
            type="number"
            min={1}
            required
            value={tableNumber}
            onChange={(e) => setTableNumber(e.target.value)}
            placeholder="e.g., 9"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Display Name</label>
          <input
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g., Table 9 (Garden)"
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-stone-600 mb-1">Seating Capacity</label>
          <input
            type="number"
            min={1}
            max={30}
            required
            value={capacity}
            onChange={(e) => setCapacity(e.target.value)}
            className="w-full px-3.5 py-2 rounded-xl border border-stone-200 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={creating}
          className="py-2.5 px-4 rounded-xl bg-saffron hover:bg-orange-700 text-white font-semibold text-sm flex items-center justify-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          {creating ? 'Adding...' : 'Add Table'}
        </button>
      </form>

      {/* Tables Grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {tables.map((t) => {
          const occupied = t.status === 'OCCUPIED';
          return (
            <div
              key={t.id}
              className={`bg-white rounded-2xl border p-4 shadow-sm flex flex-col justify-between space-y-4 ${
                occupied ? 'border-red-200' : 'border-stone-200'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="font-bold text-base">Table #{t.tableNumber}</h3>
                    <p className="text-xs text-stone-500">{t.displayName}</p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      occupied ? 'bg-chili text-white' : 'bg-basil text-white'
                    }`}
                  >
                    {t.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs text-stone-600 pt-1">
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" /> {t.capacity} Seats
                  </span>
                  {occupied && t.occupiedSince && (
                    <span className="inline-flex items-center gap-1 text-chili font-medium">
                      <Clock className="w-3.5 h-3.5" /> {formatTimeAgo(t.occupiedSince)}
                    </span>
                  )}
                </div>

                <div className="bg-stone-50 rounded-xl p-2.5 flex items-center justify-between text-xs">
                  <span className="text-stone-500">Current Bill</span>
                  <span className="font-mono font-bold text-sm tabular-nums">
                    {formatCurrency(t.currentBillAmount, currency)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  onClick={() => setQrModalTable(t)}
                  className="flex-1 py-2 px-3 rounded-xl bg-stone-100 hover:bg-stone-200 text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <QrCode className="w-3.5 h-3.5 text-saffron" />
                  QR Code
                </button>
                {occupied && (
                  <button
                    onClick={() => onGoToBilling(t.id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-cardamom text-sand text-xs font-semibold hover:bg-stone-800"
                  >
                    Bill &amp; Close
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* QR Code Preview / Print Modal */}
      {qrModalTable && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 text-center space-y-4 shadow-2xl">
            <div>
              <h3 className="font-serif text-xl font-bold">{restaurantName}</h3>
              <p className="text-sm font-semibold text-saffron">
                Table #{qrModalTable.tableNumber} — {qrModalTable.displayName}
              </p>
              <p className="text-xs text-stone-500 mt-1">Scan to view menu &amp; place order</p>
            </div>

            <div className="inline-block p-4 bg-white rounded-2xl border-2 border-stone-200">
              <QRCodeCanvas value={getLiveCustomerUrl(qrModalTable)} size={210} level="H" />
            </div>

            <p className="text-[11px] font-mono text-stone-500 break-all bg-stone-50 p-2 rounded-lg">
              {getLiveCustomerUrl(qrModalTable)}
            </p>

            <div className="grid grid-cols-2 gap-2 no-print">
              <button
                onClick={() => downloadQrFromBackend(qrModalTable)}
                className="py-2.5 px-3 rounded-xl bg-saffron text-white text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                Download PNG
              </button>
              <a
                href={getLiveCustomerUrl(qrModalTable)}
                target="_blank"
                rel="noreferrer"
                className="py-2.5 px-3 rounded-xl bg-cardamom text-sand text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Menu
              </a>
              <button
                onClick={() => handleRegenerateQr(qrModalTable.id)}
                className="py-2 px-3 rounded-xl border border-stone-200 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Rotate QR
              </button>
              <button
                onClick={() => setQrModalTable(null)}
                className="py-2 px-3 rounded-xl bg-stone-100 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
