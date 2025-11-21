/**
 * Image Compression Utilities
 * Compress images before uploading to reduce bandwidth and improve performance
 */

export interface CompressionOptions {
  maxSizeMB?: number
  maxWidthOrHeight?: number
  useWebWorker?: boolean
  quality?: number
}

/**
 * Compress an image file
 * @param file - Image file to compress
 * @param options - Compression options
 * @returns Compressed file or original if compression fails
 */
export const compressImage = async (
  file: File,
  options: CompressionOptions = {}
): Promise<File> => {
  // Default options
  const {
    maxSizeMB = 1,           // Max 1MB output
    maxWidthOrHeight = 1920, // Max 1920px width/height
    useWebWorker = true,
    quality = 0.8            // 80% quality
  } = options

  try {
    // Check if file is an image
    if (!file.type.startsWith('image/')) {
      return file
    }

    // Check if file is already small enough
    const fileSizeMB = file.size / (1024 * 1024)
    if (fileSizeMB <= maxSizeMB) {
      console.log(`Image already small enough (${fileSizeMB.toFixed(2)}MB), skipping compression`)
      return file
    }

    // Create canvas for compression
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Failed to get canvas context')
    }

    // Load image
    const img = await loadImage(file)

    // Calculate new dimensions
    let { width, height } = img
    if (width > maxWidthOrHeight || height > maxWidthOrHeight) {
      if (width > height) {
        height = (height / width) * maxWidthOrHeight
        width = maxWidthOrHeight
      } else {
        width = (width / height) * maxWidthOrHeight
        height = maxWidthOrHeight
      }
    }

    // Set canvas size
    canvas.width = width
    canvas.height = height

    // Draw image on canvas
    ctx.drawImage(img, 0, 0, width, height)

    // Convert to blob with compression
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) {
            resolve(blob)
          } else {
            reject(new Error('Failed to compress image'))
          }
        },
        file.type,
        quality
      )
    })

    // Create new file from blob
    const compressedFile = new File([blob], file.name, {
      type: file.type,
      lastModified: Date.now()
    })

    const originalSizeMB = file.size / (1024 * 1024)
    const compressedSizeMB = compressedFile.size / (1024 * 1024)
    const reduction = ((1 - compressedSizeMB / originalSizeMB) * 100).toFixed(1)

    console.log(
      `✅ Compressed ${file.name}: ${originalSizeMB.toFixed(2)}MB → ${compressedSizeMB.toFixed(2)}MB (${reduction}% reduction)`
    )

    return compressedFile
  } catch (error) {
    console.error('Failed to compress image:', error)
    // Return original file if compression fails
    return file
  }
}

/**
 * Load image from file
 */
const loadImage = (file: File): Promise<HTMLImageElement> => {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)

    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }

    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to load image'))
    }

    img.src = url
  })
}

/**
 * Compress multiple images in parallel
 */
export const compressImages = async (
  files: File[],
  options?: CompressionOptions
): Promise<File[]> => {
  const promises = files.map((file) => compressImage(file, options))
  return Promise.all(promises)
}

/**
 * Check if file is an image
 */
export const isImage = (file: File): boolean => {
  return file.type.startsWith('image/')
}

/**
 * Get readable file size
 */
export const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes'

  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}
