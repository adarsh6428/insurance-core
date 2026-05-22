/**
 * Explicit PDF Generator - Builds PDF programmatically without HTML conversion
 */
import { useCallback, useState } from 'react'
import type { jsPDF } from 'jspdf'
import { helpMastersImages } from '@/assets/help/masters'

export interface IUseExplicitPdfGeneratorReturn {
  isGenerating: boolean
  generatePdf: () => Promise<void>
  error: string | null
}



export const useExplicitPdfGenerator = (): IUseExplicitPdfGeneratorReturn => {
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const addImage = async (
    doc: jsPDF,
    imagePath: string,
    x: number,
    y: number,
    width: number,
    height: number
  ): Promise<number> => {
    try {
      // Fetch image as blob
      const response = await fetch(imagePath)
      if (!response.ok) {
        console.warn(`Failed to fetch image: ${imagePath}`)
        return y
      }

      const blob = await response.blob()

      // Convert to base64
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onloadend = () => resolve(reader.result as string)
        reader.onerror = reject
        reader.readAsDataURL(blob)
      })

      // Determine image format
      const format = imagePath.endsWith('.png') ? 'PNG' : 'JPEG'

      // Add image to PDF
      doc.addImage(base64, format, x, y, width, height)

      return y + height + 10
    } catch (err) {
      console.error(`Failed to add image: ${imagePath}`, err)
      return y
    }
  }

  const generatePdf = useCallback(async () => {
    setIsGenerating(true)
    setError(null)

    try {
      // Dynamic import
      const jsPDFModule = await import('jspdf')
      const { jsPDF } = jsPDFModule
      await import('jspdf-autotable')

      const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      })

      let yPos = 20
      const pageWidth = doc.internal.pageSize.getWidth()
      const pageHeight = doc.internal.pageSize.getHeight()
      const margin = 15
      const contentWidth = pageWidth - 2 * margin

      // Helper functions
      const checkPageBreak = (neededSpace: number = 20): void => {
        if (yPos + neededSpace > pageHeight - 20) {
          doc.addPage()
          yPos = 20
        }
      }

      const addTitle = (text: string, size: number = 16): void => {
        checkPageBreak(15)
        doc.setFontSize(size)
        doc.setFont('helvetica', 'bold')
        doc.text(text, margin, yPos)
        yPos += 10
      }

      const addHeading = (text: string, size: number = 12): void => {
        checkPageBreak(12)
        doc.setFontSize(size)
        doc.setFont('helvetica', 'bold')
        doc.text(text, margin, yPos)
        yPos += 8
      }

      const addText = (text: string, size: number = 10): void => {
        doc.setFontSize(size)
        doc.setFont('helvetica', 'normal')
        const lines = doc.splitTextToSize(text, contentWidth)

        lines.forEach((line: string) => {
          checkPageBreak(7)
          doc.text(line, margin, yPos)
          yPos += 6
        })
        yPos += 3
      }

      const addBullet = (text: string): void => {
        doc.setFontSize(10)
        doc.setFont('helvetica', 'normal')
        const lines = doc.splitTextToSize(text, contentWidth - 10)

        checkPageBreak(7)
        doc.text('•', margin + 2, yPos)

        lines.forEach((line: string, index: number) => {
          doc.text(line, margin + 8, yPos)
          if (index < lines.length - 1) {
            yPos += 6
            checkPageBreak(7)
          }
        })
        yPos += 7
      }

      const addScreenshot = async (imagePath: string, caption: string): Promise<void> => {
        checkPageBreak(80)

        // Add caption
        doc.setFontSize(9)
        doc.setFont('helvetica', 'italic')
        doc.text(caption, margin, yPos)
        yPos += 5

        // Add image
        const imgWidth = contentWidth
        const imgHeight = 100
        yPos = await addImage(doc, imagePath, margin, yPos, imgWidth, imgHeight)
        yPos += 5
      }

      // Cover Page
      doc.setFontSize(24)
      doc.setFont('helvetica', 'bold')
      doc.text('Reinsurance Masters', pageWidth / 2, 60, { align: 'center' })

      doc.setFontSize(18)
      doc.text('User Manual', pageWidth / 2, 75, { align: 'center' })

      doc.setFontSize(12)
      doc.setFont('helvetica', 'normal')
      doc.text('Functional Guide', pageWidth / 2, 90, { align: 'center' })

      doc.setFontSize(10)
      const today = new Date().toLocaleDateString()
      doc.text(`Generated on ${today}`, pageWidth / 2, 105, { align: 'center' })

      // Table of Contents
      doc.addPage()
      yPos = 20
      addTitle('Table of Contents', 18)
      yPos += 5

      const sections = [
        'Overview',
        'Country Master',
        'Currency Master',
        'Product Master',
        'RI Coverage Group',
        'Product Cover Mapping',
        'Reinsurer Master',
      ]

      sections.forEach((section, index) => {
        doc.setFontSize(11)
        doc.setFont('helvetica', 'normal')
        doc.text(`${index + 1}. ${section}`, margin + 5, yPos)
        yPos += 7
      })

      // Start Content
      doc.addPage()
      yPos = 20

      // OVERVIEW
      addTitle('Reinsurance Masters - Functional Guide', 18)
      addText('This guide provides comprehensive documentation for all master data management screens in the Reinsurance module.')
      yPos += 5

      // COUNTRY MASTER
      doc.addPage()
      yPos = 20
      addTitle('1. Country Master', 16)
      addHeading('Purpose')
      addText('View and manage country information used throughout the reinsurance system.')

      addHeading('Key Features')
      addBullet('View list of all countries')
      addBullet('Search and filter countries')
      addBullet('View country details (view-only)')

      addHeading('Fields')
      addBullet('Country Code: Unique identifier for the country')
      addBullet('Country Name: Full name of the country')
      addBullet('Currency: Default currency for the country')
      addBullet('Status: Active or Inactive')

      // Add screenshot if available
      await addScreenshot(helpMastersImages['countries-list'], 'Country Master - List View')

      // CURRENCY MASTER
      doc.addPage()
      yPos = 20
      addTitle('2. Currency Master', 16)
      addHeading('Purpose')
      addText('View and manage currency information used for financial transactions.')

      addHeading('Key Features')
      addBullet('View list of all currencies')
      addBullet('Search and filter currencies')
      addBullet('View currency details (view-only)')

      addHeading('Fields')
      addBullet('Currency Code: ISO currency code (e.g., USD, EUR)')
      addBullet('Currency Name: Full name of the currency')
      addBullet('Symbol: Currency symbol (e.g., $, €)')
      addBullet('Exchange Rate: Current exchange rate')
      addBullet('Status: Active or Inactive')

      // Add screenshot if available
      await addScreenshot(helpMastersImages['currencies-list'], 'Currency Master - List View')

      // PRODUCT MASTER
      doc.addPage()
      yPos = 20
      addTitle('3. Product Master', 16)
      addHeading('Purpose')
      addText('View insurance products and their configurations.')

      addHeading('Key Features')
      addBullet('View list of all products')
      addBullet('Search and filter products')
      addBullet('View product details (view-only)')
      addBullet('View associated coverage groups and covers')

      addHeading('Fields')
      addBullet('Product Code: Unique identifier for the product')
      addBullet('Product Name: Full name of the insurance product')
      addBullet('Product Type: Type/category of insurance')
      addBullet('Description: Detailed product description')
      addBullet('Status: Active or Inactive')

      // Add screenshot if available
      await addScreenshot(helpMastersImages['products-list'], 'Product Master - List View')

      // RI COVERAGE GROUP
      doc.addPage()
      yPos = 20
      addTitle('4. RI Coverage Group', 16)
      addHeading('Purpose')
      addText('Manage reinsurance coverage groups and assign covers to each group with Sum Insured (SI) and Probable Maximum Loss (PML) limits.')

      addHeading('Key Features')
      addBullet('View and manage coverage groups')
      addBullet('Add, edit, and delete coverage groups')
      addBullet('Map covers to coverage groups')
      addBullet('Define SI (Sum Insured) and PML (Probable Maximum Loss) for each cover')

      addHeading('Cover Mapping Process')
      addText('Each coverage group has a "Map Covers" button that opens a modal for cover assignment:')
      addBullet('Select covers from available list')
      addBullet('Enter Sum Insured (SI) for each cover')
      addBullet('Enter Probable Maximum Loss (PML) for each cover')
      addBullet('Each cover can only be assigned to one coverage group (exclusive assignment)')

      addHeading('Fields')
      addBullet('Group Code: Unique identifier for the coverage group')
      addBullet('Group Name: Descriptive name of the coverage group')
      addBullet('Covers: List of covers assigned to this group')
      addBullet('SI (Sum Insured): Maximum coverage amount for each cover')
      addBullet('PML (Probable Maximum Loss): Maximum probable loss for each cover')

      // Add screenshots if available
      await addScreenshot(helpMastersImages['ri-coverage-group-list'], 'RI Coverage Group - List View')
      await addScreenshot(helpMastersImages['ri-coverage-group-add'], 'RI Coverage Group - Add/Edit Modal')
      await addScreenshot(helpMastersImages['ri-coverage-group-mapping'], 'RI Coverage Group - Cover Mapping Modal')

      // PRODUCT COVER MAPPING
      doc.addPage()
      yPos = 20
      addTitle('5. Product Cover Mapping', 16)
      addHeading('Purpose')
      addText('Map products to coverage groups in a two-level hierarchy: Product → Coverage Groups → Covers.')

      addHeading('Two-Level Mapping Process')
      addText('The mapping happens in two distinct levels:')

      addHeading('Level 1: Product to Coverage Groups')
      addBullet('Select a product from the list')
      addBullet('Click "Map Coverage Groups" button')
      addBullet('Select one or more coverage groups to associate with the product')
      addBullet('Save the product-to-coverage-group mapping')

      addHeading('Level 2: Coverage Group to Covers')
      addBullet('For each mapped coverage group, click the "Map Covers" button')
      addBullet('Opens a modal showing available covers')
      addBullet('Select covers to assign to this specific coverage group')
      addBullet('Each cover can only be in one coverage group (exclusive assignment)')
      addBullet('Save the coverage-group-to-cover mapping')

      addHeading('Workflow Example')
      addText('1. Product "Motor Insurance" → Map to Coverage Groups: "Comprehensive", "Third Party"')
      addText('2. Coverage Group "Comprehensive" → Map to Covers: "Own Damage", "Theft", "Fire"')
      addText('3. Coverage Group "Third Party" → Map to Covers: "Liability", "Legal Expenses"')

      addHeading('Key Rules')
      addBullet('One product can have multiple coverage groups')
      addBullet('Each coverage group contains multiple covers')
      addBullet('Each cover can only belong to one coverage group at a time')

      // Add screenshots if available
      await addScreenshot(helpMastersImages['product-cover-mapping-list'], 'Product Cover Mapping - Level 1: Product Selection')
      await addScreenshot(helpMastersImages['product-cover-mapping-covers'], 'Product Cover Mapping - Level 2: Cover Assignment')

      // REINSURER MASTER
      doc.addPage()
      yPos = 20
      addTitle('6. Reinsurer Master', 16)
      addHeading('Purpose')
      addText('Manage reinsurer information and their participation in reinsurance arrangements.')

      addHeading('Key Features')
      addBullet('Add, view, edit, and delete reinsurers')
      addBullet('Search and filter reinsurers')
      addBullet('Manage reinsurer contact details')
      addBullet('Track reinsurer ratings and status')

      addHeading('Fields')
      addBullet('Reinsurer Code: Unique identifier for the reinsurer')
      addBullet('Reinsurer Name: Full legal name of the reinsurer')
      addBullet('Contact Person: Primary contact at the reinsurer')
      addBullet('Email: Contact email address')
      addBullet('Phone: Contact phone number')
      addBullet('Country: Reinsurer\'s country of operation')
      addBullet('Rating: Credit rating of the reinsurer')
      addBullet('Status: Active or Inactive')

      // Add screenshots if available
      await addScreenshot(helpMastersImages['reinsurers-list'], 'Reinsurer Master - List View')
      await addScreenshot(helpMastersImages['reinsurers-add'], 'Reinsurer Master - Add Form')

      // Footer
      doc.addPage()
      yPos = 20
      addTitle('End of Document', 16)
      addText('For additional support or questions, please contact the system administrator.')
      addText('This manual is automatically generated from the Reinsurance Masters Help system.')

      // Save PDF
      doc.save('Reinsurance_Masters_User_Manual.pdf')

      setIsGenerating(false)
      console.log('✓ PDF generated successfully')
    } catch (err) {
      let errorMessage = 'Failed to generate PDF'
      if (err instanceof Error) {
        errorMessage = err.message
        if (err.message.includes('Cannot find module') || err.message.includes('jspdf')) {
          errorMessage = 'Please install: npm install jspdf jspdf-autotable'
        }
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
