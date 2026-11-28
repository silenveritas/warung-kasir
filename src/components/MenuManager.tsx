import React, { useState } from 'react';
import {
  Eye,
  EyeOff,
  Globe,
  Layers,
  PackagePlus,
  Pencil,
  Plus,
  RotateCcw,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { getCopy } from '../data/defaultMenu';
import { Language, MenuCategory, MenuItem } from '../types/pos';
import { formatRupiah } from '../utils/format';
import { RestockModal } from './RestockModal';

interface MenuManagerProps {
  menuItems: MenuItem[];
  language: Language;
  warungName: string;
  onSetWarungName: (name: string) => void;
  onSetLanguage: (lang: Language) => void;
  onAddMenuItem: (item: Omit<MenuItem, 'id'>) => void;
  onUpdateMenuItem: (id: string, updates: Partial<Omit<MenuItem, 'id'>>) => void;
  onRestockMenuItem: (id: string, addedBaseUnits: number, newUnitCost?: number) => void;
  onDeleteMenuItem: (id: string) => void;
  onRestoreDefaultMenu: () => void;
  onShowToast: (message: string, tone?: 'success' | 'warning') => void;
}

export const MenuManager: React.FC<MenuManagerProps> = ({
  menuItems,
  language,
  warungName,
  onSetWarungName,
  onSetLanguage,
  onAddMenuItem,
  onUpdateMenuItem,
  onRestockMenuItem,
  onDeleteMenuItem,
  onRestoreDefaultMenu,
  onShowToast,
}) => {
  const t = getCopy(language);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [restockingItem, setRestockingItem] = useState<MenuItem | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const [nameInput, setNameInput] = useState('');
  const [priceInput, setPriceInput] = useState('');
  const [categoryInput, setCategoryInput] = useState<MenuCategory>('drinks');
  const [singleUnitInput, setSingleUnitInput] = useState('Sachet');
  const [costInput, setCostInput] = useState('');
  const [stockInput, setStockInput] = useState('');

  const [hasBundle, setHasBundle] = useState(false);
  const [bundleUnitInput, setBundleUnitInput] = useState('Renceng');
  const [unitsPerBundleInput, setUnitsPerBundleInput] = useState('10');
  const [bundlePriceInput, setBundlePriceInput] = useState('');

  const categoryLabels: Record<MenuCategory, string> = {
    food: t.food,
    drinks: t.drinks,
    snacks: t.snacks,
    goods: t.goods,
  };

  const openAdd = () => {
    setEditingItem(null);
    setNameInput('');
    setPriceInput('');
    setCategoryInput('drinks');
    setSingleUnitInput('Sachet');
    setCostInput('');
    setStockInput('');
    setHasBundle(false);
    setBundleUnitInput('Renceng');
    setUnitsPerBundleInput('10');
    setBundlePriceInput('');
    setIsAdding(true);
  };

  const openEdit = (item: MenuItem) => {
    setIsAdding(false);
    setEditingItem(item);
    setNameInput(item.name);
    setPriceInput(String(item.price));
    setCategoryInput(item.category);
    setSingleUnitInput(item.singleUnitName || 'Pcs');
    setCostInput(typeof item.costPrice === 'number' ? String(item.costPrice) : '');
    setStockInput(typeof item.stockUnits === 'number' ? String(item.stockUnits) : '');
    if (item.bundle) {
      setHasBundle(true);
      setBundleUnitInput(item.bundle.unitName);
      setUnitsPerBundleInput(String(item.bundle.unitsPerBundle));
      setBundlePriceInput(String(item.bundle.bundlePrice));
    } else {
      setHasBundle(false);
      setBundleUnitInput('Renceng');
      setUnitsPerBundleInput('10');
      setBundlePriceInput('');
    }
  };

  const closeModal = () => {
    setIsAdding(false);
    setEditingItem(null);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = parseInt(priceInput, 10);
    if (!nameInput.trim() || !parsedPrice || parsedPrice <= 0) return;

    const parsedCost = costInput.trim() !== '' ? parseInt(costInput, 10) : undefined;
    const parsedStock = stockInput.trim() !== '' ? parseInt(stockInput, 10) : undefined;
    const parsedUnitsPerBundle = Math.max(2, parseInt(unitsPerBundleInput, 10) || 10);
    const parsedBundlePrice = parseInt(bundlePriceInput, 10);

    const payload: Omit<MenuItem, 'id'> = {
      name: nameInput.trim(),
      price: parsedPrice,
      category: categoryInput,
      active: editingItem ? editingItem.active : true,
      singleUnitName: singleUnitInput.trim() || 'Pcs',
      costPrice: typeof parsedCost === 'number' && !Number.isNaN(parsedCost) ? Math.max(0, parsedCost) : undefined,
      stockUnits: typeof parsedStock === 'number' && !Number.isNaN(parsedStock) ? Math.max(0, parsedStock) : undefined,
      bundle:
        hasBundle && parsedBundlePrice > 0
          ? {
              unitName: bundleUnitInput.trim() || 'Renceng',
              unitsPerBundle: parsedUnitsPerBundle,
              bundlePrice: parsedBundlePrice,
            }
          : undefined,
    };

    if (editingItem) {
      onUpdateMenuItem(editingItem.id, payload);
    } else {
      onAddMenuItem(payload);
    }
    closeModal();
  };

  // Live preview math inside editor
  const previewPrice = parseInt(priceInput || '0', 10) || 0;
  const previewCost = parseInt(costInput || '0', 10) || 0;
  const previewUnitsPerBundle = Math.max(2, parseInt(unitsPerBundleInput || '10', 10) || 10);
  const previewBundlePrice = parseInt(bundlePriceInput || '0', 10) || 0;
  const singleMargin = previewPrice - previewCost;
  const bundleMargin = previewBundlePrice - previewCost * previewUnitsPerBundle;

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-4xl mx-auto px-4 py-5 lg:px-6 space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#E6E4DD] pb-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#161615]">{t.menuManagerTitle}</h1>
            <p className="text-sm text-[#64635E] mt-1">{t.menuManagerSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="min-h-[46px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{t.addMenuItem}</span>
          </button>
        </div>

        {/* Warung Name & Language Settings */}
        <div className="bg-white rounded-2xl border border-[#E6E4DD] p-4 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3.5 border-b border-[#F2EFE9]">
            <label
              htmlFor="warung-name-input"
              className="flex items-center gap-2.5 text-sm font-semibold text-[#161615]"
            >
              <Store className="w-4 h-4 text-[#52514D]" aria-hidden="true" />
              <span>{t.warungNameLabel}</span>
            </label>
            <input
              id="warung-name-input"
              type="text"
              value={warungName}
              onChange={(e) => onSetWarungName(e.target.value)}
              placeholder={t.warungNamePlaceholder}
              maxLength={32}
              className="w-full sm:w-64 h-11 px-3.5 rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] text-sm font-semibold text-[#161615] focus:outline-none focus:border-teal-700"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#161615]">
              <Globe className="w-4 h-4 text-[#52514D]" aria-hidden="true" />
              <span>{t.languageLabel}</span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <div className="inline-flex p-1 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD]">
                <button
                  type="button"
                  onClick={() => onSetLanguage('en')}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold transition-colors ${
                    language === 'en' ? 'bg-[#161615] text-white' : 'text-[#52514D] hover:text-[#161615]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => onSetLanguage('id')}
                  className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold transition-colors ${
                    language === 'id' ? 'bg-[#161615] text-white' : 'text-[#52514D] hover:text-[#161615]'
                  }`}
                >
                  Bahasa Indonesia
                </button>
              </div>

              <button
                type="button"
                onClick={onRestoreDefaultMenu}
                className="min-h-[40px] px-3 rounded-xl border border-[#E6E4DD] text-xs font-semibold text-[#52514D] hover:text-[#161615] inline-flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.restoreSampleMenu}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Menu List */}
        <div className="bg-white rounded-2xl border border-[#E6E4DD] divide-y divide-[#F2EFE9]">
          {menuItems.map((item) => {
            const unitLabel = item.singleUnitName || 'Pcs';
            const hasStock = typeof item.stockUnits === 'number';
            const restockStep = item.bundle ? item.bundle.unitsPerBundle : 10;

            return (
              <div key={item.id} className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className={`min-w-0 flex-1 ${!item.active ? 'opacity-50' : ''}`}>
                  <div className="text-base font-semibold text-[#161615] truncate">{item.name}</div>
                  <div className="text-xs text-[#64635E] flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                    <span>{categoryLabels[item.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-bold text-teal-800 tabular-nums">
                      {formatRupiah(item.price)}/{unitLabel}
                    </span>
                    {item.bundle && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-[#161615] tabular-nums">
                          1 {item.bundle.unitName} ({item.bundle.unitsPerBundle}):{' '}
                          {formatRupiah(item.bundle.bundlePrice)}
                        </span>
                      </>
                    )}
                    {hasStock && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            (item.stockUnits ?? 0) <= 0
                              ? 'text-red-700'
                              : (item.stockUnits ?? 0) <= restockStep
                                ? 'text-amber-800'
                                : 'text-[#161615]'
                          }`}
                        >
                          {t.stockLabel}: {item.stockUnits} {unitLabel}
                        </span>
                      </>
                    )}
                    {!item.active && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#64635E]">{t.hiddenInPos}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 justify-end">
                  <button
                    type="button"
                    onClick={() => setRestockingItem(item)}
                    className="min-h-[44px] px-3 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-xs font-bold text-teal-900 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <PackagePlus className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{t.restockBtn}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateMenuItem(item.id, { active: !item.active })}
                    aria-label={item.active ? t.hiddenInPos : t.activeInPos}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E4DD] hover:bg-[#F8F7F4] flex items-center justify-center text-[#52514D]"
                  >
                    {item.active ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    aria-label={t.editMenuItem}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E4DD] hover:bg-[#F8F7F4] flex items-center justify-center text-[#161615]"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteMenuItem(item.id)}
                    aria-label={t.deleteItem}
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E4DD] hover:bg-red-50 hover:border-red-200 flex items-center justify-center text-red-700"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {(isAdding || editingItem) && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4">
          <form
            onSubmit={handleSave}
            className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] max-h-[92dvh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#EFECE6] flex items-center justify-between shrink-0">
              <h3 className="text-lg font-bold text-[#161615]">
                {editingItem ? t.editMenuItem : t.addMenuItem}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#52514D] hover:bg-[#F8F7F4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="space-y-1.5">
                <label htmlFor="menu-item-name" className="block text-xs font-semibold text-[#52514D]">
                  {t.itemName}
                </label>
                <input
                  id="menu-item-name"
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  maxLength={45}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6E4DD] text-base text-[#161615] focus:outline-none focus:border-teal-700"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-semibold text-[#52514D]">{t.category}</span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['food', 'drinks', 'snacks', 'goods'] as MenuCategory[]).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryInput(cat)}
                      className={`min-h-[42px] rounded-xl text-sm font-semibold border transition-colors ${
                        categoryInput === cat
                          ? 'bg-[#161615] text-white border-[#161615]'
                          : 'bg-[#F8F7F4] text-[#52514D] border-[#E6E4DD]'
                      }`}
                    >
                      {categoryLabels[cat]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Single Unit & Price Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="menu-item-unit" className="block text-xs font-semibold text-[#52514D]">
                    {t.singleUnitNameLabel}
                  </label>
                  <input
                    id="menu-item-unit"
                    type="text"
                    value={singleUnitInput}
                    onChange={(e) => setSingleUnitInput(e.target.value)}
                    placeholder={t.singleUnitPlaceholder}
                    maxLength={16}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E6E4DD] text-sm text-[#161615] focus:outline-none focus:border-teal-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="menu-item-price" className="block text-xs font-semibold text-[#52514D]">
                    {t.itemPrice}
                  </label>
                  <input
                    id="menu-item-price"
                    type="number"
                    inputMode="numeric"
                    required
                    min={100}
                    step={100}
                    value={priceInput}
                    onChange={(e) => setPriceInput(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E6E4DD] font-mono text-base font-bold text-[#161615] tabular-nums focus:outline-none focus:border-teal-700"
                  />
                </div>
              </div>

              {/* Base Cost & Stock Row */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label htmlFor="menu-item-cost" className="block text-xs font-semibold text-[#52514D]">
                    {t.costPriceLabel}
                  </label>
                  <input
                    id="menu-item-cost"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    step={50}
                    value={costInput}
                    onChange={(e) => setCostInput(e.target.value)}
                    placeholder="0"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E6E4DD] font-mono text-sm font-bold text-[#161615] tabular-nums focus:outline-none focus:border-teal-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="menu-item-stock" className="block text-xs font-semibold text-[#52514D]">
                    {t.stockUnitsLabel}
                  </label>
                  <input
                    id="menu-item-stock"
                    type="number"
                    inputMode="numeric"
                    min={0}
                    value={stockInput}
                    onChange={(e) => setStockInput(e.target.value)}
                    placeholder={t.stockUnitsPlaceholder}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E6E4DD] font-mono text-sm font-bold text-[#161615] tabular-nums focus:outline-none focus:border-teal-700"
                  />
                </div>
              </div>

              {/* Multi-Unit Bundle Toggle & Fields */}
              <div className="rounded-2xl border border-[#E6E4DD] bg-[#FAF9F6] p-3.5 space-y-3">
                <button
                  type="button"
                  onClick={() => setHasBundle((v) => !v)}
                  className="w-full flex items-center justify-between gap-2 text-left min-h-[36px]"
                >
                  <span className="text-sm font-bold text-[#161615] inline-flex items-center gap-2">
                    <Layers className="w-4 h-4 text-teal-800" aria-hidden="true" />
                    <span>{t.enableBundleLabel}</span>
                  </span>
                  <span
                    className={`w-11 h-6 rounded-full transition-colors p-0.5 flex items-center ${
                      hasBundle ? 'bg-[#0F766E] justify-end' : 'bg-[#D4D1C8] justify-start'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full bg-white shadow-sm" />
                  </span>
                </button>

                {hasBundle && (
                  <div className="space-y-3 pt-2 border-t border-[#E6E4DD]">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="space-y-1">
                        <label
                          htmlFor="bundle-unit-name"
                          className="block text-[11px] font-semibold text-[#52514D]"
                        >
                          {t.bundleUnitNameLabel}
                        </label>
                        <input
                          id="bundle-unit-name"
                          type="text"
                          required={hasBundle}
                          value={bundleUnitInput}
                          onChange={(e) => setBundleUnitInput(e.target.value)}
                          placeholder={t.bundleUnitPlaceholder}
                          maxLength={16}
                          className="w-full h-10 px-3 rounded-xl border border-[#E6E4DD] bg-white text-sm text-[#161615]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="bundle-units-count"
                          className="block text-[11px] font-semibold text-[#52514D]"
                        >
                          {t.unitsPerBundleLabel}
                        </label>
                        <input
                          id="bundle-units-count"
                          type="number"
                          inputMode="numeric"
                          required={hasBundle}
                          min={2}
                          value={unitsPerBundleInput}
                          onChange={(e) => setUnitsPerBundleInput(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E6E4DD] bg-white font-mono text-sm font-bold text-[#161615] tabular-nums"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="bundle-price"
                          className="block text-[11px] font-semibold text-[#52514D]"
                        >
                          {t.bundlePriceLabel}
                        </label>
                        <input
                          id="bundle-price"
                          type="number"
                          inputMode="numeric"
                          required={hasBundle}
                          min={100}
                          step={100}
                          value={bundlePriceInput}
                          onChange={(e) => setBundlePriceInput(e.target.value)}
                          className="w-full h-10 px-3 rounded-xl border border-[#E6E4DD] bg-white font-mono text-sm font-bold text-[#161615] tabular-nums"
                        />
                      </div>
                    </div>

                    {/* Live Margin Preview */}
                    {previewPrice > 0 && (
                      <div className="text-xs font-mono text-[#52514D] tabular-nums space-y-0.5 pt-1">
                        <div>
                          {t.singleMarginPreview}:{' '}
                          <span className={singleMargin >= 0 ? 'text-teal-800 font-bold' : 'text-red-700 font-bold'}>
                            {formatRupiah(singleMargin)}
                          </span>
                        </div>
                        {previewBundlePrice > 0 && (
                          <div>
                            {t.bundleMarginPreview}:{' '}
                            <span
                              className={bundleMargin >= 0 ? 'text-teal-800 font-bold' : 'text-red-700 font-bold'}
                            >
                              {formatRupiah(bundleMargin)}
                            </span>
                            {previewPrice * previewUnitsPerBundle > previewBundlePrice && (
                              <span className="text-[#64635E]">
                                {' '}
                                (-{formatRupiah(previewPrice * previewUnitsPerBundle - previewBundlePrice)}{' '}
                                {t.bundleSavingsNote})
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="p-4 border-t border-[#EFECE6] bg-white grid grid-cols-2 gap-2.5 shrink-0">
              <button
                type="button"
                onClick={closeModal}
                className="min-h-[48px] rounded-xl border border-[#E6E4DD] font-semibold text-sm text-[#161615]"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="min-h-[48px] rounded-xl bg-[#0F766E] hover:bg-[#0D655E] text-white font-bold text-sm"
              >
                {t.saveItem}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Restock Modal with Weighted Average Cost */}
      {restockingItem && (
        <RestockModal
          item={restockingItem}
          language={language}
          onConfirm={(id, addedBaseUnits, newUnitCost) => {
            onRestockMenuItem(id, addedBaseUnits, newUnitCost);
            setRestockingItem(null);
            onShowToast(`${restockingItem.name} · ${t.toastRestocked}`, 'success');
          }}
          onClose={() => setRestockingItem(null)}
        />
      )}
    </div>
  );
};
