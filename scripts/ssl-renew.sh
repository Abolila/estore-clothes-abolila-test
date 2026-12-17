#!/bin/bash
#
# ABOLILA STORE - SSL Certificate Renewal Script
#
# Renews Let's Encrypt SSL certificates and reloads Nginx.
# This script is typically run via cron.
#
# Usage:
#   ./ssl-renew.sh
#   ./ssl-renew.sh --force
#
# Crontab entry (run twice daily):
#   0 3,15 * * * /var/www/abolila-store/scripts/ssl-renew.sh >> /var/log/abolila-ssl-renew.log 2>&1
#

set -e

# Configuration
DOMAIN="${DOMAIN:-abolila-store.com}"
LOG_FILE="/var/log/abolila-ssl-renew.log"

# Parse arguments
FORCE=""
for arg in "$@"; do
    case $arg in
        --force)
            FORCE="--force-renewal"
            ;;
    esac
done

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "============================================"
echo "  ABOLILA STORE - SSL Certificate Renewal"
echo "  $(date)"
echo "============================================"
echo ""

# Check if running as root (required for certbot)
if [ "$EUID" -ne 0 ]; then
    echo -e "${RED}ERROR: This script must be run as root${NC}"
    echo "Use: sudo ./ssl-renew.sh"
    exit 1
fi

# Check if certbot is installed
if ! command -v certbot &> /dev/null; then
    echo -e "${RED}ERROR: certbot is not installed${NC}"
    echo "Install with: sudo apt install certbot python3-certbot-nginx"
    exit 1
fi

# Check current certificate status
echo "Current certificate status:"
certbot certificates 2>/dev/null | grep -A 5 "$DOMAIN" || echo "No certificates found for $DOMAIN"
echo ""

# Attempt renewal
echo "Attempting certificate renewal..."
if certbot renew $FORCE --quiet --non-interactive; then
    echo -e "${GREEN}✓ Certificate renewal successful${NC}"
    
    # Reload Nginx to pick up new certificate
    echo ""
    echo "Reloading Nginx..."
    if systemctl reload nginx; then
        echo -e "${GREEN}✓ Nginx reloaded successfully${NC}"
    else
        echo -e "${RED}✗ Failed to reload Nginx${NC}"
        exit 1
    fi
else
    echo -e "${YELLOW}⚠ No certificates renewed (not due yet or error occurred)${NC}"
fi

echo ""

# Show certificate expiry
echo "Certificate expiry dates:"
certbot certificates 2>/dev/null | grep -E "(Certificate Name|Expiry Date)" || echo "Could not retrieve certificate info"

echo ""
echo "============================================"
echo -e "${GREEN}  SSL Renewal Check Complete${NC}"
echo "============================================"

# Verify SSL is working
echo ""
echo "Verifying SSL connection..."
if curl -s -o /dev/null -w "%{http_code}" "https://$DOMAIN" | grep -q "200\|301\|302"; then
    echo -e "${GREEN}✓ HTTPS is working${NC}"
else
    echo -e "${YELLOW}⚠ HTTPS check returned unexpected status${NC}"
fi
