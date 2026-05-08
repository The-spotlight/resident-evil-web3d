import { Vector3 } from '@babylonjs/core/Maths/math'

export interface CollisionBox {
  min: Vector3
  max: Vector3
}

export function createCollisionBox(
  position: [number, number, number],
  size: [number, number, number]
): CollisionBox {
  const halfX = size[0] / 2
  const halfY = size[1] / 2
  const halfZ = size[2] / 2

  return {
    min: new Vector3(
      position[0] - halfX,
      position[1] - halfY,
      position[2] - halfZ
    ),
    max: new Vector3(
      position[0] + halfX,
      position[1] + halfY,
      position[2] + halfZ
    ),
  }
}

export function checkCollision(
  point: Vector3,
  radius: number,
  box: CollisionBox
): boolean {
  const closestX = Math.max(box.min.x, Math.min(point.x, box.max.x))
  const closestY = Math.max(box.min.y, Math.min(point.y, box.max.y))
  const closestZ = Math.max(box.min.z, Math.min(point.z, box.max.z))

  const dx = point.x - closestX
  const dy = point.y - closestY
  const dz = point.z - closestZ
  const distance = Math.sqrt(dx * dx + dy * dy + dz * dz)
  return distance < radius
}

export function resolveCollision(
  point: Vector3,
  radius: number,
  box: CollisionBox
): Vector3 {
  const closestX = Math.max(box.min.x, Math.min(point.x, box.max.x))
  const closestY = Math.max(box.min.y, Math.min(point.y, box.max.y))
  const closestZ = Math.max(box.min.z, Math.min(point.z, box.max.z))

  const dx = point.x - closestX
  const dy = point.y - closestY
  const dz = point.z - closestZ
  const len = Math.sqrt(dx * dx + dy * dy + dz * dz)

  let dirX = dx
  let dirY = dy
  let dirZ = dz

  if (len > 0.0001) {
    dirX /= len
    dirY /= len
    dirZ /= len
  } else {
    const centerX = (box.min.x + box.max.x) / 2
    const centerY = (box.min.y + box.max.y) / 2
    const centerZ = (box.min.z + box.max.z) / 2
    dirX = point.x - centerX
    dirY = point.y - centerY
    dirZ = point.z - centerZ
    const len2 = Math.sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ)
    if (len2 > 0.0001) {
      dirX /= len2
      dirY /= len2
      dirZ /= len2
    }
  }

  return new Vector3(
    closestX + dirX * (radius + 0.1),
    closestY + dirY * (radius + 0.1),
    closestZ + dirZ * (radius + 0.1)
  )
}
