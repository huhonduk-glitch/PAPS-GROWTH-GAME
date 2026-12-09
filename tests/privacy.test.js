import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { mdToHtml } from '../src/privacy.js';

const md = readFileSync(new URL('../portfolio/privacy.md', import.meta.url), 'utf8');

describe('개인정보 처리방침 원본 (portfolio/privacy.md)', () => {
  it('에듀집 공통틀의 제1조~제12조가 순서대로 모두 있다', () => {
    const nums = [...md.matchAll(/^## 제(\d+)조\(/gm)].map(m => Number(m[1]));
    expect(nums).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });
  it('HTML 태그를 쓰지 않는다 (사이트 · PDF 로 그대로 옮기려고)', () => {
    expect(md).not.toMatch(/<[a-z/]/i);
  });
  it('채우지 않은 자리({{성명}} 같은 것)가 남지 않는다 (앱 화면에 그대로 보이니까)', () => {
    expect(md).not.toContain('{{');
  });
});

describe('mdToHtml', () => {
  it('제목 · 문단 · 굵게 · 코드', () => {
    expect(mdToHtml('# 제목\n\n**굵게** 글 `key`')).toBe('<h2>제목</h2><p><b>굵게</b> 글 <code>key</code></p>');
  });
  it('번호 목록은 시작 번호를 지키고, 들여 쓴 - 는 안쪽 목록', () => {
    expect(mdToHtml('3. 셋\n   - 가\n   - 나\n4. 넷')).toBe('<ol start="3"><li>셋<ul><li>가</li><li>나</li></ul></li><li>넷</li></ol>');
  });
  it('표', () => {
    expect(mdToHtml('| 가 | 나 |\n|---|---|\n| 1 | 2 |')).toBe('<div class="tbl"><table><thead><tr><th>가</th><th>나</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table></div>');
  });
  it('꺾쇠 글자는 태그가 되지 않는다', () => {
    expect(mdToHtml('<img src=x onerror=alert(1)>')).toBe('<p>&lt;img src=x onerror=alert(1)&gt;</p>');
  });
  it('실제 처리방침 전체를 바꿔도 조마다 제목이 하나씩 나온다', () => {
    expect(mdToHtml(md).match(/<h3>제\d+조/g)).toHaveLength(12);
  });
});
