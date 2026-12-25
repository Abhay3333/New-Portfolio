import * as THREE from 'three'

export function random(seed = 42) {
  let s = seed >>> 0
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

export function box(w, h, d, material, x = 0, y = 0, z = 0, shadow = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = shadow
  mesh.receiveShadow = shadow
  return mesh
}

export function cylinder(top, bottom, depth, material, x, y, z, segments = 20) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, depth, segments), material)
  mesh.position.set(x, y, z)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

export function sphere(radius, material, x, y, z, segments = 12) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, segments, 8), material)
  mesh.position.set(x, y, z)
  return mesh
}

export function disposeTree(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set()
  root.traverse(obj => {
    if (obj.geometry) geometries.add(obj.geometry)
    if (obj.material) for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) materials.add(mat)
  })
  for (const mat of materials) {
    for (const value of Object.values(mat)) if (value?.isTexture) textures.add(value)
    mat.dispose()
  }
  for (const geo of geometries) geo.dispose()
  for (const tex of textures) tex.dispose()
}

