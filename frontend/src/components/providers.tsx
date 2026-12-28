"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import {
  apiFetch,
  clearAuthTokens,
  getAccessToken,
  getRefreshToken,
  setAuthTokens,
} from "@/lib/api";
import type {
  AuthResponse,
  CartDto,
  ProductSummaryDto,
  StorefrontConfig,
  UserDto,
} from "@/lib/types";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error";
}

interface AppContextValue {
  user: UserDto | null;
  authLoading: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<UserDto>;
  register: (payload: { fullName: string; email: string; mobileNumber?: string; password: string }) => Promise<UserDto>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;

  cart: CartDto | null;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  refreshCart: (couponCode?: string) => Promise<void>;
  addToCart: (variantId: string, quantity?: number) => Promise<boolean>;
  updateCartItem: (itemId: string, quantity: number) => Promise<void>;
  removeCartItem: (itemId: string) => Promise<void>;

  wishlistIds: Set<string>;
  toggleWishlist: (productId: string) => Promise<void>;

  storefront: StorefrontConfig | null;
  refreshStorefront: () => Promise<void>;

  quickViewProduct: ProductSummaryDto | null;
  setQuickViewProduct: (p: ProductSummaryDto | null) => void;

  toast: (message: string, type?: "success" | "error") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [cart, setCart] = useState<CartDto | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistIds, setWishlistIds] = useState<Set<string>>(new Set());
  const [storefront, setStorefront] = useState<StorefrontConfig | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductSummaryDto | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback((message: string, type: "success" | "error" = "success") => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev.slice(-2), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const refreshStorefront = useCallback(async () => {
    try {
      const data = await apiFetch<StorefrontConfig>("/public/storefront-config", { skipAuth: true });
      setStorefront(data);
    } catch {
      // keep silent during initial boot if backend restarting
    }
  }, []);

  const refreshCart = useCallback(async (couponCode?: string) => {
    try {
      const query = couponCode ? `?couponCode=${encodeURIComponent(couponCode)}` : "";
      const data = await apiFetch<CartDto>(`/cart${query}`);
      setCart(data);
    } catch {
      // ignore if unready
    }
  }, []);

  const refreshWishlist = useCallback(async () => {
    if (!getAccessToken()) {
      setWishlistIds(new Set());
      return;
    }
    try {
      const items = await apiFetch<ProductSummaryDto[]>("/customer/wishlist");
      setWishlistIds(new Set(items.map((i) => i.id)));
    } catch {
      setWishlistIds(new Set());
    }
  }, []);

  const refreshUser = useCallback(async () => {
    if (!getAccessToken() && !getRefreshToken()) {
      setUser(null);
      setAuthLoading(false);
      return;
    }
    try {
      const u = await apiFetch<UserDto>("/customer/profile");
      setUser(u);
      await refreshWishlist();
    } catch {
      clearAuthTokens();
      setUser(null);
      setWishlistIds(new Set());
    } finally {
      setAuthLoading(false);
    }
  }, [refreshWishlist]);

  useEffect(() => {
    refreshStorefront();
    refreshUser().then(() => refreshCart());
  }, [refreshStorefront, refreshUser, refreshCart]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await apiFetch<AuthResponse>("/auth/login", {
      method: "POST",
      skipAuth: true,
      body: JSON.stringify({ email, password }),
    });
    setAuthTokens(res.accessToken, res.refreshToken);
    setUser(res.user);
    await Promise.all([refreshCart(), refreshWishlist()]);
    toast(`Welcome back, ${res.user.fullName.split(" ")[0]}.`);
    return res.user;
  }, [refreshCart, refreshWishlist, toast]);

  const register = useCallback(
    async (payload: { fullName: string; email: string; mobileNumber?: string; password: string }) => {
      const res = await apiFetch<AuthResponse>("/auth/register", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify(payload),
      });
      setAuthTokens(res.accessToken, res.refreshToken);
      setUser(res.user);
      await refreshCart();
      toast("Your NutriHarvest account is ready.");
      return res.user;
    },
    [refreshCart, toast]
  );

  const logout = useCallback(async () => {
    const refresh = getRefreshToken();
    try {
      await apiFetch("/auth/logout", {
        method: "POST",
        skipAuth: true,
        body: JSON.stringify({ refreshToken: refresh }),
      });
    } catch {
      // proceed clearing client session
    }
    clearAuthTokens();
    setUser(null);
    setWishlistIds(new Set());
    await refreshCart();
    toast("You have been signed out.");
  }, [refreshCart, toast]);

  const addToCart = useCallback(
    async (variantId: string, quantity = 1) => {
      try {
        const data = await apiFetch<CartDto>("/cart/items", {
          method: "POST",
          body: JSON.stringify({ variantId, quantity }),
        });
        setCart(data);
        setCartOpen(true);
        toast("Added to your basket.");
        return true;
      } catch (err) {
        toast((err as Error).message || "Could not add item to cart.", "error");
        return false;
      }
    },
    [toast]
  );

  const updateCartItem = useCallback(
    async (itemId: string, quantity: number) => {
      try {
        const data = await apiFetch<CartDto>(`/cart/items/${itemId}`, {
          method: "PUT",
          body: JSON.stringify({ quantity }),
        });
        setCart(data);
      } catch (err) {
        toast((err as Error).message || "Could not update quantity.", "error");
      }
    },
    [toast]
  );

  const removeCartItem = useCallback(
    async (itemId: string) => {
      try {
        const data = await apiFetch<CartDto>(`/cart/items/${itemId}`, {
          method: "DELETE",
        });
        setCart(data);
        toast("Item removed from basket.");
      } catch (err) {
        toast((err as Error).message || "Could not remove item.", "error");
      }
    },
    [toast]
  );

  const toggleWishlist = useCallback(
    async (productId: string) => {
      if (!user) {
        toast("Please sign in to save items to your wishlist.", "error");
        return;
      }
      const has = wishlistIds.has(productId);
      try {
        if (has) {
          await apiFetch(`/customer/wishlist/${productId}`, { method: "DELETE" });
          setWishlistIds((prev) => {
            const next = new Set(prev);
            next.delete(productId);
            return next;
          });
          toast("Removed from wishlist.");
        } else {
          await apiFetch(`/customer/wishlist/${productId}`, { method: "POST" });
          setWishlistIds((prev) => new Set(prev).add(productId));
          toast("Saved to your wishlist.");
        }
      } catch (err) {
        toast((err as Error).message || "Could not update wishlist.", "error");
      }
    },
    [user, wishlistIds, toast]
  );

  const isAdmin = Boolean(user?.roles?.includes("ROLE_ADMIN"));

  return (
    <MotionConfig reducedMotion="user">
      <AppContext.Provider
        value={{
          user,
          authLoading,
          isAdmin,
          login,
          register,
          logout,
          refreshUser,
          cart,
          cartOpen,
          setCartOpen,
          refreshCart,
          addToCart,
          updateCartItem,
          removeCartItem,
          wishlistIds,
          toggleWishlist,
          storefront,
          refreshStorefront,
          quickViewProduct,
          setQuickViewProduct,
          toast,
        }}
      >
        {children}

        <div
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[100] flex flex-col gap-2.5 pointer-events-none"
        >
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 18, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.96 }}
                transition={{ duration: 0.22 }}
                className={`pointer-events-auto flex items-center gap-3 rounded-2xl border px-4 py-3 text-sm shadow-lift backdrop-blur-md ${
                  t.type === "error"
                    ? "border-red-200 bg-white/95 text-red-800"
                    : "border-forest/15 bg-forest text-cream"
                }`}
              >
                {t.type === "error" ? (
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-gold" />
                )}
                <span>{t.message}</span>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                  className="ml-1 opacity-70 hover:opacity-100"
                  aria-label="Dismiss notification"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </AppContext.Provider>
    </MotionConfig>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProviders");
  return ctx;
}
