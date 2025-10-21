import React from 'react';

export const EnvDebug = () => {
  const envVars = {
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
    VITE_SUPABASE_PUBLISHABLE_KEY: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
    VITE_SUPABASE_SERVICE_ROLE_KEY: import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY,
    VITE_TEST_MODE: import.meta.env.VITE_TEST_MODE,
  };

  const hasUrl = !!envVars.VITE_SUPABASE_URL;
  const hasAnonKey = !!envVars.VITE_SUPABASE_ANON_KEY;
  const hasPublishableKey = !!envVars.VITE_SUPABASE_PUBLISHABLE_KEY;
  const hasServiceKey = !!envVars.VITE_SUPABASE_SERVICE_ROLE_KEY;

  return (
    <div style={{ 
      position: 'fixed', 
      top: '10px', 
      right: '10px', 
      background: 'white', 
      border: '2px solid #ccc', 
      padding: '15px', 
      borderRadius: '8px',
      fontSize: '12px',
      zIndex: 9999,
      maxWidth: '400px',
      boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
    }}>
      <h3 style={{ margin: '0 0 10px 0', color: '#333' }}>🔍 Environment Debug</h3>
      
      <div style={{ marginBottom: '10px' }}>
        <strong>Supabase URL:</strong> 
        <span style={{ color: hasUrl ? 'green' : 'red', marginLeft: '5px' }}>
          {hasUrl ? '✅ Loaded' : '❌ Missing'}
        </span>
        {hasUrl && (
          <div style={{ fontSize: '10px', color: '#666', marginTop: '2px' }}>
            {envVars.VITE_SUPABASE_URL?.substring(0, 30)}...
          </div>
        )}
      </div>

      <div style={{ marginBottom: '10px' }}>
        <strong>Anon Key:</strong> 
        <span style={{ color: hasAnonKey ? 'green' : 'red', marginLeft: '5px' }}>
          {hasAnonKey ? '✅ Loaded' : '❌ Missing'}
        </span>
        {hasAnonKey && (
          <div style={{ fontSize: '10px', color: '#666', marginTop: '2px' }}>
            {envVars.VITE_SUPABASE_ANON_KEY?.substring(0, 20)}...
          </div>
        )}
      </div>

      <div style={{ marginBottom: '10px' }}>
        <strong>Publishable Key:</strong> 
        <span style={{ color: hasPublishableKey ? 'orange' : 'gray', marginLeft: '5px' }}>
          {hasPublishableKey ? '⚠️ Present (legacy)' : 'Not set'}
        </span>
        {hasPublishableKey && (
          <div style={{ fontSize: '10px', color: '#666', marginTop: '2px' }}>
            {envVars.VITE_SUPABASE_PUBLISHABLE_KEY?.substring(0, 20)}...
          </div>
        )}
      </div>

      {hasServiceKey && (
        <div style={{ marginBottom: '10px', color: 'red' }}>
          <strong>⚠️ Service Key:</strong> Present in client (security risk!)
        </div>
      )}

      <div style={{ marginTop: '15px', padding: '8px', background: '#f5f5f5', borderRadius: '4px' }}>
        <strong>Status:</strong>
        <div style={{ marginTop: '5px' }}>
          {hasUrl && hasAnonKey ? (
            <span style={{ color: 'green' }}>✅ Ready for Supabase</span>
          ) : (
            <span style={{ color: 'red' }}>❌ Missing required variables</span>
          )}
        </div>
      </div>

      <div style={{ marginTop: '10px', fontSize: '10px', color: '#666' }}>
        <strong>Tip:</strong> Check your .env.local file contains:<br/>
        VITE_SUPABASE_URL=...<br/>
        VITE_SUPABASE_ANON_KEY=...
      </div>
    </div>
  );
};
