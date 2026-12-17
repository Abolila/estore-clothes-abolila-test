# ABOLILA STORE - Security Checklist

Security checklist and best practices for ABOLILA STORE deployment.

## Pre-Deployment Checklist

### Authentication & Secrets

- [ ] **Change default admin password** - Never use default credentials
- [ ] **Set strong DATABASE_URL** - Use complex password (20+ chars, mixed case, numbers, symbols)
- [ ] **Set strong JWT_SECRET** - Generate with `openssl rand -base64 32` (32+ characters)
- [ ] **Set strong NEXTAUTH_SECRET** - Generate with `openssl rand -base64 32`
- [ ] **Rotate secrets periodically** - Schedule quarterly secret rotation
- [ ] **Never commit secrets** - Use `.env` files and never commit them

### Network Security

- [ ] **Enable HTTPS only** - Redirect all HTTP to HTTPS
- [ ] **Configure firewall (UFW)** - Only allow ports 22, 80, 443
- [ ] **Disable root SSH login** - Use non-root user with sudo
- [ ] **Use SSH key authentication** - Disable password authentication
- [ ] **Install Fail2ban** - Protect against brute force attacks
- [ ] **Configure CORS properly** - Restrict to your domain only

### Database Security

- [ ] **Use non-root database user** - Create dedicated user with limited privileges
- [ ] **Restrict database access** - Only allow localhost connections
- [ ] **Set up automatic backups** - Daily backups with 7-day retention
- [ ] **Test backup restoration** - Verify backups work before you need them
- [ ] **Enable connection encryption** - Use SSL for database connections

### Application Security

- [ ] **Enable rate limiting** - Protect against DDoS and brute force
- [ ] **Review file upload settings** - Limit file types and sizes
- [ ] **Set secure cookie options** - HttpOnly, Secure, SameSite=Strict
- [ ] **Enable audit logging** - Log all admin actions
- [ ] **Input validation** - Validate all user inputs server-side
- [ ] **SQL injection protection** - Use parameterized queries (Prisma handles this)
- [ ] **XSS protection** - Sanitize all user-generated content
- [ ] **CSRF protection** - Use CSRF tokens for all forms

### Dependencies & Updates

- [ ] **Regular dependency updates** - Run `pnpm audit` weekly
- [ ] **Update Node.js** - Keep on latest LTS version
- [ ] **Update system packages** - Run `apt update && apt upgrade` weekly
- [ ] **Monitor security advisories** - Subscribe to security mailing lists
- [ ] **Remove unused dependencies** - Audit and remove unused packages

---

## Security Configurations

### Environment Variables

```env
# Required Security Settings
NODE_ENV=production
NEXTAUTH_SECRET=<generated_32_char_secret>
JWT_SECRET=<generated_32_char_secret>

# Cookie Settings
SESSION_SECURE=true
SESSION_HTTP_ONLY=true
SESSION_SAME_SITE=strict

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# File Upload
MAX_FILE_SIZE=5242880
ALLOWED_FILE_TYPES=image/jpeg,image/png,image/webp
```

### Secure HTTP Headers (Nginx)

Add to Nginx configuration:
```nginx
# Security Headers
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:;" always;
add_header Permissions-Policy "camera=(), microphone=(), geolocation=()" always;

# Hide server version
server_tokens off;
```

### SSH Configuration (/etc/ssh/sshd_config)

```
Port 22
Protocol 2
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
MaxAuthTries 3
LoginGraceTime 60
ClientAliveInterval 300
ClientAliveCountMax 2
X11Forwarding no
AllowUsers abolila
```

### Fail2ban Configuration

```ini
[DEFAULT]
bantime = 3600
findtime = 600
maxretry = 5
ignoreip = 127.0.0.1/8

[sshd]
enabled = true
port = 22
filter = sshd
logpath = /var/log/auth.log
maxretry = 3
bantime = 86400

[nginx-http-auth]
enabled = true
filter = nginx-http-auth
port = http,https
logpath = /var/log/nginx/error.log
maxretry = 3

[nginx-botsearch]
enabled = true
filter = nginx-botsearch
port = http,https
logpath = /var/log/nginx/access.log
maxretry = 2
```

---

## Security Best Practices

### Password Requirements

For admin and user passwords:
- Minimum 12 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number
- At least one special character
- Not a common password or dictionary word

### Session Management

```typescript
// Recommended session configuration
export const sessionConfig = {
  maxAge: 24 * 60 * 60, // 24 hours
  secure: process.env.NODE_ENV === 'production',
  httpOnly: true,
  sameSite: 'strict' as const,
  path: '/',
};
```

### Rate Limiting Configuration

```typescript
// API rate limiting
export const rateLimits = {
  // General API endpoints
  api: {
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per window
  },
  // Login endpoint (stricter)
  login: {
    windowMs: 15 * 60 * 1000,
    max: 5, // 5 attempts per 15 minutes
  },
  // Password reset
  passwordReset: {
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // 3 attempts per hour
  },
  // File upload
  upload: {
    windowMs: 60 * 60 * 1000,
    max: 50, // 50 uploads per hour
  },
};
```

### File Upload Security

```typescript
// Secure file upload configuration
export const uploadConfig = {
  maxFileSize: 5 * 1024 * 1024, // 5MB
  allowedMimeTypes: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/gif',
  ],
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp', '.gif'],
  uploadDir: '/var/www/abolila-store/public/uploads',
  
  // Validate file content, not just extension
  validateContent: true,
  
  // Rename files to prevent path traversal
  renameFiles: true,
  
  // Generate random filenames
  generateFilename: () => `${Date.now()}-${crypto.randomUUID()}`,
};
```

---

## Incident Response

### If You Suspect a Breach

1. **Isolate the system**
   ```bash
   # Block all incoming connections except your IP
   sudo ufw default deny incoming
   sudo ufw allow from YOUR_IP to any port 22
   ```

2. **Preserve evidence**
   ```bash
   # Copy logs before they rotate
   sudo cp -r /var/log /root/incident-logs-$(date +%Y%m%d)
   ```

3. **Check for unauthorized access**
   ```bash
   # Check recent logins
   last -20
   
   # Check failed login attempts
   grep "Failed password" /var/log/auth.log
   
   # Check currently logged in users
   who
   
   # Check for unusual processes
   ps aux | grep -v "^root\|^www-data\|^postgres\|^abolila"
   ```

4. **Review application logs**
   ```bash
   # Check PM2 logs for unusual activity
   pm2 logs abolila --lines 1000 | grep -i "error\|unauthorized\|failed"
   ```

5. **Rotate all secrets**
   - Database password
   - JWT_SECRET
   - NEXTAUTH_SECRET
   - Admin passwords

6. **Update and patch**
   ```bash
   sudo apt update && sudo apt upgrade -y
   pnpm update
   ```

### Security Contacts

Maintain a list of contacts for security incidents:
- Hosting provider support
- Domain registrar
- Payment processor (if applicable)
- Local law enforcement (for serious breaches)

---

## Regular Security Tasks

### Daily
- Monitor application logs for anomalies
- Check Fail2ban status: `sudo fail2ban-client status`

### Weekly
- Review access logs: `sudo tail -1000 /var/log/nginx/access.log | grep -v "200\|304"`
- Run dependency audit: `pnpm audit`
- Check disk usage: `df -h`

### Monthly
- Update system packages: `sudo apt update && sudo apt upgrade`
- Update Node.js dependencies: `pnpm update`
- Review user accounts and access
- Test backup restoration
- Review and update firewall rules

### Quarterly
- Rotate all secrets and passwords
- Full security audit
- Review and update this checklist
- Penetration testing (if resources permit)

---

## Compliance Notes

### Data Protection

If storing customer data, ensure compliance with:
- GDPR (European customers)
- CCPA (California customers)
- Local data protection laws

Key requirements:
- Secure data storage and transmission
- Clear privacy policy
- Right to access and delete data
- Data breach notification procedures
- Minimal data collection

### Payment Processing

If processing payments:
- Use established payment providers (Stripe, PayPal)
- Never store raw credit card numbers
- PCI DSS compliance for card data
- SSL/TLS for all payment pages

---

## Additional Resources

- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Next.js Security Best Practices](https://nextjs.org/docs/advanced-features/security-headers)
- [Node.js Security Checklist](https://blog.risingstack.com/node-js-security-checklist/)
- [PostgreSQL Security](https://www.postgresql.org/docs/current/security.html)
- [Ubuntu Server Guide](https://ubuntu.com/server/docs)
