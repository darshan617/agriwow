import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import logo from "@/assets/images/logo.png";
import { FaSearch } from "react-icons/fa";
import { FaUserCircle, FaHeart, FaShoppingCart } from "react-icons/fa";
import { IoClose, IoChevronDown } from "react-icons/io5";
import { IoMdStar } from "react-icons/io";
import { HiOutlineUserCircle, HiOutlinePower } from "react-icons/hi2";
import { PiPackageThin } from "react-icons/pi";
import { HiOutlineTrendingUp } from "react-icons/hi";
import { TbCategory2 } from "react-icons/tb";
import { MdHistory } from "react-icons/md";
import menu from "@/assets/icon/menu.png";
import TopHeaderExtras from "@/components/layout/top-header/TopHeaderExtras";
import styles from "@/components/layout/header/Header.module.css";
import { useLazySearchProductsQuery } from "@/redux/apis/homeApi";
import { useGetMenuProductDataQuery } from "@/redux/apis/categoryApi";
import { useLogoutMutation } from "@/redux/apis/authApi";
import Cookies from "js-cookie";
import { useRouter } from "next/router";
import { useToast } from "@/custom-hooks/toast/ToastProvider";
import {
  getWishlistItems,
  useGetWishlistQuery,
} from "@/redux/apis/addToWishlist";
import { useGetCartDataQuery } from "@/redux/apis/addToCartApi";

import { useLoginPopup } from "@/custom-hooks/login-popup/LoginPopupProvider";
import { setCategories } from "@/redux/slices/categorySlice";
import { trackSearch, trackSelectItem, trackUserData } from "@/utils/gtm";
import { useDispatch, useSelector } from "react-redux";
import { useGetAccessoriesQuery } from "@/redux/apis/accessoryApi";

const readUserDataFromCookie = () => {
  const raw = Cookies?.get("userData");
  if (!raw) return {};
  try {
    return JSON.parse(decodeURIComponent(raw));
  } catch {
    return {};
  }
};

const TRENDING_SEARCHES = [
  { label: "Fogging Machines", href: "/product-category/fogging-machines" },
  {
    label: "Agriculture Sprayers",
    href: "/product-category/agriculture-sprayers",
  },
  { label: "Garden Tools", href: "/product-category/garden-tools" },
  { label: "Garden & Lawn Care", href: "/product-category/garden-lawn-care" },
  {
    label: "Industrial Products",
    href: "/product-category/industrial-products",
  },
  { label: "Post Harvest", href: "/product-category/post-harvest" },
];

const TRENDING_VISIBLE_COUNT = 9;
const SEARCH_HISTORY_KEY = "agriwow:searchHistory";
const SEARCH_HISTORY_MAX = 6;

const USER_MENU_ITEMS = [
  { href: "/my-profile", label: "My Profile", icon: HiOutlineUserCircle },
  { href: "/my-order", label: "My Orders", icon: PiPackageThin },
];

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/product-category", label: "Products" },
  { href: "/blog?category=all", label: "Blogs" },
  { href: "/contact-us", label: "Contact us" },
];

const normalizePath = (path = "") => {
  const clean = path.split("?")[0].split("#")[0];
  if (clean === "/" || clean === "") return "/";
  return clean.replace(/\/$/, "");
};

const isNavLinkActive = (item, asPath) => {
  const pathname = normalizePath(asPath);

  if (item.label === "Home") {
    return pathname === "/";
  }
  if (item.label === "Products") {
    return (
      pathname.startsWith("/product-category") ||
      pathname.startsWith("/product-details")
    );
  }
  if (item.href && item.href !== "#") {
    const href = normalizePath(item.href);
    return pathname === href || pathname.startsWith(`${href}/`);
  }
  return false;
};
const renderMenuProductColumns = (
  menuProductData,
  { linkClassName, onLinkClick } = {},
) => (
  <>
    {menuProductData?.data?.AllCategory?.slice(0, 8)?.map((item) => (
      <div
        key={item?.name}
        className={`${styles.megaColumn} ${item?.name === "Top Rating" ? styles.megaColumnTopRating : ""}`}
      >
        <Link
          href={`/product-category/${item?.slug}`}
          className={`${styles.megaColumnTitle}`}
          prefetch={true}
        >
          {item?.name}
        </Link>
        <ul className={`${styles.megaList}`}>
          {item?.subcategories?.slice(0, 7)?.map((link) => (
            <li key={link?.slug ?? link?.name}>
              <Link
                href={`/product-category/${item?.slug}/${link?.slug}`}
                className={linkClassName}
                onClick={onLinkClick}
                prefetch={true}
              >
                {link?.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    ))}
  </>
);

const Header = ({ scrolled: scrolledFromParent }) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const categories = useSelector((state) => state.category.categories);
  const [menuOpen, setMenuOpen] = useState(false);
  const [productsExpanded, setProductsExpanded] = useState(false);
  const [scrolledLocal, setScrolledLocal] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [trendingExpanded, setTrendingExpanded] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const scrolled = scrolledFromParent ?? scrolledLocal;
  const navRef = useRef(null);
  const userMenuRef = useRef(null);
  const searchRef = useRef(null);
  const searchInputRef = useRef(null);
  const { data: menuProductData } = useGetMenuProductDataQuery();
  const { openLoginPopup, isLoggedIn } = useLoginPopup();
  // Derive from login flag (false on SSR + first client paint) so cookie reads
  // never hydrate-mismatch — same intent as the old TopHeader isMounted gate.
  const userData = useMemo(
    () => (isLoggedIn ? readUserDataFromCookie() : {}),
    [isLoggedIn],
  );
  const { data: wishlistData } = useGetWishlistQuery(userData?.id, {
    skip: !userData?.id,
  });
  const wishlistCount = useMemo(
    () => getWishlistItems(wishlistData).length,
    [wishlistData],
  );
  const { data: cartData, isLoading: isCartLoading } = useGetCartDataQuery();
  const [triggerSearch, { data: searchData, isFetching: isSearching }] =
    useLazySearchProductsQuery();
  const closeMenu = () => setMenuOpen(false);
  const closeUserMenu = () => setUserMenuOpen(false);
  const closeSearch = () => {
    setSearchOpen(false);
    setMobileSearchOpen(false);
  };

  const { showToast } = useToast();
  const [logout, { isLoading: isLogoutLoading }] = useLogoutMutation();
  const userInitial = userData?.name?.charAt(0)?.toUpperCase() ?? "";

  const persistHistory = (next) => {
    setSearchHistory(next);
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next));
    } catch {}
  };

  const addToHistory = (term) => {
    const trimmed = (term || "").trim();
    if (!trimmed) return;
    const filtered = searchHistory.filter(
      (item) => item.toLowerCase() !== trimmed.toLowerCase(),
    );
    const next = [trimmed, ...filtered].slice(0, SEARCH_HISTORY_MAX);
    persistHistory(next);
  };

  const clearHistory = () => persistHistory([]);

  const handleLogout = async () => {
    try {
      await logout().unwrap();
      Cookies.remove("userData");
      Cookies.remove("userToken");
      Cookies.remove("cartSessionId");
      Cookies.remove("minPrice");
      Cookies.remove("maxPrice");
      trackUserData(null);
      showToast("Logged out successfully", "success");
      router?.reload();
    } catch (error) {
      console.error("Logout failed", error);
      showToast(error?.data?.message || "Failed to logout", "error");
    }
  };

  useEffect(() => {
    const handle = setTimeout(() => {
      setDebouncedQuery(searchQuery.trim());
    }, 350);
    return () => clearTimeout(handle);
  }, [searchQuery]);

  useEffect(() => {
    if (!debouncedQuery) return;
    triggerSearch(debouncedQuery);
  }, [debouncedQuery, triggerSearch]);

  useEffect(() => {
    if (!searchOpen && !mobileSearchOpen) return undefined;
    const handleClickOutside = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        closeSearch();
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeSearch();
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [searchOpen, mobileSearchOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onResize = () => {
      if (window.innerWidth > 992) setMobileSearchOpen(false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useEffect(() => {
    if (!searchOpen) setTrendingExpanded(false);
  }, [searchOpen]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem(SEARCH_HISTORY_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed))
          setSearchHistory(parsed.slice(0, SEARCH_HISTORY_MAX));
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (menuProductData?.data?.AllCategory && router.isReady) {
      dispatch(setCategories(menuProductData?.data?.AllCategory));
    }
  }, [menuProductData, router.isReady]);

  const searchResults = Array.isArray(searchData?.data) ? searchData.data : [];
  const hasQuery = debouncedQuery.length > 0;
  const showSearchPanel = searchOpen;
  const showResultsView = hasQuery;
  // Menu API already supplies categories for search shortcuts; avoid a second
  // /home fetch from the header (home page hydrates that data separately).
  const topCategories = useMemo(() => {
    const fromMenu = menuProductData?.data?.AllCategory;
    if (Array.isArray(fromMenu)) {
      return fromMenu?.slice(0, 6)?.map((cat) => ({
        name: cat?.name,
        slug: cat?.slug,
        image: cat?.image ?? cat?.thumbnail,
      }));
    }
    return [];
  }, [menuProductData]);

  const trendingToShow = trendingExpanded
    ? TRENDING_SEARCHES
    : TRENDING_SEARCHES.slice(0, TRENDING_VISIBLE_COUNT);
  const hiddenTrendingCount = TRENDING_SEARCHES.length - TRENDING_VISIBLE_COUNT;

  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    setSearchOpen(true);
  };
  const handleSearchFocus = () => {
    setSearchOpen(true);
  };
  const handleResultClick = (product) => {
    if (product) {
      trackSelectItem(product, "Search Results");
    }
    addToHistory(debouncedQuery || searchQuery);
    setSearchOpen(false);
    setMobileSearchOpen(false);
    setSearchQuery("");
    setDebouncedQuery("");
  };
  const handleSearchBtnClick = (e) => {
    if (
      typeof window !== "undefined" &&
      window.innerWidth <= 992 &&
      !mobileSearchOpen
    ) {
      e.preventDefault();
      setMobileSearchOpen(true);
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  };
  const handleMobileSearchClose = () => {
    setMobileSearchOpen(false);
    setSearchOpen(false);
  };
  const handleSuggestionClick = (term) => {
    setSearchQuery(term);
    setDebouncedQuery(term.trim());
    setSearchOpen(true);
    addToHistory(term);
    trackSearch(term);
    searchInputRef.current?.focus();
  };
  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    addToHistory(trimmed);
    setDebouncedQuery(trimmed);
    setSearchOpen(true);
    trackSearch(trimmed);
  };
  const removeHistoryItem = (term) => {
    const next = searchHistory.filter((item) => item !== term);
    persistHistory(next);
  };

  useEffect(() => {
    if (scrolledFromParent !== undefined) return undefined;
    const onScroll = () => setScrolledLocal(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [scrolledFromParent]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        closeMenu();
      }
    };
    if (menuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (e) => {
      if (e.key === "Escape") closeMenu();
    };

    const scrollY = window.scrollY;
    const { documentElement } = document;
    document.body.classList.add("mobileMenuOpen");
    const prevHtmlOverflow = documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPosition = document.body.style.position;
    const prevBodyTop = document.body.style.top;
    const prevBodyWidth = document.body.style.width;

    document.addEventListener("keydown", onKeyDown);
    documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.position = prevBodyPosition;
      document.body.style.top = prevBodyTop;
      document.body.style.width = prevBodyWidth;
      document.body.classList.remove("mobileMenuOpen");
      window.scrollTo(0, scrollY);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) setProductsExpanded(false);
  }, [menuOpen]);

  useEffect(() => {
    if (!userMenuOpen) return undefined;
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        closeUserMenu();
      }
    };
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeUserMenu();
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [userMenuOpen]);

  const [countryCode, setCountryCode] = useState("+91");

  const cartItems = Array.isArray(cartData?.data) ? cartData.data : [];

  const { data: accessories, isLoading } = useGetAccessoriesQuery();
  const accessoriesSubcategories =
    accessories?.data?.subcategories ??
    accessories?.data?.category?.subcategories ??
    [];
  return (
    <header
      className={`${styles.headerOuter} ${scrolled ? styles.scrolled : ""}`}
    >
      <div className={`container`}>
        <div className={`${styles.headerContainer}`}>
          <Link href="/" className={`${styles.logoWrap}`}>
            <Image
              src={logo}
              alt="Logo"
              width={243}
              height={55}
              priority
              style={{ width: "auto", height: "auto" }}
            />
          </Link>

          <nav className={`${styles.navLinksDesktop}`}>
            {NAV_LINKS.map((item) => {
              const isActive = isNavLinkActive(item, router.asPath);
              const href =
                item?.label === "Products"
                  ? `/product-category/${categories?.[0]?.slug}`
                  : item?.href || "#";
              return item?.label === "Products" ? (
                <div key={item?.label} className={styles.navItemWithMegaMenu}>
                  <Link
                    href={href}
                    className={isActive ? styles.navLinkActive : ""}
                  >
                    {item?.label}
                  </Link>
                </div>
              ) : (
                <Link
                  key={item?.label}
                  href={href}
                  className={isActive ? styles.navLinkActive : ""}
                >
                  {item?.label}
                </Link>
              );
            })}
          </nav>

          <div className={styles.searchWrapSlot}>
            <div
              className={`${styles.searchWrap} ${mobileSearchOpen ? styles.searchWrapMobileOpen : ""}`}
              ref={searchRef}
            >
              {mobileSearchOpen && (
                <button
                  type="button"
                  className={`${styles.mobileSearchClose}`}
                  aria-label="Close search"
                  onClick={handleMobileSearchClose}
                >
                  <IoClose size={22} />
                </button>
              )}
              <form
                onSubmit={handleSearchSubmit}
                className={`${styles.searchForm}`}
              >
                <input
                  ref={searchInputRef}
                  type="text"
                  className={`${styles.searchInput}`}
                  placeholder="Search Product, Category, Brands..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  onFocus={handleSearchFocus}
                  aria-label="Search Product, Category, Brands"
                />
                {searchQuery && (
                  <button
                    type="button"
                    className={`${styles.searchClearBtn}`}
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchQuery("");
                      setDebouncedQuery("");
                      searchInputRef.current?.focus();
                    }}
                  >
                    <IoClose size={16} />
                  </button>
                )}
                <button
                  type="submit"
                  className={`${styles.searchBtn}`}
                  aria-label="Search"
                  onClick={handleSearchBtnClick}
                >
                  <FaSearch size={18} />
                </button>
              </form>

              {showSearchPanel && (
                <div className={`${styles.searchResultsPanel}`} role="listbox">
                  {showResultsView ? (
                    isSearching && searchResults.length === 0 ? (
                      <div className={`${styles.searchStatus}`}>Searching…</div>
                    ) : searchResults.length === 0 ? (
                      <div className={`${styles.searchStatus}`}>
                        No products found for &ldquo;{debouncedQuery}&rdquo;
                      </div>
                    ) : (
                      <>
                        <ul className={`${styles.searchResultsList}`}>
                          {searchResults?.slice(0, 6)?.map((product) => {
                            const categorySlug = product?.category?.slug;
                            const href =
                              categorySlug && product?.slug
                                ? `/product-details/${product?.slug}`
                                : "#";
                            return (
                              <li key={product?.id ?? product?.slug}>
                                <div className={`${styles.searchResultItem}`}>
                                  <Image
                                    src={product?.thumbnail ?? ""}
                                    alt="Product Image"
                                    width={50}
                                    height={50}
                                  />
                                  <Link
                                    href={href}
                                    className={`${styles.searchResultItem}`}
                                    onClick={() => handleResultClick(product)}
                                    role="option"
                                  >
                                    <div
                                      className={`${styles.searchResultInfo}`}
                                    >
                                      <p
                                        className={`${styles.searchResultName}`}
                                      >
                                        {product?.name}
                                      </p>
                                    </div>
                                  </Link>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                        {searchResults.length > 6 && (
                          <div className={`${styles.searchResultsFooter}`}>
                            <span>
                              Showing 6 of {searchResults.length} results
                            </span>
                          </div>
                        )}
                      </>
                    )
                  ) : (
                    <div className={`${styles.suggestionsPanel}`}>
                      <section className={`${styles.suggestionSection}`}>
                        <h3 className={`${styles.suggestionTitle}`}>
                          <HiOutlineTrendingUp aria-hidden />
                          <span>Trending Searches</span>
                        </h3>
                        <div className={`${styles.trendingChips}`}>
                          {trendingToShow?.map((item) => (
                            <Link
                              key={item.href}
                              href={item.href}
                              className={`${styles.trendingChip}`}
                              onClick={closeSearch}
                            >
                              {item.label}
                            </Link>
                          ))}
                          {hiddenTrendingCount > 0 && !trendingExpanded && (
                            <button
                              type="button"
                              className={`${styles.trendingMore}`}
                              onClick={() => setTrendingExpanded(true)}
                            >
                              {hiddenTrendingCount} more searches...
                            </button>
                          )}
                        </div>
                      </section>

                      {topCategories?.length > 0 && (
                        <section className={`${styles.suggestionSection}`}>
                          <h3 className={`${styles.suggestionTitle}`}>
                            <TbCategory2 aria-hidden />
                            <span>Top Categories</span>
                          </h3>
                          <div className={`${styles.topCategoriesGrid}`}>
                            {topCategories?.map((cat) => (
                              <Link
                                key={cat?.slug ?? cat?.name}
                                href={
                                  cat?.slug
                                    ? `/product-category/${cat?.slug}`
                                    : "#"
                                }
                                className={`${styles.topCategoryCard}`}
                                onClick={closeSearch}
                              >
                                <div className={`${styles.topCategoryImage}`}>
                                  {cat?.image && (
                                    <Image
                                      src={cat?.image ?? ""}
                                      alt="Category Image"
                                      width={44}
                                      height={44}
                                    />
                                  )}
                                </div>
                                <span className={`${styles.topCategoryName}`}>
                                  {cat?.name}
                                </span>
                              </Link>
                            ))}
                          </div>
                        </section>
                      )}

                      <section
                        className={`${styles.suggestionSection} ${styles.historySection}`}
                      >
                        <div className={`${styles.historyHeader}`}>
                          <h3 className={`${styles.suggestionTitle}`}>
                            <MdHistory aria-hidden />
                            <span>Search History</span>
                          </h3>
                          {searchHistory.length > 0 && (
                            <button
                              type="button"
                              className={`${styles.historyClearBtn}`}
                              onClick={clearHistory}
                            >
                              Clear All
                            </button>
                          )}
                        </div>
                        {searchHistory.length === 0 ? (
                          <p className={`${styles.historyEmpty}`}>
                            There is no search history
                          </p>
                        ) : (
                          <div className={`${styles.historyChips}`}>
                            {searchHistory.map((term) => (
                              <span
                                key={term}
                                className={`${styles.historyChip}`}
                              >
                                <button
                                  type="button"
                                  className={`${styles.historyChipText}`}
                                  onClick={() => handleSuggestionClick(term)}
                                >
                                  {term}
                                </button>
                                <button
                                  type="button"
                                  className={`${styles.historyChipRemove}`}
                                  aria-label={`Remove ${term} from history`}
                                  onClick={() => removeHistoryItem(term)}
                                >
                                  <IoClose size={12} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </section>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className={`${styles.actions}`}>
            <div className={styles.userMenuWrap} ref={userMenuRef}>
              <button
                type="button"
                className={`${styles.iconBtn} ${userMenuOpen ? `${styles.iconBtnActive}` : ""}`}
                aria-label="Account"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                onClick={() => {
                  isLoggedIn ? setUserMenuOpen(true) : openLoginPopup();
                }}
              >
                {isLoggedIn ? (
                  <span
                    className={`${styles.userAvatar} ${styles.userAvatarTrigger}`}
                    aria-hidden
                  >
                    {userInitial}
                  </span>
                ) : (
                  <FaUserCircle size={21} />
                )}
              </button>

              {userMenuOpen && (
                <div className={`${styles.userDropdown}`} role="menu">
                  <div className={`${styles.userDropdownHeader}`}>
                    <div className={`${styles.userAvatar}`}>
                      <span>{userInitial}</span>
                    </div>
                    <p className={`${styles.userName}`}>{userData?.name}</p>
                  </div>

                  <ul className={`${styles.userMenuList}`}>
                    {USER_MENU_ITEMS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <li key={item?.label}>
                          <Link
                            href={item?.href || "#"}
                            className={`${styles.userMenuLink}`}
                            onClick={closeUserMenu}
                            role="menuitem"
                          >
                            <span className={`${styles.userMenuIcon}`}>
                              <Icon size={20} />
                            </span>
                            <span>{item?.label}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>

                  <div className={`${styles.userSignOutWrap}`}>
                    <button
                      type="button"
                      className={`${styles.userSignOutBtn}`}
                      onClick={handleLogout}
                      disabled={isLogoutLoading}
                    >
                      <HiOutlinePower size={18} />
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {isLoggedIn ? (
              <Link
                href="/wishlist"
                className={`${styles.iconBtn}`}
                aria-label={
                  wishlistCount > 0
                    ? `Wishlist, ${wishlistCount} items`
                    : "Wishlist"
                }
                prefetch={true}
              >
                <FaHeart size={21} aria-hidden />
                {wishlistCount > 0 && (
                  <span className={styles.badge} aria-hidden>
                    {wishlistCount}
                  </span>
                )}
              </Link>
            ) : (
              <button
                onClick={openLoginPopup}
                type="button"
                className={`${styles.iconBtn}`}
                aria-label="Wishlist"
              >
                <FaHeart size={21} aria-hidden />
              </button>
            )}

            <Link
              href="/cart"
              className={`${styles.iconBtn}`}
              aria-label={
                cartItems?.length > 0
                  ? `Cart, ${cartItems.length} items`
                  : "Cart"
              }
              prefetch={true}
            >
              <FaShoppingCart size={21} aria-hidden />
              {cartItems?.length > 0 && (
                <span className={`${styles.badge}`} aria-hidden>
                  {cartItems?.length}
                </span>
              )}
            </Link>
            <button
              type="button"
              className={`${styles.menuToggle}`}
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <Image src={menu} alt="menu" width={17} height={17} />
            </button>
          </div>

          <div
            className={`${styles.megaDropdown}`}
            id="mega-products-menu"
            role="navigation"
            aria-label="Product categories"
          >
            <div className={`${styles.megaInner}`}>
              <div className={styles.megaGrid}>
                {renderMenuProductColumns(menuProductData)}
                <div className={`${styles.megaList}`}>
                  <Link
                    href="/accessories"
                    className={`${styles.megaColumnTitle}`}
                  >
                    <span>Accessories</span>
                  </Link>
                  {accessoriesSubcategories?.slice(0, 7)?.map((subcategory) => (
                    <Link
                      href={`/accessories/${subcategory.slug}`}
                      className={`${styles.megaList}`}
                      key={subcategory.id}
                    >
                      <li>{subcategory.name} acc</li>
                    </Link>
                  ))}
                </div>
              </div>
              <div className={`${styles.megaViewAllWrap}`}>
                <Link
                  href="#"
                  className={`${styles.megaViewAllBtn}`}
                  prefetch={true}
                >
                  View All Product
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {menuOpen && (
        <div className={`${styles.menuOverlay}`} onClick={closeMenu} />
      )}

      <aside
        ref={navRef}
        className={`${styles.navDrawer} ${menuOpen ? `${styles.open}` : ""}`}
      >
        <div className={`${styles.drawerHeader}`}>
          <Image src={logo} alt="logo" width={120} priority />
          <button
            type="button"
            className={`${styles.drawerClose}`}
            onClick={closeMenu}
            aria-label="Close"
          >
            <IoClose size={26} />
          </button>
        </div>
        <div className={`${styles.drawerLinks}`}>
          {NAV_LINKS?.map((item) => {
            const isActive = isNavLinkActive(item, router.asPath);
            return item?.label === "Products" ? (
              <div
                key={item?.label}
                className={`${styles.drawerNavItem} ${productsExpanded ? styles.drawerNavItemExpanded : ""}`}
              >
                <button
                  type="button"
                  className={`${styles.drawerProductsToggle} ${productsExpanded ? styles.drawerProductsToggleOpen : ""} ${isActive ? styles.navLinkActive : ""}`}
                  onClick={() => setProductsExpanded((open) => !open)}
                  aria-expanded={productsExpanded}
                  aria-controls="drawer-mega-products"
                >
                  {item?.label}
                  <IoChevronDown
                    size={18}
                    className={`${styles.drawerProductsChevron}`}
                    aria-hidden
                  />
                </button>
                <div
                  id="drawer-mega-products"
                  className={`${styles.drawerMegaDropdown}`}
                  role="navigation"
                  aria-label="Product categories"
                  hidden={!productsExpanded}
                >
                  <div className={`${styles.drawerMegaGrid}`}>
                    {renderMenuProductColumns(menuProductData, {
                      linkClassName: styles.drawerMegaLink,
                      onLinkClick: closeMenu,
                    })}
                    <div className={`${styles.megaList}`}>
                      <Link
                        href="/accessories"
                        className={`${styles.megaColumnTitle}`}
                      >
                        <span>Accessories</span>
                      </Link>
                      {accessoriesSubcategories
                        ?.slice(0, 7)
                        ?.map((subcategory) => (
                          <Link
                            href={`/accessories/${subcategory.slug}`}
                            className={`${styles.drawerMegaLink}`}
                            key={subcategory.id}
                          >
                            <span>{subcategory.name} acc</span>
                          </Link>
                        ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <Link
                key={item.label}
                href={item.href}
                className={isActive ? styles.navLinkActive : ""}
                onClick={closeMenu}
                prefetch={true}
              >
                {item?.label}
              </Link>
            );
          })}
          {/* <Link
            href="/wishlist"
            className={
              router.pathname === "/wishlist" ? styles.navLinkActive : ""
            }
            onClick={closeMenu}
            prefetch={true}
          >
            Wishlist
          </Link> */}
          {/* {isLoggedIn && (
            <Link
              href="/my-order"
              className={
                router.pathname.startsWith("/my-order")
                  ? styles.navLinkActive
                  : ""
              }
              onClick={closeMenu}
              prefetch={true}
            >
              My Orders
            </Link>
          )} */}
          {/* <Link
            href="/cart"
            className={router.pathname === "/cart" ? styles.navLinkActive : ""}
            onClick={closeMenu}
            prefetch={true}
          >
            Cart
          </Link> */}
        </div>
        <div className={`${styles.drawerTopExtras}`}>
          <TopHeaderExtras variant="drawer" />
        </div>
        {isLoggedIn && (
          <div className={styles.drawerLogoutWrap}>
            <button
              type="button"
              className={styles.userSignOutBtn}
              onClick={() => {
                closeMenu();
                handleLogout();
              }}
              disabled={isLogoutLoading}
            >
              <HiOutlinePower size={18} />
              <span>{isLogoutLoading ? "Logging out..." : "Logout"}</span>
            </button>
          </div>
        )}
      </aside>
    </header>
  );
};

export default Header;
