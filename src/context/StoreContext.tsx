"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import type { SerializedProduct } from "@/lib/catalog/service";

export interface StoreProductVariant {
  id: string;
  sku: string;
  name: string;
  priceINR: number;
  compareAtPriceINR: number | null;
  stockQty: number;
  inStock: boolean;
  isDefault: boolean;
}

export interface StoreProduct {
  id: string;
  slug: string;
  name: string;
  category: string;
  categorySlug: string;
  price: number;
  mrp: number;
  rating: number;
  reviews: number;
  badge: string;
  shipsText: string;
  img: string;
  finishes: string[];
  variants: StoreProductVariant[];
  desc: string;
  specifications: Record<string, unknown> | null;
  isAntiTarnish: boolean;
}

export interface CartLineItem {
  itemId: string;
  productId: string;
  productSlug: string;
  variantId: string;
  sku: string;
  name: string;
  finish: string;
  category: string;
  img: string;
  quantity: number;
  unitPriceINR: number;
  lineTotalINR: number;
  availableStock: number;
  isAvailable: boolean;
}

export interface AppliedCoupon {
  code: string;
  type: "pct" | "flat";
  value: number;
}

export interface ToastMessage {
  id: number;
  text: string;
  type: "dark" | "success" | "error";
}

export interface PaginationState {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface AuthUserSummary {
  id: string;
  name: string;
  email: string;
  role: "CUSTOMER" | "ADMIN";
}

export type PriceFilter = "all" | "under249" | "250to499" | "500plus";
export type SortOption = "featured" | "newest" | "priceAsc" | "priceDesc";

interface StoreContextValue {
  // Auth summary
  currentUser: AuthUserSummary | null;

  // Live DB Catalog & Filters
  allProducts: StoreProduct[];
  filteredProducts: StoreProduct[];
  isLoadingProducts: boolean;
  pagination: PaginationState;
  setPage: (page: number) => void;
  category: string;
  setCategory: (cat: string) => void;
  collection: string;
  setCollection: (col: string) => void;
  priceFilter: PriceFilter;
  setPriceFilter: (pf: PriceFilter) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  search: string;
  setSearch: (q: string) => void;
  resetFilters: () => void;
  selectCategoryAndScroll: (cat: string, pf?: PriceFilter) => void;
  selectCollectionAndScroll: (colSlug: string) => void;
  findProductBySlugPrefix: (prefix: string) => StoreProduct | undefined;

  // Live DB Cart & Server-Calculated Totals
  cart: CartLineItem[];
  cartCount: number;
  cartGiftNote: string | null;
  cartGiftWrap: boolean;
  setCartGiftWrap: (wrap: boolean) => void;
  coupon: AppliedCoupon | null;
  stockIssues: Array<{
    itemId: string;
    productTitle: string;
    requestedQty: number;
    availableStock: number;
    reason: string;
  }>;
  cartTotals: {
    subtotal: number;
    giftWrap: number;
    discount: number;
    shipping: number;
    total: number;
    remainingForFreeShipping: number;
  };
  addToCart: (
    product: StoreProduct,
    finish?: string,
    giftWrap?: boolean,
    giftNote?: string,
    openCartDrawer?: boolean
  ) => Promise<void>;
  updateCartQty: (itemId: string, nextQty: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  applyCouponCode: (rawCode: string) => Promise<boolean>;
  removeCoupon: () => Promise<void>;

  // Wishlist (PostgreSQL when authenticated, isolated browser storage for guests)
  wishlistIds: string[];
  wishlistProducts: StoreProduct[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (productId: string) => Promise<void>;

  // Modals & Drawers
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  isWishlistOpen: boolean;
  setIsWishlistOpen: (open: boolean) => void;
  isMobileMenuOpen: boolean;
  setIsMobileMenuOpen: (open: boolean) => void;
  isHamperModalOpen: boolean;
  setIsHamperModalOpen: (open: boolean) => void;
  isCheckoutModalOpen: boolean;
  setIsCheckoutModalOpen: (open: boolean) => void;
  quickViewProduct: StoreProduct | null;
  openQuickView: (productIdOrSlugPrefix: string) => void;
  closeQuickView: () => void;

  // Toasts
  toasts: ToastMessage[];
  showToast: (text: string, type?: "dark" | "success" | "error") => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);
const GUEST_WISHLIST_KEY = "rr_guest_wishlist_v3";

function mapSerializedProduct(p: SerializedProduct): StoreProduct {
  const specs = p.specifications ?? {};
  const finishes =
    p.variants.length > 0
      ? p.variants.map((v) => v.name)
      : Array.isArray(specs.finishes)
      ? specs.finishes.map(String)
      : ["Gold"];

  return {
    id: p.id,
    slug: p.slug,
    name: p.title,
    category: p.category.name,
    categorySlug: p.category.slug,
    price: p.priceINR,
    mrp: p.compareAtPriceINR ?? p.priceINR,
    rating: typeof specs.rating === "number" ? specs.rating : 4.8,
    reviews: typeof specs.reviews === "number" ? specs.reviews : 0,
    badge: typeof specs.badge === "string" ? specs.badge : p.isAntiTarnish ? "Anti-Tarnish" : "Featured",
    shipsText: typeof specs.shipsText === "string" ? specs.shipsText : "Ships in 24 hrs",
    img: p.primaryImage?.url ?? p.images[0]?.url ?? "/images/rr/img_0.jpg",
    finishes,
    variants: p.variants.map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      priceINR: v.priceINR,
      compareAtPriceINR: v.compareAtPriceINR,
      stockQty: v.stockQty,
      inStock: v.inStock,
      isDefault: v.isDefault,
    })),
    desc: p.shortDescription ?? p.description ?? "",
    specifications: p.specifications,
    isAntiTarnish: p.isAntiTarnish,
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [currentUser, setCurrentUser] = useState<AuthUserSummary | null>(null);
  const [allProducts, setAllProducts] = useState<StoreProduct[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<StoreProduct[]>([]);
  const [isLoadingProducts, setIsLoadingProducts] = useState<boolean>(true);
  const [pagination, setPagination] = useState<PaginationState>({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });

  const [category, setCategoryState] = useState<string>("all");
  const [collection, setCollectionState] = useState<string>("all");
  const [priceFilter, setPriceFilterState] = useState<PriceFilter>("all");
  const [sortBy, setSortByState] = useState<SortOption>("featured");
  const [search, setSearchState] = useState<string>("");
  const [page, setPage] = useState<number>(1);

  const [cart, setCart] = useState<CartLineItem[]>([]);
  const [cartCount, setCartCount] = useState<number>(0);
  const [cartGiftNote, setCartGiftNote] = useState<string | null>(null);
  const [cartGiftWrap, setCartGiftWrap] = useState<boolean>(false);
  const [couponCode, setCouponCode] = useState<string>("");
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [stockIssues, setStockIssues] = useState<StoreContextValue["stockIssues"]>([]);
  const [cartTotals, setCartTotals] = useState({
    subtotal: 0,
    giftWrap: 0,
    discount: 0,
    shipping: 0,
    total: 0,
    remainingForFreeShipping: 599,
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<StoreProduct[]>([]);

  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isHamperModalOpen, setIsHamperModalOpen] = useState(false);
  const [isCheckoutModalOpen, setIsCheckoutModalOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<StoreProduct | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const showToast = useCallback(
    (text: string, type: "dark" | "success" | "error" = "dark") => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev, { id, text, type }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2800);
    },
    []
  );

  // Apply server cart response into state
  const hydrateCartFromApi = useCallback(
    (apiCart: {
      giftNote: string | null;
      items: CartLineItem[];
      itemCount: number;
      coupon: AppliedCoupon | null;
      stockIssues: StoreContextValue["stockIssues"];
      totals: {
        subtotalINR: number;
        giftWrapInPaise: string;
        discountINR: number;
        shippingINR: number;
        totalINR: number;
        remainingForFreeShippingINR: number;
      };
    }) => {
      setCart(apiCart.items);
      setCartCount(apiCart.itemCount);
      setCartGiftNote(apiCart.giftNote);
      setCoupon(apiCart.coupon);
      setStockIssues(apiCart.stockIssues ?? []);
      setCartTotals({
        subtotal: apiCart.totals.subtotalINR,
        giftWrap: Math.round(Number(apiCart.totals.giftWrapInPaise) / 100),
        discount: apiCart.totals.discountINR,
        shipping: apiCart.totals.shippingINR,
        total: apiCart.totals.totalINR,
        remainingForFreeShipping: apiCart.totals.remainingForFreeShippingINR,
      });
    },
    []
  );

  const refreshCart = useCallback(
    async (opts?: { coupon?: string; giftWrap?: boolean }) => {
      const activeCoupon = opts?.coupon !== undefined ? opts.coupon : couponCode;
      const activeWrap = opts?.giftWrap !== undefined ? opts.giftWrap : cartGiftWrap;
      const params = new URLSearchParams();
      if (activeCoupon) params.set("coupon", activeCoupon);
      if (activeWrap) params.set("giftWrap", "true");
      try {
        const res = await fetch(`/api/cart?${params.toString()}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const json = await res.json();
        if (json.cart) hydrateCartFromApi(json.cart);
      } catch {
        // Ignore transient network errors
      }
    },
    [couponCode, cartGiftWrap, hydrateCartFromApi]
  );

  // Initial load: auth status, full catalog snapshot for search/quick-view, cart & wishlist
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [meRes, allRes] = await Promise.all([
          fetch("/api/auth/me", { cache: "no-store" }),
          fetch("/api/products?sort=featured&page=1&limit=48"),
        ]);

        if (!active) return;

        let authedUser: AuthUserSummary | null = null;
        if (meRes.ok) {
          const meJson = await meRes.json();
          authedUser = meJson.user ?? null;
          setCurrentUser(authedUser);
        }

        let mappedAll: StoreProduct[] = [];
        if (allRes.ok) {
          const allJson = await allRes.json();
          mappedAll = (allJson.products as SerializedProduct[]).map(
            mapSerializedProduct
          );
          setAllProducts(mappedAll);
          // Hydrate default unfiltered page 1 immediately (eliminates duplicate startup /api/products call)
          setFilteredProducts(mappedAll.slice(0, 12));
          setPagination({
            page: 1,
            limit: 12,
            total: allJson.pagination?.total ?? mappedAll.length,
            totalPages: Math.max(
              1,
              Math.ceil((allJson.pagination?.total ?? mappedAll.length) / 12)
            ),
          });
          setIsLoadingProducts(false);
        }

        // Hydrate wishlist (PostgreSQL if authenticated, isolated browser storage for guests)
        if (authedUser) {
          const wRes = await fetch("/api/wishlist", { cache: "no-store" });
          if (wRes.ok && active) {
            const wJson = await wRes.json();
            const prods = (
              wJson.items as Array<{ product: SerializedProduct }>
            ).map((i) => mapSerializedProduct(i.product));
            setWishlistProducts(prods);
            setWishlistIds(prods.map((p) => p.id));
          }
        } else {
          try {
            const saved = window.localStorage.getItem(GUEST_WISHLIST_KEY);
            if (saved) {
              const ids: string[] = JSON.parse(saved);
              setWishlistIds(ids);
              setWishlistProducts(mappedAll.filter((p) => ids.includes(p.id)));
            }
          } catch {
            // Ignore localStorage restrictions
          }
        }
      } catch {
        // Ignore transient startup errors
      }
    })();

    refreshCart();
    return () => {
      active = false;
    };
  }, [refreshCart]);

  // Fetch filtered & paginated products from live Neon PostgreSQL API
  // Skip redundant initial default fetch when hydrated from initial catalog snapshot
  useEffect(() => {
    const isDefaultUnfilteredView =
      category === "all" &&
      collection === "all" &&
      priceFilter === "all" &&
      sortBy === "featured" &&
      search.trim() === "" &&
      page === 1;

    if (isDefaultUnfilteredView && allProducts.length > 0) {
      setFilteredProducts(allProducts.slice(0, 12));
      setIsLoadingProducts(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setIsLoadingProducts(true);
      try {
        const params = new URLSearchParams();
        if (search.trim()) params.set("q", search.trim());
        if (category !== "all") params.set("category", category);
        if (collection !== "all") params.set("collection", collection);
        if (priceFilter === "under249") params.set("maxPrice", "249");
        else if (priceFilter === "250to499") {
          params.set("minPrice", "250");
          params.set("maxPrice", "499");
        } else if (priceFilter === "500plus") {
          params.set("minPrice", "500");
        }
        params.set("sort", sortBy);
        params.set("page", String(page));
        params.set("limit", "12");

        const res = await fetch(`/api/products?${params.toString()}`, {
          signal: controller.signal,
        });
        if (!res.ok) return;
        const json = await res.json();
        const mapped = (json.products as SerializedProduct[]).map(
          mapSerializedProduct
        );
        setFilteredProducts(mapped);
        if (json.pagination) setPagination(json.pagination);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          console.error("[CATALOG_FETCH_ERROR]", err);
        }
      } finally {
        setIsLoadingProducts(false);
      }
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [category, collection, priceFilter, sortBy, search, page, allProducts]);

  // Keep guest wishlist product list synced with allProducts
  useEffect(() => {
    if (!currentUser && allProducts.length > 0) {
      setWishlistProducts(allProducts.filter((p) => wishlistIds.includes(p.id)));
    }
  }, [allProducts, wishlistIds, currentUser]);

  const setCategory = useCallback((cat: string) => {
    setCategoryState(cat);
    setCollectionState("all");
    setPage(1);
  }, []);

  const setCollection = useCallback((col: string) => {
    setCollectionState(col);
    setCategoryState("all");
    setPage(1);
  }, []);

  const setPriceFilter = useCallback((pf: PriceFilter) => {
    setPriceFilterState(pf);
    setPage(1);
  }, []);

  const setSortBy = useCallback((s: SortOption) => {
    setSortByState(s);
    setPage(1);
  }, []);

  const setSearch = useCallback((q: string) => {
    setSearchState(q);
    setPage(1);
  }, []);

  const resetFilters = useCallback(() => {
    setCategoryState("all");
    setCollectionState("all");
    setPriceFilterState("all");
    setSortByState("featured");
    setSearchState("");
    setPage(1);
  }, []);

  const selectCategoryAndScroll = useCallback(
    (cat: string, pf: PriceFilter = "all") => {
      setCategoryState(cat);
      setCollectionState("all");
      setPriceFilterState(pf);
      setPage(1);
      setIsMobileMenuOpen(false);
      window.setTimeout(() => {
        const el = document.getElementById("catalogSection");
        if (el) el.scrollIntoView({ behavior: "smooth" });
      }, 40);
    },
    []
  );

  const selectCollectionAndScroll = useCallback((colSlug: string) => {
    setCollectionState(colSlug);
    setCategoryState("all");
    setPriceFilterState("all");
    setPage(1);
    setIsMobileMenuOpen(false);
    window.setTimeout(() => {
      const el = document.getElementById("catalogSection");
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }, 40);
  }, []);

  const findProductBySlugPrefix = useCallback(
    (prefix: string) =>
      allProducts.find((p) => p.slug.startsWith(prefix) || p.id === prefix),
    [allProducts]
  );

  const addToCart = useCallback(
    async (
      product: StoreProduct,
      finish?: string,
      giftWrap = false,
      giftNote = "",
      openCartDrawer = false
    ) => {
      const chosenVariant =
        product.variants.find((v) => v.name === finish) ??
        product.variants.find((v) => v.isDefault) ??
        product.variants[0];

      if (!chosenVariant) {
        showToast("This product is currently unavailable.", "error");
        return;
      }

      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            variantId: chosenVariant.id,
            quantity: 1,
            ...(giftWrap && giftNote.trim()
              ? { giftNote: giftNote.trim() }
              : {}),
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          showToast(json.error?.message || "Could not add item to bag.", "error");
          return;
        }
        if (giftWrap) setCartGiftWrap(true);
        await refreshCart({ giftWrap: giftWrap || cartGiftWrap });
        showToast(`Added ${product.name} to bag`, "success");
        if (openCartDrawer) {
          setIsWishlistOpen(false);
          setIsCartOpen(true);
        }
      } catch {
        showToast("Network error while adding to bag.", "error");
      }
    },
    [cartGiftWrap, refreshCart, showToast]
  );

  const updateCartQty = useCallback(
    async (itemId: string, nextQty: number) => {
      try {
        const res = await fetch(`/api/cart/items/${itemId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ quantity: Math.max(0, nextQty) }),
        });
        const json = await res.json();
        if (!res.ok) {
          showToast(json.error?.message || "Could not update quantity.", "error");
          return;
        }
        await refreshCart();
      } catch {
        showToast("Network error while updating bag.", "error");
      }
    },
    [refreshCart, showToast]
  );

  const removeCartItem = useCallback(
    async (itemId: string) => {
      try {
        const res = await fetch(`/api/cart/items/${itemId}`, {
          method: "DELETE",
        });
        if (res.ok) {
          await refreshCart();
        }
      } catch {
        showToast("Network error while removing item.", "error");
      }
    },
    [refreshCart, showToast]
  );

  const clearCart = useCallback(async () => {
    try {
      await fetch("/api/cart", { method: "DELETE" });
      setCouponCode("");
      setCartGiftWrap(false);
      await refreshCart({ coupon: "", giftWrap: false });
    } catch {
      // Ignore
    }
  }, [refreshCart]);

  const applyCouponCode = useCallback(
    async (rawCode: string) => {
      const code = rawCode.trim().toUpperCase();
      if (code !== "SPARKLE10" && code !== "GIFT50") {
        showToast("Try code SPARKLE10 or GIFT50", "error");
        return false;
      }
      setCouponCode(code);
      await refreshCart({ coupon: code });
      showToast(
        code === "SPARKLE10"
          ? "10% discount applied (SPARKLE10)!"
          : "₹50 off applied (GIFT50)!",
        "success"
      );
      return true;
    },
    [refreshCart, showToast]
  );

  const removeCoupon = useCallback(async () => {
    setCouponCode("");
    await refreshCart({ coupon: "" });
    showToast("Coupon removed");
  }, [refreshCart, showToast]);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const alreadySaved = wishlistIds.includes(productId);

      if (currentUser) {
        try {
          const res = alreadySaved
            ? await fetch(`/api/wishlist/${productId}`, { method: "DELETE" })
            : await fetch("/api/wishlist", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ productId }),
              });
          if (!res.ok) {
            showToast("Could not update wishlist.", "error");
            return;
          }
          const json = await res.json();
          const prods = (
            json.items as Array<{ product: SerializedProduct }>
          ).map((i) => mapSerializedProduct(i.product));
          setWishlistProducts(prods);
          setWishlistIds(prods.map((p) => p.id));
          showToast(
            alreadySaved ? "Removed from wishlist" : "Saved to wishlist",
            alreadySaved ? "dark" : "success"
          );
        } catch {
          showToast("Network error updating wishlist.", "error");
        }
        return;
      }

      // Guest wishlist: isolated purely to this browser's localStorage
      setWishlistIds((prev) => {
        const next = alreadySaved
          ? prev.filter((id) => id !== productId)
          : [...prev, productId];
        try {
          window.localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
      showToast(
        alreadySaved ? "Removed from wishlist" : "Saved to wishlist (this device)",
        alreadySaved ? "dark" : "success"
      );
    },
    [currentUser, wishlistIds, showToast]
  );

  const openQuickView = useCallback(
    (productIdOrSlugPrefix: string) => {
      const found =
        allProducts.find(
          (p) =>
            p.id === productIdOrSlugPrefix ||
            p.slug === productIdOrSlugPrefix ||
            p.slug.startsWith(productIdOrSlugPrefix)
        ) ??
        filteredProducts.find(
          (p) =>
            p.id === productIdOrSlugPrefix ||
            p.slug.startsWith(productIdOrSlugPrefix)
        );
      if (found) setQuickViewProduct(found);
    },
    [allProducts, filteredProducts]
  );

  const closeQuickView = useCallback(() => {
    setQuickViewProduct(null);
  }, []);

  return (
    <StoreContext.Provider
      value={{
        currentUser,
        allProducts,
        filteredProducts,
        isLoadingProducts,
        pagination,
        setPage,
        category,
        setCategory,
        collection,
        setCollection,
        priceFilter,
        setPriceFilter,
        sortBy,
        setSortBy,
        search,
        setSearch,
        resetFilters,
        selectCategoryAndScroll,
        selectCollectionAndScroll,
        findProductBySlugPrefix,
        cart,
        cartCount,
        cartGiftNote,
        cartGiftWrap,
        setCartGiftWrap,
        coupon,
        stockIssues,
        cartTotals,
        addToCart,
        updateCartQty,
        removeCartItem,
        clearCart,
        applyCouponCode,
        removeCoupon,
        wishlistIds,
        wishlistProducts,
        isWishlisted,
        toggleWishlist,
        isCartOpen,
        setIsCartOpen,
        isWishlistOpen,
        setIsWishlistOpen,
        isMobileMenuOpen,
        setIsMobileMenuOpen,
        isHamperModalOpen,
        setIsHamperModalOpen,
        isCheckoutModalOpen,
        setIsCheckoutModalOpen,
        quickViewProduct,
        openQuickView,
        closeQuickView,
        toasts,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
