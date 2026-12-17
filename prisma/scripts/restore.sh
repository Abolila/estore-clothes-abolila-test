#!/bin/bash

# Database Restore Script for ABOLILA Store
# 
# Usage: ./prisma/scripts/restore.sh <backup_file>
# 
# Restores the SQLite database from a backup file.
# Creates a backup of current database before restoring.

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$(dirname "$SCRIPT_DIR")")"
DB_PATH="$PROJECT_ROOT/prisma/dev.db"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🔄 ABOLILA Store Database Restore${NC}"
echo "===================================="

# Check arguments
if [ -z "$1" ]; then
    echo -e "${RED}❌ Error: Please provide a backup file${NC}"
    echo ""
    echo "Usage: $0 <backup_file>"
    echo ""
    echo "Available backups:"
    ls -lh "$PROJECT_ROOT/backups/abolila_backup_"*.db.gz 2>/dev/null || echo "  No backups found"
    exit 1
fi

BACKUP_FILE="$1"

# Check if backup file exists
if [ ! -f "$BACKUP_FILE" ]; then
    echo -e "${RED}❌ Error: Backup file not found: $BACKUP_FILE${NC}"
    exit 1
fi

echo "📂 Backup file: $BACKUP_FILE"
echo "📁 Target: $DB_PATH"

# Confirm restoration
echo ""
echo -e "${YELLOW}⚠️  WARNING: This will replace the current database!${NC}"
read -p "Are you sure you want to continue? (y/N) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "Restoration cancelled."
    exit 0
fi

# Create backup of current database
if [ -f "$DB_PATH" ]; then
    TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
    CURRENT_BACKUP="$PROJECT_ROOT/backups/pre_restore_$TIMESTAMP.db"
    
    echo -e "\n${YELLOW}Creating backup of current database...${NC}"
    mkdir -p "$PROJECT_ROOT/backups"
    cp "$DB_PATH" "$CURRENT_BACKUP"
    gzip "$CURRENT_BACKUP"
    echo "📦 Current database backed up to: $CURRENT_BACKUP.gz"
fi

# Determine if backup is compressed
echo -e "\n${YELLOW}Restoring database...${NC}"

if [[ "$BACKUP_FILE" == *.gz ]]; then
    # Decompress and restore
    gunzip -c "$BACKUP_FILE" > "$DB_PATH"
else
    # Direct copy
    cp "$BACKUP_FILE" "$DB_PATH"
fi

# Verify restoration
if [ -f "$DB_PATH" ]; then
    NEW_SIZE=$(du -h "$DB_PATH" | cut -f1)
    echo -e "\n${GREEN}✅ Database restored successfully!${NC}"
    echo "📏 Database size: $NEW_SIZE"
    
    # Run integrity check if sqlite3 is available
    if command -v sqlite3 &> /dev/null; then
        echo -e "\n${YELLOW}Running integrity check...${NC}"
        INTEGRITY=$(sqlite3 "$DB_PATH" "PRAGMA integrity_check;")
        if [ "$INTEGRITY" = "ok" ]; then
            echo -e "${GREEN}✅ Database integrity: OK${NC}"
        else
            echo -e "${RED}⚠️  Database integrity issues detected!${NC}"
            echo "$INTEGRITY"
        fi
    fi
else
    echo -e "${RED}❌ Error: Restoration failed!${NC}"
    exit 1
fi

echo -e "\n${GREEN}🎉 Restore process complete!${NC}"
echo ""
echo "Next steps:"
echo "  1. Restart your application"
echo "  2. Verify data integrity in the admin panel"
