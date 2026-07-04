const defaultModel = import.meta.env.VITE_GEMINI_MODEL ?? 'gemini-2.0-flash'
const apiKey = import.meta.env.VITE_GEMINI_API_KEY ?? ''

export function isGeminiConfigured() {
  return Boolean(apiKey)
}

export async function generateGeminiText(prompt: string) {
  if (!apiKey) {
    throw new Error('Gemini API key is not configured. Set VITE_GEMINI_API_KEY in your environment.')
  }

  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${defaultModel}:generateContent?key=${apiKey}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        topP: 0.9,
        maxOutputTokens: 2048
      }
    })
  })

  if (!response.ok) {
    const errorText = await response.text()
    throw new Error(`Gemini request failed: ${errorText}`)
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>
  }

  const text = data.candidates?.[0]?.content?.parts?.map((part) => part.text ?? '').join('') ?? ''
  if (!text.trim()) {
    throw new Error('Gemini returned an empty response')
  }

  return text.trim()
}
