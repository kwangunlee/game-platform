// 표지 순서대로 홈 추천에 표시. id를 바꾸면 이전 즐겨찾기와 연결되지 않습니다.
const games = [
  {
    id: "drift",
    name: "털뭉치 드리프트",
    url: "https://kwangunlee.github.io/furball-drift/",
    hero: "assets/drift-0.webp",
    cover: "assets/drift-1.webp",
    scene: "assets/drift-play.webp",
    genre: "카트 레이싱",
    players: "1~4인",
    tags: "furball drift 레이스 자동차 고양이 치즈 멀티 같이 하기 친구",
    tagline: "동물 친구들과 함께 사라진 황금 방울을 찾아 달려 봐!",
    about: "치즈와 두부를 비롯한 18명의 친구 중 한 명을 골라 봐. 이야기 모드에서 황금 방울을 찾거나, 그랑프리에서 트로피에 도전할 수 있어.",
    tips: [
      ["태블릿", "왼손으로 방향을 잡고 오른손으로 드리프트, 아이템, 질주 버튼을 눌러 봐."],
      ["키보드", "방향키로 운전해. 스페이스는 드리프트, X는 아이템, Z는 질주야."],
      ["같이 하기", "한 명이 ‘방 만들기’를 누르고 친구에게 네 자리 번호를 알려 줘. 친구는 다른 기기에서 ‘방 들어가기’를 누르고 번호를 입력하면 돼."]
    ]
  },
  {
    id: "hanja",
    name: "한자 마법 대모험",
    url: "https://kwangunlee.github.io/hanja-magic-adventure-preview/",
    hero: "assets/hanja-0.webp",
    cover: "assets/hanja-1.webp",
    scene: "assets/hanja-play.webp",
    genre: "모험 RPG",
    players: "1인",
    tags: "hanja magic adventure 어드벤처 관평동 세종시 수달이 마법붓 한자 학습",
    tagline: "마법 붓으로 한자를 그려 먹물 비의 비밀을 풀어 봐!",
    about: "관평동에 수상한 먹물 비가 내렸어. 마법 붓과 함께 동네를 탐험하고, 직접 쓴 한자로 마법을 펼쳐 봐. 강가에 사는 수달이도 만날 수 있어.",
    tips: [
      ["이어하기", "전에 하던 기기와 브라우저에서 열어 줘. 처음 화면의 ‘플레이어 바꾸기’에서 네 주인공을 찾아 이어서 할 수 있어."],
      ["탐험", "오른쪽 아래 조이스틱이나 방향키로 움직여. 친구에게 가까이 가면 말을 걸 수 있어."],
      ["한자 마법", "전투에서 쓸 글자를 고르고 획순에 맞춰 손가락이나 마우스로 따라 써 봐."]
    ]
  }
];
