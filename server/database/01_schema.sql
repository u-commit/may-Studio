-- SSMS / Windows Authentication. Chạy sau 00_create_db_login.sql.
USE [MayStudio];
GO
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET ARITHABORT ON;
SET NUMERIC_ROUNDABORT OFF;
IF DB_NAME() <> N'MayStudio' THROW 51000, N'Sai database.', 1;
IF OBJECT_ID(N'dbo.users', N'U') IS NOT NULL
    THROW 51003, N'Đang có bảng tên tiếng Anh. Cần chuyển tên trước khi triển khai.', 1;
BEGIN TRANSACTION;

IF OBJECT_ID(N'dbo.nguoi_dung', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.nguoi_dung (
        ma_nguoi_dung NVARCHAR(64) PRIMARY KEY,
        vai_tro NVARCHAR(10) NOT NULL CHECK (vai_tro IN (N'admin', N'user', N'shipper')),
        email NVARCHAR(254) NULL,
        so_dien_thoai NVARCHAR(12) NULL,
        mat_khau_bam NVARCHAR(100) NOT NULL,
        ho_ten NVARCHAR(80) NOT NULL,
        ten_hien_thi NVARCHAR(80) NOT NULL DEFAULT N'',
        anh_dai_dien VARBINARY(MAX) NULL CHECK (DATALENGTH(anh_dai_dien) BETWEEN 1 AND 1048576),
        dinh_dang_anh NVARCHAR(16) NULL CHECK (dinh_dang_anh IN (N'image/jpeg', N'image/png')),
        dang_hoat_dong BIT NOT NULL DEFAULT 1,
        ma_nhan_vien_giao_hang NVARCHAR(64) NULL,
        thoi_diem_tao DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CHECK (email IS NOT NULL OR so_dien_thoai IS NOT NULL),
        CHECK (email COLLATE Latin1_General_100_BIN2 = LOWER(email)),
        CHECK (LEN(so_dien_thoai) = 12 AND LEFT(so_dien_thoai, 3) = N'+84' AND RIGHT(so_dien_thoai, 9) NOT LIKE N'%[^0-9]%'),
        CHECK (vai_tro <> N'shipper' OR ma_nhan_vien_giao_hang IS NOT NULL)
    );
    CREATE UNIQUE INDEX UX_users_email ON dbo.nguoi_dung(email) WHERE email IS NOT NULL;
    CREATE UNIQUE INDEX UX_users_phone ON dbo.nguoi_dung(so_dien_thoai) WHERE so_dien_thoai IS NOT NULL;
END;

IF OBJECT_ID(N'dbo.phien_dang_nhap', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.phien_dang_nhap (
        ma_truy_cap_bam BINARY(32) PRIMARY KEY,
        ma_nguoi_dung NVARCHAR(64) NOT NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        thoi_diem_tao DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        thoi_diem_het_han DATETIME2 NOT NULL DEFAULT DATEADD(HOUR, 24, SYSUTCDATETIME())
    );
    CREATE INDEX IX_sessions_user ON dbo.phien_dang_nhap(ma_nguoi_dung, thoi_diem_het_han);
END;

-- Giữ cả lần gửi đã dùng/hủy để tính giới hạn theo liên hệ trong một giờ.
IF OBJECT_ID(N'dbo.yeu_cau_otp', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.yeu_cau_otp (
        ma_yeu_cau_otp UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        ma_nguoi_dung NVARCHAR(64) NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        phuong_thuc NVARCHAR(5) NOT NULL CHECK (phuong_thuc IN (N'email', N'phone')),
        lien_he NVARCHAR(254) NOT NULL,
        muc_dich NVARCHAR(20) NOT NULL CHECK (muc_dich IN (N'register', N'password-reset', N'email', N'phone')),
        ma_otp_bam VARBINARY(128) NOT NULL,
        so_lan_sai TINYINT NOT NULL DEFAULT 0 CHECK (so_lan_sai <= 5),
        khoa_den DATETIME2 NULL,
        thoi_diem_vo_hieu DATETIME2 NULL,
        thoi_diem_tao DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        thoi_diem_het_han DATETIME2 NOT NULL DEFAULT DATEADD(MINUTE, 5, SYSUTCDATETIME())
    );
    CREATE INDEX IX_otp_contact_time ON dbo.yeu_cau_otp(lien_he, thoi_diem_tao DESC);
END;

IF OBJECT_ID(N'dbo.quyen_dang_ky', N'U') IS NULL
    CREATE TABLE dbo.quyen_dang_ky (
        ma_truy_cap_bam BINARY(32) PRIMARY KEY,
        phuong_thuc NVARCHAR(5) NOT NULL CHECK (phuong_thuc IN (N'email', N'phone')),
        lien_he NVARCHAR(254) NOT NULL,
        thoi_diem_het_han DATETIME2 NOT NULL DEFAULT DATEADD(MINUTE, 10, SYSUTCDATETIME())
    );

IF OBJECT_ID(N'dbo.tinh_thanh', N'U') IS NULL
    CREATE TABLE dbo.tinh_thanh (
        ma_tinh_thanh NVARCHAR(64) PRIMARY KEY, ten NVARCHAR(120) NOT NULL
    );
IF OBJECT_ID(N'dbo.quan_huyen', N'U') IS NULL
    CREATE TABLE dbo.quan_huyen (
        ma_quan_huyen NVARCHAR(64) PRIMARY KEY, ten NVARCHAR(120) NOT NULL,
        ma_tinh_thanh NVARCHAR(64) NOT NULL REFERENCES dbo.tinh_thanh(ma_tinh_thanh),
        UNIQUE (ma_tinh_thanh, ma_quan_huyen)
    );
IF OBJECT_ID(N'dbo.phuong_xa', N'U') IS NULL
    CREATE TABLE dbo.phuong_xa (
        ma_phuong_xa NVARCHAR(64) PRIMARY KEY, ten NVARCHAR(120) NOT NULL,
        ma_quan_huyen NVARCHAR(64) NOT NULL REFERENCES dbo.quan_huyen(ma_quan_huyen),
        UNIQUE (ma_quan_huyen, ma_phuong_xa)
    );

IF OBJECT_ID(N'dbo.dia_chi', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.dia_chi (
        ma_dia_chi NVARCHAR(64) PRIMARY KEY,
        ma_nguoi_dung NVARCHAR(64) NOT NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        ten_nguoi_nhan NVARCHAR(80) NOT NULL,
        so_dien_thoai NVARCHAR(12) NOT NULL CHECK (LEN(so_dien_thoai) = 12 AND LEFT(so_dien_thoai, 3) = N'+84' AND RIGHT(so_dien_thoai, 9) NOT LIKE N'%[^0-9]%'),
        ma_tinh_thanh NVARCHAR(64) NOT NULL,
        ma_quan_huyen NVARCHAR(64) NOT NULL,
        ma_phuong_xa NVARCHAR(64) NOT NULL,
        so_nha_ten_duong NVARCHAR(500) NOT NULL,
        loai_dia_chi NVARCHAR(10) NOT NULL CHECK (loai_dia_chi IN (N'home', N'office')),
        mac_dinh BIT NOT NULL DEFAULT 0,
        thoi_diem_tao DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        FOREIGN KEY (ma_tinh_thanh, ma_quan_huyen) REFERENCES dbo.quan_huyen(ma_tinh_thanh, ma_quan_huyen),
        FOREIGN KEY (ma_quan_huyen, ma_phuong_xa) REFERENCES dbo.phuong_xa(ma_quan_huyen, ma_phuong_xa)
    );
    CREATE INDEX IX_addresses_user ON dbo.dia_chi(ma_nguoi_dung, thoi_diem_tao);
    CREATE UNIQUE INDEX UX_addresses_default ON dbo.dia_chi(ma_nguoi_dung) WHERE mac_dinh = 1;
END;

IF OBJECT_ID(N'dbo.danh_muc', N'U') IS NULL
    CREATE TABLE dbo.danh_muc (
        ma_danh_muc INT IDENTITY PRIMARY KEY, ten NVARCHAR(160) NOT NULL UNIQUE
    );
IF OBJECT_ID(N'dbo.nha_san_xuat', N'U') IS NULL
    CREATE TABLE dbo.nha_san_xuat (
        ma_nha_san_xuat INT IDENTITY PRIMARY KEY, ten NVARCHAR(160) NOT NULL UNIQUE,
        mo_ta NVARCHAR(MAX) NOT NULL DEFAULT N'',
        duong_dan_logo NVARCHAR(MAX) NOT NULL DEFAULT N'',
        nguoi_lien_he NVARCHAR(120) NOT NULL DEFAULT N'',
        so_dien_thoai NVARCHAR(30) NOT NULL DEFAULT N'',
        email NVARCHAR(254) NOT NULL DEFAULT N'',
        dia_chi NVARCHAR(500) NOT NULL DEFAULT N''
    );
IF OBJECT_ID(N'dbo.mau_sac', N'U') IS NULL
    CREATE TABLE dbo.mau_sac (
        ma_mau_sac INT IDENTITY PRIMARY KEY, ten NVARCHAR(100) NOT NULL UNIQUE,
        ma_mau_hex NVARCHAR(7) NOT NULL CHECK (ma_mau_hex COLLATE Latin1_General_100_BIN2 LIKE N'#[0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f][0-9A-Fa-f]')
    );
IF OBJECT_ID(N'dbo.kich_co', N'U') IS NULL
    CREATE TABLE dbo.kich_co (
        ma_kich_co INT IDENTITY PRIMARY KEY, ten NVARCHAR(64) NOT NULL UNIQUE,
        thu_tu INT NOT NULL DEFAULT 100 CHECK (thu_tu >= 0)
    );

IF OBJECT_ID(N'dbo.san_pham', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.san_pham (
        ma_san_pham NVARCHAR(64) PRIMARY KEY,
        ten NVARCHAR(255) NOT NULL,
        mo_ta NVARCHAR(MAX) NOT NULL DEFAULT N'',
        chat_lieu NVARCHAR(500) NULL,
        ma_danh_muc INT NULL REFERENCES dbo.danh_muc(ma_danh_muc),
        ma_nha_san_xuat INT NULL REFERENCES dbo.nha_san_xuat(ma_nha_san_xuat),
        trang_thai NVARCHAR(10) NOT NULL DEFAULT N'draft' CHECK (trang_thai IN (N'draft', N'active')),
        thoi_diem_tao DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        thoi_diem_cap_nhat DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        thoi_diem_xoa DATETIME2 NULL
    );
    CREATE INDEX IX_products_listing ON dbo.san_pham(trang_thai, thoi_diem_tao DESC) WHERE thoi_diem_xoa IS NULL;
    CREATE INDEX IX_products_category ON dbo.san_pham(ma_danh_muc);
    CREATE INDEX IX_products_manufacturer ON dbo.san_pham(ma_nha_san_xuat);
END;

IF OBJECT_ID(N'dbo.anh_san_pham', N'U') IS NULL
    CREATE TABLE dbo.anh_san_pham (
        ma_anh_san_pham INT IDENTITY PRIMARY KEY,
        ma_san_pham NVARCHAR(64) NOT NULL REFERENCES dbo.san_pham(ma_san_pham),
        duong_dan_anh NVARCHAR(MAX) NOT NULL,
        thu_tu INT NOT NULL CHECK (thu_tu >= 0),
        UNIQUE (ma_san_pham, thu_tu)
    );

IF OBJECT_ID(N'dbo.bien_the_san_pham', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.bien_the_san_pham (
        ma_bien_the NVARCHAR(64) PRIMARY KEY,
        ma_san_pham NVARCHAR(64) NOT NULL REFERENCES dbo.san_pham(ma_san_pham),
        sku NVARCHAR(240) NOT NULL UNIQUE,
        ma_mau_sac INT NOT NULL REFERENCES dbo.mau_sac(ma_mau_sac),
        ma_kich_co INT NOT NULL REFERENCES dbo.kich_co(ma_kich_co),
        gia_ban BIGINT NOT NULL CHECK (gia_ban BETWEEN 1 AND 9007199254740991),
        gia_khuyen_mai BIGINT NULL,
        ton_kho INT NOT NULL CHECK (ton_kho >= 0),
        dang_ban BIT NOT NULL DEFAULT 1,
        thoi_diem_xoa DATETIME2 NULL,
        phien_ban ROWVERSION,
        CHECK (gia_khuyen_mai IS NULL OR (gia_khuyen_mai >= 0 AND gia_khuyen_mai < gia_ban)),
        CHECK (thoi_diem_xoa IS NULL OR dang_ban = 0),
        UNIQUE (ma_san_pham, ma_mau_sac, ma_kich_co)
    );
    CREATE INDEX IX_variants_color ON dbo.bien_the_san_pham(ma_mau_sac);
    CREATE INDEX IX_variants_size ON dbo.bien_the_san_pham(ma_kich_co);
END;

IF OBJECT_ID(N'dbo.anh_bien_the', N'U') IS NULL
    CREATE TABLE dbo.anh_bien_the (
        ma_anh_bien_the INT IDENTITY PRIMARY KEY,
        ma_bien_the NVARCHAR(64) NOT NULL REFERENCES dbo.bien_the_san_pham(ma_bien_the),
        duong_dan_anh NVARCHAR(MAX) NOT NULL,
        thu_tu INT NOT NULL CHECK (thu_tu >= 0),
        UNIQUE (ma_bien_the, thu_tu)
    );

IF OBJECT_ID(N'dbo.danh_gia', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.danh_gia (
        ma_danh_gia UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        ma_san_pham NVARCHAR(64) NOT NULL REFERENCES dbo.san_pham(ma_san_pham),
        ma_nguoi_dung NVARCHAR(64) NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        ten NVARCHAR(120) NOT NULL,
        so_sao TINYINT NOT NULL CHECK (so_sao BETWEEN 1 AND 5),
        noi_dung NVARCHAR(4000) NOT NULL,
        thoi_diem_tao DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_reviews_product ON dbo.danh_gia(ma_san_pham, thoi_diem_tao DESC);
END;

IF OBJECT_ID(N'dbo.don_hang', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.don_hang (
        ma_don_hang NVARCHAR(64) PRIMARY KEY,
        ma_khach_hang NVARCHAR(64) NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        ma_tra_cuu_bam BINARY(32) NULL,
        thong_tin_khach_khi_dat NVARCHAR(MAX) NOT NULL CHECK (ISJSON(thong_tin_khach_khi_dat) = 1),
        dia_chi_giao_khi_dat NVARCHAR(MAX) NOT NULL CHECK (ISJSON(dia_chi_giao_khi_dat) = 1),
        trang_thai NVARCHAR(12) NOT NULL DEFAULT N'pending'
            CHECK (trang_thai IN (N'pending', N'confirmed', N'assigned', N'shipping', N'done', N'cancelled')),
        tong_tien BIGINT NOT NULL CHECK (tong_tien BETWEEN 0 AND 9007199254740991),
        phuong_thuc_thanh_toan NVARCHAR(8) NOT NULL CHECK (phuong_thuc_thanh_toan IN (N'cod', N'sepay')),
        trang_thai_thanh_toan NVARCHAR(8) NULL CHECK (trang_thai_thanh_toan IN (N'pending', N'paid')),
        thoi_diem_xac_nhan_thanh_toan DATETIME2 NULL,
        nguoi_xac_nhan_thanh_toan NVARCHAR(64) NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        cach_xac_nhan_thanh_toan NVARCHAR(16) NULL,
        ma_nguoi_giao_hang NVARCHAR(64) NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        ten_nguoi_giao_hang NVARCHAR(80) NULL,
        ma_nhan_vien_giao_hang NVARCHAR(64) NULL,
        thoi_diem_nhan_don DATETIME2 NULL,
        thoi_diem_tao DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        CHECK ((ma_khach_hang IS NULL AND ma_tra_cuu_bam IS NOT NULL) OR
               (ma_khach_hang IS NOT NULL AND ma_tra_cuu_bam IS NULL)),
        CHECK (phuong_thuc_thanh_toan <> N'sepay' OR (trang_thai_thanh_toan IS NOT NULL AND
               (trang_thai IN (N'pending', N'cancelled') OR trang_thai_thanh_toan = N'paid'))),
        CHECK (trang_thai NOT IN (N'assigned', N'shipping', N'done') OR ma_nguoi_giao_hang IS NOT NULL)
    );
    CREATE INDEX IX_orders_customer ON dbo.don_hang(ma_khach_hang, thoi_diem_tao DESC);
    CREATE INDEX IX_orders_shipper ON dbo.don_hang(ma_nguoi_giao_hang, trang_thai, thoi_diem_tao DESC);
    CREATE INDEX IX_orders_status ON dbo.don_hang(trang_thai, thoi_diem_tao DESC);
END;

-- Lưu dữ liệu tại lúc đặt hàng, độc lập với các thay đổi danh mục về sau.
IF OBJECT_ID(N'dbo.chi_tiet_don_hang', N'U') IS NULL
    CREATE TABLE dbo.chi_tiet_don_hang (
        ma_don_hang NVARCHAR(64) NOT NULL REFERENCES dbo.don_hang(ma_don_hang),
        ma_bien_the NVARCHAR(64) NOT NULL,
        ma_san_pham NVARCHAR(64) NOT NULL,
        ten NVARCHAR(255) NOT NULL, anh NVARCHAR(MAX) NULL,
        sku NVARCHAR(240) NOT NULL, mau_sac NVARCHAR(100) NOT NULL, kich_co NVARCHAR(64) NOT NULL,
        gia_ban BIGINT NOT NULL CHECK (gia_ban BETWEEN 0 AND 9007199254740991),
        so_luong INT NOT NULL CHECK (so_luong > 0),
        PRIMARY KEY (ma_don_hang, ma_bien_the)
    );

IF OBJECT_ID(N'dbo.lich_su_don_hang', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.lich_su_don_hang (
        ma_lich_su_don_hang BIGINT IDENTITY PRIMARY KEY,
        ma_don_hang NVARCHAR(64) NOT NULL REFERENCES dbo.don_hang(ma_don_hang),
        trang_thai NVARCHAR(12) NOT NULL CHECK (trang_thai IN (N'pending', N'confirmed', N'assigned', N'shipping', N'done', N'cancelled')),
        nguoi_thuc_hien NVARCHAR(64) NOT NULL,
        ma_nguoi_giao_truoc NVARCHAR(64) NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        ma_nguoi_giao_sau NVARCHAR(64) NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        ghi_chu NVARCHAR(500) NULL,
        thoi_diem_tao DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_timeline_order ON dbo.lich_su_don_hang(ma_don_hang, ma_lich_su_don_hang);
END;

IF OBJECT_ID(N'dbo.bang_chung_giao_hang', N'U') IS NULL
    CREATE TABLE dbo.bang_chung_giao_hang (
        ma_don_hang NVARCHAR(64) PRIMARY KEY REFERENCES dbo.don_hang(ma_don_hang),
        anh VARBINARY(MAX) NOT NULL CHECK (DATALENGTH(anh) BETWEEN 1 AND 524288),
        dinh_dang_anh NVARCHAR(16) NOT NULL CHECK (dinh_dang_anh IN (N'image/jpeg', N'image/png', N'image/webp')),
        thoi_diem_chup DATETIME2 NOT NULL,
        thoi_diem_tai_len DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        nguoi_tai_len NVARCHAR(64) NOT NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        vi_do FLOAT NULL CHECK (vi_do BETWEEN -90 AND 90),
        kinh_do FLOAT NULL CHECK (kinh_do BETWEEN -180 AND 180),
        do_chinh_xac FLOAT NULL CHECK (do_chinh_xac >= 0)
    );

IF OBJECT_ID(N'dbo.khoan_chi', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.khoan_chi (
        ma_khoan_chi UNIQUEIDENTIFIER PRIMARY KEY DEFAULT NEWID(),
        ngay_chi DATE NOT NULL,
        mo_ta NVARCHAR(200) NOT NULL,
        so_tien BIGINT NOT NULL CHECK (so_tien BETWEEN 1 AND 9007199254740991),
        nguoi_tao NVARCHAR(64) NOT NULL REFERENCES dbo.nguoi_dung(ma_nguoi_dung),
        thoi_diem_tao DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
    CREATE INDEX IX_expenses_date ON dbo.khoan_chi(ngay_chi);
END;

IF USER_ID(N'maystudio_app') IS NOT NULL
BEGIN
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.nguoi_dung TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.phien_dang_nhap TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.yeu_cau_otp TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.quyen_dang_ky TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.tinh_thanh TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.quan_huyen TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.phuong_xa TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.dia_chi TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.danh_muc TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.nha_san_xuat TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.mau_sac TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.kich_co TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.san_pham TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.anh_san_pham TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.bien_the_san_pham TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.anh_bien_the TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.danh_gia TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.don_hang TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.chi_tiet_don_hang TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.lich_su_don_hang TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.bang_chung_giao_hang TO [maystudio_app];
    GRANT SELECT, INSERT, UPDATE, DELETE ON OBJECT::dbo.khoan_chi TO [maystudio_app];
END;
COMMIT TRANSACTION;
GO
