/**
 * @fileoverview Image processing utilities using sharp
 * 
 * Features:
 * - Image compression and optimization
 * - Thumbnail generation
 * - WebP conversion
 * - Size validation
 * 
 * All processing is free using the sharp library.
 * 
 * @module lib/images
 */

import sharp from 'sharp'
import { writeFile, mkdir } from 'fs/promises'
import path from 'path'
import crypto from 'crypto'

/**
 * Maximum allowed file size (5MB)
 */
export const MAX_FILE_SIZE = 5 * 1024 * 1024

/**
 * Allowed image MIME types
 */
export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]

/**
 * Image dimensions configuration
 */
export const IMAGE_SIZES = {
  thumbnail: { width: 150, height: 150 },
  small: { width: 300, height: 300 },
  medium: { width: 600, height: 600 },
  large: { width: 1200, height: 1200 },
}

/**
 * Processed image result
 */
export interface ProcessedImage {
  filename: string
  url: string
  thumbnailUrl: string
  width: number
  height: number
  size: number
}

/**
 * Validate uploaded file
 * @param file - File buffer or object with metadata
 * @param mimeType - MIME type of the file
 * @param size - File size in bytes
 * @returns Validation result
 */
export function validateImage(
  mimeType: string,
  size: number
): { valid: boolean; error?: string } {
  if (!ALLOWED_IMAGE_TYPES.includes(mimeType)) {
    return {
      valid: false,
      error: `Invalid file type. Allowed: ${ALLOWED_IMAGE_TYPES.join(', ')}`,
    }
  }

  if (size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File too large. Maximum size: ${MAX_FILE_SIZE / 1024 / 1024}MB`,
    }
  }

  return { valid: true }
}

/**
 * Generate unique filename
 * @param originalName - Original filename
 * @returns Unique filename with timestamp and hash
 */
export function generateFilename(originalName: string): string {
  const ext = path.extname(originalName).toLowerCase()
  const hash = crypto.randomBytes(8).toString('hex')
  const timestamp = Date.now()
  return `${timestamp}-${hash}${ext}`
}

/**
 * Process and save an uploaded image
 * 
 * @param buffer - Image buffer
 * @param originalName - Original filename
 * @param productId - Product ID for organizing uploads
 * @returns Processed image info
 * 
 * @example
 * ```ts
 * const result = await processImage(buffer, 'photo.jpg', 'prod_123')
 * // { url: '/uploads/products/prod_123/image.webp', thumbnailUrl: '...', ... }
 * ```
 */
export async function processImage(
  buffer: Buffer,
  originalName: string,
  productId?: string
): Promise<ProcessedImage> {
  return processUploadImage(buffer, originalName, `products/${productId || 'misc'}`)
}

/**
 * Process and save an uploaded image under `public/uploads/{folder}/`.
 * Use for product photos (`products/...`) or supplier invoice docs (`invoices/...`).
 */
export async function processUploadImage(
  buffer: Buffer,
  originalName: string,
  folder: string
): Promise<ProcessedImage> {
  const safeFolder = folder
    .split('/')
    .map((part) => part.replace(/[^a-zA-Z0-9_-]/g, ''))
    .filter(Boolean)
    .join('/')
  const relativeFolder = safeFolder || 'misc'

  const uploadDir = path.join(process.cwd(), 'public', 'uploads', relativeFolder)
  await mkdir(uploadDir, { recursive: true })

  const baseFilename = generateFilename(originalName)
  const webpFilename = baseFilename.replace(/\.[^.]+$/, '.webp')
  const thumbFilename = `thumb-${webpFilename}`

  const mainImage = sharp(buffer)
  const metadata = await mainImage.metadata()

  let processedImage = mainImage
  if (metadata.width && metadata.width > IMAGE_SIZES.large.width) {
    processedImage = mainImage.resize(IMAGE_SIZES.large.width, IMAGE_SIZES.large.height, {
      fit: 'inside',
      withoutEnlargement: true,
    })
  }

  const mainBuffer = await processedImage.webp({ quality: 85 }).toBuffer()

  const thumbBuffer = await sharp(buffer)
    .resize(IMAGE_SIZES.thumbnail.width, IMAGE_SIZES.thumbnail.height, {
      fit: 'cover',
      position: 'center',
    })
    .webp({ quality: 80 })
    .toBuffer()

  await Promise.all([
    writeFile(path.join(uploadDir, webpFilename), mainBuffer),
    writeFile(path.join(uploadDir, thumbFilename), thumbBuffer),
  ])

  const finalMetadata = await sharp(mainBuffer).metadata()
  const baseUrl = `/uploads/${relativeFolder}`

  return {
    filename: webpFilename,
    url: `${baseUrl}/${webpFilename}`,
    thumbnailUrl: `${baseUrl}/${thumbFilename}`,
    width: finalMetadata.width || 0,
    height: finalMetadata.height || 0,
    size: mainBuffer.length,
  }
}

/**
 * Process multiple images in batch
 * 
 * @param images - Array of image buffers with names
 * @param productId - Product ID for organizing uploads
 * @returns Array of processed image info
 */
export async function processImages(
  images: Array<{ buffer: Buffer; name: string }>,
  productId?: string
): Promise<ProcessedImage[]> {
  const results = await Promise.all(
    images.map(({ buffer, name }) => processImage(buffer, name, productId))
  )
  return results
}

/**
 * Delete an image and its thumbnail
 * 
 * @param url - Image URL
 */
export async function deleteImage(url: string): Promise<void> {
  const { unlink } = await import('fs/promises')
  
  const basePath = path.join(process.cwd(), 'public')
  const imagePath = path.join(basePath, url)
  const thumbPath = imagePath.replace(/([^/]+)$/, 'thumb-$1')

  try {
    await Promise.all([
      unlink(imagePath).catch(() => {}),
      unlink(thumbPath).catch(() => {}),
    ])
  } catch {
    // Ignore errors if files don't exist
  }
}

/**
 * Compress an existing image
 * 
 * @param inputPath - Path to input image
 * @param quality - JPEG quality (1-100)
 * @returns Compressed buffer
 */
export async function compressImage(
  inputPath: string,
  quality: number = 85
): Promise<Buffer> {
  return sharp(inputPath)
    .webp({ quality })
    .toBuffer()
}

/**
 * Get image metadata
 * 
 * @param buffer - Image buffer
 * @returns Image metadata
 */
export async function getImageMetadata(buffer: Buffer): Promise<{
  width: number
  height: number
  format: string
  size: number
}> {
  const metadata = await sharp(buffer).metadata()
  
  return {
    width: metadata.width || 0,
    height: metadata.height || 0,
    format: metadata.format || 'unknown',
    size: buffer.length,
  }
}
