# CommutAI Database Integration Setup Guide

This guide explains how to set up and use the CommutAI **public passenger dashboard** with the provided database schema. This dashboard is designed for public access without requiring authentication.

## 📋 Prerequisites

- A Supabase project (free tier works)
- The provided SQL schema file
- Basic knowledge of Supabase and PostgreSQL

## 🚀 Quick Setup

### 1. Set Up Supabase Project

1. Go to [supabase.com](https://supabase.com) and create a new project
2. Wait for the project to be ready (2-3 minutes)
3. Navigate to the SQL Editor in your Supabase dashboard

### 2. Run the Database Schema

1. Copy the entire SQL schema provided
2. Paste it into the Supabase SQL Editor
3. Click "Run" to execute the schema
4. The schema will create all tables, indexes, policies, and seed data

### 3. Configure Environment Variables

1. Copy the `.env.example` file to `.env`:
   ```bash
   cp .env.example .env
   ```

2. Fill in your Supabase credentials:
   - Get your project URL: Supabase Dashboard → Settings → API → Project URL
   - Get your anon key: Supabase Dashboard → Settings → API → anon/public key

3. Your `.env` file should look like:
   ```
   SUPABASE_URL=https://your-project-id.supabase.co
   SUPABASE_ANON_KEY=your-public-anon-key-here
   ```

### 4. Test the Connection

1. Open `test-connection.html` in your browser
2. Click "Quick Connection Test" to verify basic connectivity
3. Click "Full Diagnostic" to test all database features

## 🔧 Configuration

### Environment Variables

The dashboard supports multiple methods for configuration:

1. **`.env` file** (recommended for development)
2. **Environment variables** (for production)
3. **Inline configuration** (fallback)

### Module Configuration

The database integration is split into several modules:

- `js/supabase-config.js` - Configuration and constants
- `js/database.js` - Database operations and queries
- `js/test-connection.js` - Testing utilities

## 📊 Database Schema Overview

### Public Access Tables

The dashboard uses read-only access to these tables:

- **`buses`** - Bus fleet information and status
- **`trips`** - Active trips with GPS tracking
- **`passenger_counts`** - Real-time passenger counts
- **`emergency_alerts`** - Emergency notifications
- **`notifications`** - System announcements
- **`fare_matrix`** - Route pricing information

### Key Features

#### Real-time Updates
- Buses status and location
- Passenger counts
- Emergency alerts
- System notifications

#### Authentication
- Role-based access control
- Staff user management
- Session handling

#### Data Views
- `trip_statistics` - Trip analytics
- `sms_statistics` - SMS delivery stats
- `emergency_statistics` - Emergency alert analytics
- `gps_statistics` - GPS tracking analytics

## 🎯 Usage

### Starting the Dashboard

1. Ensure your `.env` file is configured
2. Open `index.html` in a web browser
3. The dashboard will automatically connect to the database
4. If connection fails, it will fall back to demo data

### Testing Without Database

The dashboard includes a fallback mode that works without a database:
- Uses sample data for demonstration
- Simulates real-time updates
- Useful for development and testing

### Database Connection Status

Check the browser console for connection status:
- ✅ "Connected to CommutAI database with realtime updates" - Live mode
- ⚠️ "Database not available — using simulated live data" - Fallback mode

## 🔐 Public Access Setup

### Row Level Security

The dashboard uses public read access with Row Level Security (RLS) policies. The schema includes policies that allow:

- Public read access to buses, trips, and passenger counts
- Public read access to emergency alerts and notifications
- Public read access to fare matrix information

No authentication is required for passengers to view the dashboard.

### Anonymous Access

The dashboard uses the Supabase anon key for public access. This provides:
- Read-only access to public tables
- Real-time subscription capabilities
- No user authentication required

## 🧪 Testing

### Connection Test Page

Open `test-connection.html` to:
- Test basic database connectivity
- Run comprehensive diagnostics
- Verify table access and permissions
- Test realtime subscriptions

### Manual Testing

Test individual tables using the Supabase SQL Editor:

```sql
-- Test buses table
SELECT * FROM buses LIMIT 5;

-- Test active trips
SELECT * FROM trips WHERE status = 'in_progress';

-- Test emergency alerts
SELECT * FROM emergency_alerts WHERE status = 'active';
```

## 🐛 Troubleshooting

### Connection Issues

**Problem**: "Database not available — using simulated live data"

**Solutions**:
1. Check your `.env` file has correct credentials
2. Verify Supabase project is active
3. Check Row Level Security policies allow public access
4. Test connection using `test-connection.html`

### Public Access Issues

**Problem**: Permission denied errors

**Solutions**:
1. Verify RLS policies allow public (`anon`) read access
2. Check anon key is correct and active
3. Ensure tables are published in supabase_realtime
4. Verify Supabase project is not paused

### Real-time Updates Not Working

**Problem**: Data not updating in real-time

**Solutions**:
1. Check realtime publications are enabled
2. Verify table is added to `supabase_realtime` publication
3. Check browser console for WebSocket errors
4. Ensure Supabase project supports realtime

### Permission Errors

**Problem**: "Permission denied" errors

**Solutions**:
1. Check RLS policies on tables
2. Verify user role has appropriate permissions
3. Check service role key for admin operations
4. Review policy conditions

## 📈 Performance Optimization

### Indexes

The schema includes optimized indexes for:
- Trip lookups by conductor and status
- QR card and ticket lookups by UID
- GPS and passenger count queries
- Emergency alert filtering

### Real-time Optimization

- Only subscribe to necessary tables
- Use proper filtering in subscriptions
- Implement efficient data caching
- Optimize query payloads

## 🚀 Deployment

### Production Setup

1. Use environment variables for credentials
2. Enable proper RLS policies
3. Use service role key for server operations
4. Enable SSL for all connections
5. Set up proper backup strategy

### Environment Variables

For production, set these environment variables:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key # Server-side only
```

## 📞 Support

For issues with:
- **Database schema**: Check the SQL comments and structure
- **Supabase**: Visit [Supabase Documentation](https://supabase.com/docs)
- **Dashboard**: Check browser console for error messages

## 🔄 Updates

When updating the schema:
1. Test changes in development first
2. Use migration scripts for production
3. Backup data before major changes
4. Test with connection diagnostic tool

## 📝 Notes

- The dashboard gracefully handles database unavailability
- Real-time features require Supabase project with realtime enabled
- Authentication requires Supabase Auth configured
- Seed data is included for testing purposes