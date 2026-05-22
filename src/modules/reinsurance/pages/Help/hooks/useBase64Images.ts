/**
 * Custom hook to convert image URLs to base64 data URLs
 * This ensures images are embedded in the DOM for PDF generation
 */
import { useEffect, useState } from 'react'

export interface IUseBase64ImagesReturn {
  base64Images: Record<string, string>
  isLoading: boolean
  error: string | null
}

export const useBase64Images = (imagePaths: string[]): IUseBase64ImagesReturn => {
  const [base64Images, setBase64Images] = useState<Record<string, string>>({})
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadImages = async () => {
      if (imagePaths.length === 0) return

      setIsLoading(true)
      setError(null)

      const base64Map: Record<string, string> = {}

      try {
        await Promise.all(
          imagePaths.map(async (path) => {
            if (!path) return

            try {
              // Fetch the image as blob
              const response = await fetch(path)
              if (!response.ok) {
                console.warn(`Failed to fetch image: ${path}`)
                return
              }

              const blob = await response.blob()

              // Convert blob to base64 using FileReader
              const base64 = await new Promise<string>((resolve, reject) => {
                const reader = new FileReader()
                reader.onloadend = () => resolve(reader.result as string)
                reader.onerror = reject
                reader.readAsDataURL(blob)
              })

              base64Map[path] = base64
            } catch (err) {
              console.warn(`Failed to convert image to base64: ${path}`, err)
            }
          })
        )

        setBase64Images(base64Map)
        setIsLoading(false)
      } catch (err) {
        setError('Failed to load images')
        setIsLoading(false)
        console.error('Error loading images:', err)
      }
    }

    loadImages()
  }, [imagePaths.join(',')])

  return {
    base64Images,
    isLoading,
    error,
  }
}
