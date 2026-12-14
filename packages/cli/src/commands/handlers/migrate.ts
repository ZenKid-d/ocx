import { Effect, Option, Schema } from "effect"
import { OpenCode, type SessionInfo } from "@opencode/client"
import fs from "node:fs/promises"
import os from "node:os"
import path from "node:path"
import { Commands } from "../commands"
import { Runtime } from "../../framework/runtime"
import { ServerConnection } from "../../services/server-connection"
import { Service } from "@opencode/client/effect/service"

const registration = Schema.Struct({
  url: Schema.String,
  password: Schema.optional(Schema.String),
})

type Client = ReturnType<typeof OpenCode.make>

export default Runtime.handler(
  Commands.commands.migrate,
  Effect.fn("cli.migrate")(function* (input) {
    const from = Option.getOrUndefined(input.from)
    const override = Option.getOrUndefined(input.directory)
    const directory = override === undefined ? undefined : path.resolve(override)
    const dryRun = input.dryRun

    const source = yield* sourceClient(from)
    const server = yield* ServerConnection.resolve()
    const target = OpenCode.make({ baseUrl: server.endpoint.url, headers: Service.headers(server.endpoint) })

    const existing = new Set<string>()
    for (const session of yield* listSessions(target)) existing.add(String(session.id))

    const sessions = yield* listSessions(source.client)
    // Parents must be imported before their children.
    const ordered = sessions.toSorted((a, b) => Number(Boolean(a.parentID)) - Number(Boolean(b.parentID)))
    let imported = 0
    let skipped = 0
    const failed: string[] = []

    for (const session of ordered) {
      const id = String(session.id)
      if (existing.has(id)) {
        skipped++
        continue
      }
      if (dryRun) {
        imported++
        process.stdout.write(`would import ${id}: ${session.title ?? "(untitled)"}\n`)
        continue
      }
      const result = yield* Effect.tryPromise({
        try: async () => {
          const exported = await source.client.experimental.session.export({ sessionID: id })
          await target.experimental.session.import({
            info: exported.info,
            messages: exported.messages,
            location: directory === undefined ? exported.info.location : { directory },
          })
        },
        catch: (cause) => cause,
      }).pipe(
        Effect.as(true),
        Effect.catch((error) => {
          failed.push(`${id}: ${error instanceof Error ? error.message : String(error)}`)
          return Effect.succeed(false)
        }),
      )
      if (result) imported++
    }

    process.stdout.write(
      [
        dryRun ? "Dry run: nothing was written." : "",
        `Source: ${source.url}`,
        `Target: ${server.endpoint.url} (${directory ?? "each session's own directory"})`,
        `Sessions found: ${sessions.length}`,
        `${dryRun ? "Would import" : "Imported"}: ${imported}`,
        `Already present: ${skipped}`,
        failed.length > 0 ? `Failed: ${failed.length}` : "",
        ...failed.slice(0, 20).map((line) => `  ${line}`),
      ]
        .filter(Boolean)
        .join("\n") + "\n",
    )
    if (failed.length > 0) return yield* Effect.fail(new Error(`${failed.length} session(s) could not be imported`))
  }),
)

/** The running OpenCode service to read from: an explicit URL or a state directory with its registration. */
const sourceClient = Effect.fn("cli.migrate.source")(function* (from: string | undefined) {
  const explicit = from && URL.canParse(from) ? new URL(from) : undefined
  const directory = explicit ? undefined : path.resolve(from ?? path.join(os.homedir(), ".local", "state", "opencode"))
  const endpoint: { url: string; password?: string } = explicit
    ? { url: explicit.toString(), password: process.env.OPENCODE_SOURCE_PASSWORD }
    : yield* Effect.tryPromise({
        try: () => readRegistration(directory!),
        catch: (cause) =>
          new Error(
            `Could not find a running OpenCode service in ${directory}: ${
              cause instanceof Error ? cause.message : String(cause)
            }. Pass --from <url> or --from <state-dir>.`,
          ),
      })
  const headers = endpoint.password
    ? { Authorization: `Basic ${btoa(`opencode:${endpoint.password}`)}` }
    : undefined
  return { client: OpenCode.make({ baseUrl: endpoint.url, headers }), url: endpoint.url }
})

async function readRegistration(directory: string) {
  const entries = await fs.readdir(directory).catch(() => [] as string[])
  const files = entries.filter((entry) => entry === "service.json" || /^service-.+\.json$/.test(entry)).sort()
  for (const file of files) {
    const text = await fs.readFile(path.join(directory, file), "utf8").catch(() => undefined)
    if (!text) continue
    const parsed = Schema.decodeUnknownOption(Schema.fromJsonString(registration))(text)
    if (parsed._tag === "Some") return { url: parsed.value.url, password: parsed.value.password }
  }
  throw new Error("no service registration found")
}

const listSessions = Effect.fn("cli.migrate.list")(function* (client: Client) {
  const sessions: SessionInfo[] = []
  let cursor: string | undefined
  for (let page = 0; page < 100; page++) {
    const result = yield* Effect.tryPromise({
      try: () => client.session.list({ limit: 200, cursor }),
      catch: (cause) => cause,
    })
    sessions.push(...result.data)
    cursor = result.cursor.next ?? undefined
    if (!cursor) break
  }
  return sessions
})
