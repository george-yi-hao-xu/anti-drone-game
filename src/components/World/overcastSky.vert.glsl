// 从顶点着色器传给片元着色器：球面上当前点所指向的方向。
// 后面只依赖方向生成天空，因此不会出现普通二维贴图的接缝。
varying vec3 vDirection;

void main() {
    // 球心在玩家附近，归一化后的顶点坐标正好代表观察方向。
    vDirection = normalize(position);

    // Three.js 提供 modelViewMatrix 和 projectionMatrix，
    // 将模型顶点依次变换到相机空间和裁剪空间。
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
