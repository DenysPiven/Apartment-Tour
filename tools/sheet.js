// Dev helper: renders several poses into one contact sheet. Load from the browser console.
// A pose is 'top' or [x, z, yaw, pitch, y]; wrap it as { stage, pose } to switch the renovation stage first.
export async function sheet(poses, w = 400, h = 300, cols = 3) {
  const { camera, renderer, scene, world, cap, topPose } = window.tour
  renderer.setAnimationLoop(null)
  document.getElementById('sheet')?.remove()
  const out = document.createElement('canvas')
  out.id = 'sheet'
  out.width = w * cols
  out.height = h * Math.ceil(poses.length / cols)
  out.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:contain;background:#000;z-index:99'
  const c = out.getContext('2d')
  renderer.setPixelRatio(1)
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.clearViewOffset()
  for (const [i, entry] of poses.entries()) {
    const p = entry.pose ?? entry
    if (entry.stage !== undefined) {
      await world.setStage(entry.stage, { mark: entry.mark ?? false })
      world.tick(performance.now() + 60000)
    }
    const top = p === 'top'
    world.setTopView(top)
    cap.visible = top
    camera.fov = 66
    if (top) { const q = topPose(); camera.position.copy(q.position); camera.quaternion.copy(q.quaternion) }
    else { camera.position.set(p[0], p[4] ?? 1.62, p[1]); camera.rotation.set(p[3] ?? -0.1, p[2], 0, 'YXZ') }
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    world.updateMirrors(camera, !top)
    renderer.render(scene, camera)
    c.drawImage(renderer.domElement, (i % cols) * w, Math.floor(i / cols) * h)
  }
  document.body.append(out)
}
