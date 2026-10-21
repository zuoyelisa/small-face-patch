# 小脸贴

用自己画的头像给照片里的家人遮脸，然后分享到小红书。这是一个网页应用（PWA），在 iPhone Safari 里打开后，可以「添加到主屏幕」。照片只在手机上处理，不会上传。

## 本地运行

> 不要直接双击 `index.html`，那样会是空白页。详细步骤见上一层文件夹的 `怎么打开.md`。

```bash
npm install
npm run dev      # 开发预览
npm run build    # 打包到 dist/
npm run lint
```

## 添加头像和表情

不用改代码，只要放文件：

```
public/avatars/
  1-into/          ← 开头的数字决定头像在托盘里的顺序
    name.txt       ← 托盘里显示的名字，比如「Into」
    default.svg    ← 默认表情，排在第一个
    smile.svg      ← 其他表情，文件名就是表情名
  2-mom/ …
```

- 支持 `.svg` 和 `.png`。SVG 最清晰；如果用 PNG，至少 600×600 像素，背景要透明。
- 如果要新增一个人，就新建一个文件夹，比如 `5-grandma/`，在里面放 `name.txt` 和图片。
- `npm run dev` 和 `npm run build` 会自动重新生成 `public/avatars/avatars.json`。

## 界面图标

按钮用的图标（比如「上一步」）放在 `src/assets/icons/`。头像放在 `public/avatars/`，两者不要混在一起。

## 发布到 GitHub Pages

1. 在 GitHub 新建一个仓库，把这个 `app/` 文件夹推送上去（`main` 分支）。
2. 在仓库的 Settings → Pages 里，把 Source 设为 **GitHub Actions**。
3. 每次推送到 `main`，`.github/workflows/deploy.yml` 都会自动打包并发布。
4. 用 iPhone Safari 打开 `https://<用户名>.github.io/<仓库名>/`，点分享 →「添加到主屏幕」。
