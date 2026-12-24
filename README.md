# Slide Atelier

基于 Anna AI 的双引擎 HTML 演示工作台。用户输入需求后可使用智能推荐或手动选择专业模式、创意模式，默认由 AI 判断页数，也可自定义页数。编辑大纲后预选 AI 推荐的视觉风格，用户可随时更换。生成、播放、修改、保存并下载 HTML、PDF 和图片型 PPTX。

## 运行

需要 Node.js 22 及 npm。

~~~sh
npm ci
npm run dev
npm test
npm run build
~~~

本地 Vite 页面使用明确标识的离线模拟数据，不消耗额度。Anna 窗口通过 SDK 连接平台模型与存储。只有宿主连接成功时才显示 Anna 模式。离线模拟不能用于衡量模型画质。

## 两套生成流程

- 专业模式复用 Open Design 的 canvas、Swiss、editorial 和内置归藏规范。默认优先展示规范示意，可手动选择。
- 创意模式保留 Frontend Slides 的需求探索、风格索引、候选预览、选定设计规范及独立 HTML 创作流程。
- 智能推荐与大纲合并调用，手动选择优先。生成按最多三页分批，复用视觉方向和 CSS，各批样式隔离。遇输出截断时缩小批次。有限次数补充缺失样式。失败后可在当前会话继续生成，已完成的批次不重复调用。单页修改保留其余页面。
- 两条流程共享安全播放器、版本存储和 HTML 导出。模型可自由生成 HTML、CSS 和 SVG。应用移除脚本、事件、外部引用等活动内容，只运行自有播放逻辑。自由编排与原生脚本动画的支持范围见下文。

## Anna 平台

App Name 为 **Slide Atelier**，Slug 为 **anna-slides-studio**。

~~~sh
npm run build
npx anna-app validate --manifest manifest.json --bundle bundle --strict
npx anna-app login --host https://staging.anna.partners
npx anna-app apps push --account https://staging.anna.partners --no-bundled-executas
npx anna-app apps cut 0.2.0 --account https://staging.anna.partners
~~~

上传及送审需要 Verified Developer。公开安装还需要平台审核与发布。平台要求的权限和审核流程以官方文档为准。静态产物在 bundle/，清单为 manifest.json，商店资料为 app.json。没有第三方 API Key。请勿提交本机 Anna 凭证。

可使用官方 CLI 的本地宿主验证。首次运行需要 uv/uvx。实际模型调用消耗账户额度。

~~~sh
npx anna-app dev --no-llm
npx anna-app dev --slug anna-slides-studio --llm-app-slug anna-slides-studio --llm-account https://staging.anna.partners
~~~

实际宿主中的数据保存在应用范围的 Anna 存储。大 HTML 按块写入，最后提交版本索引。离线模式使用浏览器本地存储。跨窗口冲突和权限错误会显示给用户。

## 验证

~~~sh
npm test
node tests/e2e.mjs
node tests/security.mjs
node tests/formats.mjs
node tests/checkpoint.mjs
node tests/quality.mjs
node tests/previews.mjs
~~~

浏览器测试需要运行 Vite 于 127.0.0.1:5179，并安装 Edge 或通过 BROWSER_PATH 指定 Chromium。真实调用须显式设置 RUN_REAL_ANNA=1，测试脚本默认拒绝计费调用。详见 docs/validation.md。examples/ 含两份真实生成后经本地播放器规范化的 HTML，可离线打开，用左右键翻页。PDF 和图片型 PPTX 在浏览器内逐页截图生成。PPTX 内的文字和图形以整页图片保存。

## 安全与限制

专业模式的风格选择使用结合当前大纲的本地示意。创意模式的 AI 预览若输出不完整，会自动显示本地风格示意。最终幻灯片仍由 Anna AI 根据所选规范生成。

预览使用 Shadow DOM 隔离样式，并对 HTML、CSS、SVG 做净化。禁用模型脚本、外部网络和未经审核的活动内容，保留安全的 CSS 动画。浏览器需支持 CSS @scope。平台沙箱的下载与全屏行为需在真实安装环境验证。生成质量仍依赖所选 Anna 模型，复杂图表、事实、重叠和字体需要人工复核。基础几何检查无法替代完整视觉验收。参考资料支持 TXT、Markdown 和 CSV。支持 HTML、PDF 和图片型 PPTX。原生可编辑 PPTX 尚未实现。导出依赖浏览器对 SVG foreignObject 和画布的支持，字体以当前设备实际可用字体为准。

播放器统一适配生成内容的固定尺寸容器，保留作用域内的配色变量，并根据背景提高文字对比度。HTML 下载使用相同的适配逻辑，PDF 和图片型 PPTX 使用播放器画面。复杂页面仍建议逐页检查。

## 来源

见 THIRD_PARTY_NOTICES.md。上游快照保存在 vendor/，其许可证随源码和构建产物保留。独立实现包括 Anna 接入、路由、工作流编排、安全播放器、交互、存储和导出。
