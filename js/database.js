/* ============================================================
   Database Integration for CommutAI Dashboard
   Replaces static data with real-time Supabase integration
   ============================================================ */

import { initSupabaseClient, TABLES, VIEWS } from './supabase-config.js';

let supabaseClient = null;
let realtimeChannels = [];

// Initialize database connection
async function initDatabase() {
  supabaseClient = initSupabaseClient();
  
  if (!supabaseClient) {
    console.warn('Supabase client not initialized, using fallback mode');
    return false;
  }

  const test = await testDatabaseConnection();
  if (test.success) {
    console.log('Database connection established:', test.message);
    return true;
  } else {
    console.error('Database connection failed:', test.error);
    return false;
  }
}

// Test database connection
async function testDatabaseConnection() {
  if (!supabaseClient) {
    return { success: false, error: 'Client not initialized' };
  }

  try {
    const { data, error } = await supabaseClient
      .from(TABLES.BUSES)
      .select('count', { count: 'exact', head: true });
    
    if (error) throw error;
    
    return { 
      success: true, 
      message: 'Connection successful',
      count: data 
    };
  } catch (error) {
    return { 
      success: false, 
      error: error.message 
    };
  }
}

// Fetch all active buses with their current trip information (public access only)
async function fetchActiveBuses() {
  if (!supabaseClient) return [];

  try {
    const { data, error } = await supabaseClient
      .from(TABLES.BUSES)
      .select(`
        id,
        plate_number,
        bus_number,
        route,
        seat_capacity,
        status,
        trips!inner (
          id,
          started_at,
          ended_at,
          status,
          current_lat,
          current_lng,
          gps_updated_at
        )
      `)
      .eq('status', 'active')
      .eq('trips.status', 'in_progress')
      .order('bus_number');

    if (error) throw error;
    
    // Transform database data to match dashboard format
    return data.map(bus => {
      const trip = bus.trips[0];
      return {
        id: bus.bus_number ? `R${bus.bus_number.toString().slice(-2)}` : bus.plate_number,
        plateNumber: bus.plate_number,
        busNumber: bus.bus_number,
        route: bus.route,
        driver: 'Driver', // Generic driver name for public display
        location: 'En route', // Will be updated with GPS data
        eta: calculateETA(trip.started_at),
        available: bus.seat_capacity, // Will be updated with passenger counts
        standing: 0, // Will be updated with passenger counts
        capacity: bus.seat_capacity,
        seat_capacity: bus.seat_capacity, // Keep original field name
        status: mapBusStatus(bus.status),
        tripId: trip.id,
        gpsPosition: {
          lat: trip.current_lat,
          lng: trip.current_lng,
          updatedAt: trip.gps_updated_at
        }
      };
    });
  } catch (error) {
    console.error('Error fetching buses:', error);
    return [];
  }
}

// Fetch passenger counts for a specific trip
async function fetchPassengerCounts(tripId) {
  if (!supabaseClient) return null;

  try {
    const { data, error } = await supabaseClient
      .from(TABLES.PASSENGER_COUNTS)
      .select('*')
      .eq('trip_id', tripId)
      .order('recorded_at', { ascending: false })
      .limit(1);

    if (error) throw error;
    
    return data[0] || null;
  } catch (error) {
    console.error('Error fetching passenger counts:', error);
    return null;
  }
}

// Fetch current passenger count for a bus
async function fetchBusPassengerCount(busId) {
  // First get the active trip for this bus
  if (!supabaseClient) return null;

  try {
    const { data: trips, error: tripError } = await supabaseClient
      .from(TABLES.TRIPS)
      .select('id')
      .eq('bus_id', busId)
      .eq('status', 'in_progress')
      .order('started_at', { ascending: false })
      .limit(1);

    if (tripError) throw tripError;
    
    if (!trips || trips.length === 0) return null;

    const passengerCount = await fetchPassengerCounts(trips[0].id);
    return passengerCount;
  } catch (error) {
    console.error('Error fetching bus passenger count:', error);
    return null;
  }
}

// Fetch fare matrix for route information
async function fetchFareMatrix() {
  if (!supabaseClient) return [];

  try {
    const { data, error } = await supabaseClient
      .from(TABLES.FARE_MATRIX)
      .select('*')
      .order('route_from');

    if (error) throw error;
    
    return data;
  } catch (error) {
    console.error('Error fetching fare matrix:', error);
    return [];
  }
}

// Transform fare matrix data into route format for dashboard
async function fetchRoutesForDashboard() {
  if (!supabaseClient) return [];

  try {
    // Get unique routes from fare matrix
    const { data, error } = await supabaseClient
      .from(TABLES.FARE_MATRIX)
      .select('*')
      .order('route_from');

    if (error) throw error;
    
    // Group by route and create route objects
    const routeMap = new Map();
    
    data.forEach(fare => {
      const routeKey = `${fare.route_from} ↔ ${fare.route_to}`;
      if (!routeMap.has(routeKey)) {
        routeMap.set(routeKey, {
          id: generateRouteId(fare.route_from),
          terminals: `${fare.route_from} ↔ ${fare.route_to}`,
          distance: fare.km_distance,
          regularFare: fare.regular_fare,
          discountedFare: fare.discounted_fare,
          freq: 'Every 8–10 min', // Default, could be enhanced with schedule data
          hours: '5:00 AM – 11:00 PM', // Default, could be enhanced with schedule data
          status: 'Normal'
        });
      }
    });
    
    return Array.from(routeMap.values());
  } catch (error) {
    console.error('Error fetching routes:', error);
    return [];
  }
}

// Generate a simple route ID from route name
function generateRouteId(routeName) {
  // Extract first letters or numbers to create a route ID
  const matches = routeName.match(/\b\w/g);
  if (matches && matches.length >= 2) {
    return 'R' + matches.slice(0, 2).join('').toUpperCase();
  }
  return 'R' + Math.floor(Math.random() * 99);
}

// Fetch active emergency alerts (public access only)
async function fetchEmergencyAlerts() {
  if (!supabaseClient) return [];

  try {
    const { data, error } = await supabaseClient
      .from(TABLES.EMERGENCY_ALERTS)
      .select(`
        *,
        buses (plate_number, bus_number, route)
      `)
      .in('status', ['active', 'acknowledged'])
      .order('triggered_at', { ascending: false })
      .limit(10);

    if (error) throw error;
    
    return data.map(alert => ({
      id: alert.id,
      type: 'emergency',
      title: `Emergency Alert - ${alert.buses?.route || 'Unknown Route'}`,
      body: alert.notes || 'Emergency situation reported',
      time: formatTimeAgo(alert.triggered_at),
      status: alert.status,
      location: {
        lat: alert.location_lat,
        lng: alert.location_lng
      },
      bus: alert.buses
    }));
  } catch (error) {
    console.error('Error fetching emergency alerts:', error);
    return [];
  }
}

// Fetch notifications for announcements
async function fetchNotifications() {
  if (!supabaseClient) return [];

  try {
    const { data, error } = await supabaseClient
      .from(TABLES.NOTIFICATIONS)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) throw error;
    
    return data.map(notification => ({
      id: notification.id,
      type: notification.type,
      title: notification.type === 'alert' ? 'System Alert' : 
             notification.type === 'success' ? 'Success' : 'Information',
      body: notification.message,
      time: formatTimeAgo(notification.created_at),
      read: notification.read
    }));
  } catch (error) {
    console.error('Error fetching notifications:', error);
    return [];
  }
}



// Setup realtime subscriptions
function setupRealtimeSubscriptions(callbacks) {
  if (!supabaseClient) return;

  // Subscribe to buses changes
  const busesChannel = supabaseClient
    .channel('buses-changes')
    .on('postgres_changes', 
      { event: '*', schema: 'public', table: TABLES.BUSES }, 
      (payload) => {
        if (callbacks.onBusesChange) callbacks.onBusesChange(payload);
      }
    )
    .subscribe();

  realtimeChannels.push(busesChannel);

  // Subscribe to trips changes for live tracking
  const tripsChannel = supabaseClient
    .channel('trips-changes')
    .on('postgres_changes', 
      { event: '*', schema: 'public', table: TABLES.TRIPS }, 
      (payload) => {
        if (callbacks.onTripsChange) callbacks.onTripsChange(payload);
      }
    )
    .subscribe();

  realtimeChannels.push(tripsChannel);

  // Subscribe to passenger counts changes
  const passengerCountsChannel = supabaseClient
    .channel('passenger-counts-changes')
    .on('postgres_changes', 
      { event: '*', schema: 'public', table: TABLES.PASSENGER_COUNTS }, 
      (payload) => {
        if (callbacks.onPassengerCountsChange) callbacks.onPassengerCountsChange(payload);
      }
    )
    .subscribe();

  realtimeChannels.push(passengerCountsChannel);

  // Subscribe to emergency alerts
  const emergencyAlertsChannel = supabaseClient
    .channel('emergency-alerts-changes')
    .on('postgres_changes', 
      { event: 'INSERT', schema: 'public', table: TABLES.EMERGENCY_ALERTS }, 
      (payload) => {
        if (callbacks.onEmergencyAlert) callbacks.onEmergencyAlert(payload);
      }
    )
    .subscribe();

  realtimeChannels.push(emergencyAlertsChannel);

  // Subscribe to notifications
  const notificationsChannel = supabaseClient
    .channel('notifications-changes')
    .on('postgres_changes', 
      { event: 'INSERT', schema: 'public', table: TABLES.NOTIFICATIONS }, 
      (payload) => {
        if (callbacks.onNotification) callbacks.onNotification(payload);
      }
    )
    .subscribe();

  realtimeChannels.push(notificationsChannel);

  console.log('Realtime subscriptions established');
}

// Cleanup realtime subscriptions
function cleanupRealtimeSubscriptions() {
  realtimeChannels.forEach(channel => {
    supabaseClient.removeChannel(channel);
  });
  realtimeChannels = [];
}

// Helper functions
function calculateETA(startTime) {
  if (!startTime) return 0;
  
  const start = new Date(startTime);
  const now = new Date();
  const elapsedMinutes = Math.floor((now - start) / 60000);
  
  // Simple ETA calculation - in real implementation, this would use
  // route distance, current position, and schedule data
  return Math.max(1, 15 - elapsedMinutes); // Assume 15 min trips
}

function mapBusStatus(status) {
  const statusMap = {
    'active': 'On time',
    'maintenance': 'Maintenance',
    'inactive': 'Out of service'
  };
  return statusMap[status] || 'Unknown';
}

function formatTimeAgo(timestamp) {
  if (!timestamp) return 'Unknown time';
  
  const now = new Date();
  const time = new Date(timestamp);
  const diffMs = now - time;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

// Export functions
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    initDatabase,
    testDatabaseConnection,
    fetchActiveBuses,
    fetchPassengerCounts,
    fetchBusPassengerCount,
    fetchFareMatrix,
    fetchRoutesForDashboard,
    fetchEmergencyAlerts,
    fetchNotifications,
    setupRealtimeSubscriptions,
    cleanupRealtimeSubscriptions
  };
}