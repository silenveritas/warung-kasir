import { useCallback, useEffect, useState } from 'react';
import {
  BookOpenCheck,
  Calculator,
  CheckCircle2,
  Clock,
  HelpCircle,
  Printer,
  QrCode,
  UtensilsCrossed,
} from 'lucide-react';
import { BookkeepingDashboard } from './components/BookkeepingDashboard';
import { MenuManager } from './components/MenuManager';
import { PosRegister } from './components/PosRegister';
import { QrisQueue } from './components/QrisQueue';
import { ThermalReceiptModal } from './components/ThermalReceiptModal';
import { WelcomeGuideModal } from './components/WelcomeGuideModal';
import { getCopy } from './data/defaultMenu';
import { useWarungStore } from './hooks/useWarungStore';
import { AppTab, Order } from './types/pos';

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'warning';
  receiptOrder?: Order;
}

export default function App() {
  const {
    store,
    cart,
    orderNote,
    setOrderNote,
    cartTotal,
    cartItemCount,
    metrics,
    addToCart,
    incrementCartItem,
    decrementCartItem,
    addCustomToCart,
    clearCart,
    checkoutCash,
    createPendingQrisOrder,
    verifyQrisOrder,
    cancelOrder,
    closeRegister,
    addMenuItem,
    updateMenuItem,
    restockMenuItem,
    deleteMenuItem,
    restoreDefaultMenu,
    setLanguage,
    setWarungName,
    dismissWelcome,
  } = useWarungStore();

  const [activeTab, setActiveTab] = useState<AppTab>('register');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [receiptOrder, setReceiptOrder] = useState<Order | null>(null);
  const [showGuide, setShowGuide] = useState<boolean>(() => !store.hasSeenWelcome);

  const t = getCopy(store.language);
  const pendingCount = metrics.qrisPendingOrders.length;

  const showToast = useCallback(
    (message: string, tone: 'success' | 'warning' = 'success', completedOrder?: Order) => {
      setToast({ id: Date.now(), message, tone, receiptOrder: completedOrder });
    },
    [],
  );

  useEffect(() => {
    if (!toast) return;
    const duration = toast.receiptOrder ? 4200 : 2400;
    const timer = window.setTimeout(() => setToast(null), duration);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const navItems: { key: AppTab; label: string; count?: number }[] = [
    { key: 'register', label: t.navRegister },
    { key: 'qris', label: t.navQris, count: pendingCount },
    { key: 'closing', label: t.navClosing },
    { key: 'menu', label: t.navMenu },
  ];

  return (
    <>
      <div className="no-print h-dvh flex flex-col overflow-hidden bg-[#F8F7F4] text-[#161615]">
      {/* TOP BAR (3-Zone Contract on Desktop, Compact App Bar on Mobile) */}
      <header className="h-12 md:h-14 shrink-0 bg-white border-b border-[#E6E4DD] px-4 lg:px-6 flex items-center justify-between gap-8 z-30">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className="text-lg font-extrabold tracking-tight text-[#161615] whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-700 rounded"
        >
          {t.brand}
        </button>

        {/* Zone 2: Desktop Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
          {navItems.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  isActive ? 'text-[#161615]' : 'text-[#64635E] hover:text-[#161615]'
                }`}
              >
                <span>
                  {item.label}
                  {item.count && item.count > 0 ? ` (${item.count})` : ''}
                </span>
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-[9px] h-[2px] bg-[#0F766E]" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            className="relative py-2 text-sm font-semibold whitespace-nowrap shrink-0 text-[#64635E] hover:text-[#161615] transition-colors"
          >
            {t.navGuide}
          </button>
        </nav>

        {/* Zone 3: Single Primary Contextual Action (plus mobile help icon) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowGuide(true)}
            aria-label={t.navGuide}
            className="md:hidden min-h-[40px] min-w-[40px] rounded-lg border border-[#E6E4DD] bg-[#F8F7F4] hover:bg-[#EFECE6] text-[#161615] flex items-center justify-center shrink-0"
          >
            <HelpCircle className="w-4 h-4" aria-hidden="true" />
          </button>
          {pendingCount > 0 ? (
            <button
              type="button"
              onClick={() => setActiveTab('qris')}
              className="min-h-[38px] px-3.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              {t.pendingAlertAction} ({pendingCount})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setLanguage(store.language === 'en' ? 'id' : 'en')}
              className="min-h-[38px] px-3.5 rounded-lg border border-[#E6E4DD] bg-[#F8F7F4] hover:bg-[#EFECE6] text-xs font-bold text-[#161615] whitespace-nowrap shrink-0 transition-colors"
            >
              {store.language === 'en' ? 'ID' : 'EN'}
            </button>
          )}
        </div>
      </header>

      {/* NON-BLOCKING TOAST FEEDBACK (with 1-tap Receipt button on completed orders) */}
      {toast && (
        <div className="fixed top-14 md:top-16 left-1/2 -translate-x-1/2 z-50 pointer-events-none px-4 w-full max-w-md flex justify-center">
          <div
            className={`pointer-events-auto px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-sm ${
              toast.tone === 'warning'
                ? 'bg-amber-50 border-amber-300 text-amber-950'
                : 'bg-[#161615] border-[#161615] text-white'
            }`}
          >
            {toast.tone === 'warning' ? (
              <Clock className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" aria-hidden="true" />
            )}
            <span className="truncate">{toast.message}</span>
            {toast.receiptOrder && (
              <button
                type="button"
                onClick={() => {
                  setReceiptOrder(toast.receiptOrder ?? null);
                  setToast(null);
                }}
                className="min-h-[34px] px-2.5 rounded-lg bg-white text-[#161615] hover:bg-[#F0EFEA] text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.receiptBtn}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* MAIN WORKSPACE */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        {activeTab === 'register' && (
          <PosRegister
            menuItems={store.menuItems}
            cart={cart}
            cartTotal={cartTotal}
            cartItemCount={cartItemCount}
            orderNote={orderNote}
            onOrderNoteChange={setOrderNote}
            onAddToCart={addToCart}
            onIncrementCartItem={incrementCartItem}
            onDecrementCartItem={decrementCartItem}
            onAddCustomToCart={addCustomToCart}
            onClearCart={clearCart}
            onCheckoutCash={checkoutCash}
            onCreatePendingQris={createPendingQrisOrder}
            onVerifyQrisOrder={verifyQrisOrder}
            onCancelOrder={cancelOrder}
            pendingQrisOrders={metrics.qrisPendingOrders}
            pendingQrisTotal={metrics.qrisPendingTotal}
            onGoToQrisQueue={() => setActiveTab('qris')}
            onShowToast={showToast}
            language={store.language}
          />
        )}

        {activeTab === 'qris' && (
          <QrisQueue
            pendingOrders={metrics.qrisPendingOrders}
            verifiedQrisOrders={metrics.qrisVerifiedOrders}
            pendingTotal={metrics.qrisPendingTotal}
            onVerifyOrder={verifyQrisOrder}
            onCancelOrder={cancelOrder}
            onOpenReceipt={setReceiptOrder}
            onShowToast={showToast}
            language={store.language}
          />
        )}

        {activeTab === 'closing' && (
          <BookkeepingDashboard
            orders={store.orders}
            menuItems={store.menuItems}
            cashOrders={metrics.cashOrders}
            cashTotal={metrics.cashTotal}
            qrisVerifiedOrders={metrics.qrisVerifiedOrders}
            qrisVerifiedTotal={metrics.qrisVerifiedTotal}
            qrisPendingOrders={metrics.qrisPendingOrders}
            qrisPendingTotal={metrics.qrisPendingTotal}
            totalVerifiedRevenue={metrics.totalVerifiedRevenue}
            totalVerifiedCost={metrics.totalVerifiedCost}
            grossProfit={metrics.grossProfit}
            profitMarginPct={metrics.profitMarginPct}
            totalBaseUnitsSold={metrics.totalBaseUnitsSold}
            soldUnitsByItemId={metrics.soldUnitsByItemId}
            closingHistory={store.closingHistory}
            shiftStartedAt={store.shiftStartedAt}
            onVerifyQrisOrder={verifyQrisOrder}
            onCancelOrder={cancelOrder}
            onCloseRegister={closeRegister}
            onGoToQrisQueue={() => setActiveTab('qris')}
            onOpenReceipt={setReceiptOrder}
            onShowToast={showToast}
            language={store.language}
          />
        )}

        {activeTab === 'menu' && (
          <MenuManager
            menuItems={store.menuItems}
            language={store.language}
            warungName={store.warungName}
            onSetWarungName={setWarungName}
            onSetLanguage={setLanguage}
            onAddMenuItem={addMenuItem}
            onUpdateMenuItem={updateMenuItem}
            onRestockMenuItem={restockMenuItem}
            onDeleteMenuItem={deleteMenuItem}
            onRestoreDefaultMenu={restoreDefaultMenu}
            onShowToast={showToast}
          />
        )}
      </main>

      {/* MOBILE BOTTOM NAVIGATION BAR (Compact 54px thumb bar) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden shrink-0 h-[54px] bg-white border-t border-[#E6E4DD] grid grid-cols-4 items-center z-30"
      >
        <button
          type="button"
          onClick={() => setActiveTab('register')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            activeTab === 'register' ? 'text-[#0F766E]' : 'text-[#64635E]'
          }`}
        >
          <Calculator className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap">{t.navRegister}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('qris')}
          className={`relative h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            activeTab === 'qris'
              ? 'text-[#0F766E]'
              : pendingCount > 0
                ? 'text-amber-800'
                : 'text-[#64635E]'
          }`}
        >
          <QrCode className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap">
            {t.navQris}
            {pendingCount > 0 ? ` (${pendingCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('closing')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            activeTab === 'closing' ? 'text-[#0F766E]' : 'text-[#64635E]'
          }`}
        >
          <BookOpenCheck className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap">{t.navClosing}</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('menu')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            activeTab === 'menu' ? 'text-[#0F766E]' : 'text-[#64635E]'
          }`}
        >
          <UtensilsCrossed className="w-5 h-5" aria-hidden="true" />
          <span className="whitespace-nowrap">{t.navMenu}</span>
        </button>
      </nav>
    </div>

      {receiptOrder && (
        <ThermalReceiptModal
          order={receiptOrder}
          warungName={store.warungName}
          language={store.language}
          onClose={() => setReceiptOrder(null)}
        />
      )}

      {showGuide && (
        <WelcomeGuideModal
          language={store.language}
          onSetLanguage={setLanguage}
          onClose={() => {
            dismissWelcome();
            setShowGuide(false);
          }}
        />
      )}
    </>
  );
}
