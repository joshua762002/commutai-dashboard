/* ============================================================
   Supabase Configuration for CommutAI Public Dashboard
   ============================================================ */

// For browser-based applications, configure credentials directly or use environment variables
// The dashboard will use these credentials for public read-only access
const SUPABASE_CONFIG = {
  // Option 1: Configure directly here (simplest for browser usage)
  url: 'https://eiajnmocwxarymfdabjv.supabase.co',
  anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVpYWpubW9jd3hhcnltZmRhYmp2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODM5MDgyNTMsImV4cCI6MjA5OTQ4NDI1M30.ly_kuqsvnG4XesDpEHXYZFSq_ovI6ZSqFvScaH0GGTIy',
  
  // Option 2: Use environment variables (for build tools like Vite)
  // url: import.meta.env?.VITE_SUPABASE_URL || 'https://YOUR-PROJECT.supabase.co',
  // anonKey: import.meta.env?.VITE_SUPABASE_ANON_KEY || 'YOUR-PUBLIC-ANON-KEY',
};

// Database table names matching the schema (public access only)
const TABLES = {
  BUSES: 'buses',
  TRIPS: 'trips',
  PASSENGER_COUNTS: 'passenger_counts',
  EMERGENCY_ALERTS: 'emergency_alerts',
  NOTIFICATIONS: 'notifications',
  FARE_MATRIX: 'fare_matrix'
};

// Database view names
const VIEWS = {
  TRIP_STATISTICS: 'trip_statistics',
  SMS_STATISTICS: 'sms_statistics',
  EMERGENCY_STATISTICS: 'emergency_statistics',
  GPS_STATISTICS: 'gps_statistics'
};

// Enum values matching the database schema (public access only)
const ENUMS = {
  BUS_STATUS: ['active', 'maintenance', 'inactive'],
  TRIP_STATUS: ['in_progress', 'completed', 'cancelled']
};

// Initialize Supabase client
function initSupabaseClient() {
  if (typeof window !== 'undefined' && window.supabase) {
    try {
      const client = window.supabase.createClient(
        SUPABASE_CONFIG.url,
        SUPABASE_CONFIG.anonKey
      );
      return client;
    } catch (error) {
      console.error('Failed to initialize Supabase client:', error);
      return null;
    }
  }
  return null;
}

// Test database connection
async function testConnection() {
  const client = initSupabaseClient();
  if (!client) {
    return { success: false, error: 'Supabase client not initialized' };
  }

  try {
    // Test by querying a simple table
    const { data, error } = await client
      .from(TABLES.BUSES)
      .select('count', { count: 'exact', head: true });
    
    if (error) throw error;
    
    return { 
      success: true, 
      message: 'Database connection successful',
      count: data 
    };
  } catch (error) {
    return { 
      success: false, 
      error: error.message 
    };
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    SUPABASE_CONFIG,
    TABLES,
    VIEWS,
    ENUMS,
    initSupabaseClient,
    testConnection
  };
}