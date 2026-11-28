import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Lock,
  Printer,
  QrCode,
  X,
  XCircle,
} from 'lucide-react';
import { getCopy } from '../data/defaultMenu';
import { DailyClosingRecord, Language, MenuItem, Order } from '../types/pos';
import { formatDateLabel, formatOrderNumber, formatRupiah, formatTime } from '../utils/format';

interface BookkeepingDashboardProps {
  orders: Order[];
  menuItems: MenuItem[];
  cashOrders: Order[];
  cashTotal: number;
  qrisVerifiedOrders: Order[];
  qrisVerifiedTotal: number;
  qrisPendingOrders: Order[];
  qrisPendingTotal: number;
  totalVerifiedRevenue: number;
  totalVerifiedCost: number;
  grossProfit: number;
  profitMarginPct: number;
  totalBaseUnitsSold: number;
  soldUnitsByItemId: Map<string, number>;
  closingHistory: DailyClosingRecord[];
  shiftStartedAt: number;
  onVerifyQrisOrder: (orderId: string) => void;
  onCancelOrder: (orderId: string) => void;
  onCloseRegister: () => DailyClosingRecord;
  onGoToQrisQueue: () => void;
  onOpenReceipt: (order: Order) => void;
  onShowToast: (message: string, tone?: 'success' | 'warning', receiptOrder?: Order) => void;
  language: Language;
}

type TxFilter = 'all' | 'cash' | 'qris_verified' | 'qris_pending' | 'cancelled';

export const BookkeepingDashboard: React.FC<BookkeepingDashboardProps> = ({
  orders,
  menuItems,
  cashOrders,
  cashTotal,
  qrisVerifiedOrders,
  qrisVerifiedTotal,
  qrisPendingOrders,
  qrisPendingTotal,
  totalVerifiedRevenue,
  totalVerifiedCost,
  grossProfit,
  profitMarginPct,
  totalBaseUnitsSold,
  soldUnitsByItemId,
  closingHistory,
  shiftStartedAt,
  onVerifyQrisOrder,
  onCancelOrder,
  onCloseRegister,
  onGoToQrisQueue,
  onOpenReceipt,
  onShowToast,
  language,
}) => {
  const t = getCopy(language);
  const [filter, setFilter] = useState<TxFilter>('all');
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmVoidId, setConfirmVoidId] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    switch (filter) {
      case 'cash':
        return orders.filter((o) => o.paymentMethod === 'cash' && o.status === 'verified');
      case 'qris_verified':
        return orders.filter((o) => o.paymentMethod === 'qris' && o.status === 'verified');
      case 'qris_pending':
        return orders.filter((o) => o.paymentMethod === 'qris' && o.status === 'pending_qris');
      case 'cancelled':
        return orders.filter((o) => o.status === 'cancelled');
      default:
        return orders;
    }
  }, [orders, filter]);

  const handleCopySummary = async () => {
    const todayLabel = formatDateLabel(Date.now(), language);
    const lines = [
      `WarungKasir — ${todayLabel}`,
      `--------------------------------`,
      `${t.cashDrawerTitle}: ${formatRupiah(cashTotal)} (${cashOrders.length} ${cashOrders.length === 1 ? t.transaction : t.transactions})`,
      `${t.qrisVerifiedTitle}: ${formatRupiah(qrisVerifiedTotal)} (${qrisVerifiedOrders.length} ${qrisVerifiedOrders.length === 1 ? t.transaction : t.transactions})`,
      qrisPendingOrders.length > 0
        ? `${t.qrisPendingExcludedTitle}: ${formatRupiah(qrisPendingTotal)} (${qrisPendingOrders.length})`
        : null,
      `--------------------------------`,
      `${t.totalVerifiedTitle}: ${formatRupiah(totalVerifiedRevenue)}`,
      `${t.baseCostLabel}: ${formatRupiah(totalVerifiedCost)}`,
      `${t.grossProfitLabel}: ${formatRupiah(grossProfit)} (${profitMarginPct.toFixed(1)}%)`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(lines);
      setCopied(true);
      onShowToast(t.copiedSummary, 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onShowToast(t.copiedSummary, 'success');
    }
  };

  const handleConfirmCloseDay = () => {
    onCloseRegister();
    setShowCloseModal(false);
    onShowToast(t.toastDayClosed, 'success');
  };

  const filterButtons: { key: TxFilter; label: string }[] = [
    { key: 'all', label: t.filterAll },
    { key: 'cash', label: t.filterCash },
    { key: 'qris_verified', label: t.filterQrisVerified },
    { key: 'qris_pending', label: t.filterQrisPending },
    { key: 'cancelled', label: t.filterCancelled },
  ];

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 py-5 lg:px-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E6E4DD] pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#161615]">{t.closingTitle}</h1>
            <p className="text-sm text-[#64635E] mt-1">
              {formatDateLabel(shiftStartedAt, language)} · {t.closingSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopySummary}
            className="min-h-[44px] px-4 rounded-xl border border-[#E6E4DD] bg-white hover:bg-[#F8F7F4] text-sm font-semibold text-[#161615] inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            {copied ? (
              <Check className="w-4 h-4 text-teal-700" aria-hidden="true" />
            ) : (
              <Copy className="w-4 h-4 text-[#52514D]" aria-hidden="true" />
            )}
            <span>{t.copyWhatsappSummary}</span>
          </button>
        </div>

        {/* STRICTLY SEPARATED CASH vs QRIS TOTALS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Cash (Tunai) Total Card */}
          <div className="bg-white rounded-2xl border border-[#E6E4DD] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-teal-900">
                <Banknote className="w-5 h-5 text-teal-700 shrink-0" aria-hidden="true" />
                <span>{t.cashDrawerTitle}</span>
              </div>
              <span className="text-xs font-mono text-[#64635E] tabular-nums">
                {cashOrders.length} {cashOrders.length === 1 ? t.transaction : t.transactions}
              </span>
            </div>
            <div className="font-mono text-3xl font-extrabold text-[#161615] tabular-nums">
              {formatRupiah(cashTotal)}
            </div>
            <p className="text-xs text-[#64635E]">{t.cashDrawerDesc}</p>
          </div>

          {/* QRIS (Verified/Paid) Total Card */}
          <div className="bg-white rounded-2xl border border-[#E6E4DD] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#161615]">
                <QrCode className="w-5 h-5 text-[#161615] shrink-0" aria-hidden="true" />
                <span>{t.qrisVerifiedTitle}</span>
              </div>
              <span className="text-xs font-mono text-[#64635E] tabular-nums">
                {qrisVerifiedOrders.length}{' '}
                {qrisVerifiedOrders.length === 1 ? t.transaction : t.transactions}
              </span>
            </div>
            <div className="font-mono text-3xl font-extrabold text-[#161615] tabular-nums">
              {formatRupiah(qrisVerifiedTotal)}
            </div>
            <p className="text-xs text-[#64635E]">{t.qrisVerifiedDesc}</p>
          </div>
        </div>

        {/* Pending QRIS Excluded Warning (only shown when > 0) */}
        {qrisPendingOrders.length > 0 && (
          <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Clock className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="text-sm font-bold text-amber-950">
                  {t.qrisPendingExcludedTitle} ·{' '}
                  <span className="font-mono tabular-nums">{formatRupiah(qrisPendingTotal)}</span>
                </div>
                <p className="text-xs text-amber-900 mt-0.5">
                  {qrisPendingOrders.length}{' '}
                  {qrisPendingOrders.length === 1 ? t.transaction : t.transactions} ·{' '}
                  {t.qrisPendingExcludedDesc}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoToQrisQueue}
              className="min-h-[44px] px-4 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold whitespace-nowrap shrink-0"
            >
              {t.pendingAlertAction} ({qrisPendingOrders.length})
            </button>
          </div>
        )}

        {/* Combined Verified Sales & Close Register Action */}
        <div className="bg-[#161615] text-white rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#B8B5AC]">{t.totalVerifiedTitle}</div>
            <div className="font-mono text-3xl font-extrabold tabular-nums mt-1">
              {formatRupiah(totalVerifiedRevenue)}
            </div>
            <div className="text-xs font-mono text-[#B8B5AC] tabular-nums mt-1">
              {t.payCash}: {formatRupiah(cashTotal)} + {t.payQris}: {formatRupiah(qrisVerifiedTotal)}
            </div>
          </div>

          <button
            type="button"
            disabled={orders.length === 0}
            onClick={() => setShowCloseModal(true)}
            className="min-h-[48px] px-5 rounded-xl bg-white hover:bg-[#F0EFEA] disabled:opacity-40 disabled:pointer-events-none text-[#161615] font-bold text-sm inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors"
          >
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.closeRegisterBtn}</span>
          </button>
        </div>

        {/* Margin & Stock Summary */}
        <div className="bg-white rounded-2xl border border-[#E6E4DD] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[#161615]">{t.profitSummaryTitle}</h2>
            <span className="text-xs font-mono text-[#64635E] tabular-nums">
              {t.baseUnitsSoldLabel}: {totalBaseUnitsSold}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-3 border-t border-[#F2EFE9] pt-3.5">
            <div>
              <div className="text-xs text-[#64635E]">{t.baseCostLabel}</div>
              <div className="font-mono text-base sm:text-lg font-bold text-[#161615] tabular-nums mt-0.5">
                {formatRupiah(totalVerifiedCost)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64635E]">{t.grossProfitLabel}</div>
              <div className="font-mono text-base sm:text-lg font-bold text-teal-800 tabular-nums mt-0.5">
                {formatRupiah(grossProfit)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#64635E]">{t.marginLabel}</div>
              <div className="font-mono text-base sm:text-lg font-bold text-[#161615] tabular-nums mt-0.5">
                {profitMarginPct.toFixed(1)}%
              </div>
            </div>
          </div>

          {/* Tracked Stock & Units Sold Breakdown */}
          {menuItems.some((m) => typeof m.stockUnits === 'number' || (soldUnitsByItemId.get(m.id) ?? 0) > 0) && (
            <div className="border-t border-[#F2EFE9] pt-3.5 space-y-2">
              <div className="divide-y divide-[#F6F4EF]">
                {menuItems
                  .filter(
                    (m) => typeof m.stockUnits === 'number' || (soldUnitsByItemId.get(m.id) ?? 0) > 0,
                  )
                  .map((m) => {
                    const sold = soldUnitsByItemId.get(m.id) ?? 0;
                    const hasStock = typeof m.stockUnits === 'number';
                    const stock = m.stockUnits ?? 0;
                    const unit = m.singleUnitName || 'Pcs';
                    const lowThreshold = m.bundle ? m.bundle.unitsPerBundle : 5;
                    const isOut = hasStock && stock <= 0;
                    const isLow = hasStock && stock > 0 && stock <= lowThreshold;

                    return (
                      <div key={m.id} className="py-2 flex items-center justify-between gap-3 text-xs">
                        <span className="font-semibold text-[#161615] truncate">{m.name}</span>
                        <div className="flex items-center gap-3 font-mono tabular-nums shrink-0">
                          {sold > 0 && (
                            <span className="text-[#64635E]">
                              -{sold} {unit}
                            </span>
                          )}
                          {hasStock && (
                            <span
                              className={`font-bold ${
                                isOut
                                  ? 'text-red-700'
                                  : isLow
                                    ? 'text-amber-800'
                                    : 'text-[#161615]'
                              }`}
                            >
                              {t.stockLabel}: {stock} {unit}
                              {isOut ? ` (${t.outOfStockLabel})` : isLow ? ` (${t.lowStockLabel})` : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        </div>

        {/* Today's Transaction Log */}
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#161615]">{t.todayTransactions}</h2>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
              {filterButtons.map((btn) => (
                <button
                  key={btn.key}
                  type="button"
                  onClick={() => setFilter(btn.key)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    filter === btn.key
                      ? 'bg-[#161615] text-white'
                      : 'bg-white border border-[#E6E4DD] text-[#52514D] hover:text-[#161615]'
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E6E4DD] p-8 text-center text-sm text-[#64635E]">
              {t.noTransactionsYet}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#E6E4DD] divide-y divide-[#F2EFE9]">
              {filteredOrders.map((ord) => {
                const isCash = ord.paymentMethod === 'cash';
                const isPending = ord.status === 'pending_qris';
                const isCancelled = ord.status === 'cancelled';
                const isConfirmingVoid = confirmVoidId === ord.id;

                return (
                  <div
                    key={ord.id}
                    className={`px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isPending ? 'bg-amber-50/40' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#64635E]">
                        <span className="font-mono font-bold text-[#161615] tabular-nums">
                          {formatOrderNumber(ord.orderNumber)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatTime(ord.createdAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#161615] inline-flex items-center gap-1">
                          {isCash ? (
                            <>
                              <Banknote className="w-3.5 h-3.5 text-teal-700" aria-hidden="true" />
                              {t.payCash}
                            </>
                          ) : (
                            <>
                              <QrCode className="w-3.5 h-3.5 text-[#161615]" aria-hidden="true" />
                              {t.payQris}
                            </>
                          )}
                        </span>
                        <span aria-hidden="true">·</span>
                        {isPending && (
                          <span className="font-semibold text-amber-800 inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            {t.statusPendingQris}
                          </span>
                        )}
                        {ord.status === 'verified' && (
                          <span className="font-semibold text-teal-800 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            {t.statusVerified}
                          </span>
                        )}
                        {isCancelled && (
                          <span className="font-semibold text-red-700 inline-flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            {t.statusCancelled}
                          </span>
                        )}
                      </div>

                      <p className="text-sm text-[#52514D] truncate">
                        {ord.items
                          .map((i) => `${i.quantity}× ${i.name}${i.unitLabel ? ` (${i.unitLabel})` : ''}`)
                          .join(', ')}
                        {ord.note ? ` · ${ord.note}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span
                        className={`font-mono text-base font-bold tabular-nums ${
                          isCancelled ? 'line-through text-[#8E8C84]' : 'text-[#161615]'
                        }`}
                      >
                        {formatRupiah(ord.totalAmount)}
                      </span>

                      {isPending && (
                        <button
                          type="button"
                          onClick={() => {
                            onVerifyQrisOrder(ord.id);
                            onShowToast(
                              `${formatOrderNumber(ord.orderNumber)} · ${t.toastQrisVerified}`,
                              'success',
                            );
                          }}
                          className="min-h-[40px] px-3 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs font-semibold whitespace-nowrap"
                        >
                          {t.markVerifiedPaid}
                        </button>
                      )}

                      {ord.status === 'verified' && (
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(ord)}
                          className="min-h-[40px] px-3 rounded-lg border border-[#E6E4DD] bg-[#F8F7F4] hover:bg-[#EFECE6] text-xs font-semibold text-[#161615] inline-flex items-center gap-1.5 whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{t.receiptBtn}</span>
                        </button>
                      )}

                      {!isCancelled && !isConfirmingVoid && (
                        <button
                          type="button"
                          onClick={() => setConfirmVoidId(ord.id)}
                          className="min-h-[40px] px-2.5 rounded-lg border border-[#E6E4DD] text-xs font-medium text-[#64635E] hover:text-red-700 hover:border-red-200 whitespace-nowrap"
                        >
                          {t.voidOrder}
                        </button>
                      )}

                      {isConfirmingVoid && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setConfirmVoidId(null)}
                            className="min-h-[40px] px-2.5 rounded-lg border border-[#E6E4DD] text-xs font-semibold"
                          >
                            {t.keep}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onCancelOrder(ord.id);
                              setConfirmVoidId(null);
                              onShowToast(
                                `${formatOrderNumber(ord.orderNumber)} · ${t.toastOrderCancelled}`,
                                'warning',
                              );
                            }}
                            className="min-h-[40px] px-2.5 rounded-lg bg-red-700 text-white text-xs font-semibold"
                          >
                            {t.yesCancel}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Past Closings Archive */}
        <div className="space-y-3 pt-2">
          <h2 className="text-base font-bold text-[#161615]">{t.pastClosings}</h2>
          {closingHistory.length === 0 ? (
            <div className="bg-white rounded-2xl border border-[#E6E4DD] p-6 text-sm text-[#64635E]">
              {t.noPastClosings}
            </div>
          ) : (
            <div className="bg-white rounded-2xl border border-[#E6E4DD] divide-y divide-[#F2EFE9]">
              {closingHistory.map((rec) => (
                <div
                  key={rec.id}
                  className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-bold text-[#161615]">
                      {rec.dateLabel} · {formatTime(rec.closedAt)}
                    </div>
                    <div className="text-xs font-mono text-[#64635E] tabular-nums mt-0.5">
                      {t.payCash}: {formatRupiah(rec.cashTotal)} ({rec.cashCount}) · {t.payQris}:{' '}
                      {formatRupiah(rec.qrisVerifiedTotal)} ({rec.qrisVerifiedCount})
                      {typeof rec.grossProfit === 'number'
                        ? ` · ${t.grossProfitLabel}: ${formatRupiah(rec.grossProfit)}`
                        : ''}
                    </div>
                  </div>
                  <div className="font-mono text-base font-extrabold text-teal-800 tabular-nums">
                    {formatRupiah(rec.totalVerifiedRevenue)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* CLOSE REGISTER CONFIRMATION MODAL */}
      {showCloseModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EFECE6] flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#161615]">{t.closeRegisterConfirmTitle}</h3>
              <button
                type="button"
                onClick={() => setShowCloseModal(false)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#52514D] hover:bg-[#F8F7F4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {qrisPendingOrders.length > 0 && (
                <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 flex items-start gap-2.5 text-amber-950">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-xs leading-relaxed">
                    <p className="font-bold">
                      {qrisPendingOrders.length} {t.statusPendingQris} ({formatRupiah(qrisPendingTotal)})
                    </p>
                    <p className="mt-0.5">{t.closeRegisterPendingWarn}</p>
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[#64635E]">{t.cashDrawerTitle}</span>
                  <span className="font-mono font-bold tabular-nums">{formatRupiah(cashTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#64635E]">{t.qrisVerifiedTitle}</span>
                  <span className="font-mono font-bold tabular-nums">
                    {formatRupiah(qrisVerifiedTotal)}
                  </span>
                </div>
                <div className="border-t border-[#E6E4DD] pt-2 flex justify-between font-bold text-base">
                  <span>{t.totalVerifiedTitle}</span>
                  <span className="font-mono text-teal-800 tabular-nums">
                    {formatRupiah(totalVerifiedRevenue)}
                  </span>
                </div>
              </div>

              <p className="text-xs text-[#64635E] leading-relaxed">{t.closeRegisterConfirmDesc}</p>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCloseModal(false)}
                  className="min-h-[48px] rounded-xl border border-[#E6E4DD] bg-white font-semibold text-sm text-[#161615]"
                >
                  {t.cancel}
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCloseDay}
                  className="min-h-[48px] rounded-xl bg-[#161615] hover:bg-[#2C2C2A] text-white font-bold text-sm"
                >
                  {t.confirmCloseRegister}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
