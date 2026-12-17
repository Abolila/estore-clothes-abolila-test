#!/bin/bash
#
# ABOLILA STORE - Database Backup Script
#
# Creates a timestamped backup of the PostgreSQL database.
# Automatically cleans up backups older than 7 days.
#
# Usage:
#   ./backup.sh
#
# Add to crontab for daily backups:
#   0 2 * * * /var/www/abolila-store/prisma/scripts/backup.sh >> /var/log/abolila-backup.log 2>&1
#

set -e

# Configuration
DB_NAME="${DB_NAME:-abolila_store}"
DB_USER="${DB_USER:-abolila_user}"
DB_HOST="${DB_HOST:-localhost}"
BACKUP_DIR="${BACKUP_DIR:-/backups/postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"

# Create timestamp
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/abolila_$DATE.sql"
BACKUP_FILE_GZ="$BACKUP_FILE.gz"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "============================================"
echo "  ABOLILA STORE - Database Backup"
echo "  $(date)"
echo "============================================"

# Create backup directory if it doesn't exist
if [ ! -d "$BACKUP_DIR" ]; then
    echo -e "${YELLOW}Creating backup directory: $BACKUP_DIR${NC}"
    mkdir -p "$BACKUP_DIR"
    chmod 750 "$BACKUP_DIR"
fi

# Check if PostgreSQL is running
if ! pg_isready -h "$DB_HOST" -q; then
    echo -e "${RED}ERROR: PostgreSQL is not running${NC}"
    exit 1
fi

# Create backup
echo "Creating backup: $BACKUP_FILE_GZ"
echo "  Database: $DB_NAME"
echo "  User: $DB_USER"
echo "  Host: $DB_HOST"

# Use pg_dump with compression
if PGPASSWORD="${DB_PASSWORD}" pg_dump \
    -U "$DB_USER" \
    -h "$DB_HOST" \
    -d "$DB_NAME" \
    --format=plain \
    --no-owner \
    --no-acl \
    --clean \
    --if-exists \
    | gzip > "$BACKUP_FILE_GZ"; then
    
    # Get file size
    SIZE=$(du -h "$BACKUP_FILE_GZ" | cut -f1)
    echo -e "${GREEN}✓ Backup created successfully: $BACKUP_FILE_GZ ($SIZE)${NC}"
else
    echo -e "${RED}✗ Backup failed!${NC}"
    rm -f "$BACKUP_FILE_GZ"
    exit 1
fi

# Verify backup file is not empty
if [ ! -s "$BACKUP_FILE_GZ" ]; then
    echo -e "${RED}✗ Backup file is empty!${NC}"
    rm -f "$BACKUP_FILE_GZ"
    exit 1
fi

# Clean up old backups
echo ""
echo "Cleaning up backups older than $RETENTION_DAYS days..."
DELETED=$(find "$BACKUP_DIR" -type f -name "abolila_*.sql.gz" -mtime +$RETENTION_DAYS -delete -print | wc -l)
echo "  Deleted $DELETED old backup(s)"

# List current backups
echo ""
echo "Current backups:"
ls -lh "$BACKUP_DIR"/abolila_*.sql.gz 2>/dev/null | tail -10 || echo "  No backups found"

# Calculate total backup size
TOTAL_SIZE=$(du -sh "$BACKUP_DIR" 2>/dev/null | cut -f1)
echo ""
echo "Total backup storage used: $TOTAL_SIZE"

echo ""
echo -e "${GREEN}Backup complete!${NC}"
echo "============================================"
