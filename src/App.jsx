import { useEffect, useState } from 'react'

// API 연결 전 단계: 코드 안에 미리 준비한 명언 10개 (text, author, topic)
const QUOTES = [
  { text: '성공은 매일 반복한 작은 노력들의 합이다.', author: '로버트 콜리어', topic: '성공' },
  { text: '도전하지 않으면 아무 일도 일어나지 않는다.', author: '익명', topic: '도전' },
  { text: '오늘 걷지 않으면 내일은 뛰어야 한다.', author: '레프 톨스토이', topic: '공부' },
  { text: '괜찮아, 모든 것은 결국 다 지나간다.', author: '익명', topic: '위로' },
  { text: '할 수 있다고 믿는 사람은 그렇게 된다.', author: '샤를 드 골', topic: '자신감' },
  { text: '우리는 우리가 반복적으로 하는 행동의 결과이다.', author: '아리스토텔레스', topic: '습관' },
  { text: '어제보다 나은 오늘이 곧 성장이다.', author: '익명', topic: '성장' },
  { text: '시간은 가장 공평하면서도 가장 잔인한 자원이다.', author: '익명', topic: '시간' },
  { text: '용기란 두려움이 없는 것이 아니라, 두려움을 이겨내는 것이다.', author: '넬슨 만델라', topic: '용기' },
  { text: '희망은 잠들지 않는 꿈이다.', author: '아리스토텔레스', topic: '희망' },
]

// localStorage 저장 키
const STORAGE_KEY = 'savedQuotes'
const DEFAULT_LANGUAGE = '한국어'
const LANGUAGE_OPTIONS = ['한국어', 'English', '日本語', '中文', 'Español']

// 화면과 저장 구조에서 언어가 없으면 기본값 한국어를 사용한다.
const withLanguage = (quote) => ({
  ...quote,
  language: quote.language || DEFAULT_LANGUAGE,
})

const parseApiResponse = async (response) => {
  const raw = await response.text()

  try {
    return raw ? JSON.parse(raw) : {}
  } catch {
    if (!response.ok) {
      throw new Error('서버가 JSON이 아닌 응답을 반환했습니다. 배포된 API 설정을 확인해주세요.')
    }

    throw new Error('서버 응답을 해석하지 못했습니다.')
  }
}

function App() {
  // 사용자가 입력한 주제
  const [topicInput, setTopicInput] = useState('')
  // 실제 명언 검색 시 사용할 출력 언어
  const [selectedLanguage, setSelectedLanguage] = useState(DEFAULT_LANGUAGE)
  // 화면 중앙 카드에 표시할 명언 (없으면 null)
  const [currentQuote, setCurrentQuote] = useState(null)
  // 주제에 맞는 명언을 찾지 못했을 때 안내 메시지를 띄우기 위한 플래그
  const [notFound, setNotFound] = useState(false)
  // AI 명언 생성 중인지 보여주는 로딩 상태
  const [isLoading, setIsLoading] = useState(false)
  // 서버 호출 실패 시 사용자에게 보여줄 오류 메시지
  const [errorMessage, setErrorMessage] = useState('')
  // localStorage에서 불러온 저장 명언 목록
  const [saved, setSaved] = useState(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (!raw) return []

      const parsed = JSON.parse(raw)
      return Array.isArray(parsed) ? parsed.map(withLanguage) : []
    } catch {
      return []
    }
  })

  // saved가 변할 때마다 localStorage와 동기화한다.
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved))
  }, [saved])

  // "명언 찾기": 1) 주제가 정확히 일치하는 명언 우선,
  //              2) 없으면 topic/text/author에 부분 포함되는 명언으로 fallback,
  //              3) 그래도 없으면 안내 메시지를 띄운다.
  const findQuote = () => {
    const keyword = topicInput.trim()
    setErrorMessage('')

    if (!keyword) {
      setNotFound(true)
      setCurrentQuote(null)
      return
    }

    const exact = QUOTES.find((q) => q.topic === keyword)
    if (exact) {
      setCurrentQuote(withLanguage(exact))
      setNotFound(false)
      return
    }

    const related = QUOTES.find(
      (q) =>
        q.topic.includes(keyword) ||
        q.text.includes(keyword) ||
        q.author.includes(keyword),
    )

    if (related) {
      setCurrentQuote(withLanguage(related))
      setNotFound(false)
    } else {
      setCurrentQuote(null)
      setNotFound(true)
    }
  }

  // 명언 배열에서 임의의 1개를 골라 카드에 표시
  const pickRandom = () => {
    const idx = Math.floor(Math.random() * QUOTES.length)
    setCurrentQuote(withLanguage(QUOTES[idx]))
    setNotFound(false)
    setErrorMessage('')
  }

  // 현재 명언을 저장 목록에 추가 (같은 문장이 이미 있으면 무시)
  const saveCurrent = () => {
    if (!currentQuote) return
    const already = saved.some((q) => q.text === currentQuote.text)
    if (already) return
    const item = { ...withLanguage(currentQuote), id: Date.now() + Math.random() }
    setSaved((prev) => [item, ...prev])
  }

  // 저장 목록에서 해당 id의 명언을 제거
  const removeSaved = (id) => {
    setSaved((prev) => prev.filter((q) => q.id !== id))
  }

  // 서버의 /api/quote를 호출해서 실제 명언과 실제 저자를 찾는다.
  const generateAiQuote = async () => {
    const keyword = topicInput.trim()
    const language = selectedLanguage || DEFAULT_LANGUAGE

    if (!keyword) {
      setErrorMessage('실제 명언 검색을 위해 주제를 입력해주세요.')
      setNotFound(false)
      return
    }

    setIsLoading(true)
    setErrorMessage('')
    setNotFound(false)

    try {
      const response = await fetch('/api/quote', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ topic: keyword, language }),
      })

      const data = await parseApiResponse(response)

      if (!response.ok) {
        throw new Error(data.message || '실제 명언을 찾는 중 오류가 발생했습니다.')
      }

      setCurrentQuote(withLanguage({
        text: data.quote,
        author: data.author,
        topic: data.topic,
        language: data.language || language,
      }))
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : '실제 명언을 찾는 중 오류가 발생했습니다.',
      )
    } finally {
      setIsLoading(false)
    }
  }

  // Enter 키로도 검색이 가능하도록
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') findQuote()
  }

  return (
    <main className="container">
      <header className="header">
        <h1>오늘의 명언 생성기</h1>
        <p className="subtitle">주제를 입력하면 어울리는 명언을 찾아드려요.</p>
      </header>

      <section className="search-bar">
        <input
          type="text"
          value={topicInput}
          onChange={(e) => setTopicInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="예: 성공, 도전, 공부, 위로, 자신감, 습관, 성장, 시간, 용기, 희망"
          className="search-input"
        />
        <div className="field-group">
          <label htmlFor="language-select" className="field-label">
            출력 언어
          </label>
          <select
            id="language-select"
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value)}
            className="language-select"
          >
            {LANGUAGE_OPTIONS.map((language) => (
              <option key={language} value={language}>
                {language}
              </option>
            ))}
          </select>
        </div>
        <div className="button-group">
          <button type="button" className="btn btn-primary" onClick={findQuote}>
            명언 찾기
          </button>
          <button
            type="button"
            className="btn btn-ai"
            onClick={generateAiQuote}
            disabled={isLoading}
          >
            {isLoading ? '실제 명언 찾는 중...' : '실제 명언 찾기'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={pickRandom}>
            랜덤 명언 보기
          </button>
        </div>
        {isLoading ? (
          <p className="status-message">실제 명언과 실제 저자를 찾는 중입니다.</p>
        ) : null}
        {errorMessage ? (
          <p className="status-message status-message--error">{errorMessage}</p>
        ) : null}
      </section>

      <section className="quote-section">
        {currentQuote ? (
          <article className="quote-card">
            <div className="badge-row badge-row--center">
              <span className="topic-badge">#{currentQuote.topic}</span>
              <span className="topic-badge">#{currentQuote.language || DEFAULT_LANGUAGE}</span>
            </div>
            <p className="quote-text">“{currentQuote.text}”</p>
            <p className="quote-author">— {currentQuote.author}</p>
            <button
              type="button"
              className="btn btn-save"
              onClick={saveCurrent}
            >
              저장
            </button>
          </article>
        ) : notFound ? (
          <div className="empty-card empty-card--warning">
            해당 주제의 명언을 찾을 수 없습니다.
          </div>
        ) : (
          <div className="empty-card">
            상단의 입력창에 주제를 적고 “명언 찾기”를 눌러보세요.
          </div>
        )}
      </section>

      <section className="saved-section">
        <h2>저장한 명언</h2>
        {saved.length === 0 ? (
          <p className="saved-empty">아직 저장한 명언이 없어요.</p>
        ) : (
          <ul className="saved-list">
            {saved.map((q) => (
              <li key={q.id} className="saved-item">
                <div className="saved-item__body">
                  <div className="badge-row">
                    <span className="topic-badge topic-badge--small">#{q.topic}</span>
                    <span className="topic-badge topic-badge--small">
                      #{q.language || DEFAULT_LANGUAGE}
                    </span>
                  </div>
                  <p className="saved-item__text">“{q.text}”</p>
                  <p className="saved-item__author">— {q.author}</p>
                </div>
                <button
                  type="button"
                  className="btn btn-delete"
                  onClick={() => removeSaved(q.id)}
                >
                  삭제
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  )
}

export default App
