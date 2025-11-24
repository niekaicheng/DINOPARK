# 🦖 如何为游戏添加精美的3D模型

## 快速开始 - 5分钟添加真实恐龙模型！

### 步骤1：前往 Sketchfab 下载免费模型

1. 打开浏览器，访问：https://sketchfab.com/

2. 搜索以下关键词（建议依次下载）：

#### 推荐搜索词
```
"low poly t-rex" + 筛选器: Downloadable + Free
"low poly raptor" + 筛选器: Downloadable + Free  
"low poly dinosaur" + 筛选器: Downloadable + Free
"low poly character" + 筛选器: Downloadable + Free
```

### 步骤2：下载模型

1. 点击喜欢的模型
2. 点击页面右侧的 **"Download 3D Model"** 按钮
3. 在格式选择中，选择 **"glTF"** 或 **"glTF Binary (.glb)"**
4. 点击下载

### 步骤3：放置模型文件

1. 将下载的 `.glb` 文件解压（如果是压缩包）
2. 找到 `.glb` 或 `.gltf` 文件
3. 根据恐龙类型，重命名为对应名称：

```
霸王龙模型 → 重命名为: trex.glb
迅猛龙模型 → 重命名为: raptor.glb
人物角色模型 → 重命名为: character.glb
```

4. 将重命名后的文件复制到项目的 `models/` 文件夹中

### 步骤4：刷新游戏页面

打开游戏页面 `index3D.html`，你会看到：
- 加载进度条显示模型加载状态
- 成功加载的模型会替代原来的简单几何体
- 恐龙会显示真实的3D模型！

## 🎯 完整模型列表

### 必需模型（优先下载）

| 文件名 | 类型 | 说明 | Sketchfab搜索词 |
|--------|------|------|-----------------|
| `trex.glb` | 霸王龙 | 游戏中最常见的大型肉食恐龙 | "t-rex low poly" |
| `raptor.glb` | 迅猛龙 | 中型快速肉食恐龙 | "raptor low poly" |
| `character.glb` | 人物角色 | 玩家控制的角色 | "low poly character" |

### 可选模型（增强视觉效果）

| 文件名 | 类型 | 说明 | Sketchfab搜索词 |
|--------|------|------|-----------------|
| `spino.glb` | 棘龙 | 大型肉食恐龙 | "spinosaurus low poly" |
| `trike.glb` | 三角龙 | 草食恐龙 | "triceratops low poly" |
| `stego.glb` | 剑龙 | 草食恐龙 | "stegosaurus low poly" |
| `bronto.glb` | 雷龙 | 大型草食恐龙 | "brontosaurus low poly" |
| `tree.glb` | 树木 | 环境装饰 | "tree low poly" |
| `rock.glb` | 岩石 | 环境装饰 | "rock low poly" |
| `building.glb` | 建筑 | 建筑物模型 | "sci-fi building low poly" |

## 📦 推荐的具体模型（直接链接）

### 🔥 超推荐模型包

#### 1. Quaternius 的免费Low Poly资源包
- 网站：http://quaternius.com/
- 下载 "Ultimate Low Poly Animated Animals" 或 "Low Poly Dinosaurs"
- 包含多种恐龙和动画
- **需要转换为glTF格式**（见下方转换教程）

#### 2. Poly Pizza 精选
- 访问：https://poly.pizza/
- 搜索 "dinosaur"
- 直接下载glTF格式，无需转换

#### 3. Sketchfab 精选作者
搜索以下作者的作品（通常都是免费CC0授权）：
- **Quaternius**
- **Kenney**  
- **Poly by Google Archive**

## 🔧 模型格式转换（如果需要）

### 如果下载的是 FBX、OBJ 等格式：

#### 方法1：在线转换（最简单）
1. 访问：https://products.aspose.app/3d/conversion/fbx-to-gltf
2. 上传你的模型文件（FBX、OBJ、DAE等）
3. 选择转换为 **glTF Binary (.glb)**
4. 下载转换后的文件

#### 方法2：使用 Blender（更专业）
1. 下载 Blender：https://www.blender.org/download/
2. 打开 Blender
3. File → Import → 选择你的模型格式
4. File → Export → glTF 2.0
5. 在导出选项中选择 **glTF Binary (.glb)**
6. 导出

## 🎨 模型调整技巧

### 如果模型太大或太小

编辑 `js/rendering3D.js`，找到对应的绘制函数，调整 `scale` 值：

```javascript
// 示例：调整T-Rex大小
if (dino.type === 'trex') scale = 1.5;  // 改为1.5倍大小
```

### 如果模型方向错误

```javascript
model.rotation.y = Math.PI;  // 旋转180度
model.rotation.y = Math.PI / 2;  // 旋转90度
```

### 如果模型位置偏移

```javascript
model.position.y = -5;  // 向下移动5单位
```

## ⚡ 性能优化建议

### 模型多边形数建议
- **角色**: 5K - 15K 面
- **小型恐龙**: 8K - 20K 面
- **大型恐龙**: 10K - 25K 面
- **环境物体**: 1K - 5K 面

### 如果游戏卡顿
1. 选择 Low Poly 风格的模型（多边形数少）
2. 减少恐龙数量（修改 `constants.js` 中的 `DINO_COUNT`）
3. 在 `rendering3D.js` 中禁用阴影：
   ```javascript
   renderer.shadowMap.enabled = false;  // 改为 false
   ```

## 🎓 动画支持

模型如果包含动画，游戏会自动播放第一个动画（通常是 idle 或 walk）。

### 推荐的动画类型
- **idle** - 待机动画（呼吸、左右摇晃）
- **walk** - 行走动画
- **run** - 奔跑动画（可选）
- **attack** - 攻击动画（可选）

## 📋 检查清单

下载完模型后，确认以下事项：

- [ ] 文件格式是 `.glb` 或 `.gltf`
- [ ] 文件名与 `rendering3D.js` 中的 `MODEL_PATHS` 匹配
- [ ] 文件放置在 `models/` 目录
- [ ] 打开浏览器控制台，检查没有加载错误
- [ ] 模型在游戏中正确显示

## 🐛 故障排除

### 问题：模型不显示
**解决方案**：
1. 打开浏览器开发者工具（F12）
2. 查看控制台是否有错误信息
3. 确认文件名拼写正确（区分大小写）
4. 确认路径是 `models/trex.glb` 而不是 `models/subfolder/trex.glb`

### 问题：模型显示为黑色
**解决方案**：
- 模型可能缺少材质，尝试在 Blender 中重新导出，勾选 "Include Materials"

### 问题：模型太暗
**解决方案**：
在 `rendering3D.js` 中增加环境光强度：
```javascript
const ambientLight = new THREE.AmbientLight(0xffffff, 0.8);  // 0.6 改为 0.8
```

### 问题：加载时间长
**解决方案**：
- 选择文件大小较小的模型（< 5MB）
- 使用 `.glb` 格式（比 `.gltf` 更紧凑）

## 🌟 推荐工作流程

### 新手推荐流程（30分钟）
1. 只下载 `trex.glb` 和 `character.glb`（最常用）
2. 放入 `models/` 文件夹
3. 刷新游戏，看到效果
4. 逐步添加其他恐龙模型

### 完美主义者流程（2-3小时）
1. 下载所有恐龙类型的模型
2. 在 Blender 中统一调整尺寸和方向
3. 优化材质和纹理
4. 调整游戏中的缩放参数
5. 测试所有恐龙类型

## 🎉 效果预览

### 没有模型（默认）
- 角色：简单的胶囊体 + 球体
- 恐龙：方块 + 圆锥

### 添加模型后
- 角色：真实的人物模型，带动画
- 恐龙：逼真的恐龙模型，各种类型清晰可辨
- 环境：树木、岩石更加立体

## 📚 进阶资源

### 学习Three.js模型加载
- 官方文档：https://threejs.org/docs/#examples/en/loaders/GLTFLoader
- 示例：https://threejs.org/examples/#webgl_loader_gltf

### 创建自己的模型
- Blender 教程：https://www.blender.org/support/tutorials/
- Low Poly 建模技巧：搜索 "Blender low poly modeling tutorial"

---

**总结**：只需3步 → 下载模型 → 重命名 → 放入 models/ 文件夹 → 刷新页面 → 享受精美的3D游戏！

如有问题，查看浏览器控制台的错误信息，或参考 `models/README.md` 获取更多帮助。
