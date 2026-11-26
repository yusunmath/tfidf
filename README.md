# TF-IDF 탐구실

여러 문서를 넣고 TF → DF → IDF → TF-IDF와 문서 간 유사도를 단계별로 계산해 보는 웹앱입니다.
예시 문구 출처: 인공지능 수학(씨마스)

## 사용한 프로그램
- 한국어 형태소 분석기 Kiwi (https://github.com/bab2min/Kiwi), 브라우저용 kiwi-nlp 0.20.0 (LGPL-2.1 이상)
- Kiwi 언어 모델 kiwipiepy_model 0.20.0 (LGPL v3) — `kiwi/model/` 폴더에 압축(zip)해서 넣었습니다.
- 엑셀 저장: SheetJS 0.18.5 (xlsx.full.min.js, Apache-2.0)

모든 분석은 사용하는 기기의 브라우저 안에서 이루어지며, 입력한 글은 어디로도 전송되지 않습니다.
