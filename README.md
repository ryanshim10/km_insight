# FDE LAB demo

서버나 설치 없이 index.html을 브라우저에서 열 수 있습니다. 검색, 카테고리, 글 상세 화면 및 밝은/어두운 화면 전환은 브라우저에서 동작합니다.

## GitHub Pages 배포
1. GitHub에서 새 공개 저장소(예: fde-lab)를 만듭니다.
2. index.html과 .nojekyll을 저장소 루트(main 브랜치)에 업로드합니다.
3. Settings → Pages → Build and deployment → Deploy from a branch → main / (root) → Save.
4. GitHub가 표시하는 사이트 주소로 접속합니다. 이 데모는 실제 배포 전입니다.

게시글을 추가하려면 index.html의 posts 배열에 id, cat, num, tag, title, desc, time, body를 추가합니다. 외부 라이브러리와 빌드 단계가 없는 정적 HTML 데모입니다. 상용 사이트를 원하면 별도 호스팅 정책을 확인하세요.