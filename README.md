![Coton d’Âme](assets/cover.jpg)

# Coton d’Âme · 棉灵手记

**他眼中的你，被一针一线缝成了棉花娃娃。**

[在线换装](https://4ever-dotcom.github.io/coton-dame/) · [下载离线版](https://github.com/4ever-dotcom/coton-dame/releases/latest/download/Coton.html) · [AI 接入教程](INTEGRATION.md) · [English](README.en.md)

你说喜欢冬天穿酒红色，于是他给小熊缝了一件酒红裙子。点开聊天里的娃娃，转到背面，还能找到藏在腰后的蝴蝶结。

Coton 是一个用 Three.js 制作的 3D 棉花娃娃换装项目。你可以亲手搭配，也可以让聊天应用里的 AI 挑选造型、写下理由，再把娃娃送进对话。演示页用五组预设展示收礼效果，无需账号和模型密钥。

![八套造型](assets/wardrobe.jpg)

## 玩一玩

1. 打开在线版，或下载 Coton.html 后用支持 WebGL 的浏览器打开。手机文件预览器可能无法运行脚本。
2. 左右拖动娃娃，点「看五官」「看衣服」「看全身」切换距离。「回正」让娃娃转向你。
3. 自由搭配 10 种发色、8 种发型、8 种表情、7 套服装，以及帽子、配色和刺绣。换装会保留原赠言。
4. 点「保存娃娃」下载透明背景的正面 PNG。关闭弹窗后，点图片重新打开，或选择 Noël、Sapin、Minuit、Neige、Miel 换一份示例礼物。

面向娃娃时，在腮红处轻按或向外拉，也可以两指同时捏两边。抓住额头往上拎，松开看发梢和小脚回弹。上拉帽檐摘帽，下拉头顶重新戴上。高丸子需要先换发型。

长按心口，向上抽出小信封，轻点信纸收好。也可以直接点换装区下方的手势提示读信。赠言只在互动页面里显示，导出的 PNG 不含信件。

![编发、眼睛与裙摆细节](assets/details.jpg)

## 给开发者

克隆仓库后直接打开 index.html。渲染库已随项目提供。用 Node.js 18+ 运行以下命令，无需 npm install。

```sh
node test.cjs
node build.cjs
```

第一条命令检查配方参数，第二条生成可单独分享的 dist/Coton.html。模型、发束和衣服由 [doll.js](doll.js) 在浏览器中生成。聊天应用可以使用 [example.js](example.js) 创建消息，在本地保存搭配和预览图。接入前请阅读[工具调用与隐私说明](INTEGRATION.md)。

## 灵感

棉灵手记的灵感来自开源社区里那些让 AI 在聊天中送出小礼物的作品。看到它们时，我想，如果把聊天里被记住的小事一针一线缝成棉花娃娃，它会是什么模样？

## 署名与许可

[4ever-dotcom](https://github.com/4ever-dotcom) · [MIT](LICENSE)。使用 [Three.js](https://threejs.org/) 渲染，附带[原始许可](three.LICENSE)。分享或修改代码时请保留版权和许可声明。
