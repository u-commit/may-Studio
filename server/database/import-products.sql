-- @san_pham do import-products.js chuẩn hóa. Không ghi đè giá/kho đã được sửa.
SET NOCOUNT ON;
IF DB_NAME() <> N'MayStudio' THROW 51000, N'Sai database.', 1;
DECLARE @san_pham_moi TABLE (
    ma_san_pham NVARCHAR(64) PRIMARY KEY, ten NVARCHAR(255), mo_ta NVARCHAR(MAX),
    chat_lieu NVARCHAR(500), danh_muc NVARCHAR(160), nha_san_xuat NVARCHAR(160),
    trang_thai NVARCHAR(10), danh_sach_anh NVARCHAR(MAX), bien_the NVARCHAR(MAX)
);
INSERT @san_pham_moi
SELECT p.* FROM OPENJSON(@san_pham) WITH (
    ma_san_pham NVARCHAR(64) '$.id', ten NVARCHAR(255) '$.name', mo_ta NVARCHAR(MAX) '$.description',
    chat_lieu NVARCHAR(500) '$.material', danh_muc NVARCHAR(160) '$.category',
    nha_san_xuat NVARCHAR(160) '$.manufacturer', trang_thai NVARCHAR(10) '$.status',
    danh_sach_anh NVARCHAR(MAX) '$.images' AS JSON, bien_the NVARCHAR(MAX) '$.variants' AS JSON
) p
WHERE NOT EXISTS (SELECT 1 FROM dbo.san_pham WITH (UPDLOCK, HOLDLOCK) WHERE ma_san_pham = p.ma_san_pham);

INSERT dbo.danh_muc (ten)
SELECT DISTINCT p.danh_muc FROM @san_pham_moi p
WHERE p.danh_muc <> N'' AND NOT EXISTS (SELECT 1 FROM dbo.danh_muc WHERE ten = p.danh_muc);

INSERT dbo.nha_san_xuat (ten)
SELECT DISTINCT p.nha_san_xuat FROM @san_pham_moi p
WHERE p.nha_san_xuat <> N'' AND NOT EXISTS (SELECT 1 FROM dbo.nha_san_xuat WHERE ten = p.nha_san_xuat);

INSERT dbo.san_pham (ma_san_pham, ten, mo_ta, chat_lieu, ma_danh_muc, ma_nha_san_xuat, trang_thai)
SELECT p.ma_san_pham, p.ten, p.mo_ta, p.chat_lieu, c.ma_danh_muc, m.ma_nha_san_xuat, p.trang_thai
FROM @san_pham_moi p
LEFT JOIN dbo.danh_muc c ON c.ten = p.danh_muc
LEFT JOIN dbo.nha_san_xuat m ON m.ten = p.nha_san_xuat;

INSERT dbo.anh_san_pham (ma_san_pham, duong_dan_anh, thu_tu)
SELECT p.ma_san_pham, i.value, CONVERT(INT, i.[key])
FROM @san_pham_moi p CROSS APPLY OPENJSON(p.danh_sach_anh) i;

DECLARE @bien_the TABLE (
    ma_san_pham NVARCHAR(64), ma_bien_the NVARCHAR(64), sku NVARCHAR(240),
    mau_sac NVARCHAR(100), kich_co NVARCHAR(64), gia_ban BIGINT, ton_kho INT
);
INSERT @bien_the
SELECT p.ma_san_pham, v.* FROM @san_pham_moi p CROSS APPLY OPENJSON(p.bien_the) WITH (
    ma_bien_the NVARCHAR(64) '$.id', sku NVARCHAR(240) '$.sku', mau_sac NVARCHAR(100) '$.color',
    kich_co NVARCHAR(64) '$.size', gia_ban BIGINT '$.price', ton_kho INT '$.stock'
) v;

INSERT dbo.mau_sac (ten, ma_mau_hex)
SELECT DISTINCT v.mau_sac, N'#d9dfd8' FROM @bien_the v
WHERE NOT EXISTS (SELECT 1 FROM dbo.mau_sac WHERE ten = v.mau_sac);
INSERT dbo.kich_co (ten)
SELECT DISTINCT v.kich_co FROM @bien_the v
WHERE NOT EXISTS (SELECT 1 FROM dbo.kich_co WHERE ten = v.kich_co);

INSERT dbo.bien_the_san_pham (ma_bien_the, ma_san_pham, sku, ma_mau_sac, ma_kich_co, gia_ban, ton_kho)
SELECT v.ma_bien_the, v.ma_san_pham, v.sku, c.ma_mau_sac, s.ma_kich_co, v.gia_ban, v.ton_kho
FROM @bien_the v
JOIN dbo.mau_sac c ON c.ten = v.mau_sac
JOIN dbo.kich_co s ON s.ten = v.kich_co;
SELECT (SELECT COUNT(*) FROM @san_pham_moi) AS so_san_pham, (SELECT COUNT(*) FROM @bien_the) AS so_bien_the;
