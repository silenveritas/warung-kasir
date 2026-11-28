import React from 'react';
import { Printer, X } from 'lucide-react';
import { getCopy } from '../data/defaultMenu';
import { Language, Order } from '../types/pos';
import { formatOrderNumber, formatRupiah, formatTime } from '../utils/format';

interface ThermalReceiptModalProps {
  order: Order;
  warungName: string;
  language: Language;
  onClose: () => void;
}

const ReceiptPaper: React.FC<{
  order: Order;
  warungName: string;
  language: Language;
}> = ({ order, warungName, language }) => {
  const t = getCopy(language);
  const displayTimestamp = order.verifiedAt || order.createdAt;
  const dateStr = new Date(displayTimestamp).toLocaleDateString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
  const timeStr = formatTime(displayTimestamp);
  const storeTitle = warungName.trim() || 'WarungKasir';

  return (
    <div className="font-mono text-black bg-white text-[12px] leading-[1.45] w-full max-w-[300px] mx-auto px-4 py-5">
      {/* Store Header */}
      <div className="text-center space-y-0.5 pb-3 border-b border-dashed border-neutral-500">
        <div className="text-[15px] font-bold tracking-tight uppercase">{storeTitle}</div>
        <div className="text-[11px] text-neutral-700 tabular-nums">
          {dateStr} · {timeStr}
        </div>
        <div className="text-[11px] font-bold tabular-nums">
          {formatOrderNumber(order.orderNumber)}
          {order.note ? ` · ${order.note}` : ''}
        </div>
      </div>

      {/* Line Items */}
      <div className="py-3 space-y-2 border-b border-dashed border-neutral-500">
        {order.items.map((item) => {
          const lineTotal = item.price * item.quantity;
          return (
            <div key={item.id} className="space-y-0.5">
              <div className="font-semibold break-words">
                {item.name}
                {item.unitLabel ? ` (${item.unitLabel})` : ''}
              </div>
              <div className="flex justify-between text-[11px] tabular-nums">
                <span className="text-neutral-700">
                  {item.quantity} × {formatRupiah(item.price)}
                </span>
                <span className="font-semibold text-black">{formatRupiah(lineTotal)}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Totals & Payment Method */}
      <div className="py-3 space-y-1.5 border-b border-dashed border-neutral-500 tabular-nums">
        <div className="flex justify-between text-[14px] font-bold">
          <span>{t.receiptTotal}</span>
          <span>{formatRupiah(order.totalAmount)}</span>
        </div>

        {order.paymentMethod === 'cash' ? (
          <>
            <div className="flex justify-between text-[11px] text-neutral-700">
              <span>{t.receiptCashTendered}</span>
              <span>{formatRupiah(order.cashTendered ?? order.totalAmount)}</span>
            </div>
            <div className="flex justify-between text-[11px] text-neutral-700">
              <span>{t.receiptChange}</span>
              <span>{formatRupiah(order.changeGiven ?? 0)}</span>
            </div>
            <div className="pt-1 text-center text-[11px] font-bold tracking-wide">
              {t.receiptPaidCash}
            </div>
          </>
        ) : (
          <div className="pt-1 text-center text-[11px] font-bold tracking-wide">
            {t.receiptPaidQris}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="pt-3 text-center text-[11px] text-neutral-700">
        <p>{t.receiptThankYou}</p>
      </div>
    </div>
  );
};

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({
  order,
  warungName,
  language,
  onClose,
}) => {
  const t = getCopy(language);

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* Screen Modal Preview (hidden during browser print) */}
      <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4">
        <div className="w-full sm:max-w-sm bg-[#F8F7F4] rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] max-h-[92dvh] flex flex-col overflow-hidden">
          <div className="px-5 py-3.5 bg-white border-b border-[#E6E4DD] flex items-center justify-between shrink-0">
            <h3 className="text-base font-bold text-[#161615]">
              {t.receiptTitle} · {formatOrderNumber(order.orderNumber)}
            </h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#52514D] hover:bg-[#F8F7F4]"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5">
            <div className="border border-[#D4D1C8] bg-white mx-auto max-w-[300px]">
              <ReceiptPaper order={order} warungName={warungName} language={language} />
            </div>
          </div>

          <div className="p-4 bg-white border-t border-[#E6E4DD] grid grid-cols-2 gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[48px] rounded-xl border border-[#E6E4DD] bg-white hover:bg-[#F8F7F4] text-sm font-semibold text-[#161615]"
            >
              {t.cancel === 'Batal' ? 'Tutup' : 'Close'}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[48px] px-4 rounded-xl bg-[#161615] hover:bg-[#2C2C2A] text-white text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{t.printReceipt}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Dedicated Static Print Target (only visible in @media print) */}
      <div className="hidden print-receipt-root">
        <ReceiptPaper order={order} warungName={warungName} language={language} />
      </div>
    </>
  );
};
