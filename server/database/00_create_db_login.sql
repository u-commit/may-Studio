-- SQLCMD mode. db:provision truyền các biến qua môi trường riêng của sqlcmd.
:ON ERROR EXIT
USE [master];
GO
IF DB_ID(N'MayStudio') IS NULL
    CREATE DATABASE [MayStudio] COLLATE Vietnamese_100_CI_AS;
GO
IF SUSER_ID(N'maystudio_app') IS NULL AND $(MAY_CREATE_LOGIN) = 1
BEGIN
    CREATE LOGIN [maystudio_app] WITH PASSWORD = N'$(MAY_APP_PASSWORD)',
        CHECK_POLICY = ON, CHECK_EXPIRATION = OFF, DEFAULT_DATABASE = [MayStudio];
END;
GO
USE [MayStudio];
GO
IF DB_NAME() <> N'MayStudio' THROW 51000, N'Sai database.', 1;
IF SUSER_ID(N'maystudio_app') IS NOT NULL
BEGIN
    IF USER_ID(N'maystudio_app') IS NULL
        CREATE USER [maystudio_app] FOR LOGIN [maystudio_app] WITH DEFAULT_SCHEMA = dbo;
    IF NOT EXISTS (SELECT 1 FROM sys.database_principals
                   WHERE name = N'maystudio_app' AND sid = SUSER_SID(N'maystudio_app'))
        THROW 51002, N'User đang ánh xạ tới login khác.', 1;
END
ELSE PRINT N'Chưa đặt DB_PASSWORD. Chỉ tạo database và schema.';
GO
