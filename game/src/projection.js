// projection.js — a tiny chase-camera projector. The camera rides behind and
// above the mail plane; every world point becomes a screen point + scale.

export function makeCamera(plane, shake = 0, time = 0, cockpit = false) {
  const h = plane.heading;
  const fwd = { x: Math.sin(h), z: Math.cos(h) };
  const cam = cockpit
    ? { x: plane.x + fwd.x * 8, y: plane.y + 7, z: plane.z + fwd.z * 8 }
    : { x: plane.x - fwd.x * 46, y: plane.y + 17, z: plane.z - fwd.z * 46 };
  // camera pitch: look slightly down the flight path, lean with the plane
  const pitch = (cockpit ? -0.02 : -0.085) + plane.pitch * (cockpit ? 0.8 : 0.38);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const F = { x: fwd.x * cp, y: sp, z: fwd.z * cp };          // forward
  const R = { x: Math.cos(h), y: 0, z: -Math.sin(h) };        // right
  const U = {                                                  // up = F x R (x east, y up, z north)
    x: F.y * R.z - F.z * R.y,
    y: F.z * R.x - F.x * R.z,
    z: F.x * R.y - F.y * R.x,
  };
  const focal = 780;
  const shakeX = shake ? Math.sin(time * 47) * shake * 7 : 0;
  const shakeY = shake ? Math.cos(time * 39) * shake * 6 : 0;
  return {
    cam, heading: h, pitch,
    project(x, y, z) {
      const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
      const cz = dx * F.x + dy * F.y + dz * F.z;
      if (cz < 3) return null;
      const cx = dx * R.x + dy * R.y + dz * R.z;
      const cy = dx * U.x + dy * U.y + dz * U.z;
      return {
        x: 640 + (cx / cz) * focal + shakeX,
        y: 408 - (cy / cz) * focal + shakeY,
        s: focal / cz, dist: cz,
      };
    },
  };
}
