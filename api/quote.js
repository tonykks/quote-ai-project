import { findRealQuote, getErrorPayload } from '../server/quoteService.js'

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({
      message: 'POST 요청만 허용됩니다.',
    })
  }

  try {
    const result = await findRealQuote({
      topic: req.body?.topic,
      language: req.body?.language,
      apiKey: process.env.OPENAI_API_KEY,
    })

    return res.status(200).json(result)
  } catch (error) {
    console.error('Vercel quote lookup failed:', error)
    const { status, body } = getErrorPayload(error)
    return res.status(status).json(body)
  }
}
