// 튼튼 스팟 픽셀 지도. 글자 한 칸 = 타일 하나. 글자를 옮기면 지도와 누르는 자리가 함께 바뀐다.
// 지킬 것: 대략적인 배치만. 출입구·담장·CCTV·주차장·사각지대는 그리지 않는다 (저장소가 공개라 실제 배치와 똑같이 만들지 않기).
// 지금 배치는 지어낸 것. 스팟은 네모 한 덩어리, 가로 5칸·세로 4칸 이상 (휴대폰에서 누르기 쉽게).
export const MAP_ROWS = [
  'T..................T',
  '.aaaaa.mmmmmmm.bbbbb',
  '.aaaaa.mmmmmmm.bbbbb',
  '.aaaaa.mmmmmmm.bbbbb',
  '.aaaaa.mmmmmmm.bbbbb',
  '####################',
  '.ccccc#ggggggg#ddddd',
  '.ccccc#ggggggg#ddddd',
  '.ccccc#ggggggg#ddddd',
  '.ccccc#ggggggg#ddddd',
  '####################',
  '.T#oooooooooooooo#T.',
  '...oooooooooooooo...',
  '.T.oooooooooooooo.T.',
  '...oooooooooooooo...',
  '.T.oooooooooooooo.T.',
  'T..................T',
];
/** 글자 → 스팟 id 와 지붕 색 (. 잔디 · # 길 · T 나무) */
export const MAP_SPOTS = {
  a: { id: 'annex_a', roof: [226, 132, 108] }, m: { id: 'main', roof: [214, 104, 92] }, b: { id: 'annex_b', roof: [226, 132, 108] },
  c: { id: 'cafeteria', roof: [240, 178, 84] }, g: { id: 'gym', roof: [98, 142, 206] }, d: { id: 'dorm', roof: [146, 122, 196] },
  o: { id: 'field', field: true },
};
