import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  Delete,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { getCopy } from '../data/defaultMenu';
import { CartItem, Language, MenuCategory, MenuItem, Order } from '../types/pos';
import {
  formatOrderNumber,
  formatRupiah,
  formatTime,
  getSuggestedCashBills,
} from '../utils/format';

interface PosRegisterProps {
  menuItems: MenuItem[];
  cart: CartItem[];
  cartTotal: number;
  cartItemCount: number;
  orderNote: string;
  onOrderNoteChange: (note: string) => void;
  onAddToCart: (item: MenuItem, mode?: 'single' | 'bundle') => void;
  onIncrementCartItem: (cartKey: string) => void;
  onDecrementCartItem: (cartKey: string) => void;
  onAddCustomToCart: (amount: number, label?: string) => void;
  onClearCart: () => void;
  onCheckoutCash: (cashTendered: number) => Order | null;
  onCreatePendingQris: () => Order | null;
  onVerifyQrisOrder: (orderId: string) => void;
  onCancelOrder: (orderId: string) => void;
  pendingQrisOrders: Order[];
  pendingQrisTotal: number;
  onGoToQrisQueue: () => void;
  onShowToast: (message: string, tone?: 'success' | 'warning', receiptOrder?: Order) => void;
  language: Language;
}

type CategoryFilter = 'all' | MenuCategory;

export const PosRegister: React.FC<PosRegisterProps> = ({
  menuItems,
  cart,
  cartTotal,
  cartItemCount,
  orderNote,
  onOrderNoteChange,
  onAddToCart,
  onIncrementCartItem,
  onDecrementCartItem,
  onAddCustomToCart,
  onClearCart,
  onCheckoutCash,
  onCreatePendingQris,
  onVerifyQrisOrder,
  onCancelOrder,
  pendingQrisOrders,
  pendingQrisTotal,
  onGoToQrisQueue,
  onShowToast,
  language,
}) => {
  const t = getCopy(language);
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [showCartSheet, setShowCartSheet] = useState(false);
  const [showCustomModal, setShowCustomModal] = useState(false);
  const [customDigits, setCustomDigits] = useState('');
  const [customLabel, setCustomLabel] = useState('');

  // Cash modal state
  const [showCashModal, setShowCashModal] = useState(false);
  const [cashInputDigits, setCashInputDigits] = useState('');

  // QRIS verification modal state (holds the newly created pending_qris order)
  const [activeQrisOrder, setActiveQrisOrder] = useState<Order | null>(null);

  const activeMenu = useMemo(
    () => menuItems.filter((item) => item.active && (category === 'all' || item.category === category)),
    [menuItems, category],
  );

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cart) {
      map.set(c.cartKey, c.quantity);
    }
    return map;
  }, [cart]);

  const categoryLabels: Record<CategoryFilter, string> = {
    all: t.all,
    food: t.food,
    drinks: t.drinks,
    snacks: t.snacks,
    goods: t.goods,
  };

  const handleOpenCash = () => {
    if (cart.length === 0) return;
    setCashInputDigits(String(cartTotal));
    setShowCartSheet(false);
    setShowCashModal(true);
  };

  const handleExactCashConfirm = () => {
    const order = onCheckoutCash(cartTotal);
    if (order) {
      setShowCashModal(false);
      onShowToast(`${t.toastCashSaved} · ${formatRupiah(order.totalAmount)}`, 'success', order);
    }
  };

  const parsedCashInput = parseInt(cashInputDigits || '0', 10) || 0;
  const cashChange = parsedCashInput - cartTotal;

  const handleCustomCashConfirm = () => {
    if (parsedCashInput < cartTotal) return;
    const order = onCheckoutCash(parsedCashInput);
    if (order) {
      setShowCashModal(false);
      onShowToast(`${t.toastCashSaved} · ${formatRupiah(order.totalAmount)}`, 'success', order);
    }
  };

  const handleStartQris = () => {
    if (cart.length === 0) return;
    const order = onCreatePendingQris();
    if (order) {
      setShowCartSheet(false);
      setActiveQrisOrder(order);
    }
  };

  const handleKeepQrisPending = () => {
    if (!activeQrisOrder) return;
    onShowToast(
      `${formatOrderNumber(activeQrisOrder.orderNumber)} · ${t.toastQrisQueued}`,
      'warning',
    );
    setActiveQrisOrder(null);
  };

  const handleVerifyQrisNow = () => {
    if (!activeQrisOrder) return;
    onVerifyQrisOrder(activeQrisOrder.id);
    onShowToast(
      `${formatOrderNumber(activeQrisOrder.orderNumber)} · ${t.toastQrisVerified}`,
      'success',
      { ...activeQrisOrder, status: 'verified', verifiedAt: Date.now() },
    );
    setActiveQrisOrder(null);
  };

  const handleAddCustomConfirm = () => {
    const val = parseInt(customDigits || '0', 10);
    if (!val || val <= 0) return;
    onAddCustomToCart(val, customLabel);
    setCustomDigits('');
    setCustomLabel('');
    setShowCustomModal(false);
  };

  const appendCustomDigit = (d: string) => {
    setCustomDigits((prev) => {
      const next = prev === '0' ? d : prev + d;
      if (next.length > 8) return prev;
      return next;
    });
  };

  const suggestedBills = useMemo(() => getSuggestedCashBills(cartTotal), [cartTotal]);

  return (
    <div className="flex flex-col lg:flex-row flex-1 min-h-0 lg:gap-6 lg:px-6 lg:py-5 max-w-7xl w-full mx-auto">
      {/* LEFT / MAIN: MENU SELECTION AREA */}
      <div className="flex-1 flex flex-col min-h-0">
        {/* Pending QRIS Quick Alert Strip (Visible immediately when any QRIS payment awaits verification) */}
        {pendingQrisOrders.length > 0 && (
          <div className="px-4 pt-3 lg:px-0 lg:pt-0 pb-2 shrink-0">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-amber-950">
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-tight truncate">
                    {pendingQrisOrders.length} {t.pendingAlertBanner}
                  </p>
                  <p className="text-xs text-amber-800 font-mono tabular-nums mt-0.5">
                    {formatRupiah(pendingQrisTotal)} · {t.statusPendingQris}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onGoToQrisQueue}
                className="min-h-[44px] px-3.5 rounded-lg bg-amber-700 hover:bg-amber-800 active:scale-[0.98] text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-transform"
              >
                {t.pendingAlertAction}
              </button>
            </div>
          </div>
        )}

        {/* Category Filter Tabs + Custom Amount Trigger */}
        <div className="px-4 py-2.5 lg:px-0 lg:pt-0 lg:pb-3 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
          {(['all', 'food', 'drinks', 'snacks', 'goods'] as CategoryFilter[]).map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`min-h-[44px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#161615] text-white'
                    : 'bg-white text-[#52514D] border border-[#E6E4DD] hover:text-[#161615]'
                }`}
              >
                {categoryLabels[cat]}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setShowCustomModal(true)}
            className="min-h-[44px] px-4 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 bg-teal-50 text-teal-900 border border-teal-200 hover:bg-teal-100 flex items-center gap-1.5 ml-auto transition-colors"
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.customAmount}</span>
          </button>
        </div>

        {/* Scrollable Fast-Tap Menu Grid */}
        <div className="flex-1 overflow-y-auto px-4 pb-4 lg:px-0">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {activeMenu.map((item) => {
              const singleKey = `${item.id}::single`;
              const bundleKey = `${item.id}::bundle`;
              const singleQty = cartQtyMap.get(singleKey) || 0;
              const bundleQty = cartQtyMap.get(bundleKey) || 0;
              const hasStock = typeof item.stockUnits === 'number';
              const stockUnits = item.stockUnits ?? 0;
              const lowThreshold = item.bundle ? item.bundle.unitsPerBundle : 5;
              const isOutOfStock = hasStock && stockUnits <= 0;
              const isLowStock = hasStock && stockUnits > 0 && stockUnits <= lowThreshold;
              const singleUnitLabel = item.singleUnitName || 'Pcs';

              if (item.bundle) {
                const bundle = item.bundle;
                const anyInCart = singleQty > 0 || bundleQty > 0;
                return (
                  <div
                    key={item.id}
                    className={`col-span-2 rounded-2xl border p-3.5 flex flex-col justify-between gap-2.5 select-none transition-colors ${
                      anyInCart
                        ? 'border-teal-700 bg-teal-50/45'
                        : 'border-[#E6E4DD] bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-[#64635E]">
                          {categoryLabels[item.category]}
                        </div>
                        <div className="text-[15px] font-bold leading-snug text-[#161615] truncate">
                          {item.name}
                        </div>
                      </div>
                      {hasStock && (
                        <div
                          className={`text-[11px] font-mono font-semibold tabular-nums shrink-0 ${
                            isOutOfStock
                              ? 'text-red-700'
                              : isLowStock
                                ? 'text-amber-800'
                                : 'text-[#64635E]'
                          }`}
                        >
                          {t.stockLabel}: {stockUnits} {singleUnitLabel}
                        </div>
                      )}
                    </div>

                    {/* Direct 1-Tap Split: Single Unit vs Full Bundle */}
                    <div className="grid grid-cols-2 gap-2">
                      {/* Single Unit Button */}
                      <div className="relative flex">
                        <button
                          type="button"
                          onClick={() => onAddToCart(item, 'single')}
                          className={`w-full min-h-[54px] px-3 py-2 rounded-xl border text-left flex flex-col justify-center gap-0.5 active:scale-[0.98] transition-transform ${
                            singleQty > 0
                              ? 'border-teal-700 bg-white'
                              : 'border-[#E6E4DD] bg-[#F8F7F4] hover:bg-[#EFECE6]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-[#161615] truncate">
                              1 {singleUnitLabel}
                            </span>
                            {singleQty > 0 && (
                              <span className="font-mono text-xs font-extrabold text-teal-800 tabular-nums">
                                {singleQty}×
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-sm font-bold text-teal-800 tabular-nums">
                            {formatRupiah(item.price)}
                          </span>
                        </button>
                        {singleQty > 0 && (
                          <button
                            type="button"
                            onClick={() => onDecrementCartItem(singleKey)}
                            aria-label={`Remove one ${item.name} ${singleUnitLabel}`}
                            className="ml-1 min-h-[54px] min-w-[40px] rounded-xl border border-teal-300 bg-white hover:bg-teal-100 flex items-center justify-center text-teal-900 active:scale-95 shrink-0"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Bundle (Renceng) Button */}
                      <div className="relative flex">
                        <button
                          type="button"
                          onClick={() => onAddToCart(item, 'bundle')}
                          className={`w-full min-h-[54px] px-3 py-2 rounded-xl border text-left flex flex-col justify-center gap-0.5 active:scale-[0.98] transition-transform ${
                            bundleQty > 0
                              ? 'border-teal-700 bg-white'
                              : 'border-[#E6E4DD] bg-[#F8F7F4] hover:bg-[#EFECE6]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-bold text-[#161615] truncate">
                              1 {bundle.unitName} ({bundle.unitsPerBundle})
                            </span>
                            {bundleQty > 0 && (
                              <span className="font-mono text-xs font-extrabold text-teal-800 tabular-nums">
                                {bundleQty}×
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-sm font-bold text-teal-800 tabular-nums">
                            {formatRupiah(bundle.bundlePrice)}
                          </span>
                        </button>
                        {bundleQty > 0 && (
                          <button
                            type="button"
                            onClick={() => onDecrementCartItem(bundleKey)}
                            aria-label={`Remove one ${item.name} ${bundle.unitName}`}
                            className="ml-1 min-h-[54px] min-w-[40px] rounded-xl border border-teal-300 bg-white hover:bg-teal-100 flex items-center justify-center text-teal-900 active:scale-95 shrink-0"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              // Standard Single-Unit Tile
              const inCart = singleQty > 0;
              return (
                <div
                  key={item.id}
                  className={`relative flex flex-col justify-between rounded-2xl border transition-colors min-h-[108px] select-none ${
                    inCart
                      ? 'border-teal-700 bg-teal-50/70'
                      : 'border-[#E6E4DD] bg-white hover:border-[#C9C6BC]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onAddToCart(item, 'single')}
                    className="flex-1 w-full text-left p-3.5 flex flex-col justify-between gap-2 active:scale-[0.98] transition-transform rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700"
                  >
                    <div className="flex items-start justify-between gap-2 w-full">
                      <span className="text-[11px] font-medium text-[#64635E] truncate">
                        {categoryLabels[item.category]}
                        {hasStock ? ` · ${stockUnits}` : ''}
                      </span>
                      {inCart && (
                        <span className="font-mono text-xs font-bold text-teal-900 tabular-nums shrink-0">
                          {singleQty}×
                        </span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <div className="text-[15px] font-semibold leading-snug text-[#161615] line-clamp-2">
                        {item.name}
                      </div>
                      <div className="font-mono text-sm font-bold text-teal-800 tabular-nums">
                        {formatRupiah(item.price)}
                      </div>
                    </div>
                  </button>

                  {inCart && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDecrementCartItem(singleKey);
                      }}
                      aria-label={`Remove one ${item.name}`}
                      className="absolute bottom-1.5 right-1.5 min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white border border-teal-300 text-teal-900 hover:bg-teal-100 active:scale-95 transition-transform"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* DESKTOP RIGHT PANEL: CURRENT ORDER + LIVE PENDING QRIS MINI-QUEUE */}
      <aside className="hidden lg:flex lg:w-[390px] xl:w-[420px] shrink-0 flex-col gap-4 min-h-0">
        <div className="flex-1 flex flex-col bg-white rounded-2xl border border-[#E6E4DD] overflow-hidden min-h-0">
          {/* Order Header */}
          <div className="px-5 py-3.5 border-b border-[#EFECE6] flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#52514D]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#161615]">{t.currentOrder}</h2>
              {cartItemCount > 0 && (
                <span className="text-xs text-[#64635E] font-mono tabular-nums">
                  · {cartItemCount} {cartItemCount === 1 ? t.item : t.items}
                </span>
              )}
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={onClearCart}
                className="min-h-[36px] px-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {t.clear}
              </button>
            )}
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto px-5 py-3">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-8 px-4">
                <p className="text-sm font-medium text-[#64635E]">{t.emptyCartHint}</p>
              </div>
            ) : (
              <div className="divide-y divide-[#F2EFE9]">
                {cart.map((c) => (
                  <div key={c.cartKey} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-[#161615] truncate">
                        {c.name}
                        {c.unitLabel ? (
                          <span className="text-xs font-medium text-[#64635E]"> · {c.unitLabel}</span>
                        ) : null}
                      </p>
                      <p className="text-xs font-mono text-[#64635E] tabular-nums mt-0.5">
                        {formatRupiah(c.price)} × {c.quantity} ={' '}
                        <span className="font-semibold text-[#161615]">
                          {formatRupiah(c.price * c.quantity)}
                        </span>
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onDecrementCartItem(c.cartKey)}
                        aria-label={`Decrease ${c.name}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] hover:bg-[#EFECE6] flex items-center justify-center text-[#161615] active:scale-95 transition-transform"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-6 text-center font-mono text-sm font-bold tabular-nums">
                        {c.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onIncrementCartItem(c.cartKey)}
                        aria-label={`Increase ${c.name}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] hover:bg-[#EFECE6] flex items-center justify-center text-[#161615] active:scale-95 transition-transform"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Order Note & Checkout Controls */}
          <div className="p-4 border-t border-[#EFECE6] bg-[#FAF9F6] space-y-3 shrink-0">
            {cart.length > 0 && (
              <input
                type="text"
                value={orderNote}
                onChange={(e) => onOrderNoteChange(e.target.value)}
                placeholder={t.orderNotePlaceholder}
                maxLength={40}
                className="w-full h-10 px-3 rounded-xl border border-[#E6E4DD] bg-white text-sm text-[#161615] placeholder:text-[#8E8C84] focus:outline-none focus:border-teal-700"
              />
            )}

            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-[#64635E]">{t.totalDue}</span>
              <span className="font-mono text-2xl font-bold text-[#161615] tabular-nums">
                {formatRupiah(cartTotal)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleOpenCash}
                className="min-h-[54px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-40 disabled:pointer-events-none text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-transform whitespace-nowrap"
              >
                <Banknote className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.payCash}</span>
              </button>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleStartQris}
                className="min-h-[54px] px-4 rounded-xl bg-[#161615] hover:bg-[#2C2C2A] disabled:opacity-40 disabled:pointer-events-none text-white font-semibold text-base flex items-center justify-center gap-2 active:scale-[0.98] transition-transform whitespace-nowrap"
              >
                <QrCode className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{t.payQris}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Desktop Quick QRIS Queue Panel if any pending */}
        {pendingQrisOrders.length > 0 && (
          <div className="bg-amber-50 rounded-2xl border border-amber-300 p-4 space-y-2.5 shrink-0 max-h-[240px] overflow-y-auto">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                {t.statusPendingQris} ({pendingQrisOrders.length})
              </span>
              <button
                type="button"
                onClick={onGoToQrisQueue}
                className="text-xs font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-700"
              >
                {t.navQris}
              </button>
            </div>
            <div className="space-y-2">
              {pendingQrisOrders.slice(0, 3).map((ord) => (
                <div
                  key={ord.id}
                  className="bg-white rounded-xl border border-amber-200 p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-xs text-[#64635E] font-mono tabular-nums">
                      {formatOrderNumber(ord.orderNumber)} · {formatTime(ord.createdAt)}
                    </div>
                    <div className="text-sm font-mono font-bold text-[#161615] tabular-nums">
                      {formatRupiah(ord.totalAmount)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onVerifyQrisOrder(ord.id);
                        onShowToast(
                          `${formatOrderNumber(ord.orderNumber)} · ${t.toastQrisVerified}`,
                          'success',
                          { ...ord, status: 'verified', verifiedAt: Date.now() },
                        );
                      }}
                      className="min-h-[40px] px-3 rounded-lg bg-[#0F766E] hover:bg-[#0D655E] text-white text-xs font-semibold whitespace-nowrap"
                    >
                      {t.markVerifiedPaid}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>

      {/* MOBILE BOTTOM CART & PAY DOCK (In-flow thumb zone, never obscures menu) */}
      {cart.length > 0 && (
        <div className="lg:hidden shrink-0 bg-white border-t border-[#E6E4DD] px-4 py-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowCartSheet(true)}
              className="flex items-center gap-2 text-left min-h-[40px] flex-1 min-w-0"
            >
              <span className="text-sm font-semibold text-[#161615] truncate">
                {cartItemCount} {cartItemCount === 1 ? t.item : t.items}
              </span>
              <span className="text-[#8E8C84]" aria-hidden="true">·</span>
              <span className="font-mono text-lg font-bold text-[#161615] tabular-nums">
                {formatRupiah(cartTotal)}
              </span>
              <span className="text-xs font-semibold text-teal-800 underline underline-offset-2 ml-1">
                {t.viewOrderItems}
              </span>
            </button>
            <button
              type="button"
              onClick={onClearCart}
              aria-label={t.clear}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-red-700 hover:bg-red-50"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleOpenCash}
              className="min-h-[52px] px-4 rounded-xl bg-[#0F766E] active:scale-[0.98] text-white font-bold text-base flex items-center justify-center gap-2 transition-transform whitespace-nowrap"
            >
              <Banknote className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.payCash}</span>
            </button>
            <button
              type="button"
              onClick={handleStartQris}
              className="min-h-[52px] px-4 rounded-xl bg-[#161615] active:scale-[0.98] text-white font-bold text-base flex items-center justify-center gap-2 transition-transform whitespace-nowrap"
            >
              <QrCode className="w-5 h-5 shrink-0" aria-hidden="true" />
              <span>{t.payQris}</span>
            </button>
          </div>
        </div>
      )}

      {/* MOBILE CART DETAIL BOTTOM SHEET */}
      {showCartSheet && (
        <div className="fixed inset-0 z-50 flex items-end lg:hidden bg-black/50 backdrop-blur-[2px]">
          <div className="w-full bg-white rounded-t-3xl max-h-[82dvh] flex flex-col overflow-hidden">
            <div className="w-10 h-1.5 bg-[#D4D1C8] rounded-full mx-auto mt-3 shrink-0" />
            <div className="px-5 py-3.5 border-b border-[#EFECE6] flex items-center justify-between shrink-0">
              <h3 className="text-lg font-bold text-[#161615]">{t.currentOrder}</h3>
              <button
                type="button"
                onClick={() => setShowCartSheet(false)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#52514D] hover:bg-[#F8F7F4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-3 divide-y divide-[#F2EFE9]">
              {cart.map((c) => (
                <div key={c.cartKey} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-base font-semibold text-[#161615] truncate">
                      {c.name}
                      {c.unitLabel ? (
                        <span className="text-xs font-medium text-[#64635E]"> · {c.unitLabel}</span>
                      ) : null}
                    </p>
                    <p className="text-sm font-mono text-[#64635E] tabular-nums">
                      {formatRupiah(c.price * c.quantity)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onDecrementCartItem(c.cartKey)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] flex items-center justify-center"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-6 text-center font-mono text-base font-bold tabular-nums">
                      {c.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onIncrementCartItem(c.cartKey)}
                      className="min-h-[44px] min-w-[44px] rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] flex items-center justify-center"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              <div className="py-3">
                <input
                  type="text"
                  value={orderNote}
                  onChange={(e) => onOrderNoteChange(e.target.value)}
                  placeholder={t.orderNotePlaceholder}
                  maxLength={40}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#E6E4DD] bg-[#F8F7F4] text-sm text-[#161615]"
                />
              </div>
            </div>

            <div className="p-4 border-t border-[#EFECE6] bg-[#FAF9F6] space-y-3 shrink-0">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-[#64635E]">{t.totalDue}</span>
                <span className="font-mono text-2xl font-bold text-[#161615] tabular-nums">
                  {formatRupiah(cartTotal)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenCash}
                  className="min-h-[54px] rounded-xl bg-[#0F766E] text-white font-bold text-base flex items-center justify-center gap-2"
                >
                  <Banknote className="w-5 h-5" />
                  <span>{t.payCash}</span>
                </button>
                <button
                  type="button"
                  onClick={handleStartQris}
                  className="min-h-[54px] rounded-xl bg-[#161615] text-white font-bold text-base flex items-center justify-center gap-2"
                >
                  <QrCode className="w-5 h-5" />
                  <span>{t.payQris}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CUSTOM AMOUNT KEYPAD MODAL */}
      {showCustomModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EFECE6] flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#161615]">{t.addCustomAmount}</h3>
              <button
                type="button"
                onClick={() => setShowCustomModal(false)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#52514D] hover:bg-[#F8F7F4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] px-4 py-3 text-right">
                <div className="font-mono text-3xl font-bold text-[#161615] tabular-nums">
                  {formatRupiah(parseInt(customDigits || '0', 10) || 0)}
                </div>
              </div>

              <input
                type="text"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder={t.customItemPlaceholder}
                maxLength={32}
                className="w-full h-11 px-3.5 rounded-xl border border-[#E6E4DD] bg-white text-sm text-[#161615] placeholder:text-[#8E8C84] focus:outline-none focus:border-teal-700"
              />

              <div className="grid grid-cols-3 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', '000', '0'].map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => appendCustomDigit(key)}
                    className="min-h-[54px] rounded-xl bg-[#F8F7F4] hover:bg-[#EFECE6] active:scale-95 font-mono text-xl font-bold text-[#161615] transition-transform"
                  >
                    {key}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setCustomDigits((p) => p.slice(0, -1))}
                  aria-label="Backspace"
                  className="min-h-[54px] rounded-xl bg-[#F8F7F4] hover:bg-[#EFECE6] active:scale-95 flex items-center justify-center text-[#161615] transition-transform"
                >
                  <Delete className="w-6 h-6" />
                </button>
              </div>

              <button
                type="button"
                disabled={(parseInt(customDigits || '0', 10) || 0) <= 0}
                onClick={handleAddCustomConfirm}
                className="w-full min-h-[54px] rounded-xl bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-40 text-white font-bold text-base transition-colors"
              >
                {t.addToOrder}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CASH TENDER MODAL */}
      {showCashModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#EFECE6] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Banknote className="w-5 h-5 text-teal-800" aria-hidden="true" />
                <h3 className="text-lg font-bold text-[#161615]">{t.cashCheckoutTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowCashModal(false)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#52514D] hover:bg-[#F8F7F4]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-medium text-[#64635E]">{t.totalDue}</span>
                <span className="font-mono text-2xl font-bold text-[#161615] tabular-nums">
                  {formatRupiah(cartTotal)}
                </span>
              </div>

              {/* 1-Tap Exact Cash CTA */}
              <button
                type="button"
                onClick={handleExactCashConfirm}
                className="w-full min-h-[56px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-bold text-base flex items-center justify-between transition-transform"
              >
                <span>{t.exactCash}</span>
                <span className="font-mono tabular-nums">{formatRupiah(cartTotal)}</span>
              </button>

              {/* Quick Indonesian Banknotes */}
              {suggestedBills.length > 0 && (
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-[#64635E]">{t.quickBills}</div>
                  <div className="grid grid-cols-2 gap-2">
                    {suggestedBills.map((bill) => (
                      <button
                        key={bill}
                        type="button"
                        onClick={() => setCashInputDigits(String(bill))}
                        className={`min-h-[48px] px-3 rounded-xl border font-mono text-sm font-bold tabular-nums transition-colors ${
                          parsedCashInput === bill
                            ? 'border-teal-700 bg-teal-50 text-teal-900'
                            : 'border-[#E6E4DD] bg-[#F8F7F4] text-[#161615] hover:bg-[#EFECE6]'
                        }`}
                      >
                        {formatRupiah(bill)}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Custom Cash Input */}
              <div className="space-y-1.5">
                <label htmlFor="cash-received-input" className="block text-xs font-semibold text-[#64635E]">
                  {t.cashReceived}
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-sm font-bold text-[#64635E]">
                    Rp
                  </span>
                  <input
                    id="cash-received-input"
                    type="number"
                    inputMode="numeric"
                    value={cashInputDigits}
                    onChange={(e) => setCashInputDigits(e.target.value)}
                    className="w-full h-12 pl-11 pr-4 rounded-xl border border-[#E6E4DD] bg-white font-mono text-lg font-bold text-[#161615] tabular-nums focus:outline-none focus:border-teal-700"
                  />
                </div>
              </div>

              {/* Change Display */}
              <div
                className={`rounded-xl px-4 py-3 border flex items-center justify-between ${
                  cashChange < 0
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : 'bg-[#F8F7F4] border-[#E6E4DD] text-[#161615]'
                }`}
              >
                <span className="text-sm font-semibold">
                  {cashChange < 0 ? t.insufficientCash : t.changeDue}
                </span>
                {cashChange >= 0 && (
                  <span className="font-mono text-xl font-bold text-teal-800 tabular-nums">
                    {formatRupiah(cashChange)}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={parsedCashInput < cartTotal}
                onClick={handleCustomCashConfirm}
                className="w-full min-h-[54px] rounded-xl bg-[#161615] hover:bg-[#2C2C2A] disabled:opacity-40 text-white font-bold text-base transition-colors"
              >
                {t.confirmCashPaid}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANDATORY QRIS PENDING VERIFICATION MODAL */}
      {activeQrisOrder && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-[2px] p-0 sm:p-4">
          <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#E6E4DD] overflow-hidden">
            <div className="px-5 py-4 bg-amber-50 border-b border-amber-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Clock className="w-5 h-5 text-amber-800 shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-base font-bold text-amber-950">{t.qrisCheckoutTitle}</h3>
                  <p className="text-xs font-mono text-amber-800 tabular-nums">
                    {formatOrderNumber(activeQrisOrder.orderNumber)} · {formatTime(activeQrisOrder.createdAt)}
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-sm text-[#52514D] leading-relaxed">{t.qrisCheckoutSubtitle}</p>

              {/* Prominent Exact Amount Verification Box */}
              <div className="rounded-2xl border border-amber-300 bg-amber-50/70 p-4 text-center space-y-1">
                <div className="text-xs font-semibold text-amber-900">{t.statusPendingQris}</div>
                <div className="font-mono text-3xl font-extrabold text-[#161615] tabular-nums">
                  {formatRupiah(activeQrisOrder.totalAmount)}
                </div>
                <p className="text-xs text-amber-900 pt-1">{t.qrisOrderFlaggedNotice}</p>
              </div>

              <div className="text-xs text-[#64635E] space-y-1 max-h-24 overflow-y-auto">
                {activeQrisOrder.items.map((item) => (
                  <div key={item.id} className="flex justify-between font-mono tabular-nums">
                    <span className="font-sans truncate pr-2">
                      {item.quantity}× {item.name}
                      {item.unitLabel ? ` (${item.unitLabel})` : ''}
                    </span>
                    <span>{formatRupiah(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 pt-1">
                {/* Primary Peak-Hour Action: Keep in Pending Queue & Serve Next Customer */}
                <button
                  type="button"
                  onClick={handleKeepQrisPending}
                  className="w-full min-h-[54px] px-4 rounded-xl bg-amber-700 hover:bg-amber-800 active:scale-[0.98] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-transform"
                >
                  <Clock className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.keepInPendingQueue}</span>
                </button>

                {/* Manual Confirmation Action if owner already confirmed transfer arrived */}
                <button
                  type="button"
                  onClick={handleVerifyQrisNow}
                  className="w-full min-h-[52px] px-4 rounded-xl bg-[#0F766E] hover:bg-[#0D655E] active:scale-[0.98] text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition-transform"
                >
                  <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden="true" />
                  <span>{t.verifyQrisImmediately}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onCancelOrder(activeQrisOrder.id);
                    onShowToast(
                      `${formatOrderNumber(activeQrisOrder.orderNumber)} · ${t.toastOrderCancelled}`,
                      'warning',
                    );
                    setActiveQrisOrder(null);
                  }}
                  className="w-full min-h-[44px] px-4 rounded-xl border border-[#E6E4DD] text-[#64635E] hover:text-red-700 hover:border-red-200 hover:bg-red-50 text-xs font-semibold transition-colors"
                >
                  {t.cancelUnpaid}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
