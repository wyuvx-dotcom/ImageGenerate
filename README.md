# Image Studio

## 本地运行

```bash
npm start
```

然后打开 `http://127.0.0.1:3000`

## 线上部署

建议直接部署到 Vercel。

1. 把这个目录推到 GitHub
2. 在 Vercel 导入这个仓库
3. 在项目环境变量里添加 `OPENAI_API_KEY`
4. 部署后直接访问生成的网址

## 说明

- 前端是单页界面
- 后端接口在 `/api/generate`
- 生成后的图片可以直接点“保存”下载到本地
