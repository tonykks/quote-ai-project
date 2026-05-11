import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import { findRealQuote, getErrorPayload } from './quoteService.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001

app.use(cors())
app.use(express.json())

app.post('/api/quote', async (req, res) => {
  try {
    const result = await findRealQuote({
      topic: req.body?.topic,
      language: req.body?.language,
      apiKey: process.env.OPENAI_API_KEY,
    })

    return res.json(result)
  } catch (error) {
    console.error('Real quote lookup failed:', error)
    const { status, body } = getErrorPayload(error)
    return res.status(status).json(body)
  }
})

app.listen(PORT, () => {
  console.log(`AI quote server listening on http://localhost:${PORT}`)
})
