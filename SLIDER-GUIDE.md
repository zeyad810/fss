# دليل سليدر صور المنتجات - WordPress Twenty Twenty-Four

## نظرة عامة

تم إعداد سليدر صور المنتجات في ثيم Twenty Twenty-Four لعرض صور المنتجات المتعددة بشكل تفاعلي وجذاب.

## المتطلبات

### 1. ملفات النظام المطلوبة ✅

- **JavaScript**: `assets/js/product-card-slider-debug.js` (مع debugging)
- **CSS**: موجود في `style.css` (من السطر 23)
- **PHP**: تم إدراج الكود في `functions.php` (السطر 214-228)

### 2. متطلبات WooCommerce

- **يجب تفعيل WooCommerce**
- **يجب تفعيل WooCommerce REST API**
- **المنتج يجب أن يحتوي على أكثر من صورة واحدة**

## كيفية إضافة صور متعددة للمنتجات

### خطوات إضافة صور في WooCommerce:

1. **الدخول إلى لوحة تحكم WordPress**
2. **انتقل إلى Products > All Products**
3. **اختر المنتج المراد تعديله**
4. **في قسم Product Gallery:**
   - انقر على "Add product gallery images"
   - اختر عدة صور (2 أو أكثر)
   - احفظ المنتج

### مثال على منتج يحتوي على صور متعددة:

- **المنتج ID 51** لديه 3 صور وسيظهر فيه السليدر
- **المنتجات التي لها صورة واحدة فقط** لن يظهر فيها السليدر

## كيفية عمل السليدر

### التشغيل التلقائي:

1. **الكشف التلقائي**: يكشف النظام تلقائياً عن منتجات WooCommerce
2. **جلب البيانات**: يستخدم WooCommerce REST API لجلب صور المنتج
3. **إنشاء السليدر**: إذا كان المنتج يحتوي على أكثر من صورة واحدة
4. **التحكم التفاعلي**: أسهم تنقل ونقاط للانتقال بين الصور

### مميزات السليدر:

- ✅ **تنقل بالأسهم**: أسهم يسار ويمين
- ✅ **نقاط التنقل**: نقاط في الأسفل لكل صورة
- ✅ **انتقال سلس**: حركة أنيقة بين الصور
- ✅ **تصميم متجاوب**: يعمل على جميع الأحجام
- ✅ **سهولة الوصول**: تسميات ARIA للقارئات

## الاختبار والتحقق

### 1. صفحة الاختبار

افتح الرابط التالي في المتصفح:

```
http://wpz.local/slider-test.html
```

### 2. فحص Developer Tools

1. **اضغط F12** لفتح Developer Tools
2. **انتقل إلى Console**
3. **ابحث عن رسائل تبدأ بـ `[Product Slider]`**

### 3. رسائل التشخيص المتوقعة:

```
[Product Slider] Script loaded
[Product Slider] Document ready, starting immediately
[Product Slider] Running enhancements
[Product Slider] Found cards: 3
[Product Slider] Product ID: 51
[Product Slider] Adding to fetch queue: 51
[Product Slider] Scheduling fetch queue: 1 items
[Product Slider] Fetching products: [51]
[Product Slider] Creating slider with images: 3
[Product Slider] Slider created successfully
```

## استكشاف الأخطاء

### مشكلة: لا يظهر السليدر

#### 1. تحقق من صور المنتج:

```
http://wpz.local/wp-json/wc/store/v1/products?include=51
```

- يجب أن يحتوي `images` على أكثر من صورة واحدة

#### 2. تحقق من تحميل JavaScript:

- افتح Developer Tools > Network
- ابحث عن `product-card-slider-debug.js`
- يجب أن يكون Status Code: 200

#### 3. تحقق من رسائل الخطأ:

- افتح Developer Tools > Console
- ابحث عن رسائل خطأ حمراء

#### 4. تحقق من بنية HTML:

- يجب وجود عنصر بالـ class: `.wc-block-product-template .wc-block-product`
- يجب وجود `data-wp-context` مع productId

### مشكلة: JavaScript لا يتم تحميله

#### تحقق من functions.php:

```php
function twentytwentyfour_enqueue_product_card_slider() {
    wp_enqueue_script(
        'twentytwentyfour-product-card-slider',
        get_parent_theme_file_uri( 'assets/js/product-card-slider-debug.js' ),
        array(),
        wp_get_theme( get_template() )->get( 'Version' ),
        true
    );
}
add_action( 'wp_enqueue_scripts', 'twentytwentyfour_enqueue_product_card_slider' );
```

### مشكلة: CSS لا يعمل

#### تحقق من وجود CSS في style.css:

```css
.tt4-product-slider {
  position: relative;
  aspect-ratio: 1 / 1;
  overflow: hidden;
  background: #f7f7f7;
}
```

## الملفات المهمة

### 1. ملف JavaScript الرئيسي:

```
/wp-content/themes/twentytwentyfour/assets/js/product-card-slider-debug.js
```

### 2. ملف CSS:

```
/wp-content/themes/twentytwentyfour/style.css
```

### 3. ملف إعدادات PHP:

```
/wp-content/themes/twentytwentyfour/functions.php
```

### 4. صفحة الاختبار:

```
/slider-test.html
```

## تخصيص السليدر

### لتغيير سرعة الانتقال:

في `style.css`، عدل:

```css
.tt4-product-slider__track {
  transition: transform 0.3s ease; /* غير 0.3s للسرعة المرغوبة */
}
```

### لتغيير شكل الأسهم:

في `product-card-slider-debug.js`، عدل:

```javascript
prevButton.innerHTML = "&#10094;"; /* رمز السهم الأيسر */
nextButton.innerHTML = "&#10095;"; /* رمز السهم الأيمن */
```

### لتغيير موضع النقاط:

في `style.css`، عدل:

```css
.tt4-product-slider__dots {
  bottom: 0.6rem; /* المسافة من الأسفل */
}
```

## نصائح للأداء

1. **استخدم صور محسنة** (WebP أفضل)
2. **لا تضع أكثر من 5-6 صور لكل منتج**
3. **أحجام الصور المناسبة**: 800x800 بكسل كحد أقصى
4. **ضغط الصور** قبل الرفع

## الدعم والمساعدة

إذا واجهت مشاكل:

1. **راجع رسائل Console** للأخطاء
2. **تأكد من تفعيل WooCommerce**
3. **تأكد من وجود REST API**
4. **تحقق من صور المنتجات**

---

**آخر تحديث:** مارس 2026
**الإصدار:** 1.0
**التوافق:** WordPress 6.0+, WooCommerce 5.0+
