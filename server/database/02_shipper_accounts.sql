USE [MayStudio];
GO
SET XACT_ABORT ON;
SET ANSI_NULLS ON;
SET QUOTED_IDENTIFIER ON;
SET ANSI_PADDING ON;
SET ANSI_WARNINGS ON;
SET CONCAT_NULL_YIELDS_NULL ON;
SET ARITHABORT ON;
SET NUMERIC_ROUNDABORT OFF;
IF DB_NAME() <> N'MayStudio' OR OBJECT_ID(N'dbo.nguoi_dung', N'U') IS NULL
    THROW 51000, N'Cần chạy 01_schema.sql trước.', 1;
BEGIN TRANSACTION;
IF COL_LENGTH(N'dbo.nguoi_dung', N'phai_doi_mat_khau') IS NULL
    ALTER TABLE dbo.nguoi_dung ADD phai_doi_mat_khau BIT NOT NULL DEFAULT 0 WITH VALUES;
IF COL_LENGTH(N'dbo.nguoi_dung', N'ma_nhan_vien_giao_hang') IS NULL
    ALTER TABLE dbo.nguoi_dung ADD ma_nhan_vien_giao_hang NVARCHAR(64) NULL;
GO
IF @@TRANCOUNT = 0 OR DB_NAME() <> N'MayStudio' THROW 51000, N'Sai database hoặc transaction.', 1;
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID(N'dbo.nguoi_dung') AND name = N'UX_users_shipper')
    CREATE UNIQUE INDEX UX_users_shipper ON dbo.nguoi_dung(ma_nhan_vien_giao_hang) WHERE ma_nhan_vien_giao_hang IS NOT NULL;
IF OBJECT_ID(N'dbo.shipper_code_seq', N'SO') IS NULL
    CREATE SEQUENCE dbo.shipper_code_seq AS INT START WITH 1000 INCREMENT BY 1 NO CYCLE;
IF USER_ID(N'maystudio_app') IS NOT NULL
    GRANT UPDATE ON OBJECT::dbo.shipper_code_seq TO [maystudio_app];
COMMIT TRANSACTION;
GO
