/* AI 연결 설정 — 연결에 관한 값은 이 파일 한 곳에만 둡니다.
   지금은 '연결 안 함'이라서 규칙 추천(docs/추천규칙.md)만 쓰입니다.
   주의: API 키는 절대 여기에 쓰지 마세요. 브라우저에 보이는 파일이라 누구나 볼 수 있습니다.
   키는 별도 서버(endpoint)에만 두고, 이 파일에는 그 서버 주소만 적습니다. */
window.HALMANG_CONFIG = {
  aiEnabled: false,          // true로 바꾸면 아래 endpoint로 AI 추천을 요청합니다
  endpoint: '',              // 예: 'https://내-서버/api/recommend' (키를 가진 중간 서버)
  timeoutMs: 15000,          // 이 시간 안에 답이 없으면 고정 문구/규칙 추천으로 대신합니다
  maxWords: 3,               // (추천 기능) 추천할 단어 수
  features: { recommend: true, wordCard: true, chat: true }, // 기능별 켜고 끄기 (aiEnabled가 true일 때만 의미 있음)
  systemPromptFile: 'prompts/system-prompt.md' // 서버가 읽어서 AI에게 매번 보내는 고정 지시
};
