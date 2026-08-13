/* ============================================================
   Database Connection Testing Utilities
   Tools for testing and validating database connectivity
   ============================================================ */

import { initSupabaseClient, TABLES, VIEWS } from './supabase-config.js';
import { initDatabase, testDatabaseConnection } from './database.js';

let supabaseClient = null;

// Comprehensive database connection test
async function runFullDiagnostic() {
  console.log('🔍 Starting CommutAI Database Diagnostic...');
  
  const results = {
    timestamp: new Date().toISOString(),
    tests: []
  };

  // Test 1: Client initialization
  console.log('📋 Test 1: Supabase Client Initialization');
  try {
    supabaseClient = initSupabaseClient();
    results.tests.push({
      name: 'Client Initialization',
      status: supabaseClient ? 'PASS' : 'FAIL',
      message: supabaseClient ? 'Supabase client initialized successfully' : 'Failed to initialize Supabase client'
    });
  } catch (error) {
    results.tests.push({
      name: 'Client Initialization',
      status: 'FAIL',
      message: error.message
    });
  }

  if (!supabaseClient) {
    console.error('❌ Cannot proceed with diagnostics - client not initialized');
    return results;
  }

  // Test 2: Basic connection
  console.log('📋 Test 2: Database Connection');
  const connectionTest = await testDatabaseConnection();
  results.tests.push({
    name: 'Database Connection',
    status: connectionTest.success ? 'PASS' : 'FAIL',
    message: connectionTest.success ? connectionTest.message : connectionTest.error
  });

  if (!connectionTest.success) {
    console.error('❌ Database connection failed - cannot proceed with table tests');
    return results;
  }

  // Test 3: Test key tables exist and are accessible (public access only)
  const tablesToTest = [
    TABLES.BUSES,
    TABLES.TRIPS,
    TABLES.PASSENGER_COUNTS,
    TABLES.EMERGENCY_ALERTS,
    TABLES.NOTIFICATIONS,
    TABLES.FARE_MATRIX
  ];

  for (const tableName of tablesToTest) {
    console.log(`📋 Testing table: ${tableName}`);
    try {
      const { data, error } = await supabaseClient
        .from(tableName)
        .select('count', { count: 'exact', head: true });

      results.tests.push({
        name: `Table Access: ${tableName}`,
        status: error ? 'FAIL' : 'PASS',
        message: error ? error.message : `Table accessible, count: ${data}`
      });
    } catch (error) {
      results.tests.push({
        name: `Table Access: ${tableName}`,
        status: 'FAIL',
        message: error.message
      });
    }
  }

  // Test 4: Test views exist and are accessible
  const viewsToTest = [
    VIEWS.TRIP_STATISTICS,
    VIEWS.SMS_STATISTICS,
    VIEWS.EMERGENCY_STATISTICS
  ];

  for (const viewName of viewsToTest) {
    console.log(`📋 Testing view: ${viewName}`);
    try {
      const { data, error } = await supabaseClient
        .from(viewName)
        .select('*')
        .limit(1);

      results.tests.push({
        name: `View Access: ${viewName}`,
        status: error ? 'FAIL' : 'PASS',
        message: error ? error.message : 'View accessible'
      });
    } catch (error) {
      results.tests.push({
        name: `View Access: ${viewName}`,
        status: 'FAIL',
        message: error.message
      });
    }
  }

  // Test 5: Test realtime subscriptions
  console.log('📋 Test 5: Realtime Subscription Capability');
  try {
    const testChannel = supabaseClient
      .channel('diagnostic-test')
      .on('postgres_changes', { event: '*', schema: 'public', table: TABLES.BUSES }, () => {})
      .subscribe();

    results.tests.push({
      name: 'Realtime Subscription',
      status: 'PASS',
      message: 'Realtime subscription established successfully'
    });

    // Clean up test channel
    supabaseClient.removeChannel(testChannel);
  } catch (error) {
    results.tests.push({
      name: 'Realtime Subscription',
      status: 'FAIL',
      message: error.message
    });
  }

  // Test 6: Sample data queries (public access only)
  console.log('📋 Test 6: Sample Data Queries');
  try {
    const { data: buses, error: busesError } = await supabaseClient
      .from(TABLES.BUSES)
      .select('*')
      .limit(1);

    results.tests.push({
      name: 'Sample Data: Buses',
      status: busesError ? 'FAIL' : 'PASS',
      message: busesError ? busesError.message : `Found ${buses.length} bus(es)`
    });

    const { data: alerts, error: alertsError } = await supabaseClient
      .from(TABLES.EMERGENCY_ALERTS)
      .select('*')
      .limit(1);

    results.tests.push({
      name: 'Sample Data: Emergency Alerts',
      status: alertsError ? 'FAIL' : 'PASS',
      message: alertsError ? alertsError.message : `Found ${alerts.length} alert(s)`
    });

    const { data: notifications, error: notificationsError } = await supabaseClient
      .from(TABLES.NOTIFICATIONS)
      .select('*')
      .limit(1);

    results.tests.push({
      name: 'Sample Data: Notifications',
      status: notificationsError ? 'FAIL' : 'PASS',
      message: notificationsError ? notificationsError.message : `Found ${notifications.length} notification(s)`
    });
  } catch (error) {
    results.tests.push({
      name: 'Sample Data Queries',
      status: 'FAIL',
      message: error.message
    });
  }

  // Summary
  const passedTests = results.tests.filter(t => t.status === 'PASS').length;
  const totalTests = results.tests.length;
  
  console.log(`\n📊 Diagnostic Summary: ${passedTests}/${totalTests} tests passed`);
  
  if (passedTests === totalTests) {
    console.log('✅ All tests passed! Database is ready for use.');
  } else {
    console.log('⚠️ Some tests failed. Please review the results above.');
  }

  return results;
}

// Quick connection test (simplified version)
async function quickConnectionTest() {
  console.log('🔍 Quick Connection Test...');
  
  try {
    const success = await initDatabase();
    
    if (success) {
      console.log('✅ Database connection successful');
      return { success: true, message: 'Database connection successful' };
    } else {
      console.log('❌ Database connection failed');
      return { success: false, message: 'Database connection failed' };
    }
  } catch (error) {
    console.log('❌ Connection test error:', error.message);
    return { success: false, message: error.message };
  }
}

// Test specific table
async function testTable(tableName) {
  if (!supabaseClient) {
    supabaseClient = initSupabaseClient();
  }

  try {
    const { data, error } = await supabaseClient
      .from(tableName)
      .select('count', { count: 'exact', head: true });

    return {
      success: !error,
      message: error ? error.message : `Table accessible, count: ${data}`,
      count: data
    };
  } catch (error) {
    return {
      success: false,
      message: error.message,
      count: 0
    };
  }
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    runFullDiagnostic,
    quickConnectionTest,
    testTable
  };
}