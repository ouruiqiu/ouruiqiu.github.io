'use strict';

/**
 * 把 `$$ ... $$` 展示公式从 Markdown 渲染里保护出来。
 *
 * 实测到的两处缺陷（均已在生成的 HTML 中确认）：
 *   1. marked 把 TeX 的换行符 `\\` 转义成 `\`，导致 \begin{align}...\end{align}
 *      的所有行被压成一行；
 *   2. 站点开启了 marked 的 `breaks: true`，会把源码中的每个换行改写成 <br>，
 *      于是 `$$...$$` 被切碎到多个文本节点里，MathJax 找不到成对的定界符，
 *      整段公式无法渲染。
 *
 * 做法：渲染前把每个公式块替换成一个无害的占位符，渲染后再把原始 TeX 原样
 * 拼回去。这样公式以连续的一段文本抵达浏览器，反斜杠完整保留。
 *
 * before_post_render 与 after_post_render 在 Hexo 里收到的是同一个 data 对象
 * （见 hexo/dist/hexo/post.js 第 517、553 行），因此暂存在 data 上即可。
 */

const MATH_BLOCK = /\$\$([\s\S]+?)\$\$/g;
const MATH_TOKEN = /@@MATHBLOCK(\d+)@@/g;

hexo.extend.filter.register('before_post_render', data => {
  if (typeof data.content !== 'string' || data.content.indexOf('$$') === -1) return data;

  const blocks = [];
  data.content = data.content.replace(MATH_BLOCK, raw => {
    blocks.push(raw);
    return `@@MATHBLOCK${blocks.length - 1}@@`;
  });
  data.__mathBlocks = blocks;
  return data;
});

hexo.extend.filter.register('after_post_render', data => {
  const blocks = data.__mathBlocks;
  data.__mathBlocks = null;
  if (!blocks || !blocks.length || typeof data.content !== 'string') return data;

  data.content = data.content.replace(MATH_TOKEN, (token, index) => {
    const raw = blocks[Number(index)];
    return raw === undefined ? token : raw;
  });
  return data;
});
