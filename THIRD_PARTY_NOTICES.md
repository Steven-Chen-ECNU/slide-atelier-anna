# 第三方来源

- Open Design，提交 9b62052db1238c0566b7087552e494636193cb7a，Apache-2.0。复用 skills/deck-open-slide-canvas、deck-swiss-international、deck-guizang-editorial 和 design-templates 中选定资源。许可证见 vendor/open-design/LICENSE。
- guizang-ppt 内置快照附 MIT 许可证，版权归 op7418。保留该目录 LICENSE。独立上游后续版本使用 AGPL，本项目未引入其代码。
- Frontend Slides，提交 9906a34d640d2111f724544cbc50f7f130569ae1，MIT，Zara Zhang。保留 vendor/frontend-slides/LICENSE。原始 Skill、风格索引、模板说明作为按需读取资源。
- 本项目实现 Anna 接入、路由、流程编排、播放器、安全处理、交互与存储。上游快照保持原样。模型提示中使用的内容经过选择和平台适配。
- npm 依赖许可证保留在各依赖包及锁文件中。发布前执行依赖及资产来源审查，尤其核验示例图像和字体的单独权利。当前生成流程不主动下载上游示例图片。

PDF 和图片型 PPTX 导出使用 html-to-image、jsPDF 和 PptxGenJS。构建时将生产依赖的许可证和 NOTICE 文件复制到 bundle/licenses/npm/。
