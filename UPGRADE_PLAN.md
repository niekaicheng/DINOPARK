# 恐龙岛逃生游戏 - 3D升级方案

## 技术栈

### 3D引擎选择：Three.js
- **理由**：最成熟的WebGL库，易于学习，资源丰富
- **版本**：Three.js r160+
- **替代方案**：Babylon.js（游戏引擎特性更强）

## 架构改造

### 保留的模块（逻辑层）
```
✅ constants.js      - 游戏常量
✅ gameState.js      - 游戏状态
✅ hexUtils.js       - 六边形计算（坐标转换需要调整为3D）
✅ mapGenerator.js   - 地图生成逻辑
✅ gameLogic.js      - 游戏核心逻辑
✅ gameUtils.js      - 游戏工具函数
✅ enemies.js        - AI逻辑
✅ input.js          - 输入处理（需适配3D拾取）
✅ main.js           - 游戏初始化
```

### 需要重写的模块（渲染层）
```
🔄 rendering.js      → rendering3D.js
   - 使用 Three.js Scene、Camera、Renderer
   - 加载 3D 模型替代 emoji
   - 实现光照、阴影、动画
```

## 3D资源获取

### 免费3D模型网站
1. **Sketchfab** (https://sketchfab.com/)
   - 搜索关键词：dinosaur, t-rex, raptor, character, building
   - 下载 glTF/GLB 格式（Three.js 原生支持）

2. **Mixamo** (https://www.mixamo.com/)
   - 免费人物角色 + 动画
   - 可导出 FBX 转换为 glTF

3. **Poly Haven** (https://polyhaven.com/)
   - 高质量环境贴图、材质

### 建议模型列表
- **恐龙**：T-Rex, Velociraptor, Triceratops, Stegosaurus
- **人物**：低多边形卡通风格或写实风格
- **建筑**：科幻电站、闸门、通讯塔、直升机停机坪
- **环境**：树木、岩石、山脉、水面

## 开发阶段

### Phase 1: 基础3D场景 (1-2天)
- [x] 安装 Three.js
- [ ] 创建基础场景（地板、光照、相机）
- [ ] 六边形网格3D可视化
- [ ] 相机控制（OrbitControls）

### Phase 2: 模型集成 (2-3天)
- [ ] 加载恐龙模型（glTF Loader）
- [ ] 加载人物模型
- [ ] 加载建筑模型
- [ ] 地形材质（草地、水面、泥地）

### Phase 3: 动画与交互 (2-3天)
- [ ] 人物移动动画（走路、跑步、蹲伏）
- [ ] 恐龙动画（走路、攻击）
- [ ] 鼠标拾取（Raycaster）
- [ ] 相机跟随

### Phase 4: 视觉优化 (2-3天)
- [ ] 后处理效果（Bloom、SSAO）
- [ ] 粒子系统（尘土、雾气）
- [ ] 天空盒
- [ ] UI整合（HTML Overlay）

## 代码改造重点

### 1. 坐标系转换
```javascript
// 2D: (q, r) → (x, y) 像素
// 3D: (q, r) → (x, y, z) 世界坐标
function hexToWorld3D(q, r) {
    const x = HEX_SIZE * (Math.sqrt(3) * q + Math.sqrt(3) / 2 * r);
    const z = HEX_SIZE * (3 / 2 * r); // Y轴改为Z轴（地面）
    const y = 0; // 高度
    return new THREE.Vector3(x, y, z);
}
```

### 2. 渲染循环
```javascript
function animate() {
    requestAnimationFrame(animate);
    
    // 更新动画（恐龙移动、角色动画）
    updateAnimations();
    
    // 渲染场景
    renderer.render(scene, camera);
}
```

### 3. 鼠标拾取
```javascript
const raycaster = new THREE.Raycaster();
canvas.addEventListener('click', (event) => {
    // 从2D屏幕坐标转换为3D射线
    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(hexTiles);
    if (intersects.length > 0) {
        const hex = intersects[0].object.userData.hex;
        movePlayer(hex.q, hex.r);
    }
});
```

## 性能优化

- **实例化渲染**（InstancedMesh）：大量重复模型（树木、岩石）
- **LOD**（Level of Detail）：远处恐龙使用低模
- **视锥剔除**：只渲染视野内对象
- **纹理压缩**：使用 Basis Universal

## 风格建议

### 选项 A: 低多边形风格（Low Poly）
- 优点：性能好、开发快、风格统一
- 适合：卡通化、色彩鲜艳
- 参考：Monument Valley, Crossy Road

### 选项 B: 写实风格
- 优点：沉浸感强、视觉冲击力大
- 缺点：模型要求高、性能开销大
- 参考：侏罗纪公园游戏

### 推荐：**混合风格**
- 人物和恐龙：中等精度（带动画骨骼）
- 环境：低多边形 + PBR材质
- 建筑：科幻风格、简洁线条

## 预估时间线

| 阶段 | 工作量 | 说明 |
|------|--------|------|
| 学习 Three.js | 1-2天 | 如果已有3D经验可跳过 |
| 基础场景搭建 | 1天 | 地面、光照、相机 |
| 模型搜集 | 1-2天 | 寻找合适的免费资源 |
| 模型集成 | 2-3天 | 加载器、位置摆放 |
| 动画实现 | 2-3天 | 角色动画、恐龙AI动画 |
| 交互适配 | 1-2天 | 鼠标拾取、相机控制 |
| 视觉优化 | 2-3天 | 后处理、粒子、天空 |
| **总计** | **10-16天** | 全职开发 |

## 下一步行动

1. ✅ 确认技术方向（Three.js）
2. [ ] 安装依赖并创建 rendering3D.js
3. [ ] 搭建基础3D场景
4. [ ] 搜集并测试3D模型资源
5. [ ] 逐步替换渲染层

## 需要帮助的地方

我可以为你：
1. 创建 Three.js 基础场景代码
2. 实现六边形网格的3D可视化
3. 集成 glTF 模型加载器
4. 适配现有游戏逻辑到3D渲染

你需要决定：
- 选择哪种视觉风格（Low Poly / 写实 / 混合）
- 是否需要我立即开始创建 rendering3D.js
- 是否有特定的模型资源偏好
