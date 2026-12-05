import React, { useEffect, useState } from 'react';
import { Receipt, Printer, Download, CheckCircle2, CreditCard, Lock, History, ShieldCheck, XCircle, QrCode } from 'lucide-react';
import { api, API_BASE_URL, getApiErrorMessage } from '../../lib/api';
import { formatCurrency, formatDateTime } from '../../lib/format';
import { useToast } from '../../context/ToastContext';
import { Bill, Offer, PaymentMethod, RestaurantSettings, RestaurantTable } from '../../types';

export function ManagerBillingTab({
  tables,
  bills,
  offers,
  settings,
  initialTableId,
  onRefresh,
}: {
  tables: RestaurantTable[];
  bills: Bill[];
  offers: Offer[];
  settings: RestaurantSettings | null;
  initialTableId: number | null;
  onRefresh: () => Promise<void>;
}) {
  const occupiedTables = tables.filter((t) => t.status === 'OCCUPIED' && t.activeSessionId);
  const [selectedTableId, setSelectedTableId] = useState<number | null>(initialTableId);
  const [activeBill, setActiveBill] = useState<Bill | null>(null);
  const [offerCode, setOfferCode] = useState('');
  const [manualDiscount, setManualDiscount] = useState('0');
  const [viewMode, setViewMode] = useState<'active' | 'history'>('active');

  // Payment form
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('UPI');
  const [customMethod, setCustomMethod] = useState('');
  const [refNo, setRefNo] = useState('');
  const [payNotes, setPayNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const { showToast } = useToast();
  const currency = settings?.currencySymbol || '₹';

  useEffect(() => {
    if (initialTableId) setSelectedTableId(initialTableId);
    else if (!selectedTableId && occupiedTables.length > 0) {
      setSelectedTableId(occupiedTables[0].id);
    }
  }, [initialTableId, occupiedTables, selectedTableId]);

  const selectedTable = tables.find((t) => t.id === selectedTableId);

  useEffect(() => {
    if (!selectedTable?.activeSessionId) {
      setActiveBill(null);
      return;
    }
    api.get<Bill>(`/api/manager/bills/session/${selectedTable.activeSessionId}`)
      .then((res) => {
        setActiveBill(res.data || null);
        if (res.data?.balanceDue != null) {
          setPayAmount(String(res.data.balanceDue));
        }
      })
      .catch(() => setActiveBill(null));
  }, [selectedTable?.activeSessionId, bills]);

  const handleGenerateBill = async () => {
    if (!selectedTable?.activeSessionId) return;
    setBusy(true);
    try {
      const res = await api.post<Bill>('/api/manager/bills/generate', {
        sessionId: selectedTable.activeSessionId,
        offerCode: offerCode.trim() || null,
        manualDiscountAmount: Number(manualDiscount) > 0 ? Number(manualDiscount) : 0,
      });
      setActiveBill(res.data);
      setPayAmount(String(res.data.balanceDue));
      showToast(`Combined bill ${res.data.billNumber} generated. Table remains OCCUPIED until paid & closed.`, 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to generate bill'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBill) return;
    setBusy(true);
    try {
      const res = await api.post<Bill>(`/api/manager/bills/${activeBill.id}/payments`, {
        amount: Number(payAmount),
        paymentMethod: payMethod,
        customMethodLabel: payMethod === 'OTHER' ? customMethod.trim() || 'Other' : null,
        referenceNumber: refNo.trim() || null,
        notes: payNotes.trim() || null,
      });
      setActiveBill(res.data);
      setPayAmount(String(res.data.balanceDue));
      setRefNo('');
      setPayNotes('');
      showToast(`Payment recorded (${res.data.paymentStatus})`, 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to record payment'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleCloseBill = async () => {
    if (!activeBill) return;
    setBusy(true);
    try {
      await api.post(`/api/manager/bills/${activeBill.id}/close`);
      showToast(`Bill ${activeBill.billNumber} closed. Table #${activeBill.tableNumber} is now AVAILABLE!`, 'success');
      setActiveBill(null);
      setSelectedTableId(null);
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Cannot close bill'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmCustomerPayment = async (paymentId: number) => {
    if (!activeBill) return;
    setBusy(true);
    try {
      const res = await api.post<Bill>(`/api/manager/bills/${activeBill.id}/payments/${paymentId}/confirm`);
      setActiveBill(res.data);
      setPayAmount(String(res.data.balanceDue));
      showToast('Customer online payment confirmed and verified!', 'success');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to confirm payment'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleRejectCustomerPayment = async (paymentId: number) => {
    if (!activeBill) return;
    setBusy(true);
    try {
      const res = await api.delete<Bill>(`/api/manager/bills/${activeBill.id}/payments/${paymentId}`);
      setActiveBill(res.data);
      showToast('Unverified payment claim removed', 'info');
      await onRefresh();
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to reject claim'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const downloadPdf = async (bill: Bill) => {
    try {
      const res = await api.get(`${API_BASE_URL}/api/manager/bills/${bill.id}/pdf`, {
        responseType: 'blob',
      });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${bill.billNumber}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to download PDF'), 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex gap-2 no-print">
        <button
          onClick={() => setViewMode('active')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 ${
            viewMode === 'active' ? 'bg-cardamom text-sand' : 'bg-white border border-stone-200'
          }`}
        >
          <Receipt className="w-4 h-4" />
          Active Table Billing ({occupiedTables.length})
        </button>
        <button
          onClick={() => setViewMode('history')}
          className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 ${
            viewMode === 'history' ? 'bg-cardamom text-sand' : 'bg-white border border-stone-200'
          }`}
        >
          <History className="w-4 h-4" />
          Bill History ({bills.length})
        </button>
      </div>

      {viewMode === 'active' ? (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: Occupied Tables Selector */}
          <div className="lg:col-span-4 space-y-3 no-print">
            <h2 className="font-serif text-lg font-bold">Occupied Tables</h2>
            {occupiedTables.length === 0 ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-6 text-center text-sm text-stone-500">
                All tables are currently available.
              </div>
            ) : (
              occupiedTables.map((t) => (
                <button
                  key={t.id}
                  onClick={() => setSelectedTableId(t.id)}
                  className={`w-full text-left p-4 rounded-2xl border transition ${
                    selectedTableId === t.id
                      ? 'bg-orange-50/70 border-saffron ring-2 ring-saffron/40'
                      : 'bg-white border-stone-200 hover:border-stone-300'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-base">Table #{t.tableNumber}</span>
                    <span className="font-mono font-bold text-sm tabular-nums">
                      {formatCurrency(t.currentBillAmount, currency)}
                    </span>
                  </div>
                  <div className="text-xs text-stone-500 mt-1 flex justify-between">
                    <span>{t.activeOrderCount} order(s) in session</span>
                    <span className="font-semibold text-cardamom">{t.currentPaymentStatus}</span>
                  </div>
                </button>
              ))
            )}
          </div>

          {/* Right: Combined Bill & Payment Controls */}
          <div className="lg:col-span-8">
            {!selectedTable ? (
              <div className="bg-white rounded-2xl border border-stone-200 p-10 text-center text-stone-400 text-sm">
                Select an occupied table to generate or settle its combined session bill.
              </div>
            ) : (
              <div className="space-y-5">
                {/* Generate / Refresh Bill Controls */}
                <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm space-y-4 no-print">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg font-bold">
                        Table #{selectedTable.tableNumber} — Session {selectedTable.activeSessionCode}
                      </h3>
                      <p className="text-xs text-stone-500">
                        Combines all active orders in this dining visit. Generating a bill keeps the table OCCUPIED until paid &amp; closed.
                      </p>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3 items-end">
                    <div>
                      <label className="block text-xs font-semibold text-stone-600 mb-1">Offer Code</label>
                      <select
                        value={offerCode}
                        onChange={(e) => setOfferCode(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm bg-white"
                      >
                        <option value="">No Offer Code</option>
                        {offers.filter((o) => o.active && o.code).map((o) => (
                          <option key={o.id} value={o.code || ''}>
                            {o.code} — {o.title}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-stone-600 mb-1">
                        Manual Discount ({currency})
                      </label>
                      <input
                        type="number"
                        min={0}
                        value={manualDiscount}
                        onChange={(e) => setManualDiscount(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-stone-200 text-sm"
                      />
                    </div>
                    <button
                      disabled={busy}
                      onClick={handleGenerateBill}
                      className="py-2.5 px-4 rounded-xl bg-saffron hover:bg-orange-700 text-white font-semibold text-sm"
                    >
                      {activeBill ? 'Refresh Combined Bill' : 'Generate Combined Bill'}
                    </button>
                  </div>
                </div>

                {/* Printable Bill View + Payment Recording */}
                {activeBill && (
                  <div className="bg-white rounded-2xl border border-stone-200 p-6 shadow-sm space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 pb-4">
                      <div>
                        <h2 className="font-serif text-2xl font-bold">{settings?.restaurantName || 'Hotel Maitri'}</h2>
                        <p className="text-xs text-stone-500">{settings?.address}</p>
                        {settings?.gstNumber && (
                          <p className="text-xs text-stone-500 font-mono">GSTIN: {settings.gstNumber}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-bold text-sm">{activeBill.billNumber}</div>
                        <div className="text-xs text-stone-500">
                          Table #{activeBill.tableNumber} • {formatDateTime(activeBill.generatedAt)}
                        </div>
                        <span
                          className={`inline-block mt-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            activeBill.paymentStatus === 'PAID'
                              ? 'bg-emerald-100 text-emerald-800'
                              : activeBill.paymentStatus === 'PARTIAL'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-red-100 text-red-800'
                          }`}
                        >
                          Payment: {activeBill.paymentStatus}
                        </span>
                      </div>
                    </div>

                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-stone-200 text-left text-xs text-stone-500">
                          <th className="pb-2">Item</th>
                          <th className="pb-2">Order</th>
                          <th className="pb-2 text-right">Qty</th>
                          <th className="pb-2 text-right">Price</th>
                          <th className="pb-2 text-right">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100">
                        {activeBill.items.map((it) => (
                          <tr key={it.id}>
                            <td className="py-2 font-medium">{it.itemName}</td>
                            <td className="py-2 font-mono text-xs text-stone-500">{it.orderNumber}</td>
                            <td className="py-2 text-right tabular-nums">{it.quantity}</td>
                            <td className="py-2 text-right font-mono tabular-nums">
                              {formatCurrency(it.unitPrice, currency)}
                            </td>
                            <td className="py-2 text-right font-mono font-semibold tabular-nums">
                              {formatCurrency(it.lineTotal, currency)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="border-t border-stone-200 pt-4 space-y-1.5 text-sm max-w-xs ml-auto">
                      <div className="flex justify-between">
                        <span className="text-stone-600">Subtotal</span>
                        <span className="font-mono tabular-nums">{formatCurrency(activeBill.subtotal, currency)}</span>
                      </div>
                      {activeBill.discountAmount > 0 && (
                        <div className="flex justify-between text-basil">
                          <span>Discount {activeBill.appliedOfferCode ? `(${activeBill.appliedOfferCode})` : ''}</span>
                          <span className="font-mono tabular-nums">-{formatCurrency(activeBill.discountAmount, currency)}</span>
                        </div>
                      )}
                      <div className="flex justify-between">
                        <span className="text-stone-600">GST ({activeBill.gstPercentage}%)</span>
                        <span className="font-mono tabular-nums">{formatCurrency(activeBill.gstAmount, currency)}</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold pt-2 border-t border-stone-200">
                        <span>Grand Total</span>
                        <span className="font-mono tabular-nums">{formatCurrency(activeBill.grandTotal, currency)}</span>
                      </div>
                      <div className="flex justify-between text-xs text-stone-500">
                        <span>Paid: {formatCurrency(activeBill.totalPaid, currency)}</span>
                        <span className="font-semibold text-chili">
                          Balance: {formatCurrency(activeBill.balanceDue, currency)}
                        </span>
                      </div>
                    </div>

                    {/* Actions: Print, PDF */}
                    <div className="flex flex-wrap gap-2 pt-2 no-print">
                      <button
                        onClick={() => window.print()}
                        className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-50"
                      >
                        <Printer className="w-4 h-4" /> Print Bill
                      </button>
                      <button
                        onClick={() => downloadPdf(activeBill)}
                        className="px-4 py-2 rounded-xl border border-stone-200 text-xs font-semibold flex items-center gap-1.5 hover:bg-stone-50"
                      >
                        <Download className="w-4 h-4" /> Download PDF
                      </button>
                    </div>

                    {/* Supplied Static Restaurant UPI Payment QR Code */}
                    {activeBill.billStatus === 'OPEN' && activeBill.balanceDue > 0 && (
                      <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-5 no-print">
                        <div className="p-2 bg-white rounded-xl border border-amber-200 shadow-sm shrink-0">
                          <img
                            src="/images/maitri-payment-qr.jpeg"
                            alt="Hotel Maitri Static UPI Payment QR"
                            className="w-40 h-40 object-contain rounded-lg"
                          />
                        </div>
                        <div className="text-xs space-y-1.5 text-center sm:text-left">
                          <div className="font-bold text-sm text-cardamom flex items-center justify-center sm:justify-start gap-1.5">
                            <QrCode className="w-4 h-4 text-saffron" />
                            Scan QR using any UPI app to pay.
                          </div>
                          <div className="text-sm">
                            Bill No: <span className="font-mono font-bold text-cardamom">{activeBill.billNumber}</span>
                          </div>
                          <div className="text-base font-bold text-chili font-mono tabular-nums">
                            Outstanding Amount: {formatCurrency(activeBill.balanceDue, currency)}
                          </div>
                          <div className="text-stone-600">
                            UPI ID:{' '}
                            <span className="font-mono font-semibold text-cardamom">
                              {settings?.upiId || 'adityaburkul47-1@okhdfcbank'}
                            </span>{' '}
                            ({settings?.upiName || 'Aditya Burkul'})
                          </div>
                          <p className="text-[11px] text-amber-900 bg-amber-100/70 rounded-lg px-2.5 py-1.5">
                            Static UPI QR: payment is not auto-verified. Confirm the received amount below or verify any customer-submitted transaction reference before closing the bill.
                          </p>
                        </div>
                      </div>
                    )}

                    {activeBill.payments.some((p) => p.gatewayStatus === 'GATEWAY_PENDING') && (
                      <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 space-y-2.5 no-print">
                        <div className="text-sm font-bold text-amber-950 flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-saffron" />
                          Customer Online Payment Claims (Awaiting Verification)
                        </div>
                        {activeBill.payments
                          .filter((p) => p.gatewayStatus === 'GATEWAY_PENDING')
                          .map((p) => (
                            <div
                              key={p.id}
                              className="bg-white rounded-xl border border-amber-200 p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div>
                                <div className="font-bold text-sm font-mono">
                                  {formatCurrency(p.amount, currency)} via {p.paymentMethod}
                                </div>
                                <div className="text-stone-600">
                                  UTR / Ref: <span className="font-mono font-bold text-cardamom">{p.referenceNumber}</span> •{' '}
                                  {formatDateTime(p.paidAt)}
                                </div>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleConfirmCustomerPayment(p.id)}
                                  className="px-3 py-1.5 rounded-lg bg-basil hover:bg-emerald-700 text-white font-bold flex items-center gap-1"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Confirm Payment
                                </button>
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleRejectCustomerPayment(p.id)}
                                  className="px-3 py-1.5 rounded-lg border border-red-200 text-chili font-bold flex items-center gap-1"
                                >
                                  <XCircle className="w-3.5 h-3.5" /> Reject
                                </button>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}

                    {/* Record Payment Form */}
                    {activeBill.paymentStatus !== 'PAID' && (
                      <form
                        onSubmit={handleRecordPayment}
                        className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-3 no-print"
                      >
                        <div className="flex items-center gap-2 text-sm font-bold">
                          <CreditCard className="w-4 h-4 text-saffron" />
                          Record Customer Payment
                        </div>
                        <p className="text-[11px] text-stone-500">
                          Note: UPI / Card entries here record manual staff confirmation (`MANUAL_RECORDED`), not automated payment gateway callbacks.
                        </p>
                        <div className="grid sm:grid-cols-3 gap-3">
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 mb-1">Amount ({currency})</label>
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              required
                              value={payAmount}
                              onChange={(e) => setPayAmount(e.target.value)}
                              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm font-mono"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 mb-1">Method</label>
                            <select
                              value={payMethod}
                              onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                              className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm"
                            >
                              <option value="UPI">UPI</option>
                              <option value="CASH">Cash</option>
                              <option value="CARD">Card</option>
                              <option value="OTHER">Other (Custom)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-stone-600 mb-1">
                              {payMethod === 'OTHER' ? 'Custom Method Name' : 'Reference / Txn ID'}
                            </label>
                            {payMethod === 'OTHER' ? (
                              <input
                                type="text"
                                required
                                value={customMethod}
                                onChange={(e) => setCustomMethod(e.target.value)}
                                placeholder="e.g., Sodexo / Wallet"
                                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm"
                              />
                            ) : (
                              <input
                                type="text"
                                value={refNo}
                                onChange={(e) => setRefNo(e.target.value)}
                                placeholder="Optional UTR / Ref"
                                className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-sm"
                              />
                            )}
                          </div>
                        </div>
                        <button
                          type="submit"
                          disabled={busy}
                          className="px-5 py-2.5 rounded-xl bg-cardamom text-sand text-sm font-semibold hover:bg-stone-800"
                        >
                          Record Payment
                        </button>
                      </form>
                    )}

                    {/* Close Bill & Release Table */}
                    <div className="pt-2 border-t border-stone-200 flex flex-wrap items-center justify-between gap-3 no-print">
                      <div className="text-xs text-stone-500">
                        {activeBill.paymentStatus === 'PAID'
                          ? 'Full payment recorded. You may now close this bill and release the table.'
                          : 'Complete full payment before closing the bill.'}
                      </div>
                      <button
                        disabled={busy || activeBill.paymentStatus !== 'PAID'}
                        onClick={handleCloseBill}
                        className="px-5 py-2.5 rounded-xl bg-basil hover:bg-emerald-700 text-white font-bold text-sm flex items-center gap-2 disabled:opacity-40"
                      >
                        {activeBill.paymentStatus === 'PAID' ? (
                          <CheckCircle2 className="w-4 h-4" />
                        ) : (
                          <Lock className="w-4 h-4" />
                        )}
                        Close Bill &amp; Make Table Available
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-stone-200 text-left text-xs text-stone-500">
                <th className="pb-2.5">Bill No</th>
                <th className="pb-2.5">Table</th>
                <th className="pb-2.5">Date</th>
                <th className="pb-2.5">Payment</th>
                <th className="pb-2.5">Bill Status</th>
                <th className="pb-2.5 text-right">Grand Total</th>
                <th className="pb-2.5 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {bills.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 font-mono text-xs font-bold">{b.billNumber}</td>
                  <td className="py-3">Table #{b.tableNumber}</td>
                  <td className="py-3 text-xs text-stone-500">{formatDateTime(b.generatedAt)}</td>
                  <td className="py-3">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-stone-100">
                      {b.paymentStatus}
                    </span>
                  </td>
                  <td className="py-3">
                    <span
                      className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                        b.billStatus === 'CLOSED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {b.billStatus}
                    </span>
                  </td>
                  <td className="py-3 text-right font-mono font-bold tabular-nums">
                    {formatCurrency(b.grandTotal, currency)}
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => downloadPdf(b)}
                      className="text-xs font-semibold text-saffron hover:underline inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                  </td>
                </tr>
              ))}
              {bills.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-stone-400 text-xs">
                    No bills generated yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
