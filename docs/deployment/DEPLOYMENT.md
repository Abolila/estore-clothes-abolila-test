# ABOLILA STORE - Deployment Guide

Complete deployment guide for ABOLILA STORE e-commerce platform on Ubuntu VPS.

## Table of Contents

1. [Domain Setup](#1-domain-setup)
2. [VPS Setup](#2-vps-setup)
3. [Server Security](#3-server-security)
4. [Install Dependencies](#4-install-dependencies)
5. [Database Setup](#5-database-setup)
6. [Application Deployment](#6-application-deployment)
7. [SSL Configuration](#7-ssl-configuration)
8. [Monitoring Setup](#8-monitoring-setup)
9. [Image Compression](#9-image-compression)
10. [Troubleshooting](#10-troubleshooting)

---

## 1. Domain Setup

### Purchasing a Domain

Choose a domain registrar (all offer similar pricing ~$10-15/year for .com):

#### Hostinger
1. Go to https://www.hostinger.com/domain-checker
2. Search for your domain (e.g., `abolila-store.com`)
3. Add to cart and complete purchase
4. Access DNS settings in Hostinger panel

#### Namecheap
1. Go to https://www.namecheap.com
2. Search and purchase domain
3. Navigate to Domain List → Manage → Advanced DNS

#### GoDaddy
1. Go to https://www.godaddy.com
2. Search and purchase domain
3. Go to My Products → DNS

### DNS Configuration

Once you have your VPS IP address, configure DNS records:

| Type | Host | Value | TTL |
|------|------|-------|-----|
| A | @ | YOUR_VPS_IP | 3600 |
| A | www | YOUR_VPS_IP | 3600 |
| CNAME | www | @ | 3600 |

**Note:** DNS propagation takes 5 minutes to 48 hours. Check with:
```bash
dig +short abolila-store.com
nslookup abolila-store.com
```

---

## 2. VPS Setup

### Ordering VPS (Hostinger Example)

1. Go to Hostinger VPS hosting
2. Select plan (KVM 1 minimum recommended):
   - 1 vCPU
   - 4GB RAM
   - 50GB SSD
   - Ubuntu 22.04 LTS

3. Complete purchase and wait for setup email

### Initial SSH Access

```bash
# Connect to your VPS
ssh root@YOUR_VPS_IP

# If using password (temporary)
# Enter the password from your hosting panel

# Generate SSH key on your local machine (if not done)
ssh-keygen -t ed25519 -C "your_email@example.com"

# Copy your public key to server
ssh-copy-id root@YOUR_VPS_IP
```

### System Update

```bash
# Update system packages
sudo apt update && sudo apt upgrade -y

# Set timezone
sudo timedatectl set-timezone UTC

# Install essential tools
sudo apt install -y curl wget git htop unzip
```

---

## 3. Server Security

### Create Non-Root User

```bash
# Create user
sudo adduser abolila

# Add to sudo group
sudo usermod -aG sudo abolila

# Copy SSH keys to new user
sudo mkdir -p /home/abolila/.ssh
sudo cp ~/.ssh/authorized_keys /home/abolila/.ssh/
sudo chown -R abolila:abolila /home/abolila/.ssh
sudo chmod 700 /home/abolila/.ssh
sudo chmod 600 /home/abolila/.ssh/authorized_keys

# Test login in new terminal before proceeding
ssh abolila@YOUR_VPS_IP
```

### Configure SSH Security

```bash
# Edit SSH configuration
sudo nano /etc/ssh/sshd_config
```

Update these settings:
```
Port 22
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 60
```

```bash
# Restart SSH
sudo systemctl restart sshd
```

### Configure UFW Firewall

```bash
# Install UFW
sudo apt install ufw

# Default policies
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow SSH (important: do this first!)
sudo ufw allow 22/tcp

# Allow HTTP and HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# Enable firewall
sudo ufw enable

# Check status
sudo ufw status verbose
```

### Install Fail2ban

```bash
# Install
sudo apt install fail2ban

# Create local configuration
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
sudo nano /etc/fail2ban/jail.local
```

Add/update these settings:
```ini
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5

[sshd]
enabled = true
port = 22
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
bantime = 86400
```

```bash
# Restart fail2ban
sudo systemctl enable fail2ban
sudo systemctl restart fail2ban

# Check status
sudo fail2ban-client status sshd
```

---

## 4. Install Dependencies

### Node.js 20 LTS

```bash
# Install Node.js 20
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Verify installation
node --version  # Should show v20.x.x
npm --version
```

### pnpm Package Manager

```bash
# Install pnpm globally
npm install -g pnpm

# Verify
pnpm --version
```

### PostgreSQL

```bash
# Install PostgreSQL
sudo apt install -y postgresql postgresql-contrib

# Start and enable
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Verify
sudo systemctl status postgresql
```

### Docker (Optional)

```bash
# Install Docker
curl -fsSL https://get.docker.com | sh

# Add user to docker group
sudo usermod -aG docker abolila

# Start and enable
sudo systemctl enable docker
sudo systemctl start docker

# Verify (logout and login for group changes)
docker --version
```

### Nginx

```bash
# Install Nginx
sudo apt install -y nginx

# Start and enable
sudo systemctl start nginx
sudo systemctl enable nginx

# Verify
sudo systemctl status nginx
curl localhost
```

### PM2 Process Manager

```bash
# Install PM2 globally
npm install -g pm2

# Setup PM2 startup script
pm2 startup systemd -u abolila --hp /home/abolila

# Verify
pm2 --version
```

### Certbot (Let's Encrypt SSL)

```bash
# Install Certbot
sudo apt install -y certbot python3-certbot-nginx

# Verify
certbot --version
```

---

## 5. Database Setup

### Create PostgreSQL Database

```bash
# Switch to postgres user
sudo -u postgres psql

# Create database and user
CREATE USER abolila_user WITH PASSWORD 'your_secure_password_here';
CREATE DATABASE abolila_store OWNER abolila_user;
GRANT ALL PRIVILEGES ON DATABASE abolila_store TO abolila_user;

# Enable UUID extension
\c abolila_store
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

# Exit
\q
```

### Configure PostgreSQL Security

```bash
# Edit pg_hba.conf to allow password authentication
sudo nano /etc/postgresql/14/main/pg_hba.conf
```

Ensure this line exists:
```
local   all             abolila_user                            md5
host    all             abolila_user    127.0.0.1/32            md5
```

```bash
# Restart PostgreSQL
sudo systemctl restart postgresql

# Test connection
psql -U abolila_user -d abolila_store -h localhost
```

### Run Prisma Migrations

```bash
# Navigate to application directory
cd /var/www/abolila-store

# Run migrations
npx prisma migrate deploy

# Generate Prisma client
npx prisma generate
```

### Seed Initial Data

```bash
# Run seed script
npx ts-node prisma/scripts/seed.ts

# Or using pnpm script
pnpm db:seed
```

---

## 6. Application Deployment

### Clone Repository

```bash
# Create web directory
sudo mkdir -p /var/www
sudo chown abolila:abolila /var/www

# Clone repository
cd /var/www
git clone https://github.com/Abolila/estore-clothes-abolila-test.git abolila-store
cd abolila-store
```

### Install Dependencies

```bash
# Install production dependencies
pnpm install --frozen-lockfile
```

### Configure Environment Variables

```bash
# Copy example environment file
cp .env.production.example .env

# Edit with your values
nano .env
```

Required environment variables:
```env
# Database
DATABASE_URL="postgresql://abolila_user:your_password@localhost:5432/abolila_store"

# NextAuth
NEXTAUTH_SECRET="generate_32_char_secret_here"
NEXTAUTH_URL="https://abolila-store.com"

# Application
NODE_ENV="production"
NEXT_PUBLIC_APP_URL="https://abolila-store.com"
```

Generate secure secret:
```bash
openssl rand -base64 32
```

### Build Application

```bash
# Build Next.js application
pnpm build
```

### Start with PM2

```bash
# Start application
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save

# View logs
pm2 logs abolila

# Monitor
pm2 monit
```

### Configure Nginx

```bash
# Copy Nginx configuration
sudo cp nginx.conf /etc/nginx/sites-available/abolila-store

# Create symlink
sudo ln -s /etc/nginx/sites-available/abolila-store /etc/nginx/sites-enabled/

# Remove default site
sudo rm /etc/nginx/sites-enabled/default

# Test configuration
sudo nginx -t

# Reload Nginx
sudo systemctl reload nginx
```

---

## 7. SSL Configuration

### Obtain SSL Certificate

```bash
# Request certificate
sudo certbot --nginx -d abolila-store.com -d www.abolila-store.com

# Follow the prompts:
# - Enter email
# - Agree to terms
# - Choose redirect option (recommended: 2)
```

### Auto-Renewal Setup

```bash
# Test renewal
sudo certbot renew --dry-run

# Certbot adds automatic renewal via systemd timer
sudo systemctl status certbot.timer
```

### Manual Renewal Cron (Backup)

```bash
# Edit crontab
sudo crontab -e

# Add renewal job (runs twice daily)
0 3,15 * * * /usr/bin/certbot renew --quiet --post-hook "systemctl reload nginx"
```

---

## 8. Monitoring Setup

### PM2 Monitoring (Free)

```bash
# Real-time monitoring
pm2 monit

# Dashboard
pm2 list

# View logs
pm2 logs abolila --lines 100

# View metrics
pm2 show abolila
```

### Simple Uptime Check Script

Create `/home/abolila/scripts/healthcheck.sh`:
```bash
#!/bin/bash
URL="https://abolila-store.com/api/health"
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" $URL)

if [ $RESPONSE -ne 200 ]; then
    echo "$(date): Site is DOWN (HTTP $RESPONSE)" >> /var/log/abolila-healthcheck.log
    # Restart PM2 application
    pm2 restart abolila
fi
```

```bash
# Make executable
chmod +x /home/abolila/scripts/healthcheck.sh

# Add to crontab (check every 5 minutes)
crontab -e
*/5 * * * * /home/abolila/scripts/healthcheck.sh
```

### Log Rotation

Create `/etc/logrotate.d/abolila`:
```
/home/abolila/.pm2/logs/*.log {
    daily
    rotate 7
    compress
    delaycompress
    missingok
    notifempty
    create 0640 abolila abolila
}
```

### System Resource Monitoring

```bash
# Install htop for real-time monitoring
sudo apt install htop

# Check disk usage
df -h

# Check memory
free -m

# Check running processes
htop
```

---

## 9. Image Compression

### Sharp Configuration

The application uses Sharp for image processing. Configuration in `lib/image.ts`:

```typescript
import sharp from 'sharp';

export const imageConfig = {
  maxWidth: 1920,
  maxHeight: 1920,
  quality: 80,
  formats: ['webp', 'jpeg'],
  thumbnailSize: 300,
};

export async function processImage(buffer: Buffer) {
  const image = sharp(buffer);
  const metadata = await image.metadata();
  
  // Resize if larger than max dimensions
  if (metadata.width > imageConfig.maxWidth || 
      metadata.height > imageConfig.maxHeight) {
    image.resize(imageConfig.maxWidth, imageConfig.maxHeight, {
      fit: 'inside',
      withoutEnlargement: true,
    });
  }
  
  // Convert to WebP with quality
  const webp = await image
    .webp({ quality: imageConfig.quality })
    .toBuffer();
  
  // Generate thumbnail
  const thumbnail = await sharp(buffer)
    .resize(imageConfig.thumbnailSize, imageConfig.thumbnailSize, {
      fit: 'cover',
    })
    .webp({ quality: 70 })
    .toBuffer();
  
  return { webp, thumbnail };
}
```

### Image Upload Settings

Recommended upload limits:
- Maximum file size: 5MB per image
- Supported formats: JPEG, PNG, WebP, GIF
- Maximum dimensions: 4096x4096 pixels
- Output format: WebP (with JPEG fallback)

### Storage Directory

```bash
# Create uploads directory
sudo mkdir -p /var/www/abolila-store/public/uploads
sudo chown -R abolila:abolila /var/www/abolila-store/public/uploads

# Set permissions
sudo chmod 755 /var/www/abolila-store/public/uploads
```

---

## 10. Troubleshooting

### Application Won't Start

```bash
# Check PM2 logs
pm2 logs abolila --lines 200

# Check if port is in use
sudo lsof -i :3000

# Check Node.js errors
node -e "require('./node_modules/next')"
```

### Database Connection Issues

```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Test connection
psql -U abolila_user -d abolila_store -h localhost -c "SELECT 1"

# Check logs
sudo tail -f /var/log/postgresql/postgresql-14-main.log
```

### Nginx Issues

```bash
# Test configuration
sudo nginx -t

# Check error logs
sudo tail -f /var/log/nginx/error.log

# Check access logs
sudo tail -f /var/log/nginx/access.log
```

### SSL Certificate Issues

```bash
# Check certificate status
sudo certbot certificates

# Force renewal
sudo certbot renew --force-renewal

# Check Nginx SSL configuration
sudo nginx -t
```

### Memory Issues

```bash
# Check memory usage
free -m

# Check which processes use most memory
ps aux --sort=-%mem | head -10

# Add swap if needed
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
```

### Disk Space Issues

```bash
# Check disk usage
df -h

# Find large files
sudo du -sh /var/* | sort -h

# Clean up
sudo apt autoremove
sudo apt clean
pm2 flush  # Clear PM2 logs
```

---

## Quick Reference Commands

```bash
# Application
pm2 start abolila       # Start
pm2 stop abolila        # Stop
pm2 restart abolila     # Restart
pm2 logs abolila        # View logs

# Nginx
sudo systemctl reload nginx   # Reload config
sudo nginx -t                 # Test config

# PostgreSQL
sudo systemctl restart postgresql
psql -U abolila_user -d abolila_store

# SSL
sudo certbot renew --dry-run

# Backups
./prisma/scripts/backup.sh

# Updates
./scripts/update.sh
```

---

## Related Documentation

- [Security Checklist](../SECURITY.md)
- [Bulk Operations Guide](../BULK_OPERATIONS.md)
- [Database Scripts](../../prisma/scripts/)
- [PM2 Configuration](../../ecosystem.config.js)
- [Nginx Configuration](../../nginx.conf)
