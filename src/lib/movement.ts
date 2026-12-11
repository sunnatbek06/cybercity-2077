export type MoveAction = 'forward' | 'back' | 'left' | 'right' | 'up' | 'down' | 'boost'

export const touchMovement = new Set<MoveAction>()

export function setTouchMovement(action: MoveAction, pressed: boolean) {
  if (pressed) touchMovement.add(action)
  else touchMovement.delete(action)
}
