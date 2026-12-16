# 把娃娃送进聊天 · Chat integration

演示页完全本地运行。接入真实模型时，由宿主提供模型连接、对话、存储和发送逻辑。工具只需要一份搭配和一句赠言。请只使用对方主动分享且允许使用的信息，避免在赠言里引用隐私。密钥应留在服务端。

The demo runs locally. Your host provides the model, storage and delivery. Keep keys on the server. Use only preferences shared with permission. Send the renderer a small recipe, never a chat transcript.

## 1. 加载脚本 · Load in order

```html
<script src="three.min.js"></script>
<script src="doll.js"></script>
<script src="example.js"></script>
<canvas id="doll" style="width: min(100%, 420px); touch-action: none"></canvas>
<p id="note"></p>
```

## 2. 选择搭配 · Choose a recipe

For Chat Completions style tools, pass `[{type: "function", function: Cotton.tool}]` to the host. Match the returned function name against `send_cotton_doll`. Parse JSON arguments and validate them before sending. Keep Chinese enum values unchanged. `Cotton.validate` normalizes a high bun (高丸子) to no hood because a closed bonnet would intersect the bun.

| 参数 / Key | 值 / Values |
|---|---|
| palette | ink 墨黑 · snow 雾蓝 · tea 酒红 · noel 莓果红 · fir 冷杉绿 |
| hood | cat · bunny · bear · santa · none |
| charm | moon · star · heart |
| note | 必填赠言，1–100 字 / required personal note |
| color · style · mood · outfit | 可选，见 Cotton.choices / optional hair color, hairstyle, expression and outfit |

## 3. 发图与查看 · Send and reopen

```js
// Replace the sample with JSON.parse(call.function.arguments) for a real tool call.
const args = {
  palette: "tea", hood: "bear", charm: "heart",
  color: "栗棕", style: "披肩发", mood: "开心", outfit: "围裙洋装",
  note: "你说喜欢冬天穿酒红色，我给小熊做了件暖暖的裙子。"
};
const message = createDollMessage(args);
const preview = new Image();
preview.src = message.image;
preview.width = 168;
preview.alt = "打开棉花娃娃";
const button = document.createElement("button");
button.append(preview);
document.body.append(button);
let viewer;
button.onclick = () => {
  const recipe = Cotton.validate(message.recipe);
  viewer?.dispose();
  viewer = Cotton.view(document.querySelector("#doll"), recipe);
  document.querySelector("#note").textContent = recipe.note;
};
```

把 message 交给宿主的消息接口。只在确认发送成功后向模型返回成功结果。校验或渲染失败时提示用户重试。关闭查看器时调用 `viewer?.dispose()`。可用 `viewer.front()` 回正，`viewer.detail(n)（n 取 0、1、2）` 分别显示全身、脸和衣服。

Pass the message to your host’s delivery API. Report success only after delivery. Handle validation and rendering errors before posting. Dispose the viewer on close. Use `viewer.detail(0)`, `viewer.detail(1)` or `viewer.detail(2)` for full body, face or clothing.

### 手势事件

在传给 `Cotton.view` 的 canvas 上监听 `cotton-letter`（长按心口）和 `cotton-hat`（上拉摘帽、下拉戴帽）。这两个事件只通知宿主，信纸展示与帽子切换由宿主处理，参考 index.html。切换配方前保留视角、缩放模式、原赠言和最后一顶帽子，再释放旧 viewer。隐藏时可调用 `viewer.resetGesture()` 取消长按。为画布设置 `touch-action: none`，避免浏览器把拖动当成滚动。

把娃娃画布和信纸放在同一个舞台容器中，照搬演示页在该容器上的 `user-select: none`、`-webkit-touch-callout: none`、`selectstart` 与 `contextmenu` 拦截。只作用于娃娃舞台，别关掉聊天正文的长按复制。信封封着时不要把赠言放进 DOM；检查手机长按心口松手后仍是封口，下一次轻点或上抽才展信。
