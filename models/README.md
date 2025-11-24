# 3D Models for Dino Park Game

## 模型要求

本游戏支持加载 **glTF/GLB** 格式的3D模型。请将模型文件放置在此 `models/` 目录中。

## 需要的模型文件

### 角色模型
- `character.glb` - 玩家角色（低多边形人物模型）
  - 建议尺寸：约20-30单位高度
  - 建议包含动画：idle（待机）、walk（行走）

### 恐龙模型
- `trex.glb` - 霸王龙（最大型肉食恐龙）
- `raptor.glb` - 迅猛龙（中型肉食恐龙）
- `spino.glb` - 棘龙（大型肉食恐龙）
- `trike.glb` - 三角龙（草食恐龙）
- `stego.glb` - 剑龙（草食恐龙）
- `bronto.glb` - 雷龙/腕龙（大型草食恐龙）

**建议特性：**
- 尺寸：T-Rex约40-50单位，Raptor约25-30单位
- 包含动画：idle、walk、attack（可选）
- 多边形数：每个模型建议在5K-20K面之间（Low-Mid Poly）

### 环境模型（可选）
- `tree.glb` - 树木
- `rock.glb` - 岩石
- `building.glb` - 建筑物

## 免费模型资源推荐

### 1. Sketchfab (https://sketchfab.com/)
搜索关键词并筛选 **Downloadable + Free**：
- "low poly dinosaur"
- "low poly t-rex"
- "low poly character"
- "cartoon character"

下载时选择 **glTF 2.0** 格式。

### 2. Mixamo (https://www.mixamo.com/)
- 免费人物角色（需Adobe账号）
- 可选择各种动画
- 下载FBX格式后可使用在线工具转换为glTF：
  - https://products.aspose.app/3d/conversion/fbx-to-gltf
  - https://anyconv.com/fbx-to-glb-converter/

### 3. Poly Pizza (https://poly.pizza/)
- 免费Low Poly模型库
- 直接下载glTF格式

### 4. Quaternius (http://quaternius.com/)
- 完全免费的Low Poly资源包
- 包含恐龙、角色、环境模型
- 需要自行转换为glTF

### 5. Free3D (https://free3d.com/)
- 搜索 "dinosaur glb" 或 "character glb"
- 注意筛选免费授权的模型

## 模型规范

### 推荐的模型属性
```
格式: glTF 2.0 (.glb 或 .gltf)
多边形数: 5,000 - 20,000 faces
纹理: 包含或使用顶点颜色
动画: 至少包含 idle 和 walk
尺寸: 
  - 人物角色: 20-30 units 高
  - 小型恐龙: 25-35 units
  - 大型恐龙: 40-60 units
坐标系: Y-up (Three.js 默认)
```

### 文件命名
请严格按照上述文件名命名，否则游戏将使用默认的几何体替代。

## 模型转换工具

如果下载的模型不是glTF格式，可使用以下工具转换：

### 在线转换器
- https://products.aspose.app/3d/conversion
- https://anyconv.com/3d-converter/

### 桌面软件
- **Blender** (免费开源)
  1. 导入模型（File > Import）
  2. 调整缩放/旋转
  3. 导出为glTF 2.0（File > Export > glTF 2.0）
  4. 选择 `.glb` 格式（二进制）

## 当前状态

✅ 游戏会自动尝试加载模型
⚠️ 如果模型加载失败，会使用简单的几何体作为替代
📝 查看浏览器控制台可以看到模型加载状态

## 使用示例

### 快速测试模型
1. 下载任意恐龙glb模型
2. 重命名为 `trex.glb`
3. 放入 `models/` 目录
4. 刷新页面，T-Rex将使用真实模型

### 推荐起始模型（Sketchfab示例）
搜索以下模型作者的作品：
- **Quaternius** - 大量免费Low Poly资源
- **Kenney** - 游戏素材专家
- **Poly by Google** - 高质量Low Poly模型

## 故障排除

### 模型不显示
1. 检查浏览器控制台是否有错误
2. 确认文件名完全匹配（区分大小写）
3. 确认文件格式为 `.glb` 或 `.gltf`
4. 尝试用Blender打开模型，检查是否有效

### 模型过大/过小
在 `rendering3D.js` 中调整缩放：
```javascript
model.scale.set(2, 2, 2); // 放大2倍
```

### 模型方向错误
在 `rendering3D.js` 中调整旋转：
```javascript
model.rotation.y = Math.PI; // 旋转180度
```

## 授权说明

请确保下载的模型具有适当的使用授权：
- ✅ CC0 (Public Domain)
- ✅ CC-BY (需要署名)
- ❌ 商业模型需要付费授权

---

**提示**: 即使没有自定义模型，游戏也能正常运行，只是使用简单的几何体代替。添加精美模型后，视觉效果会大幅提升！
