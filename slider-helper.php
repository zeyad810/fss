<?php
/**
 * مساعد إضافة صور للمنتجات - للتجربة فقط
 * استخدم هذا الملف لإضافة صور إضافية للمنتجات لاختبار السليدر
 */

// تأكد من أن هذا لا يتم تشغيله إلا في admin أو أثناء التطوير
if ( ! is_admin() && ! WP_DEBUG ) {
    return;
}

/**
 * إضافة صور عشوائية للمنتجات للتجربة
 */
function add_sample_gallery_images_to_products() {
    // صور تجريبية (يمكن استبدالها بصور حقيقية)
    $sample_images = [
        'https://via.placeholder.com/600x600/FF6B6B/FFFFFF?text=Image+1',
        'https://via.placeholder.com/600x600/4ECDC4/FFFFFF?text=Image+2',
        'https://via.placeholder.com/600x600/45B7D1/FFFFFF?text=Image+3',
        'https://via.placeholder.com/600x600/96CEB4/FFFFFF?text=Image+4',
        'https://via.placeholder.com/600x600/FFEAA7/FFFFFF?text=Image+5'
    ];

    // الحصول على جميع المنتجات
    $products = wc_get_products([
        'limit' => 10,
        'status' => 'publish'
    ]);

    echo "<h3>إضافة صور للمنتجات...</h3>\n";

    foreach ($products as $product) {
        $product_id = $product->get_id();

        // التحقق من وجود صور في المعرض
        $gallery_ids = $product->get_gallery_image_ids();

        echo "<p><strong>المنتج ID {$product_id} ({$product->get_name()}):</strong> ";

        if (count($gallery_ids) >= 2) {
            echo "لديه بالفعل " . count($gallery_ids) . " صورة - تخطي</p>\n";
            continue;
        }

        // إضافة صور للمعرض
        $new_gallery_ids = [];

        // إضافة من 2-4 صور عشوائية
        $num_images = rand(2, 4);
        for ($i = 0; $i < $num_images; $i++) {
            $image_url = $sample_images[array_rand($sample_images)];
            $attachment_id = add_image_from_url($image_url, $product_id, "Sample Image " . ($i + 1));

            if ($attachment_id) {
                $new_gallery_ids[] = $attachment_id;
            }
        }

        if (!empty($new_gallery_ids)) {
            // دمج مع الصور الموجودة إن وجدت
            $all_gallery_ids = array_merge($gallery_ids, $new_gallery_ids);
            $product->set_gallery_image_ids($all_gallery_ids);
            $product->save();

            echo "تمت إضافة " . count($new_gallery_ids) . " صورة جديدة ✅</p>\n";
        } else {
            echo "فشل في إضافة الصور ❌</p>\n";
        }
    }

    echo "<p><strong>تمت العملية! تحقق من المنتجات الآن.</strong></p>\n";
}

/**
 * إضافة صورة من URL إلى مكتبة الوسائط
 */
function add_image_from_url($image_url, $product_id = 0, $alt_text = '') {
    if (!function_exists('media_handle_upload')) {
        require_once(ABSPATH . 'wp-admin/includes/media.php');
        require_once(ABSPATH . 'wp-admin/includes/file.php');
        require_once(ABSPATH . 'wp-admin/includes/image.php');
    }

    // تحميل الصورة
    $temp_file = download_url($image_url);

    if (is_wp_error($temp_file)) {
        return false;
    }

    // معلومات الملف
    $file = [
        'name' => basename($image_url) . '.jpg',
        'type' => 'image/jpeg',
        'tmp_name' => $temp_file,
        'error' => 0,
        'size' => filesize($temp_file),
    ];

    // رفع الملف
    $attachment_id = media_handle_sideload($file, $product_id);

    // حذف الملف المؤقت
    @unlink($temp_file);

    if (is_wp_error($attachment_id)) {
        return false;
    }

    // إضافة alt text
    if ($alt_text) {
        update_post_meta($attachment_id, '_wp_attachment_image_alt', $alt_text);
    }

    return $attachment_id;
}

/**
 * عرض دالة مساعدة في admin
 */
function show_slider_helper_admin_page() {
    if (!current_user_can('manage_options')) {
        return;
    }

    echo '<div class="wrap">';
    echo '<h1>مساعد سليدر المنتجات</h1>';

    if (isset($_GET['add_images']) && $_GET['add_images'] === '1') {
        add_sample_gallery_images_to_products();
        echo '<hr>';
    }

    echo '<h2>إضافة صور تجريبية للمنتجات</h2>';
    echo '<p>هذا المساعد سيضيف صور تجريبية للمنتجات التي لا تحتوي على صور متعددة.</p>';
    echo '<p><strong>تحذير:</strong> هذا للتجربة فقط. لا تستخدمه في موقع حقيقي.</p>';

    echo '<a href="' . admin_url('admin.php?page=slider-helper&add_images=1') . '" class="button button-primary">إضافة صور تجريبية</a>';

    echo '<hr>';

    echo '<h2>التحقق من حالة السليدر</h2>';
    echo '<p><a href="' . home_url('/slider-test.html') . '" target="_blank" class="button">فتح صفحة اختبار السليدر</a></p>';

    echo '<h2>معلومات المنتجات الحالية</h2>';

    $products = wc_get_products(['limit' => 10]);
    echo '<table class="wp-list-table widefat fixed striped">';
    echo '<thead><tr><th>ID</th><th>اسم المنتج</th><th>عدد الصور</th><th>السليدر</th></tr></thead><tbody>';

    foreach ($products as $product) {
        $gallery_count = count($product->get_gallery_image_ids());
        $slider_status = $gallery_count >= 2 ? '✅ سيظهر' : '❌ لن يظهر';

        echo '<tr>';
        echo '<td>' . $product->get_id() . '</td>';
        echo '<td>' . $product->get_name() . '</td>';
        echo '<td>' . $gallery_count . '</td>';
        echo '<td>' . $slider_status . '</td>';
        echo '</tr>';
    }

    echo '</tbody></table>';
    echo '</div>';
}

// إضافة صفحة في admin (للتجربة فقط)
if (is_admin()) {
    add_action('admin_menu', function() {
        add_options_page(
            'مساعد سليدر المنتجات',
            'مساعد السليدر',
            'manage_options',
            'slider-helper',
            'show_slider_helper_admin_page'
        );
    });
}

/**
 * دالة للأستعلام السريع عن المنتجات
 */
function check_products_slider_status() {
    $products = wc_get_products(['limit' => -1]);
    $results = [];

    foreach ($products as $product) {
        $results[] = [
            'id' => $product->get_id(),
            'name' => $product->get_name(),
            'images_count' => count($product->get_gallery_image_ids()),
            'will_show_slider' => count($product->get_gallery_image_ids()) >= 2
        ];
    }

    return $results;
}

// مثال على الاستخدام:
// $status = check_products_slider_status();
// foreach ($status as $product) {
//     echo "Product {$product['id']}: {$product['images_count']} images - " .
//          ($product['will_show_slider'] ? 'Will show slider' : 'No slider') . "\n";
// }
?>