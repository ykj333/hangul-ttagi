# 유치원 역할놀이 AI

병원, 소꿉, 커피숍, 미장원, 신발가게, 식당 요리사 중 놀이를 골라 한국어로 대화합니다. 다정한 목소리와 활기찬 목소리 중 고르면 AI가 먼저 말을 건넵니다.

## 로컬 실행

```powershell
npm.cmd ci
npm.cmd run dev
```

`http://localhost:3000`에서 접속합니다. 로컬 실행은 저장소 루트의 `OPENAI_API_KEY.txt`를 우선 사용하고, 파일이 없으면 `OPENAI_API_KEY` 환경변수나 앱의 `.env.local` 설정을 사용합니다. 키 파일과 `.env.local`은 Git에서 제외합니다.

## Vercel 환경변수

| Key | Value | 용도 |
| --- | --- | --- |
| `OPENAI_API_KEY` | 유효한 OpenAI 프로젝트 API 키 | Sensitive, Production 및 Preview |
| `OPENAI_REALTIME_MODEL` | `gpt-realtime-2.1` | 음성 모델 기본값 |

Git으로 연결하는 Vercel 프로젝트의 Root Directory는 `role-play-2`입니다. OpenAI 인증은 서버에서 처리하고, 브라우저에는 음성 연결에 필요한 SDP 응답만 반환합니다.

## 삽화 및 검증

여섯 주제 그림은 `public/topics/`에 들어 있습니다. 다시 생성하려면 로컬에서 `npm.cmd run generate:images -- --force`를 실행합니다. 생성에 쓸 모델은 로컬 `OPENAI_IMAGE_MODEL`로 변경할 수 있습니다.

```powershell
npm.cmd test
npm.cmd run build
```
