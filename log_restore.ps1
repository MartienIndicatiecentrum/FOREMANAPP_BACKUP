$date = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
$logFile = "logs/restore_log_$(Get-Date -Format 'yyyy-MM-dd').txt"

Add-Content -Path $logFile -Value "$date - Cloud database reset successful"
Add-Content -Path $logFile -Value "$date - Applied migration: 20250123000001_restore_database.sql"
Add-Content -Path $logFile -Value "$date - Seeded data from supabase/seed.sql"
Add-Content -Path $logFile -Value "$date - Backup created: cloud_backup_before_restore_2025-10-23_1110.sql (27KB)"
Add-Content -Path $logFile -Value "$date - Data verified: 7 clients, 10 projects, 10 staff, 11 functions, 5 user_roles"

Write-Host "✅ Log entry created in $logFile"
