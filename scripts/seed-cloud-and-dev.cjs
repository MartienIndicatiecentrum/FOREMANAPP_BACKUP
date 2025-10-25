#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

async function main() {
  console.log('🌱 Starting development server with cloud seed data...\n');

  // Load seed data to CLOUD database
  try {
    console.log('🌱 Loading seed data to cloud database...');

    const seedFile = path.join(__dirname, '..', 'supabase', 'seed.sql');

    if (!fs.existsSync(seedFile)) {
      console.log('⚠️  Seed file not found:', seedFile);
      console.log('⚠️  Skipping seed data load\n');
    } else {
      // Get database URL from .env
      const envFile = path.join(__dirname, '..', '.env');
      let dbUrl = null;

      if (fs.existsSync(envFile)) {
        const envContent = fs.readFileSync(envFile, 'utf-8');
        const match = envContent.match(/DATABASE_URL=(.+)/);
        if (match) {
          dbUrl = match[1].trim();
        }
      }

      if (!dbUrl) {
        console.log('⚠️  DATABASE_URL not found in .env');
        console.log('⚠️  Skipping seed data load\n');
      } else {
        console.log('📦 Using cloud database');

        // Read seed SQL file
        const seedSQL = fs.readFileSync(seedFile, 'utf-8');

        console.log('🔄 Executing seed SQL on cloud database...');

        // Try using psql if available, otherwise use node-postgres
        try {
          // Write seed SQL to temp file for psql
          const tempFile = path.join(__dirname, 'temp-seed.sql');
          fs.writeFileSync(tempFile, seedSQL, 'utf-8');

          // Execute via psql
          const { spawnSync } = require('child_process');
          const result = spawnSync('psql', [dbUrl, '-f', tempFile], {
            encoding: 'utf-8',
            stdio: ['pipe', 'pipe', 'pipe']
          });

          // Clean up temp file
          fs.unlinkSync(tempFile);

          if (result.error) {
            throw new Error('psql not available, trying alternative method...');
          }

          console.log('✅ Seed data loaded successfully via psql\n');
        } catch (psqlError) {
          // Fallback: use node-postgres
          console.log('⚠️  psql not available, using alternative method...');

          const { Client } = require('pg');
          const client = new Client({ connectionString: dbUrl });

          await client.connect();
          await client.query(seedSQL);
          await client.end();

          console.log('✅ Seed data loaded successfully\n');
        }
      }
    }
  } catch (err) {
    console.error('⚠️  Warning: Could not load seed data:', err.message);
    console.log('⚠️  Continuing with development server...\n');
  }

  // Start Vite dev server
  try {
    console.log('🚀 Starting Vite development server...\n');
    execSync('npx vite', { stdio: 'inherit' });
  } catch (err) {
    console.error('❌ Error starting Vite:', err.message);
    process.exit(1);
  }
}

// Run main function
main().catch(err => {
  console.error('❌ Fatal error:', err);
  process.exit(1);
});
