import type jsPDF from 'jspdf'

interface LoadedFonts {
  regularB64: string
  boldB64: string
}

let cachedFontsPromise: Promise<LoadedFonts> | null = null

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer)
  const chunkSize = 0x4000 // 16 KB chunks to prevent call stack overflow
  const parts: string[] = []
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, Math.min(i + chunkSize, bytes.length))
    let chunkStr = ''
    for (let j = 0; j < sub.length; j++) {
      chunkStr += String.fromCharCode(sub[j])
    }
    parts.push(chunkStr)
  }
  return btoa(parts.join(''))
}

async function fetchFontBase64(url: string): Promise<string> {
  const response = await fetch(url)
  if (!response.ok) {
    const msg = `[pdfUnicodeFonts] Falha ao carregar fonte Unicode estática em "${url}" (HTTP ${response.status})`
    console.error(msg)
    throw new Error(msg)
  }
  const buffer = await response.arrayBuffer()
  return arrayBufferToBase64(buffer)
}

async function loadNotoSansFonts(): Promise<LoadedFonts> {
  if (!cachedFontsPromise) {
    const baseUrl = import.meta.env.BASE_URL || '/'
    const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
    const regularUrl = `${normalizedBase}fonts/NotoSans-Regular.ttf`
    const boldUrl = `${normalizedBase}fonts/NotoSans-Bold.ttf`

    cachedFontsPromise = Promise.all([
      fetchFontBase64(regularUrl),
      fetchFontBase64(boldUrl),
    ])
      .then(([regularB64, boldB64]) => ({ regularB64, boldB64 }))
      .catch((err) => {
        cachedFontsPromise = null
        throw err
      })
  }
  return cachedFontsPromise
}

export async function registerUnicodeFont(doc: jsPDF): Promise<string> {
  const { regularB64, boldB64 } = await loadNotoSansFonts()

  doc.addFileToVFS('NotoSans-Regular.ttf', regularB64)
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal')

  doc.addFileToVFS('NotoSans-Bold.ttf', boldB64)
  doc.addFont('NotoSans-Bold.ttf', 'NotoSans', 'bold')

  doc.setFont('NotoSans', 'normal')
  return 'NotoSans'
}
