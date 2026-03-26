# BarberQueue Deployment Guide

## Table of Contents
- [Prerequisites](#prerequisites)
- [Local Development Setup](#local-development-setup)
- [Production Deployment Options](#production-deployment-options)
- [Environment Configuration](#environment-configuration)
- [Database Setup](#database-setup)
- [Deployment Checklist](#deployment-checklist)
- [Troubleshooting](#troubleshooting)

## Prerequisites

### Required
- Node.js 18+ installed
- PostgreSQL 15+ installed and running
- Git installed

### Optional (for specific deployment methods)
- Docker & Docker Compose (for containerized deployment)
- PM2 (for process management)
- Nginx (for reverse proxy)

## Local Development Setup

### 1. Clone the Repository
```bash
git clone https://github.com/atreyakamat/BarberQueue.git
cd BarberQueue
```

### 2. Install Dependencies
```bash
npm run install-deps
```

This command installs dependencies for:
- Root package (concurrently for running dev servers)
- Server (backend dependencies)
- Client (frontend dependencies)

### 3. Setup PostgreSQL Database
```bash
# Create development database
createdb barberqueue

# Create test database (optional, for running tests)
createdb barberqueue_test
```

### 4. Configure Environment Variables

#### Server (.env)
Copy the example file and update with your values:
```bash
cd server
cp .env.example .env
```

Edit `server/.env`:
```env
# PostgreSQL connection
PG_HOST=localhost
PG_PORT=5432
PG_DATABASE=barberqueue
PG_USER=postgres
PG_PASSWORD=your_password_here
PG_TEST_DATABASE=barberqueue_test

# JWT Secret (change in production!)
JWT_SECRET=your-super-secret-jwt-key-here-change-in-production

# Server Configuration
PORT=5000
NODE_ENV=development

# Frontend URL (for CORS)
CLIENT_URL=http://localhost:3000
```

#### Client (.env)
```bash
cd ../client
cp .env.example .env
```

Edit `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 5. Run Database Migrations
```bash
cd server
npm run migrate
```

### 6. Seed Initial Data (Optional)
```bash
cd server
npm run seed
```

This creates test users:
- Admin: 9999999999 / admin123
- Barber: 9876543210 / password123
- Customer: 9876543213 / password123

### 7. Start Development Servers
```bash
# From project root
npm run dev
```

This starts:
- Backend server on http://localhost:5000
- Frontend dev server on http://localhost:3000

Or run them separately:
```bash
# Terminal 1: Backend
npm run server

# Terminal 2: Frontend
npm run client
```

## Production Deployment Options

### Option 1: Docker Deployment (Recommended)

#### Build and Run with Docker Compose
```bash
docker-compose up -d
```

This starts:
- Application server (Node.js backend)
- Nginx (serving frontend + proxying API)
- PostgreSQL database

Access the application at http://localhost

#### Stop the containers
```bash
docker-compose down
```

#### View logs
```bash
docker-compose logs -f app
```

### Option 2: Manual Deployment

#### 1. Build the Frontend
```bash
cd client
npm install
npm run build
```

The production build will be in `client/dist/`

#### 2. Configure Production Environment
```bash
cd ../server
cp .env.example .env.production
```

Edit `server/.env.production`:
```env
NODE_ENV=production
PORT=5000
PG_HOST=your_postgres_host
PG_DATABASE=barberqueue
PG_USER=your_postgres_user
PG_PASSWORD=your_postgres_password
JWT_SECRET=your-production-jwt-secret-change-this
CLIENT_URL=https://yourdomain.com
```

#### 3. Install Production Dependencies
```bash
cd server
npm install --only=production
```

#### 4. Run Database Migrations
```bash
NODE_ENV=production npm run migrate
```

#### 5. Start the Server
```bash
NODE_ENV=production npm start
```

### Option 3: PM2 Deployment

PM2 is a production process manager for Node.js applications.

#### 1. Install PM2 Globally
```bash
npm install -g pm2
```

#### 2. Create PM2 Ecosystem File
Create `ecosystem.config.js` in the project root:

```javascript
module.exports = {
  apps: [{
    name: 'barberqueue-api',
    script: './server/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development',
      PORT: 5000
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/api-error.log',
    out_file: './logs/api-out.log',
    log_file: './logs/api-combined.log',
    time: true
  }]
};
```

#### 3. Start with PM2
```bash
# Create logs directory
mkdir -p logs

# Start the application
pm2 start ecosystem.config.js --env production

# Save PM2 configuration
pm2 save

# Setup PM2 to start on system boot
pm2 startup
```

#### 4. PM2 Commands
```bash
# View logs
pm2 logs barberqueue-api

# Monitor
pm2 monit

# Restart
pm2 restart barberqueue-api

# Stop
pm2 stop barberqueue-api

# View status
pm2 status
```

### Option 4: Cloud Platform Deployment

#### Render.com
1. Create a new Web Service
2. Connect your GitHub repository
3. Set build command: `cd client && npm install && npm run build && cd ../server && npm install`
4. Set start command: `cd server && npm start`
5. Add environment variables from `.env.production`
6. Create a PostgreSQL database instance on Render
7. Connect the database to your web service

#### Railway.app
1. Create a new project
2. Deploy from GitHub repository
3. Add PostgreSQL plugin
4. Set environment variables
5. Railway will auto-detect and deploy

#### Heroku
```bash
# Login to Heroku
heroku login

# Create new app
heroku create your-barberqueue-app

# Add PostgreSQL addon
heroku addons:create heroku-postgresql:mini

# Set environment variables
heroku config:set JWT_SECRET=your-secret-here
heroku config:set NODE_ENV=production

# Deploy
git push heroku main

# Run migrations
heroku run npm run migrate --prefix server
```

## Environment Configuration

### Required Environment Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `PG_HOST` | PostgreSQL host | `localhost` or `db.render.com` |
| `PG_PORT` | PostgreSQL port | `5432` |
| `PG_DATABASE` | Database name | `barberqueue` |
| `PG_USER` | Database user | `postgres` |
| `PG_PASSWORD` | Database password | `your_secure_password` |
| `JWT_SECRET` | Secret key for JWT tokens | Generate with `openssl rand -hex 32` |
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Environment mode | `development` or `production` |
| `CLIENT_URL` | Frontend URL for CORS | `http://localhost:3000` or your domain |

### Optional Environment Variables

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | Full PostgreSQL connection string (overrides individual PG_* vars) |
| `PG_TEST_DATABASE` | Test database name (for running tests) |
| `TWILIO_SID` | Twilio SID for SMS notifications |
| `TWILIO_TOKEN` | Twilio auth token |
| `TWILIO_PHONE` | Twilio phone number |
| `RAZORPAY_KEY` | Razorpay key for payments |
| `RAZORPAY_SECRET` | Razorpay secret |

## Database Setup

### PostgreSQL Cloud Providers

#### ElephantSQL (Free Tier Available)
1. Sign up at https://www.elephantsql.com/
2. Create a new instance (Tiny Turtle is free)
3. Copy the connection URL
4. Set as `DATABASE_URL` environment variable

#### Render PostgreSQL
1. Create PostgreSQL database on Render
2. Copy internal/external connection strings
3. Use in your environment variables

#### Neon (Serverless Postgres)
1. Sign up at https://neon.tech/
2. Create a new project
3. Copy connection string
4. Set as `DATABASE_URL`

### Local PostgreSQL Setup

#### macOS (using Homebrew)
```bash
brew install postgresql@15
brew services start postgresql@15
createdb barberqueue
```

#### Ubuntu/Debian
```bash
sudo apt update
sudo apt install postgresql postgresql-contrib
sudo systemctl start postgresql
sudo -u postgres createdb barberqueue
```

#### Windows
1. Download PostgreSQL from https://www.postgresql.org/download/windows/
2. Run the installer
3. Use pgAdmin or psql to create database

### Database Migrations

Run migrations to set up database schema:
```bash
cd server
npm run migrate
```

Rollback last migration (if needed):
```bash
cd server
npm run migrate:rollback
```

Create new migration:
```bash
cd server
npm run migrate:make migration_name
```

## Deployment Checklist

### Pre-Deployment
- [ ] All tests passing (`npm test` in server/)
- [ ] Frontend builds successfully (`npm run build` in client/)
- [ ] Environment variables configured
- [ ] Database created and accessible
- [ ] JWT_SECRET changed from default
- [ ] Sensitive data removed from code

### Database
- [ ] PostgreSQL instance running
- [ ] Database created
- [ ] Migrations run successfully
- [ ] (Optional) Seed data loaded

### Security
- [ ] Strong JWT_SECRET set
- [ ] Database credentials secured
- [ ] CORS configured correctly (CLIENT_URL)
- [ ] No sensitive data in repository
- [ ] .env files in .gitignore
- [ ] HTTPS enabled (for production)

### Application
- [ ] Dependencies installed
- [ ] Frontend built for production
- [ ] Backend starts without errors
- [ ] API endpoints responding
- [ ] Database connections working

### Post-Deployment
- [ ] Test user registration
- [ ] Test user login
- [ ] Test booking creation
- [ ] Test queue functionality
- [ ] Test real-time updates (Socket.io)
- [ ] Verify error logging
- [ ] Setup monitoring (optional)

## Troubleshooting

### Common Issues

#### "Cannot connect to database"
- Verify PostgreSQL is running
- Check PG_* environment variables
- Test connection with: `psql -h $PG_HOST -U $PG_USER -d $PG_DATABASE`
- For DATABASE_URL, ensure format: `postgres://user:password@host:port/database`

#### "JWT_SECRET is not defined"
- Set JWT_SECRET in server/.env
- For production, generate secure secret: `openssl rand -hex 32`

#### "Port 5000 already in use"
- Change PORT in .env file
- Kill existing process: `lsof -ti:5000 | xargs kill`

#### Frontend can't connect to API
- Verify VITE_API_URL in client/.env
- Check CORS settings (CLIENT_URL in server/.env)
- Ensure backend is running

#### Tests failing with database errors
- Create test database: `createdb barberqueue_test`
- Set PG_TEST_DATABASE in .env
- Run migrations on test DB

#### Build errors in production
- Run `npm install` (not `npm install --only=production`) before build
- Check Node.js version (requires 18+)
- Clear node_modules and reinstall if issues persist

### Logs

#### Development
- Backend logs appear in terminal
- Frontend logs in browser console

#### Production (PM2)
```bash
pm2 logs barberqueue-api
tail -f logs/api-error.log
tail -f logs/api-out.log
```

#### Docker
```bash
docker-compose logs -f app
docker logs <container_id>
```

### Getting Help

1. Check application logs
2. Review environment variables
3. Verify database connectivity
4. Check GitHub Issues: https://github.com/atreyakamat/BarberQueue/issues
5. Review API endpoints in README.md

## Monitoring and Maintenance

### Health Checks
The server exposes basic health endpoints (if implemented):
- `GET /health` - Basic health check
- `GET /api/health` - API health check

### Database Backups

#### PostgreSQL Backup
```bash
pg_dump -h $PG_HOST -U $PG_USER $PG_DATABASE > backup.sql
```

#### PostgreSQL Restore
```bash
psql -h $PG_HOST -U $PG_USER -d $PG_DATABASE < backup.sql
```

### Updating the Application

```bash
# Pull latest changes
git pull origin main

# Install any new dependencies
npm run install-deps

# Run new migrations
cd server && npm run migrate

# Rebuild frontend
cd ../client && npm run build

# Restart server (if using PM2)
pm2 restart barberqueue-api
```

## Performance Optimization

### Production Best Practices

1. **Enable compression**: Nginx or Express compression middleware
2. **Use CDN**: For static assets (images, CSS, JS)
3. **Database indexing**: Already configured in migrations
4. **Connection pooling**: Knex.js handles this
5. **Caching**: Consider Redis for session/queue data
6. **Rate limiting**: Implement if needed for API protection
7. **Monitoring**: Use tools like PM2 monitoring, New Relic, or Datadog

### Scaling

#### Horizontal Scaling
- Use PM2 cluster mode (already configured in ecosystem.config.js)
- Load balance with Nginx
- Scale database with read replicas

#### Vertical Scaling
- Increase server resources (CPU, RAM)
- Optimize database queries
- Use database indexes effectively

## Security Considerations

- Change all default passwords and secrets
- Use HTTPS in production
- Keep dependencies updated (`npm audit fix`)
- Implement rate limiting
- Sanitize user inputs (already done in code)
- Use prepared statements (Knex.js handles this)
- Regular security audits
- Backup data regularly

## License

MIT License - see LICENSE file for details
