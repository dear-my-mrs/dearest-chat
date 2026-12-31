/* 디어리스트 챗 — 16x16 정통 도트 픽셀 UI 아이콘 세트 (shape-rendering="crispEdges" · 쿠로미/마이멜로디 스티커와 1:1 픽셀 결 일치) */
(function (global) {
  'use strict';

  const px = (rects, size = 18) =>
    `<svg class="px-ico" width="${size}" height="${size}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${rects}</svg>`;

  const ICONS = {
    // 펼친 마법 동화책 (작품 홈)
    book: px(
      `<rect x="1" y="3" width="6" height="10" fill="currentColor" opacity="0.22"/>
       <rect x="9" y="3" width="6" height="10" fill="currentColor" opacity="0.22"/>
       <path fill="currentColor" d="M1 2h6v1H1zm8 0h6v1H9zM0 3h1v10H0zm7 0h2v11H7zm8 0h1v10h-1zM1 13h6v1H1zm8 0h6v1H9zM2 5h4v1H2zm0 2h4v1H2zm0 2h3v1H2zm8-4h4v1h-4zm0 2h4v1h-4zm0 2h3v1h-3z"/>`
    ),
    // 하트 말풍선 (내 채팅)
    chatHeart: px(
      `<rect x="2" y="3" width="12" height="8" fill="currentColor" opacity="0.18"/>
       <path fill="currentColor" d="M3 2h10v1H3zM2 3h1v1H2zM13 3h1v1h-1zM1 4h1v6H1zM14 4h1v6h-1zM2 10h1v1H2zM13 10h1v1h-1zM3 11h3v1H3zm5 0h5v1H8zM5 12h1v2H5zm1 1h1v1H6zm1-1h1v1H7z"/>
       <path fill="var(--accent-2, #ff7eb6)" d="M6 5h1v1H6zm3 0h1v1H9zM5 6h6v2H5zm1 2h4v1H6zm1 1h2v1H7z"/>`
    ),
    // 반짝이 요술봉 + 플러스 (새 작품 · 빌더)
    magicPlus: px(
      `<path fill="currentColor" d="M7 2h2v5h5v2H9v5H7V9H2V7h5z"/>
       <path fill="var(--accent-2, #ffd166)" d="M2 2h1v2H2zm-1 1h3v1H1zm12-1h1v2h-1zm-1 1h3v1h-3zM2 12h1v2H2z"/>`
    ),
    // 리본 프로필 (페르소나)
    ribbonUser: px(
      `<rect x="5" y="4" width="6" height="5" fill="currentColor" opacity="0.2"/>
       <path fill="currentColor" d="M6 3h4v1H6zM5 4h1v4H5zm5 0h1v4h-1zM6 8h4v1H6zM4 10h8v1H4zm-1 1h1v3H3zm9 0h1v3h-1zM4 13h8v1H4z"/>
       <path fill="var(--accent-2, #ff7eb6)" d="M4 1h2v2H4zm6 0h2v2h-2zM6 2h4v1H6z"/>`
    ),
    // 열쇠 + 반짝이 별 (AI 키 · 설정)
    keyStar: px(
      `<rect x="3" y="4" width="4" height="4" fill="currentColor" opacity="0.22"/>
       <path fill="currentColor" d="M4 3h3v1H4zM3 4h1v4H3zm4 0h1v2h6v2h-1v2h-2V8H9v2H8V8H7zM4 8h3v1H4z"/>
       <path fill="var(--accent-2, #ffd166)" d="M12 1h1v3h-1zm-1 1h3v1h-3z"/>`
    ),
    // 리본 폴더 (크랙 폴더 · TXT 불러오기)
    folderCute: px(
      `<rect x="2" y="5" width="12" height="8" fill="currentColor" opacity="0.2"/>
       <path fill="currentColor" d="M2 3h4v1H2zm4 1h1v1H6zM1 4h1v9H1zm6 0h7v1H7zm7 1h1v8h-1zM2 13h12v1H2z"/>
       <path fill="var(--accent-2, #ff7eb6)" d="M6 8h1v1H6zm3 0h1v1H9zM7 9h2v1H7zm-1 1h1v1H6zm3 0h1v1H9z"/>`
    ),
    // 선물 상자 / QR 무선 전송
    giftQr: px(
      `<rect x="3" y="7" width="10" height="6" fill="currentColor" opacity="0.2"/>
       <path fill="currentColor" d="M2 5h12v2H2zm1 2h1v6H3zm9 0h1v6h-1zM3 13h10v1H3zm4-8h2v8H7z"/>
       <path fill="var(--accent-2, #ff7eb6)" d="M5 2h2v2H5zm4 0h2v2H9zM7 3h2v2H7z"/>`
    ),
    // 종이비행기 / 하트 전송 화살표
    sendHeart: px(
      `<path fill="currentColor" d="M2 7h9V5h1v1h1v1h1v2h-1v1h-1v1h-1V9H2z"/>
       <path fill="#ffffff" opacity="0.65" d="M3 3h1v1H3zm2 9h1v1H5z"/>`
    ),
    // 반짝이 깃펜 (다시 쓰기)
    sparkleWand: px(
      `<path fill="currentColor" d="M11 3h2v2h-2zM9 5h2v2H9zM7 7h2v2H7zM5 9h2v2H5zM3 11h2v2H3z"/>
       <path fill="var(--accent-2, #ffd166)" d="M5 2h1v3H5zM4 3h3v1H4zm8 6h1v3h-1zm-1 1h3v1h-3z"/>`
    ),
    // 픽셀 음표 (날씨 · BGM)
    musicNote: px(
      `<path fill="currentColor" d="M7 2h6v2H7zm0 2h1v7H7zm5 0h1v6h-1zM4 10h4v3H4zm5-1h4v3H9z"/>`
    ),
    // 사이드 도우미 수첩
    diarySide: px(
      `<rect x="3" y="2" width="10" height="12" fill="currentColor" opacity="0.18"/>
       <path fill="currentColor" d="M3 1h10v1H3zM2 2h1v12H2zm8 0h1v12h-1zm3 0h1v12h-1zM3 14h10v1H3zM1 4h2v1H1zm0 3h2v1H1zm0 3h2v1H1z"/>`
    ),
    // 뒤로가기 도트 화살표
    back: px(
      `<path fill="currentColor" d="M8 3h2v2H8zM6 5h2v2H6zM4 7h9v2H4zm2 2h2v2H6zm2 2h2v2H8z"/>`
    ),
    // 돋보기
    search: px(
      `<path fill="currentColor" d="M5 2h4v1H5zM3 3h2v1H3zm6 0h2v1H9zM2 4h1v4H2zm9 0h1v4h-1zM3 8h2v1H3zm6 0h2v1H9zM5 9h4v1H5zm5 0h1v2h-1zm1 1h2v2h-2zm2 2h2v2h-2z"/>`
    ),
  };

  global.DearestPixelIcons = ICONS;
})(window);
