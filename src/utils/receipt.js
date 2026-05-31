export async function extractReceiptFromImage(file, apiKey) {
  if (!apiKey?.trim()) {
    return null
  }

  if (!navigator.onLine) {
    throw new Error('Receipt scanning needs internet. Enter amount manually.')
  }

  const base64 = await fileToBase64(file)
  const mediaType = file.type || 'image/jpeg'

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-20250514',
      max_tokens: 256,
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'image',
              source: { type: 'base64', media_type: mediaType, data: base64 },
            },
            {
              type: 'text',
              text: 'Extract receipt data. Reply ONLY with JSON: {"amount":number,"merchant":"string","date":"YYYY-MM-DD or null","category":"Food|Travel|Bills|Shopping|Other"}',
            },
          ],
        },
      ],
    }),
  })

  if (!res.ok) {
    throw new Error('Could not read receipt. Check your API key.')
  }

  const data = await res.json()
  const text = data.content?.[0]?.text || ''
  const match = text.match(/\{[\s\S]*\}/)
  if (!match) throw new Error('Could not parse receipt')
  return JSON.parse(match[0])
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}
