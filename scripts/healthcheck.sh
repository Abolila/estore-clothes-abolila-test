#!/bin/bash
#
# ABOLILA STORE - Health Check Script
#
# Monitors application health and restarts if unresponsive.
# Designed to run via cron every 5 minutes.
#
# Usage:
#   ./healthcheck.sh
#
# Crontab entry:
#   */5 * * * * /var/www/abolila-store/scripts/healthcheck.sh >> /var/log/abolila-healthcheck.log 2>&1
#

# Configuration
URL="${HEALTH_URL:-http://localhost:3000/api/health}"
PM2_APP_NAME="${PM2_APP_NAME:-abolila}"
TIMEOUT=10
MAX_RETRIES=3
LOG_FILE="/var/log/abolila-healthcheck.log"
ALERT_FILE="/tmp/abolila-health-alert"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

log() {
    echo "[$(date '+%Y-%m-%d %H:%M:%S')] $1"
}

check_health() {
    local response
    local http_code
    
    # Make request and capture both response and HTTP code
    response=$(curl -s -w "\n%{http_code}" --max-time $TIMEOUT "$URL" 2>/dev/null)
    http_code=$(echo "$response" | tail -n1)
    
    if [ "$http_code" == "200" ]; then
        return 0
    else
        return 1
    fi
}

restart_app() {
    log "Attempting to restart application..."
    
    # Try graceful reload first
    if pm2 reload "$PM2_APP_NAME" 2>/dev/null; then
        log "Application reloaded successfully"
        return 0
    fi
    
    # If reload fails, try restart
    if pm2 restart "$PM2_APP_NAME" 2>/dev/null; then
        log "Application restarted successfully"
        return 0
    fi
    
    log "Failed to restart application!"
    return 1
}

send_alert() {
    local message="$1"
    
    # Check if we already alerted recently (within 1 hour)
    if [ -f "$ALERT_FILE" ]; then
        local last_alert=$(stat -c %Y "$ALERT_FILE" 2>/dev/null || echo 0)
        local now=$(date +%s)
        local diff=$((now - last_alert))
        
        if [ $diff -lt 3600 ]; then
            log "Alert suppressed (last alert was ${diff}s ago)"
            return
        fi
    fi
    
    # Create alert timestamp
    touch "$ALERT_FILE"
    
    log "ALERT: $message"
    
    # Add your notification method here:
    # - Send email
    # - Send Slack webhook
    # - Send SMS
    # Example:
    # curl -X POST -H 'Content-type: application/json' \
    #   --data "{\"text\":\"ABOLILA STORE: $message\"}" \
    #   "$SLACK_WEBHOOK_URL"
}

clear_alert() {
    if [ -f "$ALERT_FILE" ]; then
        rm -f "$ALERT_FILE"
        log "Alert cleared - application is healthy"
    fi
}

# Main health check loop
main() {
    local retry=0
    local healthy=false
    
    while [ $retry -lt $MAX_RETRIES ]; do
        if check_health; then
            healthy=true
            break
        fi
        
        retry=$((retry + 1))
        log "Health check failed (attempt $retry/$MAX_RETRIES)"
        
        if [ $retry -lt $MAX_RETRIES ]; then
            sleep 5
        fi
    done
    
    if [ "$healthy" = true ]; then
        # Check if we're recovering from previous failure
        clear_alert
        
        # Only log success periodically to reduce log spam
        if [ $(($(date +%M) % 15)) -eq 0 ]; then
            log "Health check passed"
        fi
    else
        log "Health check failed after $MAX_RETRIES attempts"
        
        # Check PM2 status
        pm2_status=$(pm2 jlist 2>/dev/null | jq -r ".[] | select(.name==\"$PM2_APP_NAME\") | .pm2_env.status" || echo "unknown")
        log "PM2 status: $pm2_status"
        
        # Restart application
        if restart_app; then
            # Wait for startup
            sleep 10
            
            # Verify restart worked
            if check_health; then
                log "Application recovered after restart"
                send_alert "Application was down and has been automatically restarted"
            else
                send_alert "Application is DOWN and automatic restart failed!"
            fi
        else
            send_alert "Application is DOWN and restart failed!"
        fi
    fi
}

# Run main function
main
