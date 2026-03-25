/**
 * WooCommerce Product Image Swiper Integration
 * Uses Swiper.js library for advanced product image galleries
 */

(function () {
  "use strict";

  // Configuration
  const CONFIG = {
    productSelector: ".wc-block-product-template .wc-block-product",
    imageContainerSelector: ".wc-block-components-product-image",
    apiEndpoint: "/wp-json/wc/store/v1/products",
    swiperClass: "wc-product-swiper",
    debugMode: true,
  };

  // Cache and state management
  const processedProducts = new WeakSet();
  const productCache = new Map();
  let fetchQueue = new Set();
  let queueTimer = null;

  /**
   * Debug logging
   */
  function debugLog(message, data = null) {
    if (CONFIG.debugMode) {
      console.log("[WC Swiper]", message, data || "");
    }
  }

  /**
   * Extract product ID from WooCommerce block context
   */
  function getProductId(productCard) {
    const contextData = productCard.getAttribute("data-wp-context");

    if (!contextData) {
      debugLog("No context data found");
      return null;
    }

    try {
      const context = JSON.parse(contextData);
      const productId = parseInt(context.productId);
      debugLog("Extracted product ID:", productId);
      return productId || null;
    } catch (error) {
      debugLog("Error parsing context:", error);
      return null;
    }
  }

  /**
   * Fetch product data from WooCommerce API
   */
  async function fetchProductData(productIds) {
    if (!productIds.length) return;

    const url = new URL(CONFIG.apiEndpoint, window.location.origin);
    url.searchParams.set("include", productIds.join(","));
    url.searchParams.set("per_page", productIds.length.toString());

    debugLog("Fetching products from API:", url.toString());

    try {
      const response = await fetch(url.toString(), {
        credentials: "same-origin",
        headers: { Accept: "application/json" },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const products = await response.json();
      debugLog("API Response:", products);

      if (Array.isArray(products)) {
        products.forEach((product) => {
          if (product && product.id) {
            productCache.set(product.id, product);
            debugLog(
              `Cached product ${product.id} with ${product.images?.length || 0} images`,
            );
          }
        });
      }
    } catch (error) {
      debugLog("API fetch error:", error);
    }
  }

  /**
   * Create Swiper HTML structure
   */
  function createSwiperHTML(images, productId) {
    const swiperContainer = document.createElement("div");
    swiperContainer.className = `swiper ${CONFIG.swiperClass}`;
    swiperContainer.setAttribute("data-product-id", productId);

    const swiperWrapper = document.createElement("div");
    swiperWrapper.className = "swiper-wrapper";

    // Create slides for each image
    images.forEach((image, index) => {
      const slide = document.createElement("div");
      slide.className = "swiper-slide";

      const img = document.createElement("img");
      img.src = image.src;
      img.alt = image.alt || `Product image ${index + 1}`;
      img.loading = index === 0 ? "eager" : "lazy";
      img.decoding = "async";

      slide.appendChild(img);
      swiperWrapper.appendChild(slide);
    });

    swiperContainer.appendChild(swiperWrapper);

    // Add navigation buttons
    const prevButton = document.createElement("div");
    prevButton.className = "swiper-button-prev";

    const nextButton = document.createElement("div");
    nextButton.className = "swiper-button-next";

    swiperContainer.appendChild(prevButton);
    swiperContainer.appendChild(nextButton);

    // Add pagination
    const pagination = document.createElement("div");
    pagination.className = "swiper-pagination";
    swiperContainer.appendChild(pagination);

    debugLog("Created Swiper HTML structure");
    return swiperContainer;
  }

  /**
   * Initialize Swiper instance
   */
  function initializeSwiper(swiperElement, productId) {
    if (!window.Swiper) {
      debugLog("Swiper.js not loaded!");
      return null;
    }

    const swiperConfig = {
      // Basic setup
      loop: true,
      centeredSlides: true,
      grabCursor: true,

      // Responsive breakpoints
      breakpoints: {
        320: {
          slidesPerView: 1,
          spaceBetween: 10,
        },
        768: {
          slidesPerView: 1,
          spaceBetween: 15,
        },
        1024: {
          slidesPerView: 1,
          spaceBetween: 20,
        },
      },

      // Navigation
      navigation: {
        nextEl: ".swiper-button-next",
        prevEl: ".swiper-button-prev",
      },

      // Pagination
      pagination: {
        el: ".swiper-pagination",
        clickable: true,
        type: "bullets",
      },

      // Touch/Mouse
      touchRatio: 1,
      touchAngle: 45,
      simulateTouch: true,

      // Performance
      watchOverflow: true,
      observer: true,
      observeParents: true,

      // Effects (optional - can be changed)
      effect: "slide",

      // Auto height
      autoHeight: false,

      // Events
      on: {
        init: function () {
          debugLog(`Swiper initialized for product ${productId}`);
        },
        slideChange: function () {
          debugLog(
            `Slide changed to ${this.activeIndex} for product ${productId}`,
          );
        },
      },
    };

    try {
      const swiper = new Swiper(swiperElement, swiperConfig);
      debugLog(`Swiper created successfully for product ${productId}`);
      return swiper;
    } catch (error) {
      debugLog("Error creating Swiper:", error);
      return null;
    }
  }

  /**
   * Create product image slider
   */
  function createProductSlider(productCard) {
    if (processedProducts.has(productCard)) {
      debugLog("Product already processed");
      return;
    }

    const imageContainer = productCard.querySelector(
      CONFIG.imageContainerSelector,
    );
    if (!imageContainer) {
      debugLog("No image container found");
      processedProducts.add(productCard);
      return;
    }

    const productId = getProductId(productCard);
    if (!productId) {
      debugLog("No product ID found");
      processedProducts.add(productCard);
      return;
    }

    const product = productCache.get(productId);
    if (!product) {
      debugLog(`Product ${productId} not in cache`);
      return;
    }

    const images = product.images || [];
    debugLog(`Product ${productId} has ${images.length} images`);

    if (images.length < 2) {
      debugLog("Not enough images for slider");
      processedProducts.add(productCard);
      return;
    }

    // Remove existing image
    const existingImage = imageContainer.querySelector("img");
    const imageLink = imageContainer.querySelector("a");

    if (!imageLink) {
      debugLog("No image link found");
      processedProducts.add(productCard);
      return;
    }

    // Create Swiper
    const swiperContainer = createSwiperHTML(images, productId);

    // Replace content but keep the link functionality
    if (existingImage) existingImage.remove();

    // Insert Swiper before any overlay content
    const overlay = imageLink.querySelector(
      ".wc-block-components-product-image__inner-container",
    );
    if (overlay) {
      imageLink.insertBefore(swiperContainer, overlay);
    } else {
      imageLink.appendChild(swiperContainer);
    }

    // Initialize Swiper
    const swiper = initializeSwiper(swiperContainer, productId);

    if (swiper) {
      // Mark as processed
      processedProducts.add(productCard);
      imageContainer.classList.add("has-product-swiper");
      debugLog(`Successfully created slider for product ${productId}`);
    }
  }

  /**
   * Process fetch queue
   */
  function processFetchQueue() {
    const pendingIds = Array.from(fetchQueue).filter(
      (id) => !productCache.has(id),
    );
    fetchQueue.clear();

    if (pendingIds.length > 0) {
      debugLog("Processing fetch queue:", pendingIds);
      return fetchProductData(pendingIds);
    }

    return Promise.resolve();
  }

  /**
   * Schedule queue processing
   */
  function scheduleFetch() {
    if (queueTimer) return;

    queueTimer = setTimeout(async () => {
      queueTimer = null;
      await processFetchQueue();
      initializeAllSliders();
    }, 100);
  }

  /**
   * Initialize sliders for all products
   */
  function initializeAllSliders() {
    const productCards = document.querySelectorAll(CONFIG.productSelector);
    debugLog(`Processing ${productCards.length} product cards`);

    productCards.forEach((card) => {
      if (!processedProducts.has(card)) {
        const productId = getProductId(card);

        if (productId && !productCache.has(productId)) {
          fetchQueue.add(productId);
        }
      }
    });

    // Process fetch queue if needed
    if (fetchQueue.size > 0) {
      debugLog(`Scheduling fetch for ${fetchQueue.size} products`);
      scheduleFetch();
    }

    // Create sliders for cached products
    productCards.forEach(createProductSlider);
  }

  /**
   * Setup mutation observer for dynamic content
   */
  function setupObserver() {
    const observer = new MutationObserver((mutations) => {
      const hasNewNodes = mutations.some(
        (mutation) => mutation.addedNodes.length > 0,
      );

      if (hasNewNodes) {
        debugLog("DOM changes detected, reinitializing sliders");
        setTimeout(initializeAllSliders, 100);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    debugLog("Mutation observer setup complete");
  }

  /**
   * Initialize everything when DOM is ready
   */
  function init() {
    debugLog("WooCommerce Product Swiper initializing...");

    if (!window.Swiper) {
      debugLog("ERROR: Swiper.js library not found!");
      return;
    }

    initializeAllSliders();
    setupObserver();

    debugLog("WooCommerce Product Swiper initialization complete");
  }

  // Start when DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Expose some functions for debugging
  window.WCSwiper = {
    reinitialize: initializeAllSliders,
    cache: productCache,
    config: CONFIG,
    debugLog,
  };
})();
