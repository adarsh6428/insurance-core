export const convertFileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader()
        reader.readAsDataURL(file)
        reader.onload = () => {
            // Remove the data:image/png;base64, prefix and keep only base64 string
            const base64String = (reader.result as string).split(',')[1]
            resolve(base64String)
        }
        reader.onerror = (error) => reject(error)
    })
}
