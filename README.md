# BALL x PIT 조합표

BALL x PIT 게임의 볼 종류를 보기 좋게 표시하는 GitHub Pages 프로젝트입니다.

## 기능

- 볼 종류를 그리드 형태로 표시
- 각 볼에 hover하면 설명이 나타남
- 반응형 디자인 지원

## 프로젝트 구조

```
ballpit/
├── index.html          # 메인 HTML 파일
├── styles.css          # 스타일시트
├── script.js           # JavaScript 로직
├── data/
│   └── balls.json     # 볼 데이터 (구조화된 JSON)
└── assets/
    └── images/        # 볼 이미지 파일들
```

## 데이터 구조

`data/balls.json` 파일에 볼 정보가 저장되어 있습니다:

```json
{
  "balls": [
    {
      "id": "ball_1",
      "name": "볼 이름",
      "description": "볼 설명",
      "image": "assets/images/ball_1.png",
      "rarity": "common"
    }
  ]
}
```

## 사용 방법

1. `data/balls.json` 파일에 실제 볼 데이터를 입력합니다.
2. `assets/images/` 폴더에 볼 이미지를 저장합니다.
3. GitHub 저장소에 푸시하고 GitHub Pages를 활성화합니다.

## GitHub Pages 설정

1. GitHub 저장소의 Settings > Pages로 이동
2. Source를 "main" 브랜치로 설정
3. 저장하면 자동으로 배포됩니다

