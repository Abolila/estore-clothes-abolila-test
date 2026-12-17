/**
 * ABOLILA Image AI Service Client
 * 
 * TypeScript client for integrating with the Python FastAPI image processing service.
 */

export interface EnhanceOptions {
  removeBackground?: boolean;
  backgroundType?: 'transparent' | 'white' | 'black' | 'custom';
  customColor?: string;
  upscale?: boolean;
  upscaleFactor?: 2 | 4;
  autoEnhance?: boolean;
  outputFormat?: 'jpeg' | 'png' | 'webp';
  quality?: number;
  preserveExif?: boolean;
  generateThumbnail?: boolean;
  thumbnailSize?: number;
}

export interface UpscaleOptions {
  scale: 2 | 4;
  method?: 'real_esrgan' | 'lanczos' | 'bicubic';
  outputFormat?: 'jpeg' | 'png' | 'webp';
  quality?: number;
}

export interface RemoveBackgroundOptions {
  backgroundType?: 'transparent' | 'white' | 'black' | 'custom';
  customColor?: string;
  edgeRefinement?: boolean;
  alphaMatting?: boolean;
  outputFormat?: 'png' | 'webp';
}

export interface BatchOptions extends EnhanceOptions {
  files: File[];
}

export interface BatchJobResult {
  filename: string;
  status: 'completed' | 'failed' | 'pending';
  outputUrl?: string;
  error?: string;
}

export interface BatchJobStatus {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  createdAt: string;
  totalFiles: number;
  processedFiles: number;
  results: BatchJobResult[];
}

export interface ThumbnailOptions {
  maxWidth?: number;
  maxHeight?: number;
  outputFormat?: 'jpeg' | 'png' | 'webp';
  quality?: number;
}

export interface CompressOptions {
  targetSizeKb?: number;
  minQuality?: number;
}

export interface ImageAIHealth {
  status: string;
  version: string;
  services: {
    background_removal: boolean;
    upscaling: boolean;
    enhancement: boolean;
  };
}

const DEFAULT_BASE_URL = process.env.NEXT_PUBLIC_IMAGE_AI_URL || 'http://localhost:8000';

class ImageAIError extends Error {
  constructor(
    message: string,
    public statusCode?: number,
    public details?: string
  ) {
    super(message);
    this.name = 'ImageAIError';
  }
}

function createFormData(file: File, options: Record<string, unknown>): FormData {
  const formData = new FormData();
  formData.append('file', file);

  for (const [key, value] of Object.entries(options)) {
    if (value !== undefined && value !== null) {
      const snakeKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
      formData.append(snakeKey, String(value));
    }
  }

  return formData;
}

async function fetchBlob(url: string, formData: FormData): Promise<Blob> {
  const response = await fetch(url, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = 'Image processing failed';
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.detail || errorMessage;
    } catch {
      errorMessage = errorText || errorMessage;
    }
    throw new ImageAIError(errorMessage, response.status);
  }

  return response.blob();
}

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, options);

  if (!response.ok) {
    const errorText = await response.text();
    let errorMessage = 'Request failed';
    try {
      const errorJson = JSON.parse(errorText);
      errorMessage = errorJson.detail || errorMessage;
    } catch {
      errorMessage = errorText || errorMessage;
    }
    throw new ImageAIError(errorMessage, response.status);
  }

  return response.json();
}

/**
 * Enhance an image with multiple operations (background removal, upscaling, auto-enhance)
 */
export async function enhanceImage(
  file: File,
  options: EnhanceOptions = {},
  baseUrl: string = DEFAULT_BASE_URL
): Promise<Blob> {
  const formData = createFormData(file, {
    removeBackground: options.removeBackground ?? false,
    backgroundType: options.backgroundType ?? 'transparent',
    customColor: options.customColor,
    upscale: options.upscale ?? false,
    upscaleFactor: options.upscaleFactor ?? 2,
    autoEnhance: options.autoEnhance ?? true,
    outputFormat: options.outputFormat ?? 'png',
    quality: options.quality ?? 95,
    preserveExifData: options.preserveExif ?? false,
    generateThumbnail: options.generateThumbnail ?? false,
    thumbnailSize: options.thumbnailSize ?? 256,
  });

  return fetchBlob(`${baseUrl}/api/enhance`, formData);
}

/**
 * Remove background from an image
 */
export async function removeBackground(
  file: File,
  options: RemoveBackgroundOptions = {},
  baseUrl: string = DEFAULT_BASE_URL
): Promise<Blob> {
  const formData = createFormData(file, {
    backgroundType: options.backgroundType ?? 'transparent',
    customColor: options.customColor,
    edgeRefinement: options.edgeRefinement ?? true,
    alphaMatting: options.alphaMatting ?? false,
    outputFormat: options.outputFormat ?? 'png',
  });

  return fetchBlob(`${baseUrl}/api/remove-background`, formData);
}

/**
 * Upscale an image
 */
export async function upscaleImage(
  file: File,
  scale: 2 | 4,
  options: Omit<UpscaleOptions, 'scale'> = {},
  baseUrl: string = DEFAULT_BASE_URL
): Promise<Blob> {
  const formData = createFormData(file, {
    scale,
    method: options.method,
    outputFormat: options.outputFormat ?? 'png',
    quality: options.quality ?? 95,
  });

  return fetchBlob(`${baseUrl}/api/upscale`, formData);
}

/**
 * Auto-enhance an image
 */
export async function autoEnhance(
  file: File,
  fashionMode: boolean = false,
  outputFormat: 'jpeg' | 'png' | 'webp' = 'jpeg',
  quality: number = 95,
  baseUrl: string = DEFAULT_BASE_URL
): Promise<Blob> {
  const formData = createFormData(file, {
    outputFormat,
    quality,
    fashionMode,
  });

  return fetchBlob(`${baseUrl}/api/auto-enhance`, formData);
}

/**
 * Generate a thumbnail
 */
export async function generateThumbnail(
  file: File,
  options: ThumbnailOptions = {},
  baseUrl: string = DEFAULT_BASE_URL
): Promise<Blob> {
  const formData = createFormData(file, {
    maxWidth: options.maxWidth ?? 256,
    maxHeight: options.maxHeight ?? 256,
    outputFormat: options.outputFormat ?? 'jpeg',
    quality: options.quality ?? 85,
  });

  return fetchBlob(`${baseUrl}/api/thumbnail`, formData);
}

/**
 * Compress an image to a target file size
 */
export async function compressImage(
  file: File,
  options: CompressOptions = {},
  baseUrl: string = DEFAULT_BASE_URL
): Promise<Blob> {
  const formData = createFormData(file, {
    targetSizeKb: options.targetSizeKb ?? 500,
    minQuality: options.minQuality ?? 20,
  });

  return fetchBlob(`${baseUrl}/api/compress`, formData);
}

/**
 * Start batch processing for multiple images
 */
export async function startBatchProcessing(
  files: File[],
  options: Omit<BatchOptions, 'files'> = {},
  baseUrl: string = DEFAULT_BASE_URL
): Promise<{ jobId: string; status: string; totalFiles: number }> {
  const formData = new FormData();
  
  for (const file of files) {
    formData.append('files', file);
  }

  const optionEntries = Object.entries({
    removeBackground: options.removeBackground ?? false,
    backgroundType: options.backgroundType ?? 'transparent',
    customColor: options.customColor,
    upscale: options.upscale ?? false,
    upscaleFactor: options.upscaleFactor ?? 2,
    autoEnhance: options.autoEnhance ?? true,
    outputFormat: options.outputFormat ?? 'png',
    quality: options.quality ?? 95,
  });

  for (const [key, value] of optionEntries) {
    if (value !== undefined && value !== null) {
      const snakeKey = key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
      formData.append(snakeKey, String(value));
    }
  }

  const response = await fetch(`${baseUrl}/api/batch`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    const error = await response.json();
    throw new ImageAIError(error.detail || 'Batch processing failed', response.status);
  }

  const result = await response.json();
  return {
    jobId: result.job_id,
    status: result.status,
    totalFiles: result.total_files,
  };
}

/**
 * Get batch job status
 */
export async function getBatchJobStatus(
  jobId: string,
  baseUrl: string = DEFAULT_BASE_URL
): Promise<BatchJobStatus> {
  const result = await fetchJson<{
    job_id: string;
    status: string;
    created_at: string;
    total_files: number;
    processed_files: number;
    results: Array<{
      filename: string;
      status: string;
      output_url?: string;
      error?: string;
    }>;
  }>(`${baseUrl}/api/job/${jobId}`);

  return {
    jobId: result.job_id,
    status: result.status as BatchJobStatus['status'],
    createdAt: result.created_at,
    totalFiles: result.total_files,
    processedFiles: result.processed_files,
    results: result.results.map((r) => ({
      filename: r.filename,
      status: r.status as BatchJobResult['status'],
      outputUrl: r.output_url,
      error: r.error,
    })),
  };
}

/**
 * Download a batch job result
 */
export async function downloadBatchResult(
  jobId: string,
  filename: string,
  baseUrl: string = DEFAULT_BASE_URL
): Promise<Blob> {
  const response = await fetch(`${baseUrl}/api/job/${jobId}/result/${filename}`);

  if (!response.ok) {
    throw new ImageAIError('Failed to download result', response.status);
  }

  return response.blob();
}

/**
 * Wait for a batch job to complete
 */
export async function waitForBatchJob(
  jobId: string,
  options: {
    pollInterval?: number;
    timeout?: number;
    onProgress?: (status: BatchJobStatus) => void;
  } = {},
  baseUrl: string = DEFAULT_BASE_URL
): Promise<BatchJobStatus> {
  const pollInterval = options.pollInterval ?? 1000;
  const timeout = options.timeout ?? 300000; // 5 minutes default
  const startTime = Date.now();

  while (true) {
    const status = await getBatchJobStatus(jobId, baseUrl);
    
    if (options.onProgress) {
      options.onProgress(status);
    }

    if (status.status === 'completed' || status.status === 'failed') {
      return status;
    }

    if (Date.now() - startTime > timeout) {
      throw new ImageAIError('Batch job timed out');
    }

    await new Promise((resolve) => setTimeout(resolve, pollInterval));
  }
}

/**
 * Check the health of the Image AI service
 */
export async function checkHealth(
  baseUrl: string = DEFAULT_BASE_URL
): Promise<ImageAIHealth> {
  return fetchJson<ImageAIHealth>(`${baseUrl}/health`);
}

/**
 * Convert a Blob to a File for download
 */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Convert a Blob to a data URL for display
 */
export async function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export { ImageAIError };
