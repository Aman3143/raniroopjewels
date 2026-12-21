"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import type { SampleProduct } from "@/data/sample-catalog";

export interface BagItem {
  product: SampleProduct;
  quantity: number;
}

interface StorefrontContextValue {
  // Bag state (temporary local UI state for Phase 1)
  bagItems: BagItem[];
  bagCount: number;
  addToBag: (product: SampleProduct, openDrawer?: boolean) => void;
  updateBagQty: (productId: string, delta: number) => void;
  removeFromBag: (productId: string) => void;
  clearBag: () => void;

  // Wishlist state (temporary local UI state for Phase 1)
  wishlist: SampleProduct[];
  wishlistCount: number;
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: SampleProduct) => void;

  // Overlays & Drawers
  isBagOpen: boolean;
  setIsBagOpen: (open: boolean) => void;
  isWishlistOpen: boolean;
  setIsWishlistOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
}

const StorefrontContext = createContext<StorefrontContextValue | null>(null);

const BAG_STORAGE_KEY = "rrj_sample_bag_v1";
const WISHLIST_STORAGE_KEY = "rrj_sample_wishlist_v1";

export function StorefrontProvider({ children }: { children: React.ReactNode }) {
  const [bagItems, setBagItems] = useState<BagItem[]>([]);
  const [wishlist, setWishlist] = useState<SampleProduct[]>([]);
  const [hydrated, setHydrated] = useState(false);

  const [isBagOpen, setIsBagOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Hydrate from localStorage on client mount
  useEffect(() => {
    try {
      const savedBag = window.localStorage.getItem(BAG_STORAGE_KEY);
      if (savedBag) {
        setBagItems(JSON.parse(savedBag));
      }
      const savedWishlist = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedWishlist) {
        setWishlist(JSON.parse(savedWishlist));
      }
    } catch {
      // Ignore storage errors in restricted environments
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(BAG_STORAGE_KEY, JSON.stringify(bagItems));
    } catch {
      // Ignore storage errors
    }
  }, [bagItems, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // Ignore storage errors
    }
  }, [wishlist, hydrated]);

  const addToBag = useCallback((product: SampleProduct, openDrawer = true) => {
    setBagItems((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    if (openDrawer) {
      setIsWishlistOpen(false);
      setIsSearchOpen(false);
      setIsBagOpen(true);
    }
  }, []);

  const updateBagQty = useCallback((productId: string, delta: number) => {
    setBagItems((prev) =>
      prev
        .map((item) =>
          item.product.id === productId
            ? { ...item, quantity: item.quantity + delta }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }, []);

  const removeFromBag = useCallback((productId: string) => {
    setBagItems((prev) => prev.filter((item) => item.product.id !== productId));
  }, []);

  const clearBag = useCallback(() => {
    setBagItems([]);
  }, []);

  const isWishlisted = useCallback(
    (productId: string) => wishlist.some((item) => item.id === productId),
    [wishlist]
  );

  const toggleWishlist = useCallback((product: SampleProduct) => {
    setWishlist((prev) => {
      const exists = prev.some((item) => item.id === product.id);
      if (exists) {
        return prev.filter((item) => item.id !== product.id);
      }
      return [...prev, product];
    });
  }, []);

  const bagCount = bagItems.reduce((sum, item) => sum + item.quantity, 0);
  const wishlistCount = wishlist.length;

  return (
    <StorefrontContext.Provider
      value={{
        bagItems,
        bagCount,
        addToBag,
        updateBagQty,
        removeFromBag,
        clearBag,
        wishlist,
        wishlistCount,
        isWishlisted,
        toggleWishlist,
        isBagOpen,
        setIsBagOpen,
        isWishlistOpen,
        setIsWishlistOpen,
        isSearchOpen,
        setIsSearchOpen,
      }}
    >
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used within StorefrontProvider");
  }
  return ctx;
}
