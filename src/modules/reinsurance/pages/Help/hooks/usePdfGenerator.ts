/**
 * Custom hook for generating PDF from documentation
 */
import { useCallback, useState } from 'react'

export interface IUsePdfGeneratorReturn {
  isGenerating: boolean
  generatePdf: (elementId: string, filename?: string) => Promise<void>
  error: string | null
}

export const usePdfGenerator = (): IUsePdfGeneratorReturn => {
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const waitForImages = async (element: HTMLElement): Promise<void> => {
    const images = element.getElementsByTagName('img')
    const imagePromises: Promise<void>[] = []

    for (let i = 0; i < images.length; i++) {
      const img = images[i]
      if (!img.complete) {
        imagePromises.push(
          new Promise((resolve) => {
            img.onload = () => resolve()
            img.onerror = () => resolve()
          })
        )
      }
    }

    await Promise.all(imagePromises)
    console.log(`✓ All ${images.length} images loaded`)
  }

  const generatePdf = useCallback(async (elementId: string, filename: string = 'document.pdf') => {
    setIsGenerating(true)
    setError(null)

    try {
      const html2pdfModule = await import('html2pdf.js')
      const html2pdf = html2pdfModule.default || html2pdfModule

      const element = document.getElementById(elementId)
      if (!element) {
        throw new Error(`Element with id '${elementId}' not found`)
      }

      console.log('PDF Generation Starting...')
      await waitForImages(element)
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Load logo
      let logoBase64 = ''
      try {
        const logoResponse = await fetch('/assets/nvest-logo.svg')
        if (logoResponse.ok) {
          const logoBlob = await logoResponse.blob()
          logoBase64 = await new Promise<string>((resolve) => {
            const reader = new FileReader()
            reader.onloadend = () => resolve(reader.result as string)
            reader.readAsDataURL(logoBlob)
          })
        }
      } catch (err) {
        console.warn('Logo not loaded')
      }

      // Create cover page
      const coverPage = document.createElement('div')
      coverPage.style.cssText = `
        background: white;
        padding: 60px 40px;
        page-break-after: always;
      `

      const logoImg = logoBase64 ? `<img src="${logoBase64}" style="height: 70px; display: block; margin: 0 auto 20px auto;" />` : ''

      coverPage.innerHTML = `
        <div style="max-width: 600px; margin: 0 auto; text-align: center;">
          ${logoImg}
          <div style="width: 150px; height: 3px; background: linear-gradient(90deg, #3b82f6, #1e40af); margin: 0 auto 60px;"></div>
          <h1 style="font-size: 32px; color: #1e40af; margin: 0 0 20px 0;">Reinsurance Masters<br/>User Manual</h1>
          <p style="font-size: 16px; color: #6b7280; margin: 0 0 60px 0;">Functional Guide & Documentation</p>
          <div style="background: #f9fafb; border: 2px solid #e5e7eb; border-radius: 8px; padding: 30px; text-align: left; margin-bottom: 40px;">
            <table style="width: 100%; font-size: 15px; line-height: 2;">
              <tr><td style="font-weight: bold; color: #1f2937; width: 140px;">Prepared for:</td><td>Kiwi General Insurance Company</td></tr>
              <tr><td style="font-weight: bold; color: #1f2937;">Module:</td><td>Reinsurance Management System</td></tr>
              <tr><td style="font-weight: bold; color: #1f2937;">Date:</td><td>${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</td></tr>
              <tr><td style="font-weight: bold; color: #1f2937;">Version:</td><td>1.0</td></tr>
            </table>
          </div>
          <div style="background: #eff6ff; border-left: 4px solid #3b82f6; padding: 20px; text-align: left; border-radius: 4px;">
            <h3 style="font-size: 18px; color: #1e40af; margin: 0 0 10px 0;">Overview</h3>
            <p style="font-size: 13px; color: #374151; line-height: 1.6; margin: 0;">This comprehensive user manual provides detailed documentation for all master data management screens within the Reinsurance module.</p>
          </div>
          <div style="margin-top: 60px; padding-top: 20px; border-top: 1px solid #d1d5db; font-size: 11px; color: #6b7280;">© ${new Date().getFullYear()} Nvest Solutions. All rights reserved.</div>
        </div>
      `

      // Hide buttons (except screenshot thumbnails)
      const buttons = element.querySelectorAll('button')
      const hiddenButtons: HTMLElement[] = []

      buttons.forEach((btn: Element) => {
        const btnElement = btn as HTMLElement

        // Keep screenshot thumbnail buttons (they have img child or group class)
        const hasImage = btnElement.querySelector('img') !== null
        const isScreenshotButton = btnElement.classList.contains('group')

        if (!hasImage && !isScreenshotButton) {
          btnElement.style.display = 'none'
          hiddenButtons.push(btnElement)
        }
      })

      await new Promise(resolve => setTimeout(resolve, 200))

      // Create wrapper and clone element
      const wrapper = document.createElement('div')
      wrapper.appendChild(coverPage)

      const elementClone = element.cloneNode(true) as HTMLElement

      // Make images full-width in the clone
      const images = elementClone.querySelectorAll('img')
      images.forEach((img: Element) => {
        const imgElement = img as HTMLElement
        imgElement.style.width = '100%'
        imgElement.style.height = 'auto'
        imgElement.style.maxWidth = '100%'
      })

      // Make screenshot gallery single column
      const grids = elementClone.querySelectorAll('.grid')
      grids.forEach((grid: Element) => {
        const gridElement = grid as HTMLElement
        gridElement.style.display = 'flex'
        gridElement.style.flexDirection = 'column'
        gridElement.style.gap = '20px'
      })

      wrapper.appendChild(elementClone)

      // Generate PDF
      const opt = {
        margin: 10,
        filename,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { scale: 2, useCORS: false, allowTaint: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' as const }
      }

      await html2pdf().set(opt).from(wrapper).save()

      // Restore hidden buttons
      hiddenButtons.forEach((btn) => {
        btn.style.display = ''
      })

      console.log('✓ PDF generated successfully')
      setIsGenerating(false)
    } catch (err) {
      let errorMessage = 'Failed to generate PDF'
      if (err instanceof Error) {
        errorMessage = err.message
      }
      setError(errorMessage)
      setIsGenerating(false)
      console.error('PDF Error:', err)
    }
  }, [])

  return {
    isGenerating,
    generatePdf,
    error,
  }
}
