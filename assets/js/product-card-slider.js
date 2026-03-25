(function () {
  "use strict";

  const PRODUCT_CARD_SELECTOR = ".wc-block-product-template .wc-block-product";
  const processedCards = new WeakSet();
  const productCache = new Map();
  let fetchQueue = new Set();
  let queueTimer = null;

  function parseProductId(card) {
    const rawContext = card.getAttribute("data-wp-context");

    if (!rawContext) {
      return null;
    }

    try {
      const parsedContext = JSON.parse(rawContext);
      return Number(parsedContext.productId) || null;
    } catch (error) {
      return null;
    }
  }

  async function fetchProductsByIds(productIds) {
    if (!productIds.length) {
      return;
    }

    const endpoint = new URL(
      "/wp-json/wc/store/v1/products",
      window.location.origin,
    );
    endpoint.searchParams.set("include", productIds.join(","));
    endpoint.searchParams.set("per_page", String(productIds.length));

    try {
      const response = await fetch(endpoint.toString(), {
        credentials: "same-origin",
        headers: {
          Accept: "application/json",
        },
      });

      if (!response.ok) {
        return;
      }

      const products = await response.json();

      if (!Array.isArray(products)) {
        return;
      }

      products.forEach((product) => {
        if (product && product.id) {
          productCache.set(Number(product.id), product);
        }
      });
    } catch (error) {
      // Silently fail and leave default product image in place.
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
    if (imageUrls.length < 2) {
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
      oldImage.remove();
    }

    if (overlay) {
      imageLink.insertBefore(slider, overlay);
    } else {
      imageLink.appendChild(slider);
    }

    imageContainer.classList.add("tt4-product-image-has-slider");
  }

  function enhanceCard(card) {
    if (processedCards.has(card)) {
      return;
    }

    const imageContainer = card.querySelector(
      ".wc-block-components-product-image",
    );
    const imageLink = imageContainer ? imageContainer.querySelector("a") : null;
    const sourceImage = imageLink ? imageLink.querySelector("img") : null;

    if (!imageContainer || !imageLink || !sourceImage) {
      processedCards.add(card);
      return;
    }

    const productId = parseProductId(card);
    if (!productId) {
      processedCards.add(card);
      return;
    }

    const product = productCache.get(productId);
    if (!product || !Array.isArray(product.images)) {
      return;
    }

    const imageUrls = product.images
      .map((image) => image && image.src)
      .filter(Boolean);

    createSlider(imageContainer, imageLink, sourceImage, imageUrls);
    processedCards.add(card);
  }

  function flushFetchQueue() {
    const pendingIds = Array.from(fetchQueue).filter(
      (id) => !productCache.has(id),
    );
    fetchQueue.clear();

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
    const cards = document.querySelectorAll(PRODUCT_CARD_SELECTOR);

    cards.forEach((card) => {
      if (processedCards.has(card)) {
        return;
      }

      const productId = parseProductId(card);
      if (productId && !productCache.has(productId)) {
        fetchQueue.add(productId);
      }
    });

    if (fetchQueue.size) {
      scheduleFetchQueue();
    }

    cards.forEach(enhanceCard);
  }

  function initMutationObserver() {
    const observer = new MutationObserver(function (mutations) {
      const hasAddedNodes = mutations.some(
        (mutation) => mutation.addedNodes.length > 0,
      );
      if (hasAddedNodes) {
        runEnhancements();
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      runEnhancements();
      initMutationObserver();
    });
  } else {
    runEnhancements();
    initMutationObserver();
  }
})();
