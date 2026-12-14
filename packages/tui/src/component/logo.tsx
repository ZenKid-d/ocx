import { RGBA, TextAttributes } from "@opentui/core"
import { onAnimationTick } from "@opentui/solid"
import { For, createSignal, type JSX } from "solid-js"
import { useConfig } from "../config"
import { useTerminalDimensions } from "../util/terminal-dimensions"
import { useTheme } from "../context/theme"
import { tint } from "../theme/color"
import { go, logo } from "../logo"
import { coast, intensityAt } from "./tab-pulse"

// The wordmark lights up column by column on arrival, then a soft shine
// crosses it every few seconds. Both are skipped when animations are off.
const ENTRANCE = 420
const COLUMN_STAGGER = 7
const SHINE_PERIOD = 5200
const SHINE_DURATION = 1300
const TICK_FPS = 24

export function Logo() {
  const theme = useTheme()
  const config = useConfig().data
  const dimensions = useTerminalDimensions()
  const animated = () => config.animations ?? true
  const [elapsed, setElapsed] = createSignal(0)
  let startedAt: number | undefined

  onAnimationTick(
    () => (animated() ? 1000 / TICK_FPS : undefined),
    (_deltaTime, _ticks, now) => {
      startedAt ??= now
      setElapsed(now - startedAt)
    },
  )

  const shineFront = (width: number) => {
    if (!animated()) return undefined
    const phase = elapsed() % SHINE_PERIOD
    if (phase > SHINE_DURATION) return undefined
    return -6 + coast(phase / SHINE_DURATION) * (width + 16)
  }

  const renderLine = (line: string, fg: RGBA, bold: boolean, column: number, width: number): JSX.Element[] => {
    const shadow = tint(theme.background.base, fg, 0.25)
    const attrs = bold ? TextAttributes.BOLD : undefined
    const front = shineFront(width)
    return Array.from(line).map((char, offset) => {
      const index = column + offset
      const entrance = animated() ? Math.max(0.001, Math.min(1, (elapsed() - offset * COLUMN_STAGGER) / ENTRANCE)) : 1
      const shine = front === undefined ? 0 : intensityAt(index, front, 4, 14) * 0.55
      const lit = Math.min(1, entrance + shine)
      const isShadow = char === "_" || char === "^" || char === "~" || char === ","
      const base = isShadow ? shadow : fg
      const color = lit >= 1 ? base : tint(theme.background.base, base, lit)
      if (char === "_") {
        return (
          <text fg={fg} bg={color} attributes={attrs} selectable={false}>
            {" "}
          </text>
        )
      }
      if (char === "^") {
        return (
          <text fg={fg} bg={color} attributes={attrs} selectable={false}>
            ▀
          </text>
        )
      }
      if (char === "~" || char === ",") {
        return (
          <text fg={color} attributes={attrs} selectable={false}>
            {char === "~" ? "▀" : "▄"}
          </text>
        )
      }
      return (
        <text fg={color} attributes={attrs} selectable={false}>
          {char}
        </text>
      )
    })
  }

  return (
    <box>
      {dimensions().height < 12 ? null : dimensions().width < 22 ? (
        <For each={go.right.slice(1)}>
          {(line) => <box flexDirection="row">{renderLine(line, theme.text.base, true, 0, 4)}</box>}
        </For>
      ) : dimensions().width < 44 ? (
        <>
          <For each={logo.left.slice(1)}>
            {(line) => <box flexDirection="row">{renderLine(line, theme.text.muted, false, 0, 11)}</box>}
          </For>
          <For each={logo.right}>
            {(line) => <box flexDirection="row">{renderLine(line, theme.text.base, true, 0, 5)}</box>}
          </For>
        </>
      ) : (
        <For each={logo.left}>
          {(line, index) => (
            <box flexDirection="row" gap={1}>
              <box flexDirection="row">{renderLine(line, theme.text.muted, false, 0, 17)}</box>
              <box flexDirection="row">{renderLine(logo.right[index()] ?? "", theme.text.base, true, 12, 17)}</box>
            </box>
          )}
        </For>
      )}
    </box>
  )
}
