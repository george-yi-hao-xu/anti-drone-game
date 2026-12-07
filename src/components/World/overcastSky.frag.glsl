// uniform 是由 TypeScript 传入、对本次绘制的所有像素都相同的参数。
// uTime 持续变化，用来让云缓慢漂移；其余 uniform 控制天空配色。
uniform float uTime;
uniform vec3 uHorizonColor;
uniform vec3 uZenithColor;
uniform vec3 uCloudLightColor;
uniform vec3 uCloudDarkColor;

varying vec3 vDirection;

// 把一个三维坐标快速映射为 0～1 的伪随机数。
// 相同输入总会得到相同输出，所以云不会逐帧闪烁。
float hash(vec3 point) {
    point = fract(point * 0.3183099 + 0.1);
    point *= 17.0;
    return fract(point.x * point.y * point.z * (point.x + point.y + point.z));
}

// 三维 value noise：先找到采样点所在的立方体网格，
// 再对立方体八个角的随机值做平滑三线性插值。
float noise(vec3 point) {
    vec3 cell = floor(point);
    vec3 local = fract(point);

    // Hermite 平滑曲线，避免相邻网格之间出现硬边。
    local = local * local * (3.0 - 2.0 * local);

    return mix(
        mix(
            mix(hash(cell), hash(cell + vec3(1.0, 0.0, 0.0)), local.x),
            mix(hash(cell + vec3(0.0, 1.0, 0.0)), hash(cell + vec3(1.0, 1.0, 0.0)), local.x),
            local.y
        ),
        mix(
            mix(hash(cell + vec3(0.0, 0.0, 1.0)), hash(cell + vec3(1.0, 0.0, 1.0)), local.x),
            mix(hash(cell + vec3(0.0, 1.0, 1.0)), hash(cell + vec3(1.0, 1.0, 1.0)), local.x),
            local.y
        ),
        local.z
    );
}

// Fractal Brownian Motion（分形布朗运动）：
// 将多层不同尺度的噪声叠加，大尺度形成云团，小尺度补充细节。
float fbm(vec3 point) {
    float value = 0.0;
    float amplitude = 0.55;

    for (int octave = 0; octave < 5; octave += 1) {
        value += noise(point) * amplitude;

        // 每一层频率约翻倍，并加偏移来减少规则的重复感。
        point = point * 2.03 + vec3(3.1, 1.7, 2.4);

        // 尺度越小，影响越弱。
        amplitude *= 0.5;
    }

    return value;
}

void main() {
    vec3 direction = normalize(vDirection);

    // direction.y 表示视线高度：接近 0 是地平线，接近 1 是天顶。
    // 用它在暖灰地平线色与冷灰天顶色之间平滑过渡。
    float height = smoothstep(-0.12, 0.82, direction.y);
    vec3 skyColor = mix(uHorizonColor, uZenithColor, height);

    // 时间只推动 X/Z 方向，因此云层像被水平风缓慢吹动，
    // 不会产生上下翻滚的强烈运动。
    vec3 drift = vec3(uTime * 0.012, 0.0, uTime * 0.006);

    // Y 轴缩放较小，让噪声在垂直方向被压扁，形成层状低云。
    vec3 cloudPoint = direction * vec3(3.8, 1.45, 3.8) + drift;

    // 一层负责大云团，另一层负责破碎的边缘细节。
    float broadClouds = fbm(cloudPoint);
    float fineClouds = fbm(cloudPoint * 2.1 + vec3(7.0, 2.0, 4.0));
    float cloudShape = broadClouds * 0.78 + fineClouds * 0.22;

    // 把连续噪声压成云/天空遮罩；两个阈值越接近，云边越硬。
    float cloudCover = smoothstep(0.43, 0.72, cloudShape);

    // 限制云主要出现在地平线以上，避免天空球下半部产生云块。
    float cloudBand = smoothstep(-0.08, 0.3, direction.y);
    cloudCover *= cloudBand;

    // 云团内部也保留明暗变化，再按遮罩覆盖到底色上。
    vec3 cloudColor = mix(uCloudDarkColor, uCloudLightColor, broadClouds);
    vec3 color = mix(skyColor, cloudColor, cloudCover * 0.78);

    // 在地平线附近额外混入暖灰色，模拟远距离空气散射和湿雾。
    float horizonHaze = 1.0 - smoothstep(-0.08, 0.2, abs(direction.y));
    color = mix(color, uHorizonColor, horizonHaze * 0.42);

    // 输出当前像素的最终 RGB；天空完全不透明，所以 Alpha 为 1。
    gl_FragColor = vec4(color, 1.0);
}
