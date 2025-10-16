@echo off
echo ========================================
echo Deploying send-invoice-email function
echo ========================================
echo.

echo Step 1: Setting Resend API Key secret...
npx supabase secrets set RESEND_API_KEY=re_4j7XAGuj_Ka6EZyPXbazkaYgVYMaTNCir --project-ref vqypzyhqgszgzbhwhitz

echo.
echo Step 2: Deploying Edge Function...
npx supabase functions deploy send-invoice-email --project-ref vqypzyhqgszgzbhwhitz

echo.
echo ========================================
echo Deployment complete!
echo ========================================
echo.
echo You can now test the function at:
echo https://vqypzyhqgszgzbhwhitz.supabase.co/functions/v1/send-invoice-email
echo.
pause
