// Shared clear-golden-hour settings for the R3F scene and its native fallback.
// Keep atmospheric glare outside the viewing cone and haze beyond the clearing.
export const frontierLighting = Object.freeze({
  sunPosition: Object.freeze([145, 26, -65]),
  turbidity: 3.2,
  rayleigh: 2.2,
  mieCoefficient: .0028,
  mieDirectionalG: .9,
  fogColor: '#c59471',
  fogNear: 45,
  fogFar: 225,
  environmentIntensity: .45,
  exposure: .88,
  sunIntensity: 2.5,
  hemisphereIntensity: .95,
  fillIntensity: .65,
})
