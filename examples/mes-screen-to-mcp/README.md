# 기존 업무 질문을 MCP 도구로 만드는 로컬 예제

**이 예제는 가짜 경보·작업지시 데이터만 사용합니다. 실제 로그인, MES API,
DB 연결 또는 운영용 사용자 권한 관리는 구현하지 않았습니다.**

다음 질문을 하나의 조회 도구로 만들고, Python 클라이언트에서 도구를 발견하고
호출하는 과정을 확인합니다.

> 담당 공장의 미종결 HIGH/CRITICAL 경보 중, 해당 경보에 연결된 작업지시가
> 어떤 상태로도 존재하지 않는 항목을 보여줘.

## 실행

Python 3.12에서 검증한 예제입니다. 먼저 이 디렉터리에서 별도 가상환경을 만듭니다.

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python client.py
```

Windows PowerShell에서는 활성화 명령 대신 다음 명령을 사용합니다.

```powershell
.venv\Scripts\Activate.ps1
```

`client.py`가 고정된 `server.py` 파일 경로로 연결하면 FastMCP가 서버를 하위
프로세스로 시작합니다. STDIO로 통신하므로 별도 HTTP 서버나 열린 포트가
없습니다. `python server.py`를 다른 터미널에서 먼저 실행할 필요도 없습니다.
실제 API 키, 관리자 토큰, DB 비밀번호는 필요하지 않습니다.

## 도구 계약

도구 이름은 `list_high_risk_alarms_without_work_orders`입니다.

| 항목 | 내용 |
| --- | --- |
| `plant_id` | 조회 공장, 기본값 `P1`. 서버의 허용 범위를 좁히는 조회 조건입니다. |
| `max_rows` | 1~100 사이 정수, 기본값 50. |
| 사용자 식별자 | 도구 입력에 없습니다. 서버에 고정된 데모 context만 사용합니다. |
| 데모 허용 범위 | `P1`만 허용. `P2` 등은 도구 오류로 거부합니다. |
| 미종결 | 이 예제의 상태 정의는 `OPEN`입니다. |
| 고위험 | `HIGH`, `CRITICAL`. |
| 작업지시 없음 | 같은 `(plant_id, alarm_id)`에 작업지시가 하나도 없어야 합니다. |
| 기간 | 기간 필터가 없습니다. 오래된 미종결 경보도 포함합니다. |
| 정렬 | CRITICAL 우선, 같은 위험도에서는 오래된 발생 시각 우선, 마지막으로 경보 ID. |

작업지시가 취소되었거나 완료되었어도 **작업지시는 존재하므로 제외**합니다.
"진행 중인 작업지시가 없음"과는 다른 질문입니다. 또한 같은 설비의 다른 경보에
작업지시가 있다는 이유로 현재 경보를 제외하지 않습니다.

`alarm_id`는 공장 안에서 고유하다고 가정합니다. 다른 공장과 경보 ID가 같아도
섞이지 않도록 작업지시 조회는 공장을 제한하고, 연결 키에는
`(plant_id, alarm_id)`를 사용합니다. P2의 `A103`에는 작업지시가 있지만
P1의 `A103`에는 없으므로 P1의 경보는 결과에 남습니다.

## 예상 결과

도구 목록에 아래 이름이 표시됩니다.

```text
Tools: ['list_high_risk_alarms_without_work_orders']
```

반환되는 `items`의 경보 ID 순서는 `A104`, `A101`, `A103`입니다.

```json
{
  "returned_count": 3,
  "has_more": false,
  "source": "demo_fixture",
  "applied_scope": ["P1"],
  "as_of": "2026-12-02T09:00:00+09:00"
}
```

위 JSON은 긴 `items`를 생략한 메타데이터 예시입니다. `as_of`도 현재 시각이
아닌 고정된 샘플 기준 시각입니다. `max_rows=1`로 호출하면 `A104` 한 건과
`has_more=true`를 받습니다. 이 최소 예제에는 다음 페이지용 cursor가 없습니다.

| 샘플 | 기대 판단 |
| --- | --- |
| `A101` | 2026년 1월 발생한 오래된 미종결 경보이므로 포함. |
| `A102` | 같은 경보에 OPEN 작업지시가 있으므로 제외. |
| `A101`과 `A102` | 같은 `EQ-01` 설비지만 작업지시 연결은 경보별로 판단. |
| P1의 `A103` | OPEN이며 해당 공장·경보의 작업지시가 없으므로 포함. P2의 같은 경보 ID에 연결된 작업지시 때문에 제외하지 않음. |
| `A104` | CRITICAL이며 작업지시가 없으므로 첫 번째로 반환. |
| `A105`, `A109` | CLOSED 또는 RESOLVED이므로 제외. |
| `A106` | MEDIUM이므로 제외. |
| `A107`, `A108` | CANCELLED 또는 COMPLETED 작업지시가 존재하므로 제외. |
| `A201` | P2 공장의 경보이므로 P1 데모 사용자에게 반환하지 않음. |

## 도구 발견과 호출의 차이

`list_tools()`는 도구 이름·설명·입력 형식을 조회합니다. Python 함수 코드를
다운로드하는 작업이 아닙니다. `call_tool()`은 도구 이름과 입력값으로 서버의
함수를 실행합니다. 반환 객체의 `result.data`에서 Python 데이터에 접근합니다.

이 예제에는 LLM이 없습니다. 이 호출이 맞게 작동하는 것을 먼저 확인하고,
그 다음 에이전트가 사용자 질문에 맞는 도구와 입력을 선택하도록 연결합니다.

## 실제 MES에 적용할 때 바뀌는 부분

`read_mes_fixture()`가 시스템 접근을 바꾸는 위치입니다. 실제 구현에서는
승인된 MES 조회 API에 요청하고 응답을 업무 도구의 필드에 맞게 변환합니다.
현재 함수는 외부 시스템에 아무 요청도 하지 않습니다.

운영에서는 고정된 `DEMO_CONTEXT`를 사용하지 않습니다. HTTP 기반 MCP 서버의
인증 provider가 토큰을 검증한 뒤 신원을 추출하고, 서버 또는 DB의 권한 정보에서
그 사람의 공장 범위를 결정해야 합니다. 사용자나 LLM이 보내는 `user_id`,
`allowed_plants`를 권한의 근거로 사용하면 안 됩니다.

MES 호출에도 기존 시스템의 권한이 유지되도록 위임 인증 또는 서비스에 맞는
토큰 교환을 설계합니다. 공용 관리자 토큰으로 모든 사용자의 요청을 실행하는
방식은 이 예제의 확장 방법이 아닙니다. 서비스 계정이 필요한 경우에도 최소
권한과 서버의 사용자별 권한 검사가 필요합니다.

실제 API가 페이지를 나누어 반환한다면 필요한 경보와 작업지시 페이지를 모두
조회하거나 같은 조건을 처리하는 전용 API를 만들어야 합니다. 한 페이지만 보고
"작업지시 없음"으로 판단하면 잘못된 결과가 생깁니다. 동일 시점의 데이터인지와
키 연결 규칙도 확인해야 합니다.

`readOnlyHint`는 도구 설명용 표시이며, 쓰기 차단이나 권한 검사를 대신하지
않습니다. 본 예제의 P1 필터는 권한 검사 위치를 보여주는 학습용 장치이고,
실제 사용자 인증이나 DB 행 수준 보안을 구현했다는 뜻이 아닙니다.

## 공식 자료

- [FastMCP 빠른 시작](https://gofastmcp.com/docs/getting-started/quickstart)
- [Client](https://gofastmcp.com/docs/clients/client)
- [도구 목록 조회·호출과 반환값](https://gofastmcp.com/docs/clients/tools)
- [STDIO·HTTP 전송](https://gofastmcp.com/docs/clients/transports)
- [인증](https://gofastmcp.com/docs/servers/auth/authentication)
- [도구 호출 인가](https://gofastmcp.com/docs/servers/authorization)

실행 버전은 `fastmcp==4.2.6`으로 고정했습니다. 실제 서비스에서는 하위
의존성까지 잠근 lockfile과 운영 인증·권한·오류·페이지 처리 검증이 필요합니다.
