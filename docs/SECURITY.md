# ABOLILA STORE - Security Checklist

Security checklist and step-by-step hardening guide for ABOLILA STORE production deployment.

## Table of Contents

1. [Quick Checklist](#quick-checklist)
2. [Step 1: Generate Secure Secrets](#step-1-generate-secure-secrets)
3. [Step 2: PostgreSQL Hardening](#step-2-postgresql-hardening)
4. [Step 3: UFW Firewall Configuration](#step-3-ufw-firewall-configuration)
5. [Step 4: Fail2ban Setup](#step-4-fail2ban-setup)
6. [Step 5: Nginx Security Headers](#step-5-nginx-security-headers)
7. [Step 6: PM2 Security Best Practices](#step-6-pm2-security-best-practices)
8. [Step 7: SSH Hardening](#step-7-ssh-hardening)
9. [Application Security](#application-security)
10. [Incident Response](#incident-response)
11. [Regular Maintenance](#regular-maintenance)

---

## Quick Checklist

Complete each item before going to production:

### Secrets & Authentication
- [ ] Generate and set JWT_SECRET (32+ chars)
- [ ] Generate and set NEXTAUTH_SECRET (32+ chars)
- [ ] Generate and set database password (24+ chars)
- [ ] Change default admin password
- [ ] Verify .env is in .gitignore

### Server Security
- [ ] Configure UFW firewall (ports 22, 80, 443 only)
- [ ] Install and configure Fail2ban
- [ ] Disable root SSH login
- [ ] Enable SSH key authentication only
- [ ] Create non-root deployment user

### Database Security
- [ ] Create limited database user (not postgres superuser)
- [ ] Restrict database to localhost only
- [ ] Set up automated backups

### Application Security
- [ ] Enable HTTPS only (redirect HTTP)
- [ ] Configure Nginx security headers
- [ ] Set secure PM2 configuration
- [ ] Enable rate limiting
- [ ] Review file upload limits

---

## Step 1: Generate Secure Secrets

Generate all secrets BEFORE deployment. Never reuse secrets across environments.

### Generate JWT_SECRET

```bash
# Generate a 32-byte base64 secret for JWT tokens
openssl rand -base64 32
# Example output: K7gNU3sdo+OL0wNhqoVWhr3g6s1xYv72ol/pe/Unols=
```

### Generate NEXTAUTH_SECRET

```bash
# Generate a separate secret for NextAuth.js
openssl rand -base64 32
# Example output: xvz1A8HcL9fD2kM3nP4qR5sT6uW7yB0cE1gI2jK3lM4=
```

### Generate Database Password

```bash
# Generate a 24-byte password for PostgreSQL
openssl rand -base64 24
# Example output: Hj8Kl2Mn4Op6Qr8St0Uv2Wx4Yz6Ab8C

# For extra security, generate with special characters
openssl rand -base64 32 | tr -dc 'a-zA-Z0-9!@#$%^&*' | head -c 32
```

### Generate Admin Password

```bash
# Generate a strong admin password
openssl rand -base64 18
# Example output: R4nd0mP4ssw0rd!@#
```

### Apply Secrets to .env

```bash
# Edit your environment file
nano /var/www/abolila-store/.env

# Add the generated secrets:
JWT_SECRET="your_generated_jwt_secret_here"
NEXTAUTH_SECRET="your_generated_nextauth_secret_here"
DATABASE_URL="postgresql://abolila_app:your_db_password@localhost:5432/abolila_store"
```

### Verify Secrets Are Not Committed

```bash
# Check .gitignore includes .env
grep "\.env" .gitignore

# Verify .env is not tracked
git status --ignored | grep ".env"

# If .env was accidentally committed, remove from history
git rm --cached .env
git commit -m "Remove .env from tracking"
```

---

## Step 2: PostgreSQL Hardening

Create a limited database user with only the permissions needed.

### Create Limited Application User

```bash
# Connect as postgres superuser
sudo -u postgres psql
```

Run these SQL commands:

```sql
-- Create the application database
CREATE DATABASE abolila_store;

-- Create limited user (replace 'secure_password_here' with generated password)
CREATE USER abolila_app WITH PASSWORD 'secure_password_here';

-- Grant only connection privilege
GRANT CONNECT ON DATABASE abolila_store TO abolila_app;

-- Connect to the application database
\c abolila_store

-- Grant schema usage
GRANT USAGE ON SCHEMA public TO abolila_app;

-- Grant table permissions (SELECT, INSERT, UPDATE, DELETE only - no DROP, TRUNCATE)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO abolila_app;

-- Grant sequence permissions (for auto-increment IDs)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO abolila_app;

-- Set default privileges for future tables
ALTER DEFAULT PRIVILEGES IN SCHEMA public 
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO abolila_app;

ALTER DEFAULT PRIVILEGES IN SCHEMA public 
GRANT USAGE, SELECT ON SEQUENCES TO abolila_app;

-- Verify permissions
\dp

-- Exit
\q
```

### Restrict Database to Localhost Only

```bash
# Edit PostgreSQL configuration
sudo nano /etc/postgresql/14/main/postgresql.conf
```

Ensure this setting:
```
listen_addresses = 'localhost'
```

```bash
# Edit client authentication
sudo nano /etc/postgresql/14/main/pg_hba.conf
```

Replace or add these lines (remove any `trust` entries):
```
# TYPE  DATABASE        USER            ADDRESS                 METHOD
local   all             postgres                                peer
local   abolila_store   abolila_app                             md5
host    abolila_store   abolila_app     127.0.0.1/32            md5
host    abolila_store   abolila_app     ::1/128                 md5

# Reject all other connections
host    all             all             0.0.0.0/0               reject
```

```bash
# Restart PostgreSQL
sudo systemctl restart postgresql

# Test connection with new user
psql -U abolila_app -d abolila_store -h localhost -c "SELECT 1;"
```

### Verify Limited Permissions

```bash
# Connect as abolila_app
psql -U abolila_app -d abolila_store -h localhost

# Try to drop a table (should fail)
DROP TABLE IF EXISTS test_drop;
# ERROR: permission denied

# Try to create a table (should fail)
CREATE TABLE test_create (id INT);
# ERROR: permission denied

# Exit
\q
```

---

## Step 3: UFW Firewall Configuration

Configure Ubuntu's Uncomplicated Firewall to allow only necessary ports.

### Install and Configure UFW

```bash
# Install UFW (usually pre-installed)
sudo apt install ufw

# Reset to defaults (careful on remote servers!)
sudo ufw --force reset

# Set default policies
sudo ufw default deny incoming
sudo ufw default allow outgoing

# Allow SSH (do this FIRST to avoid lockout!)
sudo ufw allow 22/tcp comment 'SSH'

# Allow HTTP
sudo ufw allow 80/tcp comment 'HTTP'

# Allow HTTPS
sudo ufw allow 443/tcp comment 'HTTPS'
```

### Enable Firewall

```bash
# Enable UFW (will prompt for confirmation)
sudo ufw enable

# Check status
sudo ufw status verbose
```

Expected output:
```
Status: active
Logging: on (low)
Default: deny (incoming), allow (outgoing), disabled (routed)
New profiles: skip

To                         Action      From
--                         ------      ----
22/tcp                     ALLOW IN    Anywhere                   # SSH
80/tcp                     ALLOW IN    Anywhere                   # HTTP
443/tcp                    ALLOW IN    Anywhere                   # HTTPS
22/tcp (v6)                ALLOW IN    Anywhere (v6)              # SSH
80/tcp (v6)                ALLOW IN    Anywhere (v6)              # HTTP
443/tcp (v6)               ALLOW IN    Anywhere (v6)              # HTTPS
```

### Additional Security Rules (Optional)

```bash
# Rate limit SSH connections (max 6 connections per 30 seconds)
sudo ufw limit 22/tcp comment 'SSH rate limit'

# Allow specific IP only for SSH (replace with your IP)
# sudo ufw delete allow 22/tcp
# sudo ufw allow from YOUR_IP to any port 22 comment 'SSH from admin IP'

# Block specific abusive IP
# sudo ufw deny from 1.2.3.4

# View all rules with numbers (for deletion)
sudo ufw status numbered
```

### Verify Firewall

```bash
# Check open ports from outside
# Run this from another machine:
nmap -Pn your_server_ip

# Should only show:
# 22/tcp  open  ssh
# 80/tcp  open  http
# 443/tcp open  https
```

---

## Step 4: Fail2ban Setup

Protect against brute force attacks on SSH and the application.

### Install Fail2ban

```bash
sudo apt install fail2ban
```

### Create Local Configuration

```bash
# Create local config (never edit jail.conf directly)
sudo cp /etc/fail2ban/jail.conf /etc/fail2ban/jail.local
sudo nano /etc/fail2ban/jail.local
```

### Configure Jail Settings

Replace/update these sections in `/etc/fail2ban/jail.local`:

```ini
[DEFAULT]
# Ban duration (1 hour)
bantime = 3600

# Time window for counting failures (10 minutes)
findtime = 600

# Max failures before ban
maxretry = 5

# Ignore localhost
ignoreip = 127.0.0.1/8 ::1

# Email notifications (optional)
# destemail = admin@abolila-store.com
# sender = fail2ban@abolila-store.com
# action = %(action_mwl)s

# --------------------------------------------
# SSH Protection
# --------------------------------------------
[sshd]
enabled = true
port = 22
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
bantime = 86400
findtime = 600

# --------------------------------------------
# Nginx Protection
# --------------------------------------------
[nginx-http-auth]
enabled = true
filter = nginx-http-auth
port = http,https
logpath = /var/log/nginx/error.log
maxretry = 3
bantime = 3600

[nginx-botsearch]
enabled = true
filter = nginx-botsearch
port = http,https
logpath = /var/log/nginx/access.log
maxretry = 2
bantime = 86400

[nginx-badbots]
enabled = true
filter = nginx-badbots
port = http,https
logpath = /var/log/nginx/access.log
maxretry = 2
bantime = 86400

# --------------------------------------------
# ABOLILA Application Protection
# --------------------------------------------
[abolila-login]
enabled = true
port = http,https
filter = abolila-login
logpath = /var/log/nginx/abolila-access.log
maxretry = 5
findtime = 300
bantime = 3600

[abolila-api]
enabled = true
port = http,https
filter = abolila-api
logpath = /var/log/nginx/abolila-access.log
maxretry = 100
findtime = 60
bantime = 600
```

### Create Custom Filters for ABOLILA

```bash
# Create filter for failed logins
sudo nano /etc/fail2ban/filter.d/abolila-login.conf
```

Add:
```ini
[Definition]
failregex = ^<HOST> -.*"POST /api/auth/signin.*" (401|403)
            ^<HOST> -.*"POST /api/auth/callback.*" (401|403)
            ^<HOST> -.*"POST /api/login.*" (401|403)
ignoreregex =
```

```bash
# Create filter for API abuse
sudo nano /etc/fail2ban/filter.d/abolila-api.conf
```

Add:
```ini
[Definition]
failregex = ^<HOST> -.*"(GET|POST|PUT|DELETE) /api/.*" (429|403)
ignoreregex = ^<HOST> -.*"GET /api/health.*"
```

### Start and Verify Fail2ban

```bash
# Restart fail2ban
sudo systemctl restart fail2ban
sudo systemctl enable fail2ban

# Check status
sudo fail2ban-client status

# Check specific jail
sudo fail2ban-client status sshd
sudo fail2ban-client status abolila-login

# View banned IPs
sudo fail2ban-client status sshd | grep "Banned IP"

# Manually unban an IP
sudo fail2ban-client set sshd unbanip 1.2.3.4

# Test filter regex
sudo fail2ban-regex /var/log/nginx/abolila-access.log /etc/fail2ban/filter.d/abolila-login.conf
```

---

## Step 5: Nginx Security Headers

Add comprehensive security headers to protect against common attacks.

### Update Nginx Configuration

Edit `/etc/nginx/sites-available/abolila-store` or your nginx.conf:

```nginx
server {
    # ... existing server config ...

    # ===========================================
    # SECURITY HEADERS
    # ===========================================
    
    # Prevent clickjacking
    add_header X-Frame-Options "SAMEORIGIN" always;
    
    # Prevent MIME type sniffing
    add_header X-Content-Type-Options "nosniff" always;
    
    # XSS Protection (legacy browsers)
    add_header X-XSS-Protection "1; mode=block" always;
    
    # Referrer Policy
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    
    # Content Security Policy
    add_header Content-Security-Policy "
        default-src 'self';
        script-src 'self' 'unsafe-inline' 'unsafe-eval';
        style-src 'self' 'unsafe-inline';
        img-src 'self' data: https:;
        font-src 'self' data:;
        connect-src 'self' https:;
        frame-ancestors 'self';
        form-action 'self';
        base-uri 'self';
    " always;
    
    # Permissions Policy (disable unnecessary features)
    add_header Permissions-Policy "
        camera=(),
        microphone=(),
        geolocation=(),
        payment=(),
        usb=(),
        magnetometer=(),
        gyroscope=(),
        accelerometer=()
    " always;
    
    # HSTS (enable after SSL is working)
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains; preload" always;
    
    # Hide server version
    server_tokens off;
    
    # Hide PHP/application version
    more_clear_headers 'X-Powered-By';
    more_clear_headers 'Server';

    # ===========================================
    # RATE LIMITING
    # ===========================================
    
    # Apply to login endpoints
    location = /api/auth/signin {
        limit_req zone=login_limit burst=5 nodelay;
        # ... proxy settings ...
    }
    
    # Apply to all API endpoints
    location /api/ {
        limit_req zone=api_limit burst=20 nodelay;
        # ... proxy settings ...
    }

    # ===========================================
    # BLOCK SENSITIVE FILES
    # ===========================================
    
    # Block access to hidden files
    location ~ /\. {
        deny all;
        access_log off;
        log_not_found off;
    }
    
    # Block access to sensitive files
    location ~* \.(env|git|svn|htaccess|htpasswd|ini|log|sh|sql|conf|bak|swp)$ {
        deny all;
        access_log off;
        log_not_found off;
    }
    
    # Block access to package files
    location ~* (package\.json|package-lock\.json|pnpm-lock\.yaml|tsconfig\.json|\.npmrc)$ {
        deny all;
    }
}
```

### Add Rate Limiting Zones

Add to the `http` block in `/etc/nginx/nginx.conf`:

```nginx
http {
    # Rate limiting zones
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=login_limit:10m rate=1r/s;
    limit_req_zone $binary_remote_addr zone=upload_limit:10m rate=5r/m;
    
    # Connection limiting
    limit_conn_zone $binary_remote_addr zone=conn_limit:10m;
    
    # ... rest of config ...
}
```

### Test and Apply Configuration

```bash
# Test configuration syntax
sudo nginx -t

# If test passes, reload
sudo systemctl reload nginx

# Verify headers are applied
curl -I https://abolila-store.com | grep -E "(X-Frame|X-Content|Content-Security|Strict-Transport)"
```

---

## Step 6: PM2 Security Best Practices

Secure your PM2 process manager configuration.

### Secure ecosystem.config.js

```javascript
module.exports = {
  apps: [{
    name: 'abolila',
    script: 'node_modules/next/dist/bin/next',
    args: 'start',
    cwd: '/var/www/abolila-store',
    
    // Run as non-root user
    user: 'abolila',
    
    // Cluster mode for better isolation
    instances: 'max',
    exec_mode: 'cluster',
    
    // Memory limits (restart if exceeded - prevents memory leaks)
    max_memory_restart: '500M',
    
    // Auto-restart with limits
    autorestart: true,
    max_restarts: 10,
    restart_delay: 1000,
    
    // Environment security
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000,
    },
    
    // Don't expose environment in logs
    merge_logs: true,
    log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    
    // Graceful shutdown
    kill_timeout: 5000,
    wait_ready: true,
    listen_timeout: 10000,
    
    // Node.js security flags
    node_args: [
      '--max-old-space-size=512',
      '--no-deprecation',
    ],
  }],
};
```

### PM2 Security Commands

```bash
# Run PM2 as non-root user
sudo -u abolila pm2 start ecosystem.config.js --env production

# Save PM2 configuration
sudo -u abolila pm2 save

# Set up PM2 startup for non-root user
pm2 startup systemd -u abolila --hp /home/abolila

# Secure PM2 log files
sudo chmod 640 /home/abolila/.pm2/logs/*.log
sudo chown abolila:abolila /home/abolila/.pm2/logs/*.log

# Don't expose PM2 web interface publicly
# If using PM2 Plus, ensure it's properly secured

# Monitor PM2 processes
sudo -u abolila pm2 monit
```

### PM2 Log Rotation

```bash
# Install PM2 log rotation
pm2 install pm2-logrotate

# Configure rotation
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
pm2 set pm2-logrotate:compress true
pm2 set pm2-logrotate:rotateInterval '0 0 * * *'
```

### Verify PM2 Security

```bash
# Check PM2 is not running as root
ps aux | grep PM2 | grep -v grep
# Should show 'abolila' user, not 'root'

# Check process permissions
ls -la /home/abolila/.pm2/

# Verify environment variables are not exposed
pm2 env abolila | grep -E "(SECRET|PASSWORD|KEY)"
# Should not show actual values in production
```

---

## Step 7: SSH Hardening

Secure SSH access to your server.

### Configure SSH

```bash
sudo nano /etc/ssh/sshd_config
```

Apply these settings:

```
# Protocol and port
Protocol 2
Port 22

# Authentication
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
AuthorizedKeysFile .ssh/authorized_keys

# Security limits
MaxAuthTries 3
LoginGraceTime 60
MaxSessions 3
MaxStartups 3:50:10

# Timeouts
ClientAliveInterval 300
ClientAliveCountMax 2

# Disable unused features
X11Forwarding no
AllowTcpForwarding no
AllowAgentForwarding no
PermitTunnel no

# Allow only specific users
AllowUsers abolila

# Use strong ciphers only
Ciphers chacha20-poly1305@openssh.com,aes256-gcm@openssh.com,aes128-gcm@openssh.com
MACs hmac-sha2-512-etm@openssh.com,hmac-sha2-256-etm@openssh.com
KexAlgorithms curve25519-sha256,curve25519-sha256@libssh.org

# Logging
LogLevel VERBOSE
```

```bash
# Test configuration
sudo sshd -t

# Restart SSH (keep current session open!)
sudo systemctl restart sshd

# In a NEW terminal, verify you can still connect
ssh abolila@your_server_ip
```

---

## Application Security

### Environment Variables Security

```bash
# Verify .env file permissions
chmod 600 /var/www/abolila-store/.env
chown abolila:abolila /var/www/abolila-store/.env

# Never log environment variables
# In your application, never console.log(process.env)
```

### Session Configuration

```typescript
// In your NextAuth or session configuration
export const sessionConfig = {
  maxAge: 24 * 60 * 60, // 24 hours
  secure: process.env.NODE_ENV === 'production',
  httpOnly: true,
  sameSite: 'strict' as const,
  path: '/',
};
```

### Rate Limiting in Application

```typescript
// Using express-rate-limit or similar
export const rateLimits = {
  api: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100,
  },
  login: {
    windowMs: 15 * 60 * 1000,
    max: 5,
  },
  passwordReset: {
    windowMs: 60 * 60 * 1000,
    max: 3,
  },
};
```

### File Upload Security

```typescript
export const uploadConfig = {
  maxFileSize: 5 * 1024 * 1024, // 5MB
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  validateContent: true,
  generateFilename: () => `${Date.now()}-${crypto.randomUUID()}`,
};
```

---

## Incident Response

### If You Suspect a Breach

1. **Isolate the system**
   ```bash
   sudo ufw default deny incoming
   sudo ufw allow from YOUR_IP to any port 22
   ```

2. **Preserve evidence**
   ```bash
   sudo cp -r /var/log /root/incident-logs-$(date +%Y%m%d)
   ```

3. **Check for unauthorized access**
   ```bash
   last -20
   grep "Failed password" /var/log/auth.log
   who
   ps aux | grep -v "^root\|^www-data\|^postgres\|^abolila"
   ```

4. **Rotate all secrets** (see Step 1)

5. **Update and patch**
   ```bash
   sudo apt update && sudo apt upgrade -y
   pnpm update
   ```

---

## Regular Maintenance

### Daily
```bash
sudo fail2ban-client status
pm2 logs abolila --lines 50
```

### Weekly
```bash
pnpm audit
sudo tail -1000 /var/log/nginx/abolila-access.log | grep -v "200\|304"
df -h
```

### Monthly
```bash
sudo apt update && sudo apt upgrade
pnpm update
./prisma/scripts/backup.sh
```

### Quarterly
- Rotate all secrets (Step 1)
- Review this checklist
- Test backup restoration

---

## Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Next.js Security](https://nextjs.org/docs/advanced-features/security-headers)
- [PostgreSQL Security](https://www.postgresql.org/docs/current/security.html)
- [Ubuntu Server Security](https://ubuntu.com/server/docs)
