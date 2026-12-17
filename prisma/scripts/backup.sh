#!/bin/bash

# Database Backup Script for ABOLILA Store
# 
# Usage: ./prisma/scripts/backup.sh [output_dir]
# 
# Creates a timestamped backup of the SQLite database.
# For production, adapt this for your database provider.

set -e

# Configuration
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$(dirname "$SCRIPT_DIR")")"
DB_PATH="$PROJECT_ROOT/prisma/dev.db"
BACKUP_DIR="${1:-$PROJECT_ROOT/backups}"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/abolila_backup_$TIMESTAMP.db"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}📦 ABOLILA Store Database Backup${NC}"
echo "=================================="

# Check if database exists
if [ ! -f "$DB_PATH" ]; then
    echo -e "${RED}❌ Error: Database not found at $DB_PATH${NC}"
    exit 1
fi

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Get database size
DB_SIZE=$(du -h "$DB_PATH" | cut -f1)

echo "📁 Source: $DB_PATH"
echo "📏 Size: $DB_SIZE"
echo "📂 Backup to: $BACKUP_FILE"

# Create backup using sqlite3 for consistency
if command -v sqlite3 &> /dev/null; then
    echo -e "\n${YELLOW}Creating backup with sqlite3...${NC}"
    sqlite3 "$DB_PATH" ".backup '$BACKUP_FILE'"
else
    echo -e "\n${YELLOW}Creating backup with cp...${NC}"
    cp "$DB_PATH" "$BACKUP_FILE"
fi

# Compress backup
echo -e "${YELLOW}Compressing backup...${NC}"
gzip "$BACKUP_FILE"
COMPRESSED_FILE="$BACKUP_FILE.gz"
COMPRESSED_SIZE=$(du -h "$COMPRESSED_FILE" | cut -f1)

echo -e "\n${GREEN}✅ Backup completed successfully!${NC}"
echo "📦 Compressed file: $COMPRESSED_FILE"
echo "📏 Compressed size: $COMPRESSED_SIZE"

# Cleanup old backups (keep last 10)
echo -e "\n${YELLOW}Cleaning up old backups...${NC}"
cd "$BACKUP_DIR"
ls -t abolila_backup_*.db.gz 2>/dev/null | tail -n +11 | xargs -r rm -f
BACKUP_COUNT=$(ls -1 abolila_backup_*.db.gz 2>/dev/null | wc -l)
echo "📊 Total backups: $BACKUP_COUNT"

echo -e "\n${GREEN}🎉 Backup process complete!${NC}"
