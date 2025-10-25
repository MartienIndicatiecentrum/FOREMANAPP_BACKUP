#!/usr/bin/env node

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🌱 Starting development server with automatic seed data...\n');

// Check if Supabase is running
try {
  console.log('🔍 Checking if Supabase is running...');
  const containers = execSync('docker ps --filter "name=supabase_db" --format "{{.Names}}"', {
    encoding: 'utf-8',
    stdio: ['pipe', 'pipe', 'ignore']
  }).trim();

  if (!containers) {
    console.log('⚠️  Supabase database container not found. Starting Supabase...');
    execSync('supabase start', { stdio: 'inherit' });
  } else {
    console.log('✅ Supabase is running');
  }
} catch (err) {
  console.error('❌ Error checking Supabase status:', err.message);
  console.log('⚠️  Continuing anyway...\n');
}

// Load seed data
try {
  console.log('\n🌱 Loading seed data...');

  const seedFile = path.join(__dirname, '..', 'supabase', 'seed.sql');

  if (!fs.existsSync(seedFile)) {
    console.log('⚠️  Seed file not found:', seedFile);
    console.log('⚠️  Skipping seed data load\n');
  } else {
    // Get the container name
    const containerName = execSync('docker ps --filter "name=supabase_db" --format "{{.Names}}"', {
      encoding: 'utf-8'
    }).trim().split('\n')[0];

    if (containerName) {
      console.log(`📦 Found container: ${containerName}`);

      // Read seed SQL file
      const seedSQL = fs.readFileSync(seedFile, 'utf-8');

      console.log('🔄 Executing seed SQL...');

      // Execute via docker exec with stdin
      const { spawnSync } = require('child_process');
      const result = spawnSync('docker', [
        'exec',
        '-i',
        containerName,
        'psql',
        '-U',
        'postgres',
        '-d',
        'postgres'
      ], {
        input: seedSQL,
        encoding: 'utf-8',
        stdio: ['pipe', 'pipe', 'pipe']
      });

      if (result.error) {
        throw result.error;
      }

      console.log('✅ Seed data loaded successfully\n');
    } else {
      console.log('⚠️  Could not find Supabase container. Skipping seed.\n');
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
