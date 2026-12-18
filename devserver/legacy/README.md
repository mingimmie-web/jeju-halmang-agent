# 보관용 옛 코드 (지금은 쓰지 않아요)

로그인·기록·관리자 메뉴를 **내 컴퓨터의 JSON 파일**에 저장하던 서버 코드예요.
지금은 Supabase(`supabase/schema.sql`)로 옮겨서 `devserver/server.js` 에 연결돼 있지 않아요. 지우지 않고 보관만 해요.

- `accounts.js` 가입·로그인·내 기록 / `admin.js` 관리자 API / `make-admin.js` 터미널 관리자 만들기
- 다시 쓰려면 `server.js` 에서 `require('./legacy/accounts')`·`require('./legacy/admin')` 을 되살리고, 화면 코드(`account.js` 등)도 예전 버전으로 되돌려야 해요(git 기록 `9bc5ea6` 참고).
- 안에서 `__dirname` 기준 경로(`../data` 등)를 쓰면 폴더가 한 칸 깊어져 달라졌을 수 있으니 확인이 필요해요.
