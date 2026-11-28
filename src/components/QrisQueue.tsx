import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Printer, QrCode, XCircle } from 'lucide-react';
import { getCopy } from '../data/defaultMenu';
import { Language, Order } from '../types/pos';
import { formatElapsed, formatOrderNumber, formatRupiah, formatTime } from '../utils/format';

interface QrisQueueProps {
  pendingOrders: Order[];
  verifiedQrisOrders: Order[];
  pendingTotal: number;
  onVerifyOrder: (orderId: string) => void;
  onCancelOrder: (orderId: string) => void;
  onOpenReceipt: (order: Order) => void;
  onShowToast: (message: string, tone?: 'success' | 'warning', receiptOrder?: Order) => void;
  language: Language;
}

export const QrisQueue: React.FC<QrisQueueProps> = ({
  pendingOrders,
  verifiedQrisOrders,
  pendingTotal,
  onVerifyOrder,
  onCancelOrder,
  onOpenReceipt,
  onShowToast,
  language,
}) => {
  const t = getCopy(language);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-5xl mx-auto px-4 py-5 lg:px-6 space-y-6">
        {/* Header Summary */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E6E4DD] pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#161615]">{t.qrisQueueTitle}</h1>
            <p className="text-sm text-[#64635E] mt-1 max-w-2xl">{t.qrisQueueSubtitle}</p>
          </div>
          {pendingOrders.length > 0 && (
            <div className="shrink-0 text-left sm:text-right">
              <div className="text-xs font-medium text-amber-900">
                {pendingOrders.length} {t.statusPendingQris}
              </div>
              <div className="font-mono text-2xl font-extrabold text-amber-900 tabular-nums">
                {formatRupiah(pendingTotal)}
              </div>
            </div>
          )}
        </div>

        {/* Pending Verification Queue Cards */}
        {pendingOrders.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#E6E4DD] p-8 sm:p-10 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-800 flex items-center justify-center mx-auto">
              <QrCode className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="text-base font-bold text-[#161615]">{t.qrisQueueEmptyTitle}</h2>
            <p className="text-sm text-[#64635E] max-w-md mx-auto">{t.qrisQueueEmptyDesc}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingOrders.map((order) => {
              const isConfirmingCancel = confirmCancelId === order.id;
              return (
                <div
                  key={order.id}
                  className="bg-white rounded-2xl border border-amber-300 overflow-hidden flex flex-col justify-between"
                >
                  {/* Top Amber Warning Strip */}
                  <div className="px-4 py-2.5 bg-amber-50 border-b border-amber-200 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-amber-950">
                      <Clock className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                      <span>{t.statusPendingQris}</span>
                    </div>
                    <div className="text-xs font-mono text-amber-900 tabular-nums">
                      {formatOrderNumber(order.orderNumber)} · {formatTime(order.createdAt)} ·{' '}
                      {formatElapsed(order.createdAt, now, language)}
                    </div>
                  </div>

                  {/* Body: Exact Nominal + Order Items */}
                  <div className="p-4 space-y-3 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="font-mono text-2xl sm:text-3xl font-extrabold text-[#161615] tabular-nums">
                        {formatRupiah(order.totalAmount)}
                      </div>
                      {order.note && (
                        <span className="text-xs font-semibold text-[#52514D] truncate max-w-[160px]">
                          {order.note}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1 text-sm text-[#52514D] border-t border-[#F2EFE9] pt-2.5">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex justify-between gap-3">
                          <span className="truncate">
                            {item.quantity}× {item.name}
                            {item.unitLabel ? ` (${item.unitLabel})` : ''}
                          </span>
                          <span className="font-mono text-xs text-[#64635E] tabular-nums shrink-0">
                            {formatRupiah(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="p-4 pt-0">
                    {isConfirmingCancel ? (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-red-900 pl-1">
                          {t.confirmCancelPrompt}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="min-h-[44px] px-3 rounded-lg bg-white border border-[#E6E4DD] text-xs font-semibold text-[#161615]"
                          >
                            {t.keep}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onCancelOrder(order.id);
                              setConfirmCancelId(null);
                              onShowToast(
                                `${formatOrderNumber(order.orderNumber)} · ${t.toastOrderCancelled}`,
                                'warning',
                              );
                            }}
                            className="min-h-[44px] px-3 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-semibold"
                          >
                            {t.yesCancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(order.id)}
                          className="col-span-1 min-h-[48px] px-3 rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] hover:bg-red-50 hover:border-red-200 hover:text-red-800 text-xs font-semibold text-[#52514D] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <XCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t.cancel}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onVerifyOrder(order.id);
                            onShowToast(
                              `${formatOrderNumber(order.orderNumber)} · ${t.toastQrisVerified}`,
                              'success',
                              { ...order, status: 'verified', verifiedAt: Date.now() },
                            );
                          }}
                          className="col-span-2 min-h-[48px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white text-sm font-bold flex items-center justify-center gap-2 transition-transform whitespace-nowrap"
                        >
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>{t.markVerifiedPaid}</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Recently Verified QRIS Today */}
        {verifiedQrisOrders.length > 0 && (
          <div className="space-y-3 pt-2">
            <h2 className="text-sm font-bold text-[#52514D]">{t.recentlyVerifiedQris}</h2>
            <div className="bg-white rounded-2xl border border-[#E6E4DD] divide-y divide-[#F2EFE9]">
              {verifiedQrisOrders.slice(0, 10).map((ord) => (
                <div key={ord.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-[#64635E] font-mono tabular-nums">
                      <span className="font-semibold text-[#161615]">
                        {formatOrderNumber(ord.orderNumber)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTime(ord.verifiedAt || ord.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans font-semibold text-teal-800 inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.statusVerified}
                      </span>
                    </div>
                    <p className="text-xs text-[#64635E] truncate mt-0.5">
                      {ord.items
                        .map((i) => `${i.quantity}× ${i.name}${i.unitLabel ? ` (${i.unitLabel})` : ''}`)
                        .join(', ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <div className="font-mono text-sm font-bold text-[#161615] tabular-nums">
                      {formatRupiah(ord.totalAmount)}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(ord)}
                      className="min-h-[40px] px-3 rounded-lg border border-[#E6E4DD] bg-[#F8F7F4] hover:bg-[#EFECE6] text-xs font-semibold text-[#161615] inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{t.receiptBtn}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
