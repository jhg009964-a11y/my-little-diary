# 다이어리 화면 업데이트: source/의 원본으로 사이트 파일을 만들고, 원본·문서·사이트를 함께 GitHub에 올림 (앱 재설치 불필요)
# 사용: powershell -File source/app/publish.ps1 "바뀐 내용"
param([string]$msg = "다이어리 업데이트")
$repo = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $repo
# 다른 컴퓨터에서 올린 것이 있으면 먼저 받음 (겹치는 수정이 있으면 여기서 멈춤)
git pull --ff-only -q
if (-not $?) { "다른 컴퓨터의 새 작업과 겹칩니다. 먼저 git pull로 맞춰 주세요."; exit 1 }
node (Join-Path $PSScriptRoot "make-www.js")
if (-not $?) { exit 1 }
git add -A
git commit -q -m $msg -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
git push -q
"올림 완료: https://jhg009964-a11y.github.io/my-little-diary/ (반영까지 1~2분)"
