/**
 * 설문 폼의 동작을 확인하기 위한 "테스트 응답" 50개를 제출합니다.
 *
 * 주의: 이 응답은 실제 사람의 의견이 아닌 가짜 데이터입니다.
 *  - 10번(자유 서술)에 "[테스트 응답 n]"을 붙여 진짜 응답과 구분되게 했습니다.
 *  - 시트 연결, 응답 요약, 차트가 잘 나오는지 확인하는 용도로만 쓰세요.
 *  - 실제 설문을 돌리기 전에 폼의 "응답" 탭에서 모든 응답을 삭제하세요.
 *  - 이 결과를 발표나 기획서에 실제 설문 결과처럼 쓰지 마세요.
 *
 * 먼저 docs/설문지_AppsScript.gs의 buildSurvey로 문항을 만든 폼에서 실행합니다.
 * 구글폼의 ⋮ 메뉴 > Apps Script에서 붙여 넣고 submitTestResponses를 실행하세요.
 */
var COUNT = 50;

// 같은 결과가 다시 나오도록 시드가 있는 난수를 씁니다.
function makeRng(seed) {
  var s = seed;
  return function () {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

// 가중치대로 하나를 고릅니다. 예: pick(rng, ['A','B'], [3,1])
function pick(rng, choices, weights) {
  var total = 0;
  for (var i = 0; i < weights.length; i++) total += weights[i];
  var r = rng() * total;
  for (var j = 0; j < choices.length; j++) {
    r -= weights[j];
    if (r < 0) return choices[j];
  }
  return choices[choices.length - 1];
}

// 중복 없이 n개를 고릅니다.
function pickSome(rng, choices, n) {
  var pool = choices.slice();
  var out = [];
  while (out.length < n && pool.length) {
    out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  }
  return out;
}

var COMMENTS = [
  '검색해 보거나 식당 직원에게 직접 물어봅니다.',
  '블로그에서 찾아보는 편이라 바로 알려 주면 편할 것 같아요.',
  '따로 찾아보지 않고 넘어갑니다. 있으면 써 볼 것 같아요.',
  '간판 사진을 찍어서 바로 풀이해 주면 좋겠어요.',
  '사전은 너무 딱딱해서 잘 안 봐요.',
  '여행 가기 전에 미리 몇 마디 배워 가고 싶어요.',
  '틀린 제주어를 알려 줄까 봐 출처가 같이 나오면 좋겠어요.',
  '현지 분들이 하는 말이 궁금할 때가 많아요.',
  '아이와 함께 재미 삼아 해 보고 싶어요.',
  '딱히 알아보지 않았는데 이런 서비스가 있으면 달라질 것 같아요.'
];

function submitTestResponses() {
  var form = FormApp.getActiveForm();
  var items = form.getItems();
  if (items.length < 10) {
    throw new Error('문항이 10개보다 적습니다. 먼저 buildSurvey로 문항을 만드세요.');
  }
  var rng = makeRng(20261217);

  for (var n = 1; n <= COUNT; n++) {
    var response = form.createResponse();

    // 1. 방문 횟수
    response.withItemResponse(items[0].asMultipleChoiceItem().createResponse(
      pick(rng, ['방문한 적 없음, 계획 중', '1~2번', '3번 이상', '제주에 살고 있음'], [2, 4, 3, 1])));

    // 2. 제주어 학습 의향
    response.withItemResponse(items[1].asMultipleChoiceItem().createResponse(
      pick(rng, ['전혀 없다', '별로 없다', '보통이다', '조금 있다', '매우 있다'], [1, 2, 4, 4, 2])));

    // 3. 일정 입력 의향
    response.withItemResponse(items[2].asMultipleChoiceItem().createResponse(
      pick(rng, ['기꺼이 입력한다', '한 줄 정도면 입력한다', '선택지에서 고르는 방식이면 입력한다', '입력하기 번거로워 쓰지 않는다'], [2, 3, 4, 2])));

    // 4. 쓰고 싶은 기능 (1~2개, 최대 2개 제한)
    var features = ['일정에 맞는 제주어 추천', '간판·메뉴 사진 번역', '제주어 ↔ 표준어 번역', '할망과 대화', '오늘의 한마디', '복습 퀴즈'];
    var chosen4 = rng() < 0.05
      ? ['위 중 쓰고 싶은 것이 없다']
      : pickSome(rng, features, rng() < 0.7 ? 2 : 1);
    response.withItemResponse(items[3].asCheckboxItem().createResponse(chosen4));

    // 5. 하루 학습 개수
    response.withItemResponse(items[4].asMultipleChoiceItem().createResponse(
      pick(rng, ['1~2개', '3~5개', '6~10개', '10개 넘게', '정해진 개수는 싫다'], [2, 5, 3, 1, 2])));

    // 6. 복습 퀴즈 시점
    response.withItemResponse(items[5].asMultipleChoiceItem().createResponse(
      pick(rng, ['배운 직후 바로', '저녁에 숙소에서', '여행이 끝난 뒤 집에서', '퀴즈는 풀지 않을 것 같다'], [3, 3, 2, 3])));

    // 7. 할망 캐릭터 반응
    response.withItemResponse(items[6].asMultipleChoiceItem().createResponse(
      pick(rng, ['재미있고 정겹다', '괜찮지만 풀이를 더 눈에 띄게 하면 좋겠다', '제주어가 너무 많으면 어렵다', '캐릭터 없이 정보만 보여 주면 좋겠다'], [4, 3, 2, 1])));

    // 8. 걱정되는 점 (여러 개)
    var worries = ['사진이나 일정 같은 내 정보가 저장되는 것', 'AI가 틀린 제주어를 알려 주는 것', '쓰는 데 시간이 많이 드는 것', '가입이나 로그인이 필요한 것'];
    var chosen8 = rng() < 0.15
      ? ['걱정되는 점이 없다']
      : pickSome(rng, worries, 1 + Math.floor(rng() * 3));
    response.withItemResponse(items[7].asCheckboxItem().createResponse(chosen8));

    // 9. 사용 시점과 기기
    response.withItemResponse(items[8].asMultipleChoiceItem().createResponse(
      pick(rng, ['여행 중 스마트폰으로', '여행 전에 스마트폰이나 컴퓨터로 미리', '여행 후에 돌아보며', '쓰지 않을 것 같다'], [6, 3, 1, 1])));

    // 10. 자유 서술 (테스트 표시를 붙입니다)
    response.withItemResponse(items[9].asParagraphTextItem().createResponse(
      '[테스트 응답 ' + n + '] ' + COMMENTS[Math.floor(rng() * COMMENTS.length)]));

    response.submit();
    Utilities.sleep(300);
  }

  Logger.log('테스트 응답 ' + COUNT + '개를 제출했습니다. 현재 응답 수: ' + form.getResponses().length);
}
