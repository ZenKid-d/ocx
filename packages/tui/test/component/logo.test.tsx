/** @jsxImportSource @opentui/solid */
import { testRender } from "@opentui/solid"
import { ManualClock } from "@opentui/core/testing"
import { expect, test } from "bun:test"
import { ConfigProvider, type Info } from "../../src/config"
import { Logo } from "../../src/component/logo"
import { ThemeProvider } from "../../src/context/theme"
import { emptyThemeSource, tmpdir } from "../fixture/fixture"
import { TestTuiContexts } from "../fixture/tui-environment"
import { createTuiResolvedConfig } from "../fixture/tui-runtime"
import { countTickers } from "../fixture/animation-ticks"

async function render(settings: Info, clock?: ManualClock, width = 80, height = 24) {
  await using temporary = await tmpdir()
  return testRender(
    () => (
      <TestTuiContexts paths={{ state: temporary.path }}>
        <ConfigProvider
          config={createTuiResolvedConfig(settings)}
          service={{ get: async () => settings, update: async (update) => (update(settings), settings) }}
        >
          <ThemeProvider mode="dark" source={emptyThemeSource}>
            <box width="100%" height="100%">
              <Logo />
            </box>
          </ThemeProvider>
        </ConfigProvider>
      </TestTuiContexts>
    ),
    { width, height, clock, maxFps: Number.POSITIVE_INFINITY },
  )
}

test("draws the ocx wordmark", async () => {
  const app = await render({ animations: false })
  try {
    await app.renderOnce()
    const frame = app.captureCharFrame()
    expect(frame).toContain("█▀▀█ █▀▀▀")
    expect(frame).toContain("█▄ ▄█")
  } finally {
    app.renderer.destroy()
  }
})

test("registers no animation ticker when animations are off", async () => {
  using tickers = countTickers()
  const app = await render({ animations: false })
  try {
    await app.renderOnce()
    expect(tickers()).toBe(0)
  } finally {
    app.renderer.destroy()
  }
})

test("ticks the shared animation clock only while animations are on", async () => {
  using tickers = countTickers()
  const clock = new ManualClock()
  const app = await render({ animations: true }, clock)
  try {
    await app.renderOnce()
    expect(tickers()).toBeGreaterThan(0)
  } finally {
    app.renderer.destroy()
    expect(tickers()).toBe(0)
  }
})
