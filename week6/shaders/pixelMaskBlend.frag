#pragma header

uniform sampler2D uMaskTex;
uniform float uMaskEnabled;
uniform float uBypass;
uniform float uMaskAlpha;
uniform float uMaskHue;
uniform float uMaskBrightness;
uniform float uMaskTintR;
uniform float uMaskTintG;
uniform float uMaskTintB;

uniform float uCharHue;
uniform float uCharSaturation;
uniform float uCharBrightness;
uniform float uCharContrast;

uniform float uBaseL;
uniform float uBaseT;
uniform float uBaseR;
uniform float uBaseB;

uniform float uMaskL;
uniform float uMaskT;
uniform float uMaskR;
uniform float uMaskB;

const vec3 grayscaleValues = vec3(0.3098039215686275, 0.607843137254902, 0.0823529411764706);
const float e = 2.718281828459045;

vec3 applyHueRotate(vec3 aColor, float aHue)
{
  float angle = radians(aHue);
  mat3 m1 = mat3(0.213, 0.213, 0.213, 0.715, 0.715, 0.715, 0.072, 0.072, 0.072);
  mat3 m2 = mat3(0.787, -0.213, -0.213, -0.715, 0.285, -0.715, -0.072, -0.072, 0.928);
  mat3 m3 = mat3(-0.213, 0.143, -0.787, -0.715, 0.140, 0.715, 0.928, -0.283, 0.072);
  mat3 m = m1 + cos(angle) * m2 + sin(angle) * m3;
  return m * aColor;
}

vec3 applySaturation(vec3 aColor, float value)
{
  if (value > 0.0) value = value * 3.0;
  value = (1.0 + (value / 100.0));
  vec3 grayscale = vec3(dot(aColor, grayscaleValues));
  return clamp(mix(grayscale, aColor, value), 0.0, 1.0);
}

vec3 applyContrast(vec3 aColor, float value)
{
  value = (1.0 + (value / 100.0));
  if (value > 1.0)
  {
    value = (((0.00852259 * pow(e, 4.76454 * (value - 1.0))) * 1.01) - 0.0086078159) * 10.0;
    value += 1.0;
  }
  return clamp((aColor - 0.25) * value + 0.25, 0.0, 1.0);
}

vec3 applyHSBC(vec3 color, float hue, float saturation, float brightness, float contrast)
{
  color = color + (brightness / 255.0);
  color = applyHueRotate(color, hue);
  color = applyContrast(color, contrast);
  color = applySaturation(color, saturation);
  return clamp(color, 0.0, 1.0);
}

void main()
{
  vec4 baseCol = texture2D(bitmap, openfl_TextureCoordv);
  if (baseCol.a <= 0.0)
  {
    gl_FragColor = baseCol;
    return;
  }

  // Hard bypass used for game-over/death.
  if (uBypass > 0.5)
  {
    gl_FragColor = baseCol;
    return;
  }

  // Full bypass mode: when mask is disabled from script (e.g. death),
  // do not apply any shader adjustments at all.
  if (uMaskEnabled <= 0.5)
  {
    gl_FragColor = baseCol;
    return;
  }

  vec3 baseUnpremul = baseCol.rgb / baseCol.a;
  vec3 baseAdjusted = applyHSBC(baseUnpremul, uCharHue, uCharSaturation, uCharBrightness, uCharContrast);
  vec3 outColor = baseAdjusted;

  if (uMaskEnabled > 0.5)
  {
    // For mask atlases exported from the same sprite data, UVs already match.
    vec4 maskCol = texture2D(uMaskTex, openfl_TextureCoordv);
    if (maskCol.a > 0.0)
    {
      vec3 maskUnpremul = maskCol.rgb / maskCol.a;
      // Apply tint first, then hue shift, so hue changes are visible
      // even when the source mask is grayscale.
      vec3 maskTinted = clamp(maskUnpremul * vec3(uMaskTintR, uMaskTintG, uMaskTintB), 0.0, 1.0);
      vec3 maskHueAdjusted = applyHSBC(maskTinted, uMaskHue, 0.0, uMaskBrightness, 0.0);

      // Treat near-black mask pixels as "empty" so they don't darken the character.
      float maskVisible = max(maskHueAdjusted.r, max(maskHueAdjusted.g, maskHueAdjusted.b));
      float maskBlend = clamp(maskCol.a * maskVisible * uMaskAlpha, 0.0, 1.0);

      // Use mask's own color as second layer.
      outColor = mix(outColor, maskHueAdjusted, maskBlend);
    }
  }

  gl_FragColor = vec4(outColor * baseCol.a, baseCol.a);
}
