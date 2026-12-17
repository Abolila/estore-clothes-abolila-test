#!/bin/bash
#
# ABOLILA STORE - Application Update Script
#
# Updates the application from git, installs dependencies,
# runs migrations, and restarts the application.
#
# Usage:
#   ./update.sh
#   ./update.sh --skip-backup
#
# Options:
#   --skip-backup    Skip database backup before update
#   --force          Force update even with uncommitted changes
#

set -e

# Configuration
APP_DIR="${APP_DIR:-/var/www/abolila-store}"
PM2_APP_NAME="${PM2_APP_NAME:-abolila}"
GIT_BRANCH="${GIT_BRANCH:-main}"
BACKUP_BEFORE_UPDATE="${BACKUP_BEFORE_UPDATE:-true}"

# Parse arguments
SKIP_BACKUP=false
FORCE=false

for arg in "$@"; do
    case $arg in
        --skip-backup)
            SKIP_BACKUP=true
            ;;
        --force)
            FORCE=true
            ;;
    esac
done

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo "============================================"
echo "  ABOLILA STORE - Application Update"
echo "  $(date)"
echo "============================================"
echo ""

# Check if running as correct user
CURRENT_USER=$(whoami)
if [ "$CURRENT_USER" == "root" ]; then
    echo -e "${YELLOW}Warning: Running as root. Consider using 'abolila' user.${NC}"
fi

# Navigate to application directory
cd "$APP_DIR" || {
    echo -e "${RED}ERROR: Application directory not found: $APP_DIR${NC}"
    exit 1
}

echo -e "${BLUE}Working directory: $APP_DIR${NC}"
echo ""

# Check for uncommitted changes
if [ "$FORCE" != true ]; then
    if ! git diff-index --quiet HEAD --; then
        echo -e "${RED}ERROR: Uncommitted changes detected!${NC}"
        echo "Commit or stash changes before updating, or use --force"
        git status --short
        exit 1
    fi
fi

# 1. Create backup before update
if [ "$SKIP_BACKUP" != true ] && [ "$BACKUP_BEFORE_UPDATE" == true ]; then
    echo -e "${BLUE}Step 1: Creating database backup...${NC}"
    if [ -f "./prisma/scripts/backup.sh" ]; then
        ./prisma/scripts/backup.sh
    else
        echo -e "${YELLOW}  Backup script not found, skipping...${NC}"
    fi
    echo ""
else
    echo -e "${YELLOW}Step 1: Skipping database backup${NC}"
    echo ""
fi

# 2. Pull latest changes
echo -e "${BLUE}Step 2: Pulling latest changes from $GIT_BRANCH...${NC}"
git fetch origin "$GIT_BRANCH"
git pull origin "$GIT_BRANCH"
echo -e "${GREEN}  ✓ Repository updated${NC}"
echo ""

# 3. Install dependencies
echo -e "${BLUE}Step 3: Installing dependencies...${NC}"
pnpm install --frozen-lockfile
echo -e "${GREEN}  ✓ Dependencies installed${NC}"
echo ""

# 4. Build application
echo -e "${BLUE}Step 4: Building application...${NC}"
pnpm build
echo -e "${GREEN}  ✓ Application built${NC}"
echo ""

# 5. Run database migrations
echo -e "${BLUE}Step 5: Running database migrations...${NC}"
npx prisma migrate deploy
echo -e "${GREEN}  ✓ Migrations applied${NC}"
echo ""

# 6. Restart application
echo -e "${BLUE}Step 6: Restarting application...${NC}"

# Check if PM2 process exists
if pm2 describe "$PM2_APP_NAME" > /dev/null 2>&1; then
    # Zero-downtime reload
    pm2 reload "$PM2_APP_NAME"
    echo -e "${GREEN}  ✓ Application reloaded (zero-downtime)${NC}"
else
    # Start if not running
    pm2 start ecosystem.config.js --env production
    pm2 save
    echo -e "${GREEN}  ✓ Application started${NC}"
fi
echo ""

# 7. Verify application is running
echo -e "${BLUE}Step 7: Verifying application...${NC}"
sleep 3

# Check PM2 status
PM2_STATUS=$(pm2 jlist | jq -r ".[] | select(.name==\"$PM2_APP_NAME\") | .pm2_env.status" 2>/dev/null || echo "unknown")

if [ "$PM2_STATUS" == "online" ]; then
    echo -e "${GREEN}  ✓ PM2 status: online${NC}"
else
    echo -e "${RED}  ✗ PM2 status: $PM2_STATUS${NC}"
fi

# Check if application responds
HEALTH_URL="http://localhost:3000/api/health"
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$HEALTH_URL" 2>/dev/null || echo "000")

if [ "$HTTP_CODE" == "200" ]; then
    echo -e "${GREEN}  ✓ Health check: OK${NC}"
else
    echo -e "${YELLOW}  ⚠ Health check returned: $HTTP_CODE${NC}"
fi

echo ""
echo "============================================"
echo -e "${GREEN}  Update Complete!${NC}"
echo "============================================"
echo ""

# Show current version info
echo "Current state:"
echo "  Branch: $(git branch --show-current)"
echo "  Commit: $(git rev-parse --short HEAD)"
echo "  Date:   $(git log -1 --format=%cd --date=short)"
echo ""

# Show PM2 status
pm2 list | grep -E "(Name|$PM2_APP_NAME)"
