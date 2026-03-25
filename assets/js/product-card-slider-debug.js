(function () {
  "use strict";

  console.log("[Product Slider] Script loaded");

  const PRODUCT_CARD_SELECTOR = ".wc-block-product-template .wc-block-product";
  const processedCards = new WeakSet();
  const productCache = new Map();
  let fetchQueue = new Set();
  let queueTimer = null;

  function parseProductId(card) {
    const rawContext = card.getAttribute("data-wp-context");
    console.log("[Product Slider] Raw context:", rawContext);

    if (!rawContext) {
      console.log("[Product Slider] No context found");
      return null;
    }

    try {
      const parsedContext = JSON.parse(rawContext);
      console.log("[Product Slider] Parsed context:", parsedContext);
      const productId = Number(parsedContext.productId) || null;
      console.log("[Product Slider] Product ID:", productId);
      return productId;
    } catch (error) {
      console.error("[Product Slider] Error parsing context:", error);
      return null;
    }
  }

  async function fetchProductsByIds(productIds) {
    console.log("[Product Slider] Fetching products:", productIds);

    if (!productIds.length) {
      return;
    }

    const endpoint = new URL(
      "/wp-json/wc/store/v1/products",
      window.location.origin,
    );
    endpoint.searchParams.set("include", productIds.join(","));
    endpoint.searchParams.set("per_page", String(productIds.length));

    console.log("[Product Slider] API endpoint:", endpoint.toString());

    try {
      const response = await fetch(endpoint.toString(), {
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
        },
      });

      console.log("[Product Slider] API response status:", response.status);

      if (!response.ok) {
        console.error("[Product Slider] API response not ok");
        return;
      }

      const products = await response.json();
      console.log("[Product Slider] API response data:", products);

      if (!Array.isArray(products)) {
        console.error("[Product Slider] Products is not array");
        return;
      }

      products.forEach((product) => {
        if (product && product.id) {
          console.log(
            "[Product Slider] Caching product:",
            product.id,
            "Images:",
            product.images?.length || 0,
          );
          productCache.set(Number(product.id), product);
        }
      });
    } catch (error) {
      console.error("[Product Slider] Fetch error:", error);
    }
  }

  function buildSlideImage(sourceImage, newSource) {
    const cloned = sourceImage.cloneNode(false);
    cloned.src = newSource;
    cloned.removeAttribute("srcset");
    cloned.removeAttribute("sizes");
    cloned.loading = "lazy";
    cloned.decoding = "async";
    return cloned;
  }

  function updateSliderPosition(slider, index) {
    const track = slider.querySelector(".tt4-product-slider__track");
    const dots = slider.querySelectorAll(".tt4-product-slider__dot");
    const totalSlides = Number(slider.getAttribute("data-total") || "1");
    const currentIndex = ((index % totalSlides) + totalSlides) % totalSlides;

    slider.setAttribute("data-current", String(currentIndex));
    track.style.transform = "translateX(-" + currentIndex * 100 + "%)";

    dots.forEach((dot, dotIndex) => {
      dot.setAttribute(
        "aria-current",
        dotIndex === currentIndex ? "true" : "false",
      );
    });
  }

  function createSlider(imageContainer, imageLink, sourceImage, imageUrls) {
    console.log(
      "[Product Slider] Creating slider with images:",
      imageUrls.length,
      imageUrls,
    );

    if (imageUrls.length < 2) {
      console.log("[Product Slider] Not enough images for slider");
      return;
    }

    const slider = document.createElement("div");
    slider.className = "tt4-product-slider";
    slider.setAttribute("data-current", "0");
    slider.setAttribute("data-total", String(imageUrls.length));

    const track = document.createElement("div");
    track.className = "tt4-product-slider__track";

    imageUrls.forEach((url) => {
      const slide = document.createElement("span");
      slide.className = "tt4-product-slider__slide";
      slide.appendChild(buildSlideImage(sourceImage, url));
      track.appendChild(slide);
    });

    const prevButton = document.createElement("button");
    prevButton.type = "button";
    prevButton.className =
      "tt4-product-slider__nav tt4-product-slider__nav--prev";
    prevButton.setAttribute("aria-label", "Previous product image");
    prevButton.innerHTML = "&#10094;";

    const nextButton = document.createElement("button");
    nextButton.type = "button";
    nextButton.className =
      "tt4-product-slider__nav tt4-product-slider__nav--next";
    nextButton.setAttribute("aria-label", "Next product image");
    nextButton.innerHTML = "&#10095;";

    const dots = document.createElement("div");
    dots.className = "tt4-product-slider__dots";

    imageUrls.forEach((_, index) => {
      const dot = document.createElement("button");
      dot.type = "button";
      dot.className = "tt4-product-slider__dot";
      dot.setAttribute("aria-label", "Show image " + (index + 1));
      dot.setAttribute("aria-current", index === 0 ? "true" : "false");
      dot.addEventListener("click", function (event) {
        event.preventDefault();
        event.stopPropagation();
        updateSliderPosition(slider, index);
      });
      dots.appendChild(dot);
    });

    prevButton.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      const current = Number(slider.getAttribute("data-current") || "0");
      updateSliderPosition(slider, current - 1);
    });

    nextButton.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      const current = Number(slider.getAttribute("data-current") || "0");
      updateSliderPosition(slider, current + 1);
    });

    slider.appendChild(track);
    slider.appendChild(prevButton);
    slider.appendChild(nextButton);
    slider.appendChild(dots);

    const overlay = imageLink.querySelector(
      ".wc-block-components-product-image__inner-container",
    );
    const oldImage = imageLink.querySelector("img");

    if (oldImage) {
      console.log("[Product Slider] Removing old image");
      oldImage.remove();
    }

    if (overlay) {
      imageLink.insertBefore(slider, overlay);
    } else {
      imageLink.appendChild(slider);
    }

    imageContainer.classList.add("tt4-product-image-has-slider");
    console.log("[Product Slider] Slider created successfully");
  }

  function enhanceCard(card) {
    console.log("[Product Slider] Enhancing card:", card);

    if (processedCards.has(card)) {
      console.log("[Product Slider] Card already processed");
      return;
    }

    const imageContainer = card.querySelector(
      ".wc-block-components-product-image",
    );
    const imageLink = imageContainer ? imageContainer.querySelector("a") : null;
    const sourceImage = imageLink ? imageLink.querySelector("img") : null;

    console.log("[Product Slider] Elements found:", {
      imageContainer: !!imageContainer,
      imageLink: !!imageLink,
      sourceImage: !!sourceImage,
    });

    if (!imageContainer || !imageLink || !sourceImage) {
      console.log("[Product Slider] Missing elements, marking as processed");
      processedCards.add(card);
      return;
    }

    const productId = parseProductId(card);
    if (!productId) {
      console.log("[Product Slider] No product ID found, marking as processed");
      processedCards.add(card);
      return;
    }

    const product = productCache.get(productId);
    console.log("[Product Slider] Product from cache:", product);

    if (!product || !Array.isArray(product.images)) {
      console.log("[Product Slider] Product not in cache or no images array");
      return;
    }

    const imageUrls = product.images
      .map((image) => image && image.src)
      .filter(Boolean);

    console.log("[Product Slider] Image URLs:", imageUrls);

    createSlider(imageContainer, imageLink, sourceImage, imageUrls);
    processedCards.add(card);
  }

  function flushFetchQueue() {
    const pendingIds = Array.from(fetchQueue).filter(
      (id) => !productCache.has(id),
    );
    fetchQueue.clear();

    console.log("[Product Slider] Flushing queue, pending IDs:", pendingIds);

    if (!pendingIds.length) {
      return Promise.resolve();
    }

    return fetchProductsByIds(pendingIds);
  }

  function scheduleFetchQueue() {
    if (queueTimer) {
      return;
    }

    queueTimer = window.setTimeout(async function () {
      queueTimer = null;
      await flushFetchQueue();
      runEnhancements();
    }, 50);
  }

  function runEnhancements() {
    console.log("[Product Slider] Running enhancements");

    const cards = document.querySelectorAll(PRODUCT_CARD_SELECTOR);
    console.log("[Product Slider] Found cards:", cards.length);

    cards.forEach((card) => {
      if (processedCards.has(card)) {
        return;
      }

      const productId = parseProductId(card);
      if (productId && !productCache.has(productId)) {
        console.log("[Product Slider] Adding to fetch queue:", productId);
        fetchQueue.add(productId);
      }
    });

    if (fetchQueue.size) {
      console.log(
        "[Product Slider] Scheduling fetch queue:",
        fetchQueue.size,
        "items",
      );
      scheduleFetchQueue();
    }

    cards.forEach(enhanceCard);
  }

  function initMutationObserver() {
    console.log("[Product Slider] Initializing mutation observer");

    const observer = new MutationObserver(function (mutations) {
      const hasAddedNodes = mutations.some(
        (mutation) => mutation.addedNodes.length > 0,
      );
      if (hasAddedNodes) {
        console.log("[Product Slider] DOM changed, running enhancements");
        runEnhancements();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  if (document.readyState === "loading") {
    console.log("[Product Slider] Document loading, adding event listener");
    document.addEventListener("DOMContentLoaded", function () {
      console.log("[Product Slider] DOM loaded, starting");
      runEnhancements();
      initMutationObserver();
    });
  } else {
    console.log("[Product Slider] Document ready, starting immediately");
    runEnhancements();
    initMutationObserver();
  }
})();
