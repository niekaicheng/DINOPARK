# 启动本地服务器

由于浏览器的CORS安全策略，ES6模块无法直接从文件系统(`file://`)加载。需要通过HTTP服务器访问。

## 方法一：使用Python (推荐)

在`dinoPark`目录下运行：

```powershell
# Python 3
python -m http.server 8000
```

然后在浏览器中访问：`http://localhost:8000`

## 方法二：使用Live Server (VS Code扩展)

如果使用VS Code：
1. 安装"Live Server"扩展
2. 右键点击`index.html`
3. 选择"Open with Live Server"

## 方法三：使用Node.js http-server

```powershell
npx http-server -p 8000
```

然后访问：`http://localhost:8000`
