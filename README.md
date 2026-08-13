# CommutAI Dashboard

A public real-time transportation dashboard integrated with Supabase database for live bus tracking, passenger monitoring, and emergency alerts. Designed for passengers to view real-time bus information without requiring authentication.

## 🚀 Features

- **Live Bus Tracking**: Real-time bus locations and status updates
- **Passenger Monitoring**: Current passenger counts and seat availability
- **Emergency Alerts**: Real-time emergency notifications and status
- **Route Information**: Dynamic route data from fare matrix
- **Public Access**: No authentication required - open to all passengers
- **Real-time Updates**: Supabase-powered live data synchronization
- **Fallback Mode**: Works with demo data when database is unavailable

## 📋 Prerequisites

- Modern web browser with ES6 module support
- Supabase project (for live database features)
- Local web server (optional, for avoiding CORS issues)

## 🔧 Quick Start

### 1. Database Setup

1. Create a Supabase project at [supabase.com](https://supabase.com)
2. Run the provided SQL schema in the Supabase SQL Editor
3. Configure your environment variables (see below)

### 2. Configuration

Copy `.env.example` to `.env` and add your Supabase credentials:

```bash
cp .env.example .env
```

Edit `.env`:
```
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-public-anon-key-here
```

### 3. Run the Dashboard

Open `index.html` in your web browser, or use a local server:

```bash
# Using Python 3
python -m http.server 8000

# Using Node.js
npx serve .

# Then open http://localhost:8000
```

### 4. Test Connection

Open `test-connection.html` to verify your database setup.

## 📁 Project Structure

```
commutai-dashboard/
├── index.html              # Main dashboard page
├── test-connection.html    # Database connection testing
├── .env.example            # Environment variables template
├── DATABASE_SETUP.md       # Detailed setup guide
├── css/
│   └── styles.css         # Dashboard styling
├── js/
│   ├── app.js             # Main application logic
│   ├── supabase-config.js # Supabase configuration
│   ├── database.js        # Database operations
│   ├── auth.js            # Authentication handling
│   ├── test-connection.js # Testing utilities
│   └── tailwind.config.js # TailwindCSS configuration
└── images/                # Dashboard images and logos
```

## 🗄️ Database Schema

The dashboard uses a public-access subset of the comprehensive database schema:

- **Bus Operations**: `buses`, `trips`, `gps_logs`
- **Passenger Information**: `passenger_counts`
- **Emergency Systems**: `emergency_alerts`
- **System Information**: `notifications`
- **Route Information**: `fare_matrix`

The dashboard uses read-only access to these tables with public Row Level Security policies. See the provided SQL schema file for complete table definitions.

## 📊 Real-time Features

The dashboard uses Supabase Realtime for:

- Live bus position updates
- Passenger count changes
- Emergency alert notifications
- System announcements

Real-time subscriptions are automatically established when database connection is successful.

## 🧪 Testing

### Connection Testing

Use `test-connection.html` to:
- Verify database connectivity
- Test table access permissions
- Check realtime subscription capability
- Run comprehensive diagnostics

### Manual Testing

The dashboard includes a fallback mode with demo data for testing without a database.

## 🐛 Troubleshooting

### Database Connection Issues

1. Verify `.env` file has correct credentials
2. Check Supabase project is active
3. Test with `test-connection.html`
4. Check browser console for errors

### Real-time Updates Not Working

1. Verify realtime is enabled in Supabase
2. Check table publications in schema
3. Review browser console for WebSocket errors
4. Ensure network allows WebSocket connections

### Permission Errors

1. Check RLS policies allow public access
2. Verify anon key has proper permissions
3. Ensure tables are in supabase_realtime publication
4. Check Supabase project is not paused

## 📚 Documentation

- **[DATABASE_SETUP.md](DATABASE_SETUP.md)** - Comprehensive database setup guide
- **SQL Schema** - Complete database schema with tables, policies, and seed data
- **Code Comments** - Inline documentation in JavaScript files

## 🚀 Deployment

### Production Considerations

1. Use environment variables for credentials
2. Enable proper Row Level Security
3. Use HTTPS for all connections
4. Implement proper error handling
5. Set up monitoring and logging

### Environment Variables

For production deployment:

```bash
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## 📝 Development

### Adding New Features

1. Add database operations in `database.js`
2. Update configuration in `supabase-config.js` if needed
3. Implement UI changes in `app.js`
4. Test with `test-connection.html`

### Code Style

- Use ES6 modules
- Follow existing naming conventions
- Add comments for complex logic
- Handle errors gracefully

## 🤝 Contributing

When contributing:
1. Test database changes with the diagnostic tool
2. Ensure fallback mode still works
3. Update documentation as needed
4. Follow existing code patterns

## 📄 License

This project is part of the CommutAI transportation management system.

## 🆘 Support

For issues:
1. Check the troubleshooting section
2. Review database setup guide
3. Test with connection diagnostic tool
4. Check browser console for specific errors
