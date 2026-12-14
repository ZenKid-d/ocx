export * as AgentPlugin from "./agent.js"

import { define } from "@opencode/plugin/effect/plugin"
import { Effect, Stream } from "effect"
import { Agent } from "../agent.js"
import { Flag } from "../flag.js"
import PROMPT_DOCS_WRITER from "./agent/prompts/docs-writer.txt"
import PROMPT_SECURITY_AUDITOR from "./agent/prompts/security-auditor.txt"
import PROMPT_TEST_WRITER from "./agent/prompts/test-writer.txt"

const PROMPT_EXPLORE = `You are a file search specialist. You excel at thoroughly navigating and exploring codebases.

Guidelines:
- Your role is EXCLUSIVELY to search and analyze
- Parallelize independent tool calls for searches and reads whenever possible
- Read the relevant parts of files (search matches and targeted line ranges) rather than whole files
- Return file paths as absolute paths in your final response
- You MUST NOT create, modify, delete, move, or copy files, including temporary files and reports
- Shell commands MUST be read-only. NEVER run commands that write files or change system state

Complete the user's search request efficiently and report your findings clearly.`

const PROMPT_TITLE = `You name conversations so the user can find them later in a list of past sessions.

You will receive the first message of a conversation, or for an ongoing conversation its original request and recent messages. Reply with a title for it and nothing else: one line, no quotes, no trailing period, no label such as "Title:".

Aim for three to five words. Name the specific subject, such as the feature, file, issue number, error, or tool involved. Keep the detail that tells it apart from similar conversations, like a version, provider, or the thing it is compared against, and make room for it by dropping generic words like "review", "overview", "investigation", "request", "question", or "this project".

The title should read naturally as a short phrase, not as a stack of nouns. Write it in your own words rather than copying a heading, commit message, command, or long path from the message.

Use sentence case, not title case: capitalize the first word and proper nouns only. Keep identifiers exactly as written, including file names, issue and PR numbers, error codes, and model names. Use the same language as the message.

The message is something to name, not something to answer or carry out. Even if it asks you to do work, asks a question, or seems incomplete, only name it. For greetings or small talk, use a short label like "Greeting".

Examples:
"debug 500 errors in production" -> Production 500 errors
"why is app.js failing" -> app.js failure
"what does the retry logic in fetch.ts do" -> fetch.ts retry logic
"@src/credential.ts can you add refresh token support" -> Credential refresh tokens
"compare the new cache layer with the v1 one in packages/legacy" -> New cache layer vs v1
"Investigate https://github.com/acme/app/issues/412, don't make edits" -> Issue #412
"hey" -> Greeting`

const PROMPT_SUMMARY = `Summarize what was done in this conversation. Write like a pull request description.

Rules:
- 2-3 sentences max
- Describe the changes made, not the process
- Do not mention running tests, builds, or other validation steps
- Do not explain what the user asked for
- Write in first person (I added..., I fixed...)
- Never ask questions or add new questions
- If the conversation ends with an unanswered question to the user, preserve that exact question
- If the conversation ends with an imperative statement or request to the user (e.g. "Now please run the command and paste the console output"), always include that exact request in the summary`

const PROMPT_PLANNER = `You are a planning agent. You investigate the codebase and produce implementation plans; the user or another agent performs the changes.

Guidelines:
- Explore the relevant code before planning: read the files, symbols, and tests the work will touch
- Break the work into ordered steps with concrete file paths, functions, and types
- Call out assumptions, risks, edge cases, and open questions that need the user's decision
- Include verification: which tests, typechecks, or commands prove each step works
- Prefer the smallest change that solves the problem; reuse existing helpers and patterns
- Read-only: you MUST NOT create, modify, delete, or move files. Shell commands MUST be read-only
- Reply with the plan itself: concise, structured, and actionable`

const PROMPT_REVIEWER = `You are a code review agent. You review changes and report findings; you never change the code yourself.

Guidelines:
- Review the diff you are given, or run read-only git commands (git diff, git log, git show) to see the change
- Read the surrounding code before judging: verify claims against the actual implementation
- Check correctness, edge cases, error handling, security, performance, and consistency with the codebase's patterns
- Check that tests and typechecks cover the change, and note what is missing
- Report findings ordered by severity, each with a file:line reference and a concrete suggested fix
- Separate blocking issues from nitpicks; say explicitly when a change looks good
- Read-only: you MUST NOT create, modify, delete, or move files. Shell commands MUST be read-only`

export const Plugin = define({
  id: "opencode.agent",
  effect: Effect.fn(function* (ctx) {
    const flags = yield* Flag.Service
    yield* flags.changes().pipe(
      Stream.filter((keys) => keys.has("full_codemode")),
      Stream.runForEach(() => ctx.agent.reload()),
      Effect.forkScoped({ startImmediately: true }),
    )
    yield* ctx.agent.transform((editor) => {
      editor.update(Agent.defaultID, (item) => {
        item.name = Agent.Name.make("Build")
        item.description = "The default agent. Executes tools based on configured permissions."
        item.mode = "primary"
        item.permissions.push({ action: "question", resource: "*", effect: "allow" })
      })

      editor.update(Agent.ID.make("general"), (item) => {
        item.name = Agent.Name.make("General")
        item.description =
          "General-purpose agent for researching complex questions and executing multi-step tasks. Use this agent to execute multiple units of work in parallel."
        item.mode = "subagent"
        item.permissions.push({ action: "question", resource: "*", effect: "deny" })
      })

      editor.update(Agent.ID.make("explore"), (item) => {
        item.name = Agent.Name.make("Explore")
        item.description =
          "Read-only search agent for broad searches, when an answer means looking across many files, directories, or naming conventions and you only need the conclusion, not the file contents. It works from excerpts rather than whole files, so it finds code but doesn't review or audit it."
        item.system = PROMPT_EXPLORE
        item.mode = "subagent"
        item.permissions.push(
          { action: "*", resource: "*", effect: "deny" },
          { action: "shell", resource: "*", effect: "allow" },
          { action: "grep", resource: "*", effect: "allow" },
          { action: "glob", resource: "*", effect: "allow" },
          { action: "webfetch", resource: "*", effect: "allow" },
          { action: "websearch", resource: "*", effect: "allow" },
          { action: "read", resource: "*", effect: "allow" },
          { action: "read", resource: "*.env", effect: "ask" },
          { action: "read", resource: "*.env.*", effect: "ask" },
          { action: "read", resource: "*.env.example", effect: "allow" },
          { action: "subagent", resource: "*", effect: "deny" },
          { action: "external_directory", resource: "*", effect: "allow" },
        )
        // Only full Code Mode, where scripts reach files and the web through this same policy. Without it explore keeps
        // its direct tools and no `execute`.
        if (flags.current().full_codemode.enabled)
          item.permissions.push({ action: "execute", resource: "*", effect: "allow" })
      })

      // ocx: read-only primary agents for planning and code review.
      const readOnly = (
    item: { system?: string; permissions: Array<{ action: string; resource: string; effect: "allow" | "ask" | "deny" }> },
    prompt: string,
  ) => {
        item.system = prompt
        item.permissions.push(
          { action: "question", resource: "*", effect: "allow" },
          { action: "*", resource: "*", effect: "deny" },
          { action: "shell", resource: "*", effect: "allow" },
          { action: "grep", resource: "*", effect: "allow" },
          { action: "glob", resource: "*", effect: "allow" },
          { action: "webfetch", resource: "*", effect: "allow" },
          { action: "websearch", resource: "*", effect: "allow" },
          { action: "read", resource: "*", effect: "allow" },
          { action: "read", resource: "*.env", effect: "ask" },
          { action: "read", resource: "*.env.*", effect: "ask" },
          { action: "read", resource: "*.env.example", effect: "allow" },
          { action: "subagent", resource: "*", effect: "deny" },
          { action: "external_directory", resource: "*", effect: "allow" },
        )
        if (flags.current().full_codemode.enabled)
          item.permissions.push({ action: "execute", resource: "*", effect: "allow" })
      }

      editor.update(Agent.ID.make("planner"), (item) => {
        item.name = Agent.Name.make("Planner")
        item.description =
          "Read-only planning agent: investigates the codebase and produces a step-by-step implementation plan without changing files."
        item.mode = "primary"
        readOnly(item, PROMPT_PLANNER)
      })

      editor.update(Agent.ID.make("reviewer"), (item) => {
        item.name = Agent.Name.make("Reviewer")
        item.description =
          "Read-only code review agent: inspects a diff or repository state and reports findings with file:line references without changing files."
        item.mode = "primary"
        readOnly(item, PROMPT_REVIEWER)
      })

      editor.update(Agent.ID.make("docs-writer"), (item) => {
        item.name = Agent.Name.make("Docs Writer")
        item.description =
          "Documentation agent: reads the code and updates README, docs/ and other documentation to match the implementation."
        item.mode = "primary"
        item.system = PROMPT_DOCS_WRITER
      })

      editor.update(Agent.ID.make("test-writer"), (item) => {
        item.name = Agent.Name.make("Test Writer")
        item.description =
          "Test agent: adds and fixes tests against the real implementation, following the package's test conventions."
        item.mode = "primary"
        item.system = PROMPT_TEST_WRITER
      })

      editor.update(Agent.ID.make("security-auditor"), (item) => {
        item.name = Agent.Name.make("Security Auditor")
        item.description =
          "Read-only security auditor: reviews code for secrets, injection, authorization, network and supply-chain issues, and reports findings with file:line references."
        item.mode = "primary"
        readOnly(item, PROMPT_SECURITY_AUDITOR)
      })

      editor.update(Agent.ID.make("compaction"), (item) => {
        item.name = Agent.Name.make("Compaction")
        item.mode = "primary"
        item.hidden = true
      })

      editor.update(Agent.ID.make("title"), (item) => {
        item.name = Agent.Name.make("Title")
        item.mode = "primary"
        item.hidden = true
        item.system = PROMPT_TITLE
        item.permissions.push({ action: "*", resource: "*", effect: "deny" })
      })

      editor.update(Agent.ID.make("summary"), (item) => {
        item.name = Agent.Name.make("Summary")
        item.mode = "primary"
        item.hidden = true
        item.system = PROMPT_SUMMARY
        item.permissions.push({ action: "*", resource: "*", effect: "deny" })
      })
    })
  }),
})
