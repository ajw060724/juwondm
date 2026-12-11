# 주원 DM Archive — GitHub Pages 정적 버전

이 프로젝트는 기존 Streamlit `app.py`의 아카이브 기능을 HTML/CSS/JavaScript로 옮긴 정적 웹사이트입니다. Python 서버 없이 브라우저에서 동작합니다.

## 포함 기능

- 채팅 메시지 7,828개 표시
- 메시지 내용 검색
- 전체 / 텍스트 / 사진 / 동영상 필터
- 날짜 선택(과거 날짜부터 현재 날짜 순)
- 페이지당 10 / 50 / 100개 설정
- 이전 / 다음 페이지 및 페이지 번호 이동
- 사진 표시, 동영상 썸네일 및 브라우저 내 MP4 재생
- 메시지 날짜 구분선과 메시지 시간 표시
- 모바일 화면 대응

## GitHub Pages 배포

1. ZIP을 압축 해제합니다.
2. 압축 해제한 폴더 안의 `index.html`, `style.css`, `app.js`, `data/` 폴더를 GitHub 저장소의 **최상위(root)** 에 업로드합니다.
3. GitHub 저장소에서 **Settings → Pages** 로 이동합니다.
4. Build and deployment의 Source를 **Deploy from a branch** 로 선택합니다.
5. Branch를 `main`, 폴더를 `/ (root)`로 선택하고 Save를 누릅니다.
6. 배포가 완료되면 Pages 화면의 Visit site로 접속합니다.

저장소 이름이 `my-archive`라면 보통 주소는 `https://계정아이디.github.io/my-archive/` 형태입니다.

## 로컬에서 미리보기

브라우저에서 `index.html`을 파일로 바로 열면 보안 정책 때문에 JSON을 불러오지 못할 수 있습니다. 폴더 최상위에서 아래 명령을 실행한 뒤 `http://localhost:8000`으로 접속하세요.

```bash
python -m http.server 8000
```

이때 Python은 로컬 미리보기용 정적 파일 서버일 뿐, 배포된 웹사이트의 실행에는 필요하지 않습니다.

## 프로필 사진 교체(선택)

`assets` 폴더를 만들고 프로필 사진을 `juwon_profile.jpg`라는 이름으로 넣으면 헤더의 💌 아이콘 대신 해당 사진이 표시됩니다. 파일이 없으면 기본 💌 아이콘이 표시됩니다.

## 중요: 개인정보 및 공개 범위

GitHub Pages에 공개 배포하면 `data/messages.json`, 사진, 썸네일, 동영상 파일도 인터넷에서 직접 열 수 있습니다. 화면에서 검색이나 접근을 제한하는 기능은 보안 기능이 아닙니다. 개인 대화와 미디어를 공개해도 되는지 반드시 확인한 뒤 배포하세요. 공개하면 안 되는 자료라면 이 데이터가 포함된 저장소를 공개로 만들지 마세요.
