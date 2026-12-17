# ABOLILA Store - Checkout Flow Documentation

## Overview

This document describes the cart and checkout flow for the ABOLILA e-commerce store. The system is designed for simplicity and ease of use, optimized for the Palestinian/Israeli market with support for Arabic, Hebrew, and English.

## Key Principles

1. **Super Easy Ordering**: Minimal form fields, no account required
2. **Cash on Delivery Only**: No online payment integration
3. **Clear Delivery Expectations**: Zone-based shipping with estimated delivery dates
4. **WhatsApp Integration**: Easy communication with the store

## Cart System

### Cart Context (`src/lib/cart-context.tsx`)

The cart uses React Context with localStorage persistence:

```typescript
interface CartItem {
  variantId: string;      // Unique product variant ID
  productId: string;      // Parent product ID
  productSlug: string;    // For product page links
  name: string;           // Localized product name
  image: string;          // Product image URL
  price: number;          // Unit price
  comparePrice?: number;  // Original price (for sales)
  size?: string;          // Selected size
  color?: string;         // Selected color name
  colorHex?: string;      // Color hex code for display
  quantity: number;       // Quantity in cart
  maxStock: number;       // Max available for validation
}
```

### Cart Actions

- `addItem(item)`: Add item or increment quantity
- `removeItem(variantId)`: Remove item from cart
- `updateQuantity(variantId, quantity)`: Update item quantity
- `clearCart()`: Clear all items
- `isInCart(variantId)`: Check if item exists
- `getItemQuantity(variantId)`: Get current quantity

## Delivery Zones

### Zone Configuration (`src/lib/delivery-zones.ts`)

Three delivery zones with different shipping costs and delivery times:

| Zone | Shipping Cost | Delivery Time |
|------|--------------|---------------|
| West Bank | ₪25 | 2-4 days |
| Jerusalem | ₪30 | 1-3 days |
| Israel | ₪35 | 2-5 days |

**Free Shipping**: Orders over ₪200 qualify for free shipping.

### Cities

Each zone has a predefined list of cities with names in all three languages.

## Checkout Flow

### 1. Cart Page (`/[locale]/cart`)

- Display cart items with images, sizes, colors
- Quantity controls (+/- buttons)
- Remove item button
- Subtotal, shipping, total calculation
- "Proceed to Checkout" button
- Trust signals (Cash on delivery messaging)

### 2. Checkout Page (`/[locale]/checkout`)

Single-page checkout with minimal required fields:

**Required Fields:**
- Full Name
- Phone Number (+970 or +972 format)
- Delivery Zone (dropdown)
- City (filtered by zone)
- Address

**Optional Fields:**
- Delivery Notes
- Coupon Code
- Gift Wrapping (₪10)
- Gift Message

**Smart Features:**
- Phone number auto-detection suggests delivery zone
- Estimated delivery date based on zone
- Free shipping calculator
- Trust signals

### 3. Order Confirmation (`/[locale]/order-confirmation`)

Displays:
- Order number (format: ABL-YYYYMMDD-XXXX)
- Order status
- Estimated delivery date
- Order details and total
- WhatsApp contact button (pre-filled message)
- Print order button

### 4. Order Tracking (`/[locale]/order-tracking`)

Requires:
- Order number
- Phone number (for verification)

Displays:
- Visual status timeline
- Order details
- Delivery address

## Discount System

### Coupon Types (`src/lib/discounts.ts`)

| Type | Description |
|------|-------------|
| PERCENTAGE | Percentage off order |
| FIXED_AMOUNT | Fixed ₪ off |
| FREE_SHIPPING | Free shipping |

### Coupon Conditions

- Minimum order amount
- Specific products/categories
- First order only
- Usage limits (total and per customer)
- Date range (start/expiry)

### Automatic Discounts

- **Bulk Discount**: Buy 3+ items, get 10% off
- **Free Shipping**: Orders over ₪200
- **Returning Customer**: 5% off for repeat customers

### Sale Events

Pre-configured events:
- Eid al-Fitr
- Eid al-Adha
- Black Friday
- Mother's Day
- Back to School

## Smart Checkout Features (`src/lib/smart-checkout.ts`)

### Phone-Based Zone Detection

Detects likely delivery zone from phone prefix:
- +970 → West Bank
- +9722 → Jerusalem
- +9723/4/8/9 → Israel

### Intelligent Delivery Estimation

Factors considered:
- Base zone delivery time
- Day of week (Friday/Saturday delays)
- Time of day (after 2pm = next day processing)
- Order volume (future)

### Cart Suggestions

- "Add ₪X more for free shipping"
- "Add X more items for 10% off"
- Low stock warnings

### Fraud Prevention

Simple signals tracked:
- Multiple failed order attempts
- High value orders
- Bulk single-product orders

## Activity Tracking

### Events Tracked

| Event | When |
|-------|------|
| view_product | Product page viewed |
| add_to_cart | Item added to cart |
| start_checkout | Checkout page opened |
| complete_order | Order placed |
| cancel_order | Order cancelled |

### Session Management

- Session ID generated and stored in localStorage
- Used for analytics funnel and abandoned cart recovery

## API Endpoints

### Cart Validation
```
POST /api/cart/validate
Body: { items: [{ variantId, quantity }] }
Response: { valid: boolean, results: [...] }
```

### Coupon Validation
```
POST /api/coupons/validate
Body: { code, subtotal, items }
Response: { valid: boolean, coupon: {...} }
```

### Create Order
```
POST /api/orders
Body: { items, shippingAddress, phone, notes, couponCode, ... }
Response: { orderNumber, ... }
```

### Track Order
```
GET /api/orders/track?orderNumber=&phone=
Response: { order: {...} }
```

### Activity Logging
```
POST /api/activity
Body: { sessionId, action, productId?, orderId? }
Response: { success: true }
```

## Internationalization

All text is localized via `next-intl`:
- `/src/messages/ar.json` - Arabic
- `/src/messages/he.json` - Hebrew
- `/src/messages/en.json` - English

RTL support is automatic based on locale.

## Database Schema

Key models (see `prisma/schema.prisma`):

- `Order`: Main order record
- `OrderItem`: Line items with variant reference
- `Coupon`: Discount codes
- `CouponUsage`: Track coupon usage
- `AutoDiscount`: Automatic discount rules
- `SaleEvent`: Time-limited promotions
- `ActivityLog`: User behavior tracking

## Security Considerations

1. Phone validation ensures valid formats
2. Stock validation before order creation
3. Coupon usage tracked to prevent abuse
4. Fraud signals flagged for review
5. No sensitive data stored client-side

## Future Enhancements

- Email notifications
- SMS order updates
- Online payment integration
- Loyalty points system
- AI-powered recommendations
- Address autocomplete (Google Places)
