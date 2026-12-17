/**
 * docs/설문지.md 내용으로 구글폼을 채우고, 응답이 쌓일 구글 시트를 연결합니다.
 * 구글폼의 ⋮ 메뉴 > Apps Script에서 붙여 넣고 buildSurvey 함수를 실행하세요.
 * 다시 실행하면 기존 문항을 지우고 새로 만듭니다.
 */
function buildSurvey() {
  var form = FormApp.getActiveForm();

  // 다시 실행해도 문항이 중복되지 않도록 기존 문항을 지웁니다.
  var old = form.getItems();
  for (var i = old.length - 1; i >= 0; i--) {
    form.deleteItem(old[i]);
  }

  form.setTitle('제주 여행과 제주어에 대한 설문');
  form.setDescription(
    '안녕하세요. 제주 여행자를 위한 제주어 학습 서비스를 기획하고 있습니다. ' +
    '더 쓸모 있게 만들기 위해 의견을 듣고 싶습니다. ' +
    '약 3분이 걸리며, 이름과 연락처는 묻지 않습니다. 답변은 서비스 기획에만 사용합니다.\n' +
    '대상: 제주를 여행한 적이 있거나 여행할 계획이 있는 분'
  );
  form.setCollectEmail(false);

  function radio(title, choices) {
    var item = form.addMultipleChoiceItem();
    item.setTitle(title).setRequired(true);
    item.setChoiceValues(choices);
    return item;
  }

  function checks(title, choices, required) {
    var item = form.addCheckboxItem();
    item.setTitle(title).setRequired(required);
    item.setChoiceValues(choices);
    return item;
  }

  // 1
  radio('1. 제주를 얼마나 방문하셨나요?', [
    '방문한 적 없음, 계획 중', '1~2번', '3번 이상', '제주에 살고 있음'
  ]);

  // 2
  radio('2. 제주어를 배워 보고 싶은 마음이 있나요?', [
    '전혀 없다', '별로 없다', '보통이다', '조금 있다', '매우 있다'
  ]);

  // 3
  radio('3. 오늘의 일정이나 가려는 장소를 앱에 직접 입력해야 한다면 어떻게 하시겠어요?', [
    '기꺼이 입력한다',
    '한 줄 정도면 입력한다',
    '선택지에서 고르는 방식이면 입력한다',
    '입력하기 번거로워 쓰지 않는다'
  ]);

  // 4 (최대 2개)
  var q4 = checks('4. 다음 기능 중 가장 쓰고 싶은 것 두 가지를 고르세요. (최대 2개)', [
    '일정에 맞는 제주어 추천',
    '간판·메뉴 사진 번역',
    '제주어 ↔ 표준어 번역',
    '할망과 대화',
    '오늘의 한마디',
    '복습 퀴즈',
    '위 중 쓰고 싶은 것이 없다'
  ], true);
  q4.setValidation(
    FormApp.createCheckboxValidation()
      .setHelpText('최대 2개까지 고를 수 있습니다.')
      .requireSelectAtMost(2)
      .build()
  );

  // 5
  radio('5. 하루에 새로 배울 수 있는 제주어는 몇 개가 적당한가요?', [
    '1~2개', '3~5개', '6~10개', '10개 넘게', '정해진 개수는 싫다'
  ]);

  // 6
  radio('6. 복습 퀴즈는 언제 푸는 것이 좋을까요?', [
    '배운 직후 바로',
    '저녁에 숙소에서',
    '여행이 끝난 뒤 집에서',
    '퀴즈는 풀지 않을 것 같다'
  ]);

  // 7
  radio('7. 할망 캐릭터가 제주어로 말하고 표준어 풀이를 작은 글씨로 보여 주는 방식은 어떤가요?', [
    '재미있고 정겹다',
    '괜찮지만 풀이를 더 눈에 띄게 하면 좋겠다',
    '제주어가 너무 많으면 어렵다',
    '캐릭터 없이 정보만 보여 주면 좋겠다'
  ]);

  // 8 (여러 개 선택 + 기타)
  var q8 = checks('8. 서비스를 쓸 때 걱정되는 점이 있다면 모두 고르세요.', [
    '사진이나 일정 같은 내 정보가 저장되는 것',
    'AI가 틀린 제주어를 알려 주는 것',
    '쓰는 데 시간이 많이 드는 것',
    '가입이나 로그인이 필요한 것',
    '걱정되는 점이 없다'
  ], true);
  q8.showOtherOption(true);

  // 9
  radio('9. 이런 서비스를 쓴다면 언제, 어떤 기기로 쓸 것 같나요?', [
    '여행 중 스마트폰으로',
    '여행 전에 스마트폰이나 컴퓨터로 미리',
    '여행 후에 돌아보며',
    '쓰지 않을 것 같다'
  ]);

  // 10 (자유 서술, 선택)
  form.addParagraphTextItem()
    .setTitle('10. 지금은 모르는 제주어를 어떻게 알아보시나요? 이 서비스가 있다면 달라질까요?')
    .setRequired(false);

  // 응답이 쌓일 구글 시트를 새로 만들어 연결합니다.
  var ss = SpreadsheetApp.create('제주어 설문 응답');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, ss.getId());

  Logger.log('문항 수: ' + form.getItems().length);
  Logger.log('응답 시트: ' + ss.getUrl());
  Logger.log('폼 주소: ' + form.getEditUrl());
}
