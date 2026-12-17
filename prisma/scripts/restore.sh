#!/bin/bash
#
# ABOLILA STORE - Database Restore Script
#
# Restores the PostgreSQL database from a backup file.
#
# Usage:
#   ./restore.sh <backup_file>
#   ./restore.sh /backups/postgres/abolila_20240115_020000.sql.gz
#
# CAUTION: This will overwrite the current database!
#

set -e

# Configuration
DB_NAME="${DB_NAME:-abolila_store}"
DB_USER="${DB_USER:-abolila_user}"
DB_HOST="${DB_HOST:-localhost}"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "============================================"
echo "  ABOLILA STORE - Database Restore"
echo "  $(date)"
echo "============================================"

# Check if backup file is provided
if [ -z "$1" ]; then
    echo -e "${RED}ERROR: No backup file specified${NC}"
    echo ""
    echo "Usage: $0 <backup_file>"
    echo ""
    echo "Available backups:"
    ls -lh /backups/postgres/abolila_*.sql* 2>/dev/null | tail -10 || echo "  No backups found"
    exit 1
fi

BACKUP_FILE="$1"

# Check if backup file exists
if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}ERROR: Backup file not found: $BACKUP_FILE${NC}"
    exit 1
fi

# Check if PostgreSQL is running
if ! pg_isready -h "$DB_HOST" -q; then
    echo -e "${RED}ERROR: PostgreSQL is not running${NC}"
    exit 1
fi

# Display backup info
SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
echo "Backup file: $BACKUP_FILE"
echo "File size: $SIZE"
echo "Database: $DB_NAME"
echo "User: $DB_USER"
echo ""

# Confirm restore
echo -e "${YELLOW}WARNING: This will OVERWRITE the current database!${NC}"
echo ""
read -p "Are you sure you want to continue? (yes/no): " CONFIRM

if [ "$CONFIRM" != "yes" ]; then
    echo "Restore cancelled."
    exit 0
fi

echo ""
echo "Starting restore..."

# Check if file is gzipped
if [[ "$BACKUP_FILE" == *.gz ]]; then
    echo "Decompressing and restoring..."
    if gunzip -c "$BACKUP_FILE" | PGPASSWORD="${DB_PASSWORD}" psql \
        -U "$DB_USER" \
        -h "$DB_HOST" \
        -d "$DB_NAME" \
        --quiet \
        --set ON_ERROR_STOP=1; then
        echo -e "${GREEN}✓ Restore completed successfully!${NC}"
    else
        echo -e "${RED}✗ Restore failed!${NC}"
        exit 1
    fi
else
    echo "Restoring from SQL file..."
    if PGPASSWORD="${DB_PASSWORD}" psql \
        -U "$DB_USER" \
        -h "$DB_HOST" \
        -d "$DB_NAME" \
        --quiet \
        --set ON_ERROR_STOP=1 \
        -f "$BACKUP_FILE"; then
        echo -e "${GREEN}✓ Restore completed successfully!${NC}"
    else
        echo -e "${RED}✗ Restore failed!${NC}"
        exit 1
    fi
fi

# Verify restore
echo ""
echo "Verifying restore..."

# Count tables
TABLE_COUNT=$(PGPASSWORD="${DB_PASSWORD}" psql \
    -U "$DB_USER" \
    -h "$DB_HOST" \
    -d "$DB_NAME" \
    -t \
    -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema = 'public';")

echo "  Tables in database: $TABLE_COUNT"

# Count records in key tables
echo "  Record counts:"

USERS=$(PGPASSWORD="${DB_PASSWORD}" psql -U "$DB_USER" -h "$DB_HOST" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM \"User\";" 2>/dev/null || echo "N/A")
echo "    - Users: $USERS"

PRODUCTS=$(PGPASSWORD="${DB_PASSWORD}" psql -U "$DB_USER" -h "$DB_HOST" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM \"Product\";" 2>/dev/null || echo "N/A")
echo "    - Products: $PRODUCTS"

ORDERS=$(PGPASSWORD="${DB_PASSWORD}" psql -U "$DB_USER" -h "$DB_HOST" -d "$DB_NAME" -t -c "SELECT COUNT(*) FROM \"Order\";" 2>/dev/null || echo "N/A")
echo "    - Orders: $ORDERS"

echo ""
echo -e "${GREEN}Restore complete!${NC}"
echo "============================================"
echo ""
echo "NEXT STEPS:"
echo "  1. Restart the application: pm2 restart abolila"
echo "  2. Verify the application is working correctly"
echo "  3. Check admin panel and test key features"
