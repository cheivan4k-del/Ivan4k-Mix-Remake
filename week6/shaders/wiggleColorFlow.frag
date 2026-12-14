#pragma header

const int EFFECT_TYPE_DREAMY = 0;
const int EFFECT_TYPE_WAVY = 1;
const int EFFECT_TYPE_HEAT_WAVE_HORIZONTAL = 2;
const int EFFECT_TYPE_HEAT_WAVE_VERTICAL = 3;
const int EFFECT_TYPE_FLAG = 4;

uniform float uTime;
uniform int effectType;
uniform float uSpeed;
uniform float uFrequency;
uniform float uWaveAmplitude;
uniform float uHue;
uniform float uGlow;

vec3 applyHueRotate(vec3 aColor, float aHue)
{
  float angle = radians(aHue);
  mat3 m1 = mat3(0.213, 0.213, 0.213, 0.715, 0.715, 0.715, 0.072, 0.072, 0.072);
  mat3 m2 = mat3(0.787, -0.213, -0.213, -0.715, 0.285, -0.715, -0.072, -0.072, 0.928);
  mat3 m3 = mat3(-0.213, 0.143, -0.787, -0.715, 0.140, 0.715, 0.928, -0.283, 0.072);
  mat3 m = m1 + cos(angle) * m2 + sin(angle) * m3;
  return clamp(m * aColor, 0.0, 1.0);
}

vec2 sineWave(vec2 pt)
{
  float x = 0.0;
  float y = 0.0;

  if (effectType == EFFECT_TYPE_DREAMY)
  {
    float w = 1.0 / openfl_TextureSize.y;
    float h = 1.0 / openfl_TextureSize.x;

    pt.x = floor(pt.x / h) * h;

    float offsetX = sin(pt.x * uFrequency + uTime * uSpeed) * uWaveAmplitude;

    pt.y += floor(offsetX / w) * w;
    pt.y = floor(pt.y / w) * w;

    float offsetY = sin(pt.y * (uFrequency / 2.0) + uTime * (uSpeed / 2.0)) * (uWaveAmplitude / 2.0);
    pt.x += floor(offsetY / h) * h;
  }
  else if (effectType == EFFECT_TYPE_WAVY)
  {
    float offsetY = sin(pt.x * uFrequency + uTime * uSpeed) * uWaveAmplitude;
    pt.y += offsetY;
  }
  else if (effectType == EFFECT_TYPE_HEAT_WAVE_HORIZONTAL)
  {
    x = sin(pt.x * uFrequency + uTime * uSpeed) * uWaveAmplitude;
  }
  else if (effectType == EFFECT_TYPE_HEAT_WAVE_VERTICAL)
  {
    y = sin(pt.y * uFrequency + uTime * uSpeed) * uWaveAmplitude;
  }
  else if (effectType == EFFECT_TYPE_FLAG)
  {
    y = sin(pt.y * uFrequency + 10.0 * pt.x + uTime * uSpeed) * uWaveAmplitude;
    x = sin(pt.x * uFrequency + 5.0 * pt.y + uTime * uSpeed) * uWaveAmplitude;
  }

  return vec2(pt.x + x, pt.y + y);
}

void main()
{
  vec2 uv = sineWave(openfl_TextureCoordv);
  vec4 sampleCol = texture2D(bitmap, uv);

  if (sampleCol.a <= 0.0)
  {
    gl_FragColor = sampleCol;
    return;
  }

  vec3 unpremul = sampleCol.rgb / sampleCol.a;
  unpremul = applyHueRotate(unpremul, uHue);
  unpremul = clamp(unpremul + vec3(uGlow), 0.0, 1.0);

  gl_FragColor = vec4(unpremul * sampleCol.a, sampleCol.a);
}
