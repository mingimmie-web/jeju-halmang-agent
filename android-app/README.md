# 숨비 할망 안드로이드 앱 (껍데기)

배포된 사이트(`https://jeju-halmang-agent.vercel.app`)를 앱 화면으로 보여 줍니다. 서버·DB(Supabase)는 사이트와 같은 것을 씁니다.
화면 파일은 앱 안에 없고, 사이트를 고치면 앱에도 바로 반영됩니다. (앱 이름·아이콘·주소를 바꿀 때만 APK를 다시 만듭니다.)

- 설정: `capacitor.config.json`
- 아이콘: `node tools/make-app-icon.js` (저장소 루트) → `assets/*.png`
- 자동 빌드: `.github/workflows/android-apk.yml` (GitHub Actions → Actions 탭의 `sumbi-halmang-apk` 파일)
- 이 폴더에는 키·비밀번호를 두지 않습니다. 정식 서명 키(keystore)와 비밀번호는 GitHub에 올리지 말고 GitHub Secrets에만 둡니다.
- 지금 만드는 APK는 시험 설치용 임시(debug) 서명입니다. 새로 받으면 기존 앱을 지우고 설치해야 할 수 있습니다.
