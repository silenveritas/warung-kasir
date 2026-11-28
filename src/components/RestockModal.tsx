import React, { useMemo, useState } from 'react';
import { PackagePlus, X } from 'lucide-react';
import { getCopy } from '../data/defaultMenu';
import { computeWeightedAverageCost } from '../hooks/useWarungStore';
import { Language, MenuItem } from '../types/pos';
import { formatRupiah } from '../utils/format';

interface RestockModalProps {
  item: MenuItem;
  language: Language;
  onConfirm: (id: string, addedBaseUnits: number, newUnitCost: number) => void;
  onClose: () => void;
}

export const RestockModal: React.FC<RestockModalProps> = ({
  item,
  language,
  onConfirm,
  onClose,
}) => {
  const t = getCopy(language);
  const singleUnitLabel = item.singleUnitName || 'Pcs';
  const hasBundle = Boolean(item.bundle);
  const bundle = item.bundle;

  const [buyByBundle, setBuyByBundle] = useState<boolean>(hasBundle);
  const [qtyInput, setQtyInput] = useState<string>(hasBundle ? '1' : '10');
  const [priceInput, setPriceInput] = useState<string>(() => {
    if (typeof item.costPrice === 'number') {
      return hasBundle && bundle
        ? String(item.costPrice * bundle.unitsPerBundle)
        : String(item.costPrice);
    }
    return '';
  });

  const handleToggleUnitMode = (useBundle: boolean) => {
    if (useBundle === buyByBundle || !bundle) return;
    setBuyByBundle(useBundle);
    const currentPrice = parseFloat(priceInput || '0');
    if (currentPrice > 0) {
      const converted = useBundle
        ? Math.round(currentPrice * bundle.unitsPerBundle)
        : Math.round(currentPrice / bundle.unitsPerBundle);
      setPriceInput(String(converted));
    }
    const currentQty = parseInt(qtyInput || '0', 10);
    if (currentQty > 0) {
      const nextQty = useBundle
        ? Math.max(1, Math.round(currentQty / bundle.unitsPerBundle))
        : currentQty * bundle.unitsPerBundle;
      setQtyInput(String(nextQty));
    }
  };

  const parsedQty = Math.max(0, parseInt(qtyInput || '0', 10) || 0);
  const parsedPrice = Math.max(0, parseInt(priceInput || '0', 10) || 0);
  const addedBaseUnits =
    buyByBundle && bundle ? parsedQty * bundle.unitsPerBundle : parsedQty;
  const newUnitCost =
    buyByBundle && bundle ? parsedPrice / bundle.unitsPerBundle : parsedPrice;

  const preview = useMemo(() => {
    if (addedBaseUnits <= 0 || priceInput.trim() === '') return null;
    return computeWeightedAverageCost(
      item.stockUnits,
      item.costPrice,
      addedBaseUnits,
      newUnitCost,
    );
  }, [addedBaseUnits, item.costPrice, item.stockUnits, newUnitCost, priceInput]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (addedBaseUnits <= 0 || priceInput.trim() === '') return;
    onConfirm(item.id, addedBaseUnits, newUnitCost);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] max-h-[92dvh] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#EFECE6] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <PackagePlus className="w-5 h-5 text-teal-800 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="text-base font-bold text-[#161615] truncate">{t.restockTitle}</h3>
              <p className="text-xs text-[#64635E] truncate">{item.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#52514D] hover:bg-[#F8F7F4] shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {/* Current Shelf & Cost Status */}
          <div className="rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] px-4 py-3 grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-[#64635E]">{t.restockCurrentShelf}</div>
              <div className="font-mono font-bold text-[#161615] tabular-nums mt-0.5">
                {typeof item.stockUnits === 'number'
                  ? `${item.stockUnits} ${singleUnitLabel}`
                  : t.restockNotTracked}
              </div>
            </div>
            <div>
              <div className="text-[#64635E]">{t.restockCurrentCost}</div>
              <div className="font-mono font-bold text-[#161615] tabular-nums mt-0.5">
                {typeof item.costPrice === 'number'
                  ? `${formatRupiah(item.costPrice)} / ${singleUnitLabel}`
                  : '—'}
              </div>
            </div>
          </div>

          {/* Buying Unit Toggle (only if item has a bundle) */}
          {hasBundle && bundle && (
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-[#52514D]">{t.restockBuyingBy}</span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleUnitMode(true)}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                    buyByBundle
                      ? 'bg-[#161615] text-white border-[#161615]'
                      : 'bg-[#F8F7F4] text-[#52514D] border-[#E6E4DD]'
                  }`}
                >
                  {bundle.unitName} ({bundle.unitsPerBundle} {singleUnitLabel})
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleUnitMode(false)}
                  className={`min-h-[44px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                    !buyByBundle
                      ? 'bg-[#161615] text-white border-[#161615]'
                      : 'bg-[#F8F7F4] text-[#52514D] border-[#E6E4DD]'
                  }`}
                >
                  {singleUnitLabel}
                </button>
              </div>
            </div>
          )}

          {/* Quantity Bought */}
          <div className="space-y-1.5">
            <label htmlFor="restock-qty" className="block text-xs font-semibold text-[#52514D]">
              {t.restockQtyLabel} ({buyByBundle && bundle ? bundle.unitName : singleUnitLabel})
            </label>
            <input
              id="restock-qty"
              type="number"
              inputMode="numeric"
              required
              min={1}
              value={qtyInput}
              onChange={(e) => setQtyInput(e.target.value)}
              className="w-full h-12 px-3.5 rounded-xl border border-[#E6E4DD] font-mono text-lg font-bold text-[#161615] tabular-nums focus:outline-none focus:border-teal-700"
            />
            {buyByBundle && bundle && parsedQty > 0 && (
              <p className="text-xs font-mono text-[#64635E] tabular-nums">
                = +{addedBaseUnits} {singleUnitLabel}
              </p>
            )}
          </div>

          {/* Wholesale Cost Input + Plain-Language Inline Helper */}
          <div className="space-y-1.5">
            <label htmlFor="restock-cost" className="block text-xs font-semibold text-[#52514D]">
              {buyByBundle && bundle
                ? `${t.restockPricePerBundle} ${bundle.unitName} (Rp)`
                : `${t.restockPricePerSingle} ${singleUnitLabel} (Rp)`}
            </label>
            <input
              id="restock-cost"
              type="number"
              inputMode="numeric"
              required
              min={0}
              step={50}
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              placeholder="0"
              className="w-full h-12 px-3.5 rounded-xl border border-[#E6E4DD] font-mono text-lg font-bold text-[#161615] tabular-nums focus:outline-none focus:border-teal-700"
            />
            {buyByBundle && bundle && parsedPrice > 0 && (
              <p className="text-xs font-mono text-teal-800 font-semibold tabular-nums">
                = {formatRupiah(Math.round(newUnitCost))} / {singleUnitLabel}
              </p>
            )}
            <p className="text-xs text-[#64635E] leading-relaxed pt-0.5">{t.restockHelperText}</p>
          </div>

          {/* Live Blended Preview */}
          {preview && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-3 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-teal-900 font-medium">{t.restockNewShelf}</span>
                <span className="font-mono font-bold text-teal-950 tabular-nums">
                  {preview.newStockUnits} {singleUnitLabel}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="text-teal-900 font-medium">{t.restockBlendedCost}</span>
                <span className="font-mono font-bold text-teal-950 tabular-nums">
                  {formatRupiah(preview.blendedCost)} / {singleUnitLabel}
                </span>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#EFECE6] bg-white grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] rounded-xl border border-[#E6E4DD] font-semibold text-sm text-[#161615]"
          >
            {t.cancel}
          </button>
          <button
            type="submit"
            disabled={!preview}
            className="min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-40 text-white font-bold text-sm"
          >
            {t.restockConfirmBtn}
          </button>
        </div>
      </form>
    </div>
  );
};
