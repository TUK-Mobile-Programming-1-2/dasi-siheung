# 2026-10-15 사람 팀 저장소 협업 부트스트랩 설정

- **작성일**: 2026-10-15
- **담당**: T7 인프라 (구현: Antigravity Gemini 3.8 Flash High, 총괄: Codex T1)
- **작업 브랜치**: `dldnwls07/feat-team-bootstrap` (깨끗한 `develop` e0f499b 기준선)
- **작업 공간 경로**: `/Users/woojin/orca/workspaces/Dasi Siheung/feat-team-bootstrap`
- **대상 원격 저장소**: `TUK-Mobile-Programming-1-2/dasi-siheung` (비공개)

---

## 1. 배경 및 개인 시제품과 팀 개발의 구분

현재 전체 F01~F21 MVP 구현은 이우진이 팀 기능 논의를 위해 제작한 **기능 논의용 개인 시제품**입니다.
2026-10-16 팀 회의를 통해 실제 팀 개발을 착수할 예정이며, 시제품의 코드·화면·정책을 팀의 확정 합의 사항으로 취급하지 않습니다.
기존 AI 작업 브랜치(`feat/*`, `feat/team-*`)는 개인 시제품의 작업 이력으로 보존되며, 10/16 이후 시작되는 인간 팀 개발 기준선과 엄격하게 분리됩니다.

이 작업은 기존 `feat-infra`의 미커밋 실행도구와 섞이지 않도록 깨끗한 초기 커밋(`e0f499b`)에서 분기된 `feat-team-bootstrap` 작업공간에서 수행되었습니다.

---

## 2. 사람 팀의 역할 및 브랜치 흐름 (제안서 PDF 10쪽 기준)

제안서 `모프 팀플.pdf` 10쪽에 명시된 사람 팀의 역할과 협업 경계는 다음과 같습니다.

| 팀원       | 제안서 역할                                    | 작업 경계 및 브랜치 흐름                                        |
| :--------- | :--------------------------------------------- | :-------------------------------------------------------------- |
| **김예지** | PM · 기획 · 모바일 앱, 최종 main 반영          | 요구사항 조정, Kotlin/Compose 모바일 앱, 최종 `main` 반영 승인  |
| **손유담** | Figma · 화면 · UI 구조 및 컴포넌트             | 화면 UI 구현 및 PR 리뷰 (`feat/frontend/*`)                     |
| **이우진** | 관리자 페이지 · 모바일 앱 지원 (frontend)      | 관리자 웹(React) 및 모바일 지원 기능 브랜치 (`feat/frontend/*`) |
| **원종우** | API · 데이터베이스 · 인증 · 트랜잭션 (backend) | 백엔드 Spring Boot/PostgreSQL 기능 브랜치 (`feat/backend/*`)    |
| **윤원희** | QA · 통합 · 동시 승인 · 릴리스 검증 (test)     | `test` 브랜치에서 통합 시연 및 동시성/인수 검증                 |

### 협업 안내 원칙

- 사람 팀의 PR 흐름과 경계는 **문서와 템플릿 안내**를 통해 관리합니다.
- 미확인 계정과 역할을 자동 경로 검사기로 강제 연결하지 않으며, 초기 CI에 불필요한 경로 차단 스크립트를 두지 않고 저장소 위생 검사에 집중합니다.
- 기여 절차: `feat/frontend/<issue>-<name>`, `feat/backend/<issue>-<name>` 등 기능 브랜치 작업 -> PR 상호 리뷰 -> `test` 브랜치 검증 -> 김예지(PM) `main` 최종 반영.

---

## 3. 저장소 협업 템플릿 및 설정 산출물

### 3.1 이슈 템플릿 (`.github/ISSUE_TEMPLATE/`)

- `feature_discussion.yml` (기능 논의):
  - 라벨: `team-discussion`, `enhancement`.
  - 제안서(PDF p7) P0/P1 분류 및 F04 공간 등록 등 시제품 재사용 계획 명시.
  - 취소·점유 해제 등 미정 정책 기록.
  - 실제 API 키, 토큰, 비밀번호, 개인정보 입력 금지 안내 및 확인 체크박스.
- `bug_report.yml` (버그 리포트):
  - 라벨: `bug`.
  - 재현 절차, 기대 동작 vs 실제 발생 동작, 영향 컴포넌트, 로그 마스킹 확인.
- `policy_decision.yml` (정책 결정):
  - 라벨: `decision-needed`.
  - 10/16 논의 안건용 질문, 대안(A/B) 비교, 시스템/동시성/보안 영향도, 결정 내용 및 담당자(또는 `POLICY_PENDING` 기한).
- `config.yml`: 빈 이슈 생성을 비활성화하고 활성화된 팀 논의 이슈(#1)로 연결.

### 3.2 PR 템플릿 (`.github/pull_request_template.md`)

- 변경 요약 및 연관 이슈 링크 (`Fixes #...`).
- 담당 역할 선택 (김예지, 손유담, 이우진, 원종우, 윤원희).
- 개인 시제품 코드 재사용 여부(미사용/재사용 및 수정 내역) 명시.
- 실제 실행한 검증 명령어 증거 및 미설치 전제/명시적 skip 요약 기재.
- 보안, 파일 소유 경계, 문서 갱신, 신규 의존성 여부 체크리스트.

### 3.3 CODEOWNERS 초안 (`.github/CODEOWNERS`)

- 사람 이름과 GitHub 계정 간의 1:1 대응은 확인 중이므로 특정 계정(또는 `dldnwls07`)을 임의로 main 소유자로 단정하지 않았습니다.
- 현재 요금제에서 브랜치 보호 API 403이 확인된 상황을 명시하고, 계정이 확정되면 즉시 주석을 해제하여 적용할 수 있는 초안 형태로 작성했습니다.

---

## 4. 검증 스크립트 및 위생 CI 설계

### 4.1 경량 위생 검사 스크립트 (Zero External Dependencies)

새로운 npm 의존성 없이 Node.js 내장 모듈만을 사용하여 가볍고 안정적인 실행 환경을 구성했습니다.

1. `scripts/verify-team-hygiene.mjs`:
   - `git ls-files -z` (NUL 구분자)를 `execFileSync`로 안전하게 호출하여 공백이나 줄바꿈이 포함된 파일명을 오류 없이 수집.
   - 비 Git 임시 디렉터리(테스트 픽스처)에서는 재귀 디렉터리 순회(`walkDir`)로 자동 폴백.
   - 일부 공통 비밀 패턴 검사: 소스 코드 전반의 따옴표 붙은 비밀 문자열 리터럴, 설정형 파일(`.properties`, `.ini`, `.cfg`, `.conf`, `.env*`, `.yml`, `.yaml`, `.toml`, `.txt`)의 unquoted 비밀값, 접두사 붙은 키(`DB_PASSWORD`, `MY_API_KEY`) 및 JSON quoted key를 검출하며, JS/Java 코드 식별자(`password = getPasswordFromEnvironment`)나 일반 설정에는 오탐하지 않도록 격리 (모든 비밀·개인정보 부재를 보장하지는 않으며 휴리스틱 정규식 검사임).
   - Git 병합 충돌 마커(`<<<<<<<`, `=======`, `>>>>>>>`) 잔존 여부 검출.
   - 필수 협업 템플릿 6종(`config.yml` 포함) 존재 여부 검증 및 누락 시 오류(`passed=false`) 처리.
   - 검사기 예외 경로는 정확한 상대 경로(`scripts/verify-team-hygiene.mjs`, `scripts/tests/hygiene.test.mjs`)로만 제한.
   - **제품 빌드 미실행 안내**: 본 워크플로는 저장소 위생 전용이며, Android/Spring Boot/React 제품 빌드 및 단위/통합 테스트는 실행하지 않음을 명시.
2. `scripts/tests/hygiene.test.mjs`:
   - `node --test` 네이티브 러너 활용.
   - 임시 디렉터리 픽스처(`mkdtempSync`)를 생성하여 정상 디렉터리 통과, `.env`/`id_rsa`/`.pem` 검출, 충돌 마커 검출, 프라이빗 키 헤더 검출, 설정 파일 unquoted 비밀 검출(일반 설정 무오탐), 접두사 붙은 키 검출, JS 식별자·함수 호출 무오탐, 필수 템플릿 누락 실패, 공백 포함 파일명 안전 처리를 각각 독립적으로 검증.
   - 영구적인 소스 부재를 전제하는 무의미한 assertion을 배제.

### 4.2 GitHub Actions 워크플로 (`.github/workflows/team-bootstrap-validate.yml`)

- **트리거**: 모든 대상 브랜치 PR(필터 해제), `develop`, `main`, `feat/team-bootstrap` push, 수동 `workflow_dispatch`.
- **보안 권한**: `permissions: contents: read`만 사용.
- **보안 격리**: `pull_request_target`, secrets, 자동 배포, 자동 머지 없음.
- **액션 핀 및 자격 증명 제한**:
  - `actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683 # v4.2.2` (공식 GitHub API 확인: `https://api.github.com/repos/actions/checkout/git/ref/tags/v4.2.2`, `fetch-depth: 1`, `persist-credentials: false`)
  - `actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0` (공식 GitHub API 확인: `https://api.github.com/repos/actions/setup-node/git/ref/tags/v4.4.0`, Node 22.x)
- **실행**: `npm ci` 없이 순수 Node.js 22로 위생 검증 및 단위 테스트를 수행하고, `$GITHUB_STEP_SUMMARY`에 위생 검사 범위와 제품 빌드 미실행 안내를 기록.

---

## 5. 로컬 검증 실행 증거

작업 공간(`/Users/woojin/orca/workspaces/Dasi Siheung/feat-team-bootstrap`)에서 실행한 실제 검증 증거입니다.

### 1) 단위 테스트 실행

```sh
$ node --test scripts/tests/hygiene.test.mjs
✔ runHygieneCheck passes on current clean repository workspace (12.38ms)
✔ clean fixture directory passes hygiene checks (7.19ms)
✔ forbidden files (.env, id_rsa, .pem) are detected in fixture (7.10ms)
✔ git conflict markers are detected in fixture (5.64ms)
✔ private key pattern is detected in fixture (5.30ms)
✔ unquoted secret values in config files are detected without false positives on ordinary config (9.90ms)
✔ prefixed keys (DB_PASSWORD, MY_API_KEY) are detected in quoted and unquoted forms (6.78ms)
✔ code identifiers and function calls in JS source files do not trigger false positives (5.28ms)
✔ missing required collaboration templates causes hygiene check to fail (6.86ms)
✔ filenames with spaces and subdirectories are handled safely in fixture (4.69ms)
ℹ tests 10
ℹ pass 10
ℹ fail 0
```

### 2) 저장소 위생 검사 실행

```sh
$ node scripts/verify-team-hygiene.mjs
=== Dasi Siheung Repository Hygiene Verification ===

Scope: Common secret pattern detection (quoted secret literals, unquoted config secrets), git conflict markers, mandatory collaboration templates.

Checked 12 file(s).

Notice: This workflow only verifies repository hygiene. Android, Spring Boot, and React application compilation, unit testing, and integration testing are not executed in this repository hygiene check.

✅ Repository hygiene check PASSED (clean files, no common secrets detected, no conflict markers).
```

---

## 6. 미확인 및 후속 조치 사항

1. **팀원 GitHub 계정 매핑**:
   - 김예지, 손유담, 이우진, 원종우, 윤원희의 실제 GitHub 사용자 계정 확인 후 `.github/CODEOWNERS` 주석 해제 및 반영 필요.
2. **브랜치 보호 강제화(Branch Protection)**:
   - 현재 요금제에서 브랜치 보호 API가 403을 반환하므로, 필요 시 저장소 설정 화면에서 수동 검토자 지정 여부를 점검해야 함.
3. **애플리케이션 빌드 CI 연계**:
   - 모바일(Android/Kotlin), 백엔드(Spring Boot), 프론트엔드(React) 코드가 각 기능 브랜치에 실제로 추가되고 lock 파일 및 wrapper가 커밋된 후 각 스택별 빌드/테스트 워크플로를 점진적으로 연계.
