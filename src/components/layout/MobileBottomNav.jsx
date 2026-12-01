import Link from "next/link";
import { useRouter } from "next/router";
import { useSelector } from "react-redux";
import { useEffect, useState } from "react";
import {
  FiGrid,
  FiHeart,
  FiHome,
  FiShoppingCart,
  FiUser,
} from "react-icons/fi";
import Cookies from "js-cookie";
import { useLoginPopup } from "@/custom-hooks/login-popup/LoginPopupProvider";
import {
  getCartSessionId,
  useGetCartDataQuery,
} from "@/redux/apis/addToCartApi";
import styles from "@/components/layout/MobileBottomNav.module.css";

const CART_COUNT_STORAGE_KEY = "agriwow:mobile-cart-count";

const getCartCountStorageKey = (isLoggedIn) => {
  if (!isLoggedIn) {
    return `${CART_COUNT_STORAGE_KEY}:guest:${getCartSessionId() || "new"}`;
  }

  const rawUserData = Cookies.get("userData");
  if (rawUserData) {
    try {
      const userId = JSON.parse(decodeURIComponent(rawUserData))?.id;
      if (userId) return `${CART_COUNT_STORAGE_KEY}:user:${userId}`;
    } catch {
      // Fall back to the authenticated key if the user cookie is malformed.
    }
  }

  return `${CART_COUNT_STORAGE_KEY}:user:authenticated`;
};

const MobileBottomNav = () => {
  const { pathname } = useRouter();
  const categories = useSelector((state) => state.category.categories);
  const { isLoggedIn, openLoginPopup } = useLoginPopup();
  const { data: cartData, isFetching, isSuccess } = useGetCartDataQuery();
  const cartItems = Array.isArray(cartData?.data) ? cartData.data : [];
  const cartCountStorageKey = getCartCountStorageKey(isLoggedIn);
  const cartItemsCount = cartItems.reduce((total, item) => {
    const quantity = Number(item?.quantity ?? 1);
    return total + (Number.isFinite(quantity) && quantity > 0 ? quantity : 1);
  }, 0);
  const [cartCount, setCartCount] = useState(0);
  const firstCategorySlug = categories?.[0]?.slug || "agriculture-sprayers";
  const isHomeActive = pathname === "/";
  const isProductsActive = pathname.startsWith("/product-category/");
  const isCartActive = pathname === "/cart";
  const isWishlistActive = pathname === "/wishlist";
  const isProfileActive =
    pathname.startsWith("/my-profile") || pathname.startsWith("/my-order");

  useEffect(() => {
    const savedCount = Number(
      window.sessionStorage.getItem(cartCountStorageKey),
    );

    const timer = window.setTimeout(
      () => setCartCount(savedCount > 0 ? savedCount : 0),
      0,
    );
    return () => window.clearTimeout(timer);
  }, [cartCountStorageKey]);

  useEffect(() => {
    let nextCount;

    if (cartItemsCount > 0 && isSuccess && !isFetching) {
      nextCount = cartItemsCount;
      window.sessionStorage.setItem(cartCountStorageKey, String(nextCount));
    } else if (isCartActive && isSuccess && !isFetching) {
      nextCount = 0;
      window.sessionStorage.removeItem(cartCountStorageKey);
    } else {
      return;
    }

    const timer = window.setTimeout(() => setCartCount(nextCount), 0);
    return () => window.clearTimeout(timer);
  }, [
    cartCountStorageKey,
    cartItemsCount,
    isCartActive,
    isFetching,
    isSuccess,
  ]);

  return (
    <>
      <nav className={styles.bottomNav} aria-label="Mobile navigation">
        <Link
          href="/"
          className={`${styles.navItem} ${isHomeActive ? styles.active : ""}`}
          aria-current={isHomeActive ? "page" : undefined}
        >
          <FiHome aria-hidden="true" />
          <span>Home</span>
        </Link>
        <Link
          href={`/product-category/${firstCategorySlug}`}
          className={`${styles.navItem} ${
            isProductsActive ? styles.active : ""
          }`}
          aria-current={isProductsActive ? "page" : undefined}
        >
          <FiGrid aria-hidden="true" />
          <span>Products</span>
        </Link>
        <Link
          href="/cart"
          className={`${styles.navItem} ${isCartActive ? styles.active : ""}`}
          aria-current={isCartActive ? "page" : undefined}
          aria-label={cartCount > 0 ? `Cart, ${cartCount} items` : "Cart"}
        >
          <span className={styles.cartIconWrap}>
            <FiShoppingCart aria-hidden="true" />
            {cartCount > 0 && (
              <span className={styles.cartCount} aria-hidden="true">
                {cartCount > 99 ? "99+" : cartCount}
              </span>
            )}
          </span>
          <span>Cart</span>
        </Link>
        <Link
          href="/wishlist"
          className={`${styles.navItem} ${
            isWishlistActive ? styles.active : ""
          }`}
          aria-current={isWishlistActive ? "page" : undefined}
        >
          <FiHeart aria-hidden="true" />
          <span>Wishlist</span>
        </Link>
        {isLoggedIn ? (
          <Link
            href="/my-profile"
            className={`${styles.navItem} ${
              isProfileActive ? styles.active : ""
            }`}
            aria-current={isProfileActive ? "page" : undefined}
          >
            <FiUser aria-hidden="true" />
            <span>Account</span>
          </Link>
        ) : (
          <button
            type="button"
            className={`${styles.navItem} ${
              isProfileActive ? styles.active : ""
            }`}
            onClick={openLoginPopup}
          >
            <FiUser aria-hidden="true" />
            <span>Account</span>
          </button>
        )}
      </nav>
      <div
        className={`${styles.bottomNavSpacer} ${
          pathname.startsWith("/product-details/")
            ? styles.productDetailsSpacer
            : ""
        }`}
        aria-hidden="true"
      />
    </>
  );
};

export default MobileBottomNav;
