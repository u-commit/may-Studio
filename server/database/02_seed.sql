-- npm run db:setup truyền @dia_gioi và ba hash bcrypt qua request.input.
SET NOCOUNT ON;
IF DB_NAME() <> N'MayStudio' THROW 51000, N'Sai database.', 1;

INSERT dbo.tinh_thanh (ma_tinh_thanh, ten)
SELECT p.ma_tinh_thanh, p.ten FROM OPENJSON(@dia_gioi, '$.provinces')
WITH (ma_tinh_thanh NVARCHAR(64) '$.id', ten NVARCHAR(120) '$.name') p
WHERE NOT EXISTS (SELECT 1 FROM dbo.tinh_thanh WHERE ma_tinh_thanh = p.ma_tinh_thanh);

INSERT dbo.quan_huyen (ma_quan_huyen, ten, ma_tinh_thanh)
SELECT d.ma_quan_huyen, d.ten, d.ma_tinh_thanh FROM OPENJSON(@dia_gioi, '$.districts')
WITH (ma_quan_huyen NVARCHAR(64) '$.id', ten NVARCHAR(120) '$.name', ma_tinh_thanh NVARCHAR(64) '$.provinceId') d
WHERE NOT EXISTS (SELECT 1 FROM dbo.quan_huyen WHERE ma_quan_huyen = d.ma_quan_huyen);

INSERT dbo.phuong_xa (ma_phuong_xa, ten, ma_quan_huyen)
SELECT w.ma_phuong_xa, w.ten, w.ma_quan_huyen FROM OPENJSON(@dia_gioi, '$.wards')
WITH (ma_phuong_xa NVARCHAR(64) '$.id', ten NVARCHAR(120) '$.name', ma_quan_huyen NVARCHAR(64) '$.districtId') w
WHERE NOT EXISTS (SELECT 1 FROM dbo.phuong_xa WHERE ma_phuong_xa = w.ma_phuong_xa);

INSERT dbo.nguoi_dung (ma_nguoi_dung, vai_tro, email, so_dien_thoai, ho_ten, ten_hien_thi, ma_nhan_vien_giao_hang, mat_khau_bam)
SELECT s.* FROM (VALUES
    (N'admin', N'admin', N'admin@gmail.com', NULL, N'Quản trị viên', N'', NULL, @mat_khau_quan_tri_bam),
    (N'SP-0217', N'shipper', N'shipper@gmail.com', NULL, N'Trần Văn Nam', N'', N'SP-0217', @mat_khau_giao_hang_bam),
    (N'demo', N'user', N'demo@shop.vn', N'+84912345678', N'Nguyễn Minh An', N'Minh An', NULL, @mat_khau_mau_bam)
) s(ma_nguoi_dung, vai_tro, email, so_dien_thoai, ho_ten, ten_hien_thi, ma_nhan_vien_giao_hang, mat_khau_bam)
WHERE NOT EXISTS (SELECT 1 FROM dbo.nguoi_dung u WHERE u.ma_nguoi_dung = s.ma_nguoi_dung OR u.email = s.email
    OR u.so_dien_thoai = s.so_dien_thoai OR u.ma_nhan_vien_giao_hang = s.ma_nhan_vien_giao_hang);

IF EXISTS (SELECT 1 FROM dbo.nguoi_dung WHERE ma_nguoi_dung = N'demo' AND email = N'demo@shop.vn' AND vai_tro = N'user')
BEGIN
    INSERT dbo.dia_chi (ma_dia_chi, ma_nguoi_dung, ten_nguoi_nhan, so_dien_thoai, ma_tinh_thanh, ma_quan_huyen, ma_phuong_xa, so_nha_ten_duong, loai_dia_chi, mac_dinh)
    SELECT a.ma_dia_chi, N'demo', N'Nguyễn Minh An', N'+84912345678', N'hcm', N'q1', N'ben-nghe',
           a.so_nha_ten_duong, a.loai_dia_chi, CASE WHEN a.loai_dia_chi = N'home' AND NOT EXISTS
           (SELECT 1 FROM dbo.dia_chi WHERE ma_nguoi_dung = N'demo' AND mac_dinh = 1) THEN 1 ELSE 0 END
    FROM (VALUES (N'addr-home', N'12 Nguyễn Huệ', N'home'), (N'addr-office', N'28 Đồng Khởi', N'office')) a(ma_dia_chi, so_nha_ten_duong, loai_dia_chi)
    WHERE NOT EXISTS (SELECT 1 FROM dbo.dia_chi WHERE ma_dia_chi = a.ma_dia_chi);
END;

INSERT dbo.danh_muc (ten)
SELECT c.ten FROM (VALUES (N'Áo'), (N'Váy'), (N'Quần'), (N'Phụ kiện')) c(ten)
WHERE NOT EXISTS (SELECT 1 FROM dbo.danh_muc WHERE ten = c.ten);

INSERT dbo.nha_san_xuat (ten, mo_ta)
SELECT m.* FROM (VALUES (N'MÂY Atelier', N'Thương hiệu thiết kế thời trang nữ.'),
                        (N'Nhà Mây', N'Đối tác sản xuất và phụ kiện thủ công.')) m(ten, mo_ta)
WHERE NOT EXISTS (SELECT 1 FROM dbo.nha_san_xuat WHERE ten = m.ten);

INSERT dbo.mau_sac (ten, ma_mau_hex)
SELECT c.* FROM (VALUES (N'Trắng kem', N'#f3eee4'), (N'Vàng bơ', N'#ead69b'),
    (N'Nâu đất', N'#92725d'), (N'Xanh sage', N'#a8b7a0'), (N'Đen', N'#000000')) c(ten, ma_mau_hex)
WHERE NOT EXISTS (SELECT 1 FROM dbo.mau_sac WHERE ten = c.ten);

INSERT dbo.kich_co (ten, thu_tu)
SELECT s.* FROM (VALUES (N'S', 0), (N'M', 1), (N'L', 2), (N'XL', 3), (N'Freesize', 4)) s(ten, thu_tu)
WHERE NOT EXISTS (SELECT 1 FROM dbo.kich_co WHERE ten = s.ten);
