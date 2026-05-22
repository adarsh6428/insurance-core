/**
 * Decodes a base64 string and triggers a browser file download.
 * Handles both plain base64 and data-URI format (data:<mime>;base64,<data>).
 *
 * @param base64  - Raw or data-URI base64 string
 * @param filename - Downloaded file name (e.g. "DownLoadDDL.zip")
 * @param mimeType - MIME type (e.g. "application/zip")
 */
export function downloadBase64File(
    base64: string,
    filename: string,
    mimeType = 'application/octet-stream'
): void {
    // Strip data-URI prefix if present (e.g. "data:application/zip;base64,")
    const clean = base64.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '')

    const byteCharacters = atob(clean)
    const byteArray = new Uint8Array(byteCharacters.length)
    for (let i = 0; i < byteCharacters.length; i++) {
        byteArray[i] = byteCharacters.charCodeAt(i)
    }

    const blob = new Blob([byteArray], { type: mimeType })
    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.style.display = 'none'
    document.body.appendChild(link)
    link.click()

    setTimeout(() => {
        document.body.removeChild(link)
        URL.revokeObjectURL(url)
    }, 100)
}
