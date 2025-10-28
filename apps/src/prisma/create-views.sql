-- File: create-views.sql
-- Jalankan file ini di MySQL client atau melalui migration tool

-- 1. Drop views jika sudah ada (untuk update)
DROP VIEW IF EXISTS vw_stock_current;
DROP VIEW IF EXISTS vw_sales_transactions;
DROP VIEW IF EXISTS vw_sale_items_detail;
DROP VIEW IF EXISTS vw_purchase_transactions;
DROP VIEW IF EXISTS vw_stock_opname_summary;
DROP VIEW IF EXISTS vw_stock_opname_details;
DROP VIEW IF EXISTS vw_stock_movement;
DROP VIEW IF EXISTS vw_stock_value_report;

-- 2. Create views (gunakan SQL yang sudah saya berikan sebelumnya)
-- [Copy semua SQL CREATE VIEW statements dari jawaban sebelumnya di sini]

-- 1. View Stok Barang (Current Stock) - DIPERBAIKI
CREATE VIEW vw_stock_current AS
SELECT 
    CONCAT('sc_', sid.id) as id,  -- Tambahkan ID unique
    sid.stock_item_id,
    si.code as stock_item_code,
    si.item_type_id,
    mit.name as item_type_name,
    si.kadar_id,
    mk.code as kadar_code,
    mk.rate as kadar_rate,
    sid.barcode,
    sid.model,
    sid.image_url,
    sid.status,
    sid.weight,
    sid.quantity as current_quantity,
    sid.created_at,
    sid.updated_at,
    (SELECT COALESCE(SUM(sid2.quantity), 0) 
     FROM stock_inbound_detail sid2 
     WHERE sid2.stock_item_id = sid.stock_item_id 
     AND sid2.deleted_at IS NULL) as total_inbound_quantity,
    (SELECT COALESCE(SUM(sod.quantity), 0) 
     FROM stock_outbound_details sod 
     WHERE sod.stock_item_id = sid.stock_item_id 
     AND sod.deleted_at IS NULL) as total_outbound_quantity,
    ((SELECT COALESCE(SUM(sid2.quantity), 0) 
      FROM stock_inbound_detail sid2 
      WHERE sid2.stock_item_id = sid.stock_item_id 
      AND sid2.deleted_at IS NULL) 
     - 
     (SELECT COALESCE(SUM(sod.quantity), 0) 
      FROM stock_outbound_details sod 
      WHERE sod.stock_item_id = sid.stock_item_id 
      AND sod.deleted_at IS NULL)) as available_quantity
FROM stock_inbound_detail sid
INNER JOIN stock_items si ON sid.stock_item_id = si.id
INNER JOIN master_item_types mit ON si.item_type_id = mit.id
INNER JOIN master_kadar mk ON si.kadar_id = mk.id
WHERE sid.deleted_at IS NULL
AND si.deleted_at IS NULL;

-- 2. View Transaksi Penjualan - DIPERBAIKI
CREATE VIEW vw_sales_transactions AS
SELECT 
    CONCAT('st_', s.id) as id,  -- Tambahkan ID unique
    s.code as sale_code,
    s.date,
    s.total_price,
    s.discount,
    (s.total_price - s.discount) as net_total,
    s.created_at,
    s.updated_at,
    c.id as customer_id,
    c.name as customer_name,
    c.phone as customer_phone,
    c.no_member as customer_member_id,
    mct.name as customer_type,
    u.id as user_id,
    u.name as user_name,
    ms.name as status_name,
    (SELECT COUNT(*) FROM sale_items si WHERE si.sale_id = s.id AND si.deleted_at IS NULL) as total_items,
    (SELECT COALESCE(SUM(si.quantity), 0) FROM sale_items si WHERE si.sale_id = s.id AND si.deleted_at IS NULL) as total_quantity,
    CASE 
        WHEN s.total_price <= 0 THEN 'paid'
        WHEN EXISTS (SELECT 1 FROM receivables r WHERE r.customer_id = s.customer_id AND r.status = 'unpaid') THEN 'partial'
        ELSE 'unpaid'
    END as payment_status
FROM sales s
LEFT JOIN customers c ON s.customer_id = c.id
LEFT JOIN master_customer_types mct ON c.type_id = mct.id
LEFT JOIN users u ON s.user_id = u.id
LEFT JOIN master_statuses ms ON s.status_id = ms.id
WHERE s.deleted_at IS NULL;

-- 3. View Detail Item Penjualan - DIPERBAIKI
CREATE VIEW vw_sale_items_detail AS
SELECT 
    CONCAT('si_', si.id) as id,  -- Tambahkan ID unique
    si.sale_id,
    s.code as sale_code,
    s.date as sale_date,
    si.stock_inbound_detail_id,
    sid.barcode,
    sid.model,
    sid.weight,
    si.quantity,
    si.price,
    si.cutting_fee,
    si.subtotal,
    sit.name as item_type,
    mk.code as kadar_code,
    mk.rate as kadar_rate,
    c.name as customer_name,
    c.phone as customer_phone,
    u.name as sales_person
FROM sale_items si
INNER JOIN sales s ON si.sale_id = s.id
INNER JOIN stock_inbound_detail sid ON si.stock_inbound_detail_id = sid.id
INNER JOIN stock_items sti ON sid.stock_item_id = sti.id
INNER JOIN master_item_types sit ON sti.item_type_id = sit.id
INNER JOIN master_kadar mk ON sti.kadar_id = mk.id
LEFT JOIN customers c ON s.customer_id = c.id
LEFT JOIN users u ON s.user_id = u.id
WHERE si.deleted_at IS NULL 
AND s.deleted_at IS NULL 
AND sid.deleted_at IS NULL;

-- 4. View Pembelian - DIPERBAIKI
CREATE VIEW vw_purchase_transactions AS
SELECT 
    CONCAT('pt_', p.id) as id,  -- Tambahkan ID unique
    p.code as purchase_code,
    p.date,
    p.created_at,
    p.updated_at,
    mpt.name as purchase_type,
    u.id as user_id,
    u.name as user_name,
    (SELECT COUNT(*) FROM purchase_items pi WHERE pi.purchase_id = p.id AND pi.deleted_at IS NULL) as total_items,
    (SELECT COALESCE(SUM(pi.quantity), 0) FROM purchase_items pi WHERE pi.purchase_id = p.id AND pi.deleted_at IS NULL) as total_quantity,
    (SELECT COALESCE(SUM(pi.weight), 0) FROM purchase_items pi WHERE pi.purchase_id = p.id AND pi.deleted_at IS NULL) as total_weight,
    (SELECT COALESCE(SUM(pi.price * pi.quantity), 0) FROM purchase_items pi WHERE pi.purchase_id = p.id AND pi.deleted_at IS NULL) as total_amount,
    CASE 
        WHEN pc.id IS NOT NULL THEN 'cancelled'
        ELSE 'active'
    END as status
FROM purchases p
LEFT JOIN master_purchase_type mpt ON p.purchase_type_id = mpt.id
LEFT JOIN users u ON p.created_by_id = u.id
LEFT JOIN purchase_cancellations pc ON p.id = pc.purchase_id
WHERE p.deleted_at IS NULL;

-- 5. View Stok Opname Summary - DIPERBAIKI
CREATE VIEW vw_stock_opname_summary AS
SELECT 
    CONCAT('sos_', so.id) as id,  -- Tambahkan ID unique
    so.code as opname_code,
    so.date,
    so.status,
    so.total_quantity as system_quantity,
    so.total_weight as system_weight,
    so.actual_total_quantity,
    so.actual_total_weight,
    (so.actual_total_quantity - so.total_quantity) as quantity_variance,
    (so.actual_total_weight - so.total_weight) as weight_variance,
    so.adjustment_required,
    so.adjustment_requested,
    so.adjustment_approved,
    so.approved_at,
    so.created_at,
    creator.name as created_by,
    approver.name as approved_by,
    (SELECT COUNT(*) FROM stock_opname_details sod WHERE sod.stock_opname_id = so.id AND sod.deleted_at IS NULL) as total_items_count,
    (SELECT COUNT(*) FROM stock_opname_details sod WHERE sod.stock_opname_id = so.id AND sod.actual_quantity IS NOT NULL AND sod.deleted_at IS NULL) as counted_items,
    (SELECT COUNT(*) FROM stock_opname_corrections soc WHERE soc.stock_opname_id = so.id AND soc.deleted_at IS NULL) as correction_requests
FROM stock_opnames so
LEFT JOIN users creator ON so.created_by_id = creator.id
LEFT JOIN users approver ON so.approved_by_id = approver.id
WHERE so.deleted_at IS NULL;

-- 6. View Detail Stok Opname - DIPERBAIKI
CREATE VIEW vw_stock_opname_details AS
SELECT 
    CONCAT('sod_', sod.id) as id,  -- Tambahkan ID unique
    sod.stock_opname_id,
    so.code as opname_code,
    so.date as opname_date,
    sod.stock_item_id,
    si.code as stock_item_code,
    mit.name as item_type,
    mk.code as kadar_code,
    mk.rate as kadar_rate,
    sod.system_quantity,
    sod.system_weight,
    sod.actual_quantity,
    sod.actual_weight,
    sod.variance,
    (sod.actual_quantity - sod.system_quantity) as quantity_variance,
    (sod.actual_weight - sod.system_weight) as weight_variance,
    CASE 
        WHEN sod.actual_quantity IS NULL THEN 'not_counted'
        WHEN sod.actual_quantity = sod.system_quantity AND sod.actual_weight = sod.system_weight THEN 'matched'
        ELSE 'variance'
    END as counting_status,
    sod.notes,
    sod.input_at,
    input_user.name as input_by,
    CASE 
        WHEN EXISTS (SELECT 1 FROM stock_opname_correction_details socd 
                    INNER JOIN stock_opname_corrections soc ON socd.correction_id = soc.id 
                    WHERE socd.detail_id = sod.id AND soc.status = 'pending') THEN 'correction_pending'
        WHEN EXISTS (SELECT 1 FROM stock_opname_correction_details socd 
                    INNER JOIN stock_opname_corrections soc ON socd.correction_id = soc.id 
                    WHERE socd.detail_id = sod.id AND soc.status = 'approved') THEN 'correction_approved'
        WHEN EXISTS (SELECT 1 FROM stock_opname_correction_details socd 
                    INNER JOIN stock_opname_corrections soc ON socd.correction_id = soc.id 
                    WHERE socd.detail_id = sod.id AND soc.status = 'rejected') THEN 'correction_rejected'
        ELSE 'no_correction'
    END as correction_status
FROM stock_opname_details sod
INNER JOIN stock_opnames so ON sod.stock_opname_id = so.id
INNER JOIN stock_items si ON sod.stock_item_id = si.id
INNER JOIN master_item_types mit ON si.item_type_id = mit.id
INNER JOIN master_kadar mk ON si.kadar_id = mk.id
LEFT JOIN users input_user ON sod.input_by_id = input_user.id
WHERE sod.deleted_at IS NULL 
AND so.deleted_at IS NULL;

-- 7. View Stok Movement - DIPERBAIKI
CREATE VIEW vw_stock_movement AS
SELECT 
    CONCAT('sm_', si.id, '_in') as id,  -- Tambahkan ID unique
    'inbound' as movement_type,
    si.id as transaction_id,
    si.code as transaction_code,
    si.date,
    sid.stock_item_id,
    si.item_type_id,
    mit.name as item_type,
    sid.quantity,
    sid.weight,
    sid.created_at,
    creator.name as created_by,
    supplier.name as supplier_name
FROM stock_inbound si
INNER JOIN stock_inbound_detail sid ON si.id = sid.stock_inbound_id
INNER JOIN master_item_input_types mit ON si.item_input_type_id = mit.id
INNER JOIN users creator ON si.created_by_id = creator.id
LEFT JOIN master_suppliers supplier ON si.supplier_id = supplier.id
WHERE si.deleted_at IS NULL AND sid.deleted_at IS NULL

UNION ALL

SELECT 
    CONCAT('sm_', so.id, '_out') as id,  -- Tambahkan ID unique
    'outbound' as movement_type,
    so.id as transaction_id,
    so.code as transaction_code,
    so.date,
    sod.stock_item_id,
    sti.item_type_id,
    mit.name as item_type,
    -sod.quantity as quantity,
    -sod.weight as weight,
    so.created_at,
    creator.name as created_by,
    NULL as supplier_name
FROM stock_outbound so
INNER JOIN stock_outbound_details sod ON so.id = sod.outbound_id
INNER JOIN stock_items sti ON sod.stock_item_id = sti.id
INNER JOIN master_item_types mit ON sti.item_type_id = mit.id
INNER JOIN users creator ON so.created_by_id = creator.id
WHERE so.deleted_at IS NULL AND sod.deleted_at IS NULL;

-- 8. View Stock Value Report - DIPERBAIKI
CREATE VIEW vw_stock_value_report AS
SELECT 
    CONCAT('svr_', si.id) as id,  -- Tambahkan ID unique
    si.id as stock_item_id,
    si.code as stock_item_code,
    mit.name as item_type,
    mk.code as kadar_code,
    mk.rate as kadar_rate,
    mk.price as kadar_price,
    vsc.available_quantity as current_quantity,
    vsc.weight as average_weight,
    (vsc.available_quantity * mk.price * vsc.weight) as estimated_value,
    (SELECT MAX(movement_date) 
     FROM (
         SELECT MAX(si.date) as movement_date FROM stock_inbound si 
         INNER JOIN stock_inbound_detail sid ON si.id = sid.stock_inbound_id 
         WHERE sid.stock_item_id = si.id AND si.deleted_at IS NULL
         UNION
         SELECT MAX(so.date) as movement_date FROM stock_outbound so 
         INNER JOIN stock_outbound_details sod ON so.id = sod.outbound_id 
         WHERE sod.stock_item_id = si.id AND so.deleted_at IS NULL
     ) as dates
    ) as last_movement_date
FROM stock_items si
INNER JOIN master_item_types mit ON si.item_type_id = mit.id
INNER JOIN master_kadar mk ON si.kadar_id = mk.id
INNER JOIN vw_stock_current vsc ON si.id = vsc.stock_item_id
WHERE si.deleted_at IS NULL;
