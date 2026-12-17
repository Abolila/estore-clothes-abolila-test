# ABOLILA STORE - Bulk Operations Guide

Guide for bulk importing and exporting data in ABOLILA STORE.

## Table of Contents

1. [CSV Import](#csv-import)
2. [CSV Export](#csv-export)
3. [Bulk Image Upload](#bulk-image-upload)
4. [Database Direct Import](#database-direct-import)

---

## CSV Import

### Product CSV Format

Import products using CSV files with the following format:

#### Required Columns

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| `name_ar` | String | Arabic product name | قميص قطن أبيض |
| `name_en` | String | English product name | White Cotton Shirt |
| `name_he` | String | Hebrew product name | חולצת כותנה לבנה |
| `price` | Number | Product price | 149.99 |
| `category` | String | Category name or ID | Shirts |
| `sku` | String | Stock keeping unit | SHIRT-WHT-001 |

#### Optional Columns

| Column | Type | Description | Example |
|--------|------|-------------|---------|
| `compare_price` | Number | Original price (for sales) | 199.99 |
| `description_ar` | String | Arabic description | قميص قطن 100% |
| `description_en` | String | English description | 100% cotton shirt |
| `description_he` | String | Hebrew description | חולצת כותנה 100% |
| `images` | String | Image URLs (pipe-separated) | url1\|url2\|url3 |
| `stock` | Number | Stock quantity | 50 |
| `weight` | Number | Weight in grams | 250 |
| `status` | String | active/draft/archived | active |
| `tags` | String | Comma-separated tags | summer,cotton,casual |
| `color` | String | Product color | White |
| `size` | String | Available sizes (comma-separated) | S,M,L,XL |
| `brand` | String | Brand name | Abolila |
| `barcode` | String | Product barcode | 1234567890123 |

#### Example CSV File

```csv
name_ar,name_en,name_he,price,compare_price,category,sku,stock,images,status,tags
قميص قطن أبيض,White Cotton Shirt,חולצת כותנה לבנה,149.99,199.99,Shirts,SHIRT-WHT-001,50,https://example.com/img1.jpg|https://example.com/img2.jpg,active,"summer,cotton"
بنطال جينز أزرق,Blue Denim Jeans,ג'ינס כחול,249.99,,Pants,JEANS-BLU-001,30,https://example.com/jeans1.jpg,active,"denim,classic"
فستان صيفي أحمر,Red Summer Dress,שמלת קיץ אדומה,199.99,249.99,Dresses,DRESS-RED-001,25,https://example.com/dress1.jpg,active,"summer,formal"
```

### How to Import via Admin Panel

1. Navigate to **Admin Dashboard → Products → Import**
2. Click **Choose File** and select your CSV file
3. Map columns if headers don't match exactly
4. Preview the import data
5. Click **Import Products**
6. Review import results and fix any errors

### Import Validation Rules

- Required fields must not be empty
- Price must be a positive number
- SKU must be unique (duplicates update existing products)
- Category must exist or will be created
- Image URLs must be accessible
- File size limit: 10MB
- Maximum rows per import: 10,000

### Common Import Errors

| Error | Cause | Solution |
|-------|-------|----------|
| "Invalid price" | Non-numeric value | Ensure price is a number |
| "Duplicate SKU" | SKU already exists | Update existing or use unique SKU |
| "Category not found" | Category doesn't exist | Create category first or check spelling |
| "Image download failed" | URL inaccessible | Verify image URL is public |
| "Invalid encoding" | Wrong file encoding | Save CSV as UTF-8 |

---

## CSV Export

### Export Products

1. Navigate to **Admin Dashboard → Products → Export**
2. Select columns to export
3. Apply filters (optional):
   - Category
   - Status
   - Date range
   - Stock level
4. Click **Export CSV**

### Export Orders

1. Navigate to **Admin Dashboard → Orders → Export**
2. Select date range
3. Filter by status (optional)
4. Click **Export CSV**

Exported columns:
- Order ID
- Customer name
- Email
- Phone
- Items (JSON)
- Total
- Status
- Payment method
- Shipping address
- Created date

### Export Customers

1. Navigate to **Admin Dashboard → Customers → Export**
2. Click **Export CSV**

Exported columns:
- Customer ID
- Name
- Email
- Phone
- Total orders
- Total spent
- Registration date
- Last order date

### Column Definitions Reference

#### Product Export Columns

| Column | Description |
|--------|-------------|
| `id` | Unique product identifier |
| `sku` | Stock keeping unit |
| `name_ar` | Arabic name |
| `name_en` | English name |
| `name_he` | Hebrew name |
| `description_ar` | Arabic description |
| `description_en` | English description |
| `description_he` | Hebrew description |
| `price` | Current price |
| `compare_price` | Original/compare price |
| `category_id` | Category identifier |
| `category_name` | Category name |
| `stock` | Available quantity |
| `status` | Product status |
| `images` | Image URLs (pipe-separated) |
| `tags` | Tags (comma-separated) |
| `created_at` | Creation timestamp |
| `updated_at` | Last update timestamp |

---

## Bulk Image Upload

### Supported Formats

- JPEG/JPG
- PNG
- WebP
- GIF (static)

### Size Limits

- Maximum file size: 5MB per image
- Maximum dimensions: 4096 x 4096 pixels
- Recommended dimensions: 1200 x 1200 pixels

### Naming Convention for Auto-Matching

Images can be automatically matched to products using SKU:

```
{SKU}_{number}.{extension}
```

Examples:
```
SHIRT-WHT-001_1.jpg    → First image for SKU SHIRT-WHT-001
SHIRT-WHT-001_2.jpg    → Second image for SKU SHIRT-WHT-001
JEANS-BLU-001_1.png    → First image for SKU JEANS-BLU-001
```

### Bulk Upload via Admin Panel

1. Navigate to **Admin Dashboard → Media → Bulk Upload**
2. Drag and drop images or click to select
3. Wait for upload and processing
4. Images are auto-matched to products by filename
5. Manually assign unmatched images

### ZIP Upload Option

For large batches:

1. Create a ZIP file containing all images
2. Use SKU naming convention for auto-matching
3. Navigate to **Admin Dashboard → Media → ZIP Upload**
4. Upload ZIP file (max 100MB)
5. Wait for extraction and processing

### Image Processing

Upon upload, images are automatically:
- Compressed for web (quality: 80%)
- Converted to WebP format
- Resized if larger than 1920px
- Thumbnail generated (300x300)

### Bulk Upload via Command Line

```bash
# Upload all images in a folder
node scripts/bulk-upload-images.js /path/to/images/

# With options
node scripts/bulk-upload-images.js /path/to/images/ --match-sku --compress
```

---

## Database Direct Import

### Prerequisites

- PostgreSQL client installed
- Database credentials
- SSH access to server

### Import via psql

```bash
# Connect to database
psql -U abolila_user -d abolila_store -h localhost

# Import from SQL file
\i /path/to/data.sql

# Import CSV directly into table
\copy products(name_ar, name_en, name_he, price, category_id, sku) 
FROM '/path/to/products.csv' 
WITH (FORMAT csv, HEADER true, ENCODING 'UTF8');
```

### Data Migration Scripts

#### Migrate from Old System

Create `prisma/scripts/migrate-data.ts`:

```typescript
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as csv from 'csv-parse/sync';

const prisma = new PrismaClient();

interface OldProduct {
  old_id: string;
  name: string;
  price: string;
  category: string;
}

async function migrateProducts(csvPath: string) {
  const content = fs.readFileSync(csvPath, 'utf-8');
  const records = csv.parse(content, {
    columns: true,
    skip_empty_lines: true,
  }) as OldProduct[];

  console.log(`Found ${records.length} products to migrate`);

  for (const record of records) {
    try {
      // Find or create category
      let category = await prisma.category.findFirst({
        where: { nameEn: record.category },
      });

      if (!category) {
        category = await prisma.category.create({
          data: {
            nameEn: record.category,
            nameAr: record.category,
            nameHe: record.category,
            slug: record.category.toLowerCase().replace(/\s+/g, '-'),
          },
        });
      }

      // Create product
      await prisma.product.create({
        data: {
          nameEn: record.name,
          nameAr: record.name,
          nameHe: record.name,
          price: parseFloat(record.price),
          categoryId: category.id,
          sku: `MIGRATED-${record.old_id}`,
          status: 'ACTIVE',
        },
      });

      console.log(`Migrated: ${record.name}`);
    } catch (error) {
      console.error(`Failed to migrate ${record.name}:`, error);
    }
  }

  console.log('Migration complete');
}

// Run migration
migrateProducts('./data/old-products.csv')
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    prisma.$disconnect();
    process.exit(1);
  });
```

Run migration:
```bash
npx ts-node prisma/scripts/migrate-data.ts
```

#### Bulk Update Script

```typescript
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as csv from 'csv-parse/sync';

const prisma = new PrismaClient();

interface PriceUpdate {
  sku: string;
  new_price: string;
}

async function bulkUpdatePrices(csvPath: string) {
  const content = fs.readFileSync(csvPath, 'utf-8');
  const records = csv.parse(content, {
    columns: true,
    skip_empty_lines: true,
  }) as PriceUpdate[];

  console.log(`Updating prices for ${records.length} products`);

  const results = await prisma.$transaction(
    records.map((record) =>
      prisma.product.updateMany({
        where: { sku: record.sku },
        data: { price: parseFloat(record.new_price) },
      })
    )
  );

  const totalUpdated = results.reduce((sum, r) => sum + r.count, 0);
  console.log(`Updated ${totalUpdated} products`);
}

bulkUpdatePrices('./data/price-updates.csv')
  .then(() => prisma.$disconnect())
  .catch(console.error);
```

### Database Backup Before Import

Always backup before bulk operations:

```bash
# Create backup
./prisma/scripts/backup.sh

# Or manually
pg_dump -U abolila_user abolila_store > backup_$(date +%Y%m%d_%H%M%S).sql
```

### Rollback Procedure

If import fails:

```bash
# Stop application
pm2 stop abolila

# Restore from backup
./prisma/scripts/restore.sh /backups/postgres/abolila_YYYYMMDD_HHMMSS.sql

# Start application
pm2 start abolila
```

---

## Troubleshooting

### Import Fails Silently

1. Check server logs: `pm2 logs abolila`
2. Check file encoding (must be UTF-8)
3. Verify file permissions
4. Check disk space

### Images Not Displaying

1. Verify image URLs are accessible
2. Check file permissions on uploads folder
3. Clear browser cache
4. Check Nginx static file configuration

### Large Import Times Out

1. Split CSV into smaller batches (1000 rows each)
2. Use command line import instead of web UI
3. Increase server timeout in Nginx config
4. Use database direct import for very large datasets

### Character Encoding Issues

Ensure CSV is saved as UTF-8:

```bash
# Check file encoding
file -i products.csv

# Convert to UTF-8 if needed
iconv -f ISO-8859-1 -t UTF-8 products.csv > products_utf8.csv
```

---

## Best Practices

1. **Always backup before bulk operations**
2. **Test with small dataset first** (10-50 rows)
3. **Use unique SKUs** for product identification
4. **Validate data before import** using preview feature
5. **Schedule large imports** during low-traffic periods
6. **Keep import logs** for troubleshooting
7. **Document custom mappings** for future reference
