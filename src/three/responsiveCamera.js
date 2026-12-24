export function updateResponsiveCamera(camera, container, baseFov = 42, maxFov = 72) {
  const w = container.clientWidth || 1;
  const h = container.clientHeight || 1;
  const aspect = w / h;
  camera.aspect = aspect;
  camera.fov = aspect < 0.85 ? Math.min(maxFov, baseFov / Math.max(aspect * 1.15, 0.58)) : baseFov;
  camera.updateProjectionMatrix();
}
