import { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_WARUNG_MENU } from '../data/defaultMenu';
import {
  CartItem,
  DailyClosingRecord,
  Language,
  MenuItem,
  Order,
  OrderLineItem,
  WarungStoreState,
} from '../types/pos';
import { createId, formatDateLabel, safeReadStorage, safeWriteStorage } from '../utils/format';

const STORAGE_KEY = 'warungkasir_state_v1';
const CURRENT_SCHEMA_VERSION = 3;

function createInitialState(): WarungStoreState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    menuItems: DEFAULT_WARUNG_MENU,
    orders: [],
    closingHistory: [],
    nextOrderNumber: 1,
    language: 'en',
    shiftStartedAt: Date.now(),
    warungName: 'WarungKasir',
    hasSeenWelcome: false,
  };
}

function loadState(): WarungStoreState {
  const fallback = createInitialState();
  const parsed = safeReadStorage<Partial<WarungStoreState> | null>(STORAGE_KEY, null);
  if (!parsed || typeof parsed !== 'object') {
    return fallback;
  }

  const parsedOrders = Array.isArray(parsed.orders) ? parsed.orders : [];
  let parsedMenu =
    Array.isArray(parsed.menuItems) && parsed.menuItems.length > 0
      ? parsed.menuItems
      : fallback.menuItems;

  const prevVersion = parsed.schemaVersion ?? 1;

  // Non-destructive upgrade from v1 -> v2 so existing clean setups get sample bundle/stock items
  if (prevVersion < 2 && parsedOrders.length === 0) {
    const hasAnyBundle = parsedMenu.some((m) => Boolean(m.bundle));
    if (!hasAnyBundle) {
      const existingIds = new Set(parsedMenu.map((m) => m.id));
      const newBundledDefaults = DEFAULT_WARUNG_MENU.filter(
        (m) => m.bundle && !existingIds.has(m.id),
      );
      parsedMenu = [...newBundledDefaults, ...parsedMenu];
    }
  }

  // v2 -> v3: Fix default category for Sabun Cuci Sachet and Indomie Goreng from snacks -> goods
  if (prevVersion < 3) {
    parsedMenu = parsedMenu.map((item) => {
      if ((item.id === 'menu_rinso' || item.id === 'menu_indomie') && item.category === 'snacks') {
        return { ...item, category: 'goods' };
      }
      return item;
    });
  }

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    menuItems: parsedMenu,
    orders: parsedOrders,
    closingHistory: Array.isArray(parsed.closingHistory) ? parsed.closingHistory : [],
    nextOrderNumber:
      typeof parsed.nextOrderNumber === 'number' && parsed.nextOrderNumber >= 1
        ? parsed.nextOrderNumber
        : 1,
    language: parsed.language === 'id' ? 'id' : 'en',
    shiftStartedAt: typeof parsed.shiftStartedAt === 'number' ? parsed.shiftStartedAt : Date.now(),
    warungName:
      typeof parsed.warungName === 'string' && parsed.warungName.trim()
        ? parsed.warungName
        : 'WarungKasir',
    hasSeenWelcome: Boolean(parsed.hasSeenWelcome),
  };
}

export function computeWeightedAverageCost(
  oldStock: number | undefined,
  oldCost: number | undefined,
  addedUnits: number,
  newUnitCost: number,
): { newStockUnits: number; blendedCost: number } {
  const safeOldStock = typeof oldStock === 'number' ? Math.max(0, oldStock) : 0;
  const hasOldCost = typeof oldCost === 'number';
  const safeOldCost = hasOldCost ? Math.max(0, oldCost) : 0;
  const safeAdded = Math.max(0, Math.round(addedUnits));
  const safeNewCost = Math.max(0, newUnitCost);
  const newStockUnits = safeOldStock + safeAdded;

  if (newStockUnits <= 0) {
    return { newStockUnits: 0, blendedCost: Math.round(safeNewCost) };
  }

  if (safeOldStock > 0 && hasOldCost) {
    const totalValue = safeOldStock * safeOldCost + safeAdded * safeNewCost;
    return {
      newStockUnits,
      blendedCost: Math.round(totalValue / newStockUnits),
    };
  }

  return {
    newStockUnits,
    blendedCost: Math.round(safeNewCost),
  };
}

function applyStockDelta(
  menuItems: MenuItem[],
  orderItems: OrderLineItem[],
  direction: -1 | 1,
): MenuItem[] {
  const deltaMap = new Map<string, number>();
  for (const line of orderItems) {
    if (!line.menuItemId) continue;
    const baseUnits = (line.unitsPerItem ?? 1) * line.quantity;
    deltaMap.set(line.menuItemId, (deltaMap.get(line.menuItemId) ?? 0) + baseUnits);
  }

  if (deltaMap.size === 0) return menuItems;

  return menuItems.map((item) => {
    if (typeof item.stockUnits !== 'number') return item;
    const delta = deltaMap.get(item.id);
    if (!delta) return item;
    return {
      ...item,
      stockUnits: Math.max(0, item.stockUnits + direction * delta),
    };
  });
}

function computeOrderCost(items: OrderLineItem[]): number {
  return items.reduce((sum, item) => {
    const unitCost = item.unitCost ?? 0;
    const unitsPerItem = item.unitsPerItem ?? 1;
    return sum + unitCost * unitsPerItem * item.quantity;
  }, 0);
}

export function useWarungStore() {
  const [store, setStore] = useState<WarungStoreState>(() => loadState());
  const [cart, setCart] = useState<CartItem[]>([]);
  const [orderNote, setOrderNote] = useState<string>('');

  useEffect(() => {
    safeWriteStorage(STORAGE_KEY, store);
  }, [store]);

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        setStore(loadState());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const addToCart = useCallback((item: MenuItem, mode: 'single' | 'bundle' = 'single') => {
    const useBundle = mode === 'bundle' && Boolean(item.bundle);
    const cartKey = `${item.id}::${useBundle ? 'bundle' : 'single'}`;
    const price = useBundle && item.bundle ? item.bundle.bundlePrice : item.price;
    const unitsPerItem = useBundle && item.bundle ? item.bundle.unitsPerBundle : 1;
    const unitLabel =
      useBundle && item.bundle
        ? `${item.bundle.unitName} (${item.bundle.unitsPerBundle}×)`
        : item.singleUnitName || undefined;
    const unitCost = item.costPrice ?? 0;

    setCart((prev) => {
      const existing = prev.find((c) => c.cartKey === cartKey);
      if (existing) {
        return prev.map((c) => (c.cartKey === cartKey ? { ...c, quantity: c.quantity + 1 } : c));
      }
      return [
        ...prev,
        {
          cartKey,
          menuItemId: item.id,
          name: item.name,
          unitLabel,
          isBundle: useBundle,
          unitsPerItem,
          price,
          unitCost,
          quantity: 1,
        },
      ];
    });
  }, []);

  const incrementCartItem = useCallback((cartKey: string) => {
    setCart((prev) =>
      prev.map((c) => (c.cartKey === cartKey ? { ...c, quantity: c.quantity + 1 } : c)),
    );
  }, []);

  const decrementCartItem = useCallback((cartKey: string) => {
    setCart((prev) =>
      prev
        .map((c) => (c.cartKey === cartKey ? { ...c, quantity: c.quantity - 1 } : c))
        .filter((c) => c.quantity > 0),
    );
  }, []);

  const addCustomToCart = useCallback((amount: number, label?: string) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const cleanName = label && label.trim().length > 0 ? label.trim() : 'Custom Item';
    const cartKey = createId('custom');
    setCart((prev) => [
      ...prev,
      {
        cartKey,
        name: cleanName,
        isBundle: false,
        unitsPerItem: 1,
        price: Math.round(amount),
        unitCost: 0,
        quantity: 1,
        isCustom: true,
      },
    ]);
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setOrderNote('');
  }, []);

  const cartTotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [cart],
  );

  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart],
  );

  const buildOrderItems = useCallback((): OrderLineItem[] => {
    return cart.map((c) => ({
      id: c.cartKey,
      menuItemId: c.menuItemId,
      name: c.name,
      unitLabel: c.unitLabel,
      isBundle: c.isBundle,
      unitsPerItem: c.unitsPerItem,
      price: c.price,
      unitCost: c.unitCost,
      quantity: c.quantity,
    }));
  }, [cart]);

  const checkoutCash = useCallback(
    (cashTendered: number): Order | null => {
      if (cart.length === 0) return null;
      const items = buildOrderItems();
      const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
      const totalCost = computeOrderCost(items);
      const grossProfit = totalAmount - totalCost;
      const tendered = Math.max(totalAmount, Math.round(cashTendered));
      const now = Date.now();

      const createdOrder: Order = {
        id: createId('ord'),
        orderNumber: store.nextOrderNumber,
        items,
        totalAmount,
        totalCost,
        grossProfit,
        paymentMethod: 'cash',
        status: 'verified',
        createdAt: now,
        verifiedAt: now,
        cashTendered: tendered,
        changeGiven: tendered - totalAmount,
        note: orderNote.trim() || undefined,
      };

      setStore((prev) => {
        const nextNum = prev.nextOrderNumber;
        const orderWithFreshNum: Order = { ...createdOrder, orderNumber: nextNum };
        return {
          ...prev,
          menuItems: applyStockDelta(prev.menuItems, items, -1),
          orders: [orderWithFreshNum, ...prev.orders],
          nextOrderNumber: nextNum + 1,
        };
      });

      setCart([]);
      setOrderNote('');
      return createdOrder;
    },
    [buildOrderItems, cart.length, orderNote, store.nextOrderNumber],
  );

  /**
   * Mandatory Pending Verification: Every QRIS checkout ALWAYS creates
   * an order with status = 'pending_qris'. Stock is reserved/deducted immediately
   * and restored if the QRIS order is later cancelled as unpaid.
   */
  const createPendingQrisOrder = useCallback((): Order | null => {
    if (cart.length === 0) return null;
    const items = buildOrderItems();
    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const totalCost = computeOrderCost(items);
    const grossProfit = totalAmount - totalCost;
    const now = Date.now();

    const createdOrder: Order = {
      id: createId('ord'),
      orderNumber: store.nextOrderNumber,
      items,
      totalAmount,
      totalCost,
      grossProfit,
      paymentMethod: 'qris',
      status: 'pending_qris',
      createdAt: now,
      note: orderNote.trim() || undefined,
    };

    setStore((prev) => {
      const nextNum = prev.nextOrderNumber;
      const orderWithFreshNum: Order = { ...createdOrder, orderNumber: nextNum };
      return {
        ...prev,
        menuItems: applyStockDelta(prev.menuItems, items, -1),
        orders: [orderWithFreshNum, ...prev.orders],
        nextOrderNumber: nextNum + 1,
      };
    });

    setCart([]);
    setOrderNote('');
    return createdOrder;
  }, [buildOrderItems, cart.length, orderNote, store.nextOrderNumber]);

  const verifyQrisOrder = useCallback((orderId: string) => {
    const now = Date.now();
    setStore((prev) => ({
      ...prev,
      orders: prev.orders.map((ord) =>
        ord.id === orderId && ord.paymentMethod === 'qris' && ord.status === 'pending_qris'
          ? { ...ord, status: 'verified', verifiedAt: now }
          : ord,
      ),
    }));
  }, []);

  const cancelOrder = useCallback((orderId: string) => {
    const now = Date.now();
    setStore((prev) => {
      const target = prev.orders.find((o) => o.id === orderId);
      if (!target || target.status === 'cancelled') return prev;
      return {
        ...prev,
        menuItems: applyStockDelta(prev.menuItems, target.items, 1),
        orders: prev.orders.map((ord) =>
          ord.id === orderId ? { ...ord, status: 'cancelled', cancelledAt: now } : ord,
        ),
      };
    });
  }, []);

  // Bookkeeping metrics — strictly separated Cash vs QRIS Verified vs QRIS Pending + Cost & Profit
  const metrics = useMemo(() => {
    const cashOrders = store.orders.filter(
      (o) => o.paymentMethod === 'cash' && o.status === 'verified',
    );
    const qrisVerifiedOrders = store.orders.filter(
      (o) => o.paymentMethod === 'qris' && o.status === 'verified',
    );
    const qrisPendingOrders = store.orders.filter(
      (o) => o.paymentMethod === 'qris' && o.status === 'pending_qris',
    );
    const cancelledOrders = store.orders.filter((o) => o.status === 'cancelled');

    const cashTotal = cashOrders.reduce((s, o) => s + o.totalAmount, 0);
    const qrisVerifiedTotal = qrisVerifiedOrders.reduce((s, o) => s + o.totalAmount, 0);
    const qrisPendingTotal = qrisPendingOrders.reduce((s, o) => s + o.totalAmount, 0);
    const totalVerifiedRevenue = cashTotal + qrisVerifiedTotal;

    const verifiedOrders = [...cashOrders, ...qrisVerifiedOrders];
    const totalVerifiedCost = verifiedOrders.reduce(
      (s, o) => s + (typeof o.totalCost === 'number' ? o.totalCost : computeOrderCost(o.items)),
      0,
    );
    const grossProfit = totalVerifiedRevenue - totalVerifiedCost;
    const profitMarginPct =
      totalVerifiedRevenue > 0 ? (grossProfit / totalVerifiedRevenue) * 100 : 0;

    let totalBaseUnitsSold = 0;
    const soldUnitsByItemId = new Map<string, number>();

    for (const ord of verifiedOrders) {
      for (const line of ord.items) {
        const baseUnits = (line.unitsPerItem ?? 1) * line.quantity;
        totalBaseUnitsSold += baseUnits;
        if (line.menuItemId) {
          soldUnitsByItemId.set(
            line.menuItemId,
            (soldUnitsByItemId.get(line.menuItemId) ?? 0) + baseUnits,
          );
        }
      }
    }

    return {
      cashOrders,
      cashTotal,
      qrisVerifiedOrders,
      qrisVerifiedTotal,
      qrisPendingOrders,
      qrisPendingTotal,
      cancelledOrders,
      totalVerifiedRevenue,
      totalVerifiedCost,
      grossProfit,
      profitMarginPct,
      totalBaseUnitsSold,
      soldUnitsByItemId,
    };
  }, [store.orders]);

  const closeRegister = useCallback((): DailyClosingRecord => {
    const now = Date.now();
    const record: DailyClosingRecord = {
      id: createId('close'),
      dateLabel: formatDateLabel(now, store.language),
      closedAt: now,
      cashTotal: metrics.cashTotal,
      cashCount: metrics.cashOrders.length,
      qrisVerifiedTotal: metrics.qrisVerifiedTotal,
      qrisVerifiedCount: metrics.qrisVerifiedOrders.length,
      cancelledCount: metrics.cancelledOrders.length,
      totalVerifiedRevenue: metrics.totalVerifiedRevenue,
      totalCost: metrics.totalVerifiedCost,
      grossProfit: metrics.grossProfit,
      baseUnitsSold: metrics.totalBaseUnitsSold,
    };

    setStore((prev) => ({
      ...prev,
      orders: [],
      closingHistory: [record, ...prev.closingHistory].slice(0, 60),
      nextOrderNumber: 1,
      shiftStartedAt: now,
    }));

    return record;
  }, [metrics, store.language]);

  const addMenuItem = useCallback((itemData: Omit<MenuItem, 'id'>) => {
    const cleanName = itemData.name.trim();
    if (!cleanName || !Number.isFinite(itemData.price) || itemData.price <= 0) return;
    const newItem: MenuItem = {
      ...itemData,
      id: createId('menu'),
      name: cleanName,
      price: Math.round(itemData.price),
      costPrice:
        typeof itemData.costPrice === 'number' && itemData.costPrice >= 0
          ? Math.round(itemData.costPrice)
          : undefined,
      stockUnits:
        typeof itemData.stockUnits === 'number' && itemData.stockUnits >= 0
          ? Math.round(itemData.stockUnits)
          : undefined,
    };
    setStore((prev) => ({
      ...prev,
      menuItems: [...prev.menuItems, newItem],
    }));
  }, []);

  const updateMenuItem = useCallback((id: string, updates: Partial<Omit<MenuItem, 'id'>>) => {
    setStore((prev) => ({
      ...prev,
      menuItems: prev.menuItems.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    }));
  }, []);

  const restockMenuItem = useCallback(
    (id: string, addedBaseUnits: number, newUnitCost?: number) => {
      if (!Number.isFinite(addedBaseUnits) || addedBaseUnits <= 0) return;
      setStore((prev) => ({
        ...prev,
        menuItems: prev.menuItems.map((item) => {
          if (item.id !== id) return item;
          if (typeof newUnitCost === 'number' && Number.isFinite(newUnitCost) && newUnitCost >= 0) {
            const { newStockUnits, blendedCost } = computeWeightedAverageCost(
              item.stockUnits,
              item.costPrice,
              addedBaseUnits,
              newUnitCost,
            );
            return {
              ...item,
              stockUnits: newStockUnits,
              costPrice: blendedCost,
            };
          }
          const current = typeof item.stockUnits === 'number' ? item.stockUnits : 0;
          return { ...item, stockUnits: Math.max(0, current + Math.round(addedBaseUnits)) };
        }),
      }));
    },
    [],
  );

  const deleteMenuItem = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      menuItems: prev.menuItems.filter((item) => item.id !== id),
    }));
  }, []);

  const restoreDefaultMenu = useCallback(() => {
    setStore((prev) => ({
      ...prev,
      menuItems: DEFAULT_WARUNG_MENU,
    }));
  }, []);

  const setLanguage = useCallback((language: Language) => {
    setStore((prev) => ({ ...prev, language }));
  }, []);

  const setWarungName = useCallback((warungName: string) => {
    setStore((prev) => ({ ...prev, warungName }));
  }, []);

  const dismissWelcome = useCallback(() => {
    setStore((prev) => ({ ...prev, hasSeenWelcome: true }));
  }, []);

  return {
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
  };
}
