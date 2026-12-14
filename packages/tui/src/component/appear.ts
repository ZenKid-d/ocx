import { createSignal } from "solid-js"
import { onAnimationTick } from "@opentui/solid"
import { useConfig } from "../config"

/**
 * Progress of an entrance animation, from 0 to 1 over `duration` ms.
 * Immediately 1 when animations are disabled.
 */
export function useAppear(duration = 150) {
  const config = useConfig().data
  const animated = () => config.animations ?? true
  const [progress, setProgress] = createSignal(animated() ? 0 : 1)
  let startedAt: number | undefined
  onAnimationTick(
    () => (animated() && progress() < 1 ? 60 : undefined),
    (_deltaTime, _ticks, now) => {
      startedAt ??= now
      const value = Math.min(1, (now - startedAt) / duration)
      setProgress(value)
    },
  )
  return progress
}
