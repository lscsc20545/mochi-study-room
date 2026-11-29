# 크레딧 / Credits

이 프로젝트는 아래 오픈 소스와 폰트를 사용합니다.

## 폰트

- **Galmuri (갈무리 11 / 11 Bold)** — 제작: quiple (https://github.com/quiple/galmuri)
  - 라이선스: SIL Open Font License 1.1
  - 사용 위치: 앱 전체 UI (`src/assets/fonts/`)

## 글자 인식(OCR)

- **Tesseract.js** — Apache License 2.0 (https://github.com/naptha/tesseract.js)
  - 사용 위치: 사진 → 카드 변환 (`public/tesseract/`)
- **tessdata (kor, eng traineddata, 4.0.0)** — Apache License 2.0 (Tesseract OCR 데이터)
  - 사용 위치: `public/ocr-lang/best/`

## 런타임 라이브러리

- React, React DOM — MIT License
- Vite, vite-plugin-pwa (Workbox) — MIT License
- sharp (개발용 아이콘/아트 내보내기) — Apache License 2.0

## 아트 · 사운드

- 모든 도트 아트(펫, 장비, 배경, 아이콘)는 이 프로젝트에서 **코드로 직접 그렸습니다** (`src/art/`).
- 효과음과 배경 음악은 WebAudio로 실시간 합성합니다 (`src/audio.ts`). 외부 음원 파일을 사용하지 않습니다.
