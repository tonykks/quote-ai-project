import cors from 'cors'
import dotenv from 'dotenv'
import express from 'express'
import OpenAI from 'openai'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3001
const DEFAULT_LANGUAGE = '한국어'
const SUPPORTED_LANGUAGES = ['한국어', 'English', '日本語', '中文', 'Español']

app.use(cors())
app.use(express.json())

// OPENAI_API_KEY가 있을 때만 클라이언트를 만든다.
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null

const normalizeLanguage = (language) =>
  SUPPORTED_LANGUAGES.includes(language) ? language : DEFAULT_LANGUAGE

const getLanguageInstruction = (language) => {
  const instructions = {
    한국어:
      'quote는 반드시 한국어로 실제 공개된 문장을 사용하세요. 원문이 한국어이거나 널리 인용되는 한국어 번역문이어야 합니다.',
    English:
      'quote must be a real quote published in English, either as the original text or as a widely published English translation.',
    日本語:
      'quoteは必ず日本語で実際に公開・引用されている文を使用してください。原文または広く 알려진 日本語訳のどちらでも構いません。',
    中文:
      'quote 必须是实际公开过的中文名言，可以是原文，也可以是广泛流传的中文译文。',
    Español:
      'quote debe ser una cita real publicada en español, ya sea el texto original o una traducción al español ampliamente publicada.',
  }

  return instructions[language] || instructions[DEFAULT_LANGUAGE]
}

const createPrompt = (topic, language) => `
웹 검색을 사용해서 사용자가 입력한 주제와 관련된 실제 명언 1개를 찾아주세요.

규칙:
- 입력된 주제는 "${topic}"입니다.
- 선택한 출력 언어는 "${language}"입니다.
- 입력된 주제의 언어를 따라가지 말고, 명언 quote는 반드시 "${language}"로만 반환하세요.
- ${getLanguageInstruction(language)}
- 실제로 알려진 명언만 사용하고, 검색 결과에 실제로 존재하는 원문 또는 널리 공개된 번역문만 사용하세요.
- 문장을 새로 만들거나, 없는 저자를 붙이거나, 검색 결과에 없는 문장을 조합하지 마세요.
- author는 여러 신뢰할 수 있는 검색 결과에서 일관되게 확인되는 실제 저자만 사용하세요.
- 저자 귀속이 불분명하거나 검색 결과마다 다르면 found를 false로 반환하세요.
- 가능하면 공식 사이트, 주요 언론, 위키문서, 저서 인용, 널리 알려진 명언 자료처럼 신뢰도 높은 결과를 우선하세요.
- author에는 해당 명언의 실제 저자만 넣으세요.
- topic 값은 사용자가 입력한 주제 "${topic}"를 그대로 유지하고 번역하지 않습니다.
- language 값은 반드시 "${language}"로 설정합니다.
- 확실한 실제 명언과 실제 저자를 찾지 못하면 found를 false로 하고, quote/author는 빈 문자열로 반환하세요.
- 설명, 해설, 코드블록 없이 JSON만 반환합니다.

반환 형식:
{
  "found": true,
  "quote": "실제 명언",
  "author": "실제 저자명",
  "topic": "${topic}",
  "language": "${language}"
}
`.trim()

const parseModelJson = (content) => {
  const start = content.indexOf('{')
  const end = content.lastIndexOf('}')

  if (start === -1 || end === -1 || end < start) {
    throw new Error('JSON 응답을 찾을 수 없습니다.')
  }

  const jsonText = content.slice(start, end + 1).trim()
  const sanitized = jsonText
    .replace(/\\u(?![0-9a-fA-F]{4})/g, '\\\\u')
    .replace(/\\(?!["\\/bfnrtu])/g, '\\\\')

  return JSON.parse(sanitized)
}

const normalizeQuoteResponse = (parsed, topic, language) => {
  return {
    found: Boolean(parsed.found),
    quote: String(parsed.quote || '').trim(),
    author: String(parsed.author || '').trim(),
    topic: String(parsed.topic || topic).trim() || topic,
    language: normalizeLanguage(String(parsed.language || language).trim()),
  }
}

app.post('/api/quote', async (req, res) => {
  const topic = req.body?.topic?.trim()
  const language = normalizeLanguage(req.body?.language?.trim())

  if (!topic) {
    return res.status(400).json({
      message: '주제를 입력해주세요.',
    })
  }

  if (!openai) {
    return res.status(500).json({
      message: '서버에 OPENAI_API_KEY가 설정되지 않았습니다.',
    })
  }

  try {
    const response = await openai.responses.create({
      model: 'gpt-4.1',
      instructions:
        '당신은 실제 명언을 조사하는 어시스턴트입니다. 반드시 웹 검색을 사용해 실제 명언과 실제 저자를 확인한 뒤 JSON만 반환하세요. 문장을 새로 만들지 말고, author를 추측하지 마세요.',
      input: createPrompt(topic, language),
      temperature: 0,
      max_output_tokens: 400,
      tool_choice: { type: 'web_search_preview' },
      tools: [
        {
          type: 'web_search_preview',
          search_context_size: 'medium',
        },
      ],
      include: ['web_search_call.action.sources'],
    })

    const parsed = parseModelJson(response.output_text)

    if (!parsed) {
      throw new Error('OpenAI 응답이 비어 있습니다.')
    }

    const result = normalizeQuoteResponse(parsed, topic, language)

    if (!result.found || !result.quote || !result.author) {
      return res.status(404).json({
        message: '실제 명언과 실제 저자를 찾지 못했습니다.',
      })
    }

    if (result.author === 'AI Generated') {
      throw new Error('생성형 저자명이 반환되었습니다.')
    }

    return res.json(result)
  } catch (error) {
    console.error('Real quote lookup failed:', error)

    if (error?.status === 401 || error?.code === 'invalid_api_key') {
      return res.status(401).json({
        message: 'OPENAI_API_KEY가 올바르지 않습니다. .env 파일의 키를 다시 확인해주세요.',
      })
    }

    if (error?.status === 429 || error?.code === 'insufficient_quota') {
      return res.status(429).json({
        message: 'OpenAI 사용 한도를 확인해주세요. 잠시 후 다시 시도해주세요.',
      })
    }

    return res.status(500).json({
      message: '실제 명언을 찾는 중 오류가 발생했습니다.',
    })
  }
})

app.listen(PORT, () => {
  console.log(`AI quote server listening on http://localhost:${PORT}`)
})
