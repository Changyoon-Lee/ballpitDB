# GitHub Pages 배포 가이드

이 프로젝트를 GitHub Pages로 배포하는 방법을 안내합니다.

## 사전 준비

1. **GitHub CLI 설치 확인**
   ```bash
   gh --version
   ```
   설치되어 있지 않다면: https://cli.github.com/

2. **GitHub CLI 로그인**
   ```bash
   gh auth login
   ```

## 빠른 배포 (터미널 명령어)

### 1. Git 저장소 초기화 (아직 안 했다면)

```bash
cd /Users/yoon/workspace/2025-02/ballpit
git init
git add .
git commit -m "Initial commit: BALL x PIT 조합표 및 패시브 페이지"
```

### 2. GitHub 레포지토리 생성 및 푸시

```bash
# GitHub에 레포지토리 생성 (private 또는 public 선택)
gh repo create ballpit --public --source=. --remote=origin --push

# 또는 private 레포지토리로 생성하려면:
# gh repo create ballpit --private --source=. --remote=origin --push
```

### 3. GitHub Pages 활성화

```bash
# GitHub Pages 설정 (gh-pages 브랜치 또는 main 브랜치의 /docs 폴더)
gh api repos/:owner/:repo/pages -X POST \
  -f source[type]=branch \
  -f source[branch]=main \
  -f source[path]=/

# 또는 웹 브라우저에서:
# 1. GitHub 레포지토리 페이지로 이동
# 2. Settings > Pages 메뉴 클릭
# 3. Source에서 "Deploy from a branch" 선택
# 4. Branch를 "main" 선택, Folder를 "/ (root)" 선택
# 5. Save 클릭
```

### 4. 배포 확인

```bash
# 레포지토리 URL 확인
gh repo view --web

# 몇 분 후 다음 URL에서 확인:
# https://[사용자명].github.io/ballpit/
```

## 수동 배포 방법

### 1. GitHub 레포지토리 생성

1. GitHub 웹사이트에 로그인
2. 우측 상단의 "+" 버튼 클릭 → "New repository"
3. Repository name: `ballpit` (또는 원하는 이름)
4. Public 또는 Private 선택
5. "Create repository" 클릭

### 2. 로컬 저장소와 연결

```bash
# 이미 git init을 했다면
git remote add origin https://github.com/[사용자명]/ballpit.git
git branch -M main
git push -u origin main

# 또는 GitHub CLI로 생성했다면 이미 연결되어 있음
```

### 3. GitHub Pages 설정

1. GitHub 레포지토리 페이지로 이동
2. **Settings** 탭 클릭
3. 왼쪽 메뉴에서 **Pages** 클릭
4. **Source** 섹션에서:
   - "Deploy from a branch" 선택
   - Branch: `main` 선택
   - Folder: `/ (root)` 선택
5. **Save** 클릭

### 4. 배포 확인

몇 분 후 다음 URL에서 사이트 확인:
```
https://[사용자명].github.io/ballpit/
```

## 업데이트 배포

코드를 수정한 후:

```bash
git add .
git commit -m "업데이트 내용 설명"
git push origin main
```

GitHub Pages는 자동으로 업데이트됩니다 (몇 분 소요).

## 문제 해결

### GitHub Pages가 업데이트되지 않는 경우

1. Settings > Pages에서 설정 확인
2. Actions 탭에서 배포 상태 확인
3. 브라우저 캐시 삭제 후 다시 시도

### 이미지가 표시되지 않는 경우

1. 이미지 경로가 상대 경로인지 확인 (`assets/images/...`)
2. 파일명 대소문자 확인
3. GitHub에 파일이 올바르게 푸시되었는지 확인

### CORS 오류가 발생하는 경우

- JSON 파일 경로가 올바른지 확인
- GitHub Pages URL과 일치하는지 확인

## 참고사항

- GitHub Pages는 무료로 제공됩니다
- Public 레포지토리는 무료, Private 레포지토리는 GitHub Pro 필요
- 배포는 보통 몇 분에서 10분 정도 소요됩니다
- 커밋 후 자동으로 재배포됩니다
