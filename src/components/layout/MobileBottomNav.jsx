import Link from "next/link";
import { useRouter } from "next/router";
import { useSelector } from "react-redux";
import { FiGrid, FiHeart, FiHome, FiShoppingCart, FiUser } from "react-icons/fi";
import { useLoginPopup } from "@/custom-hooks/login-popup/LoginPopupProvider";
import styles from "@/components/layout/MobileBottomNav.module.css";

const MobileBottomNav = () => {
  const { pathname } = useRouter();
  const categories = useSelector((state) => state.category.categories);
  const { isLoggedIn, openLoginPopup } = useLoginPopup();
  const firstCategorySlug = categories?.[0]?.slug || "agriculture-sprayers";
  const isHomeActive = pathname === "/";
  const isProductsActive = pathname.startsWith("/product-category/");
  const isCartActive = pathname === "/cart";
  const isWishlistActive = pathname === "/wishlist";
  const isProfileActive =
    pathname.startsWith("/my-profile") || pathname.startsWith("/my-order");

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
        >
          <FiShoppingCart aria-hidden="true" />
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
            <span>Profile</span>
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
            <span>Profile</span>
          </button>
        )}
      </nav>
      <div className={styles.bottomNavSpacer} aria-hidden="true" />
    </>
  );
};

export default MobileBottomNav;
