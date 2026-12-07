import { afterEach, expect, test } from "bun:test"
import { Effect, Fiber } from "effect"
import { defineNativeService } from "../../src/service.js"

type Receive = (event: string, payload: unknown) => void
const host = globalThis as typeof globalThis & {
  __suServiceStart?: (name: string, json: string, receive: Receive) => number
  __suServiceStop?: (id: number) => void
}
afterEach(() => { delete host.__suServiceStart; delete host.__suServiceStop })

test("a service is lazy, sends one JSON request, and accepts one JSON reply", async () => {
  const calls: string[][] = []
  host.__suServiceStart = (name, json, receive) => {
    calls.push([name, json]); receive("result", '["yes",null]'); receive("error", "duplicate"); return 1
  }
  host.__suServiceStop = () => { throw new Error("already completed") }
  const call = defineNativeService<{ text: string }, (string | null)[]>("lookup")({ text: "🚆" })
  expect(calls).toEqual([])
  expect(await Effect.runPromise(call)).toEqual(["yes", null])
  expect(calls).toEqual([["lookup", '{"text":"🚆"}']])
})

test("services accept the full finite double range and use JSON's representation of signed zero", async () => {
  host.__suServiceStart = (_, json, receive) => { receive("result", json); return 1 }
  host.__suServiceStop = () => {}
  const echo = defineNativeService<number[], number[]>("echo")
  expect(await Effect.runPromise(echo([-0, Number.MAX_VALUE]))).toEqual([0, Number.MAX_VALUE])
})

test("unavailable service, host failures and malformed replies are typed failures", async () => {
  const call = defineNativeService<null, unknown>("lookup")(null)
  expect(await Effect.runPromise(Effect.flip(call))).toBeInstanceOf(Error)
  host.__suServiceStop = () => {}
  for (const [event, payload] of [["error", "denied"], ["result", "{"], ["result", 7],
    ["result", '{"number":1e400}'], ["other", "null"]] as const) {
    host.__suServiceStart = (_, __, receive) => { receive(event, payload); return 0 }
    const error = await Effect.runPromise(Effect.flip(call))
    expect(error).toBeInstanceOf(Error)
    if (event === "error") expect(error.message).toBe("denied")
  }
})

test("values JSON would drop or silently change never reach the host", async () => {
  const received: string[] = []
  host.__suServiceStart = (_, json, receive) => { received.push(json); receive("result", "null"); return 1 }
  host.__suServiceStop = () => {}
  const call = defineNativeService<unknown, null>("lookup")
  const cycle: unknown[] = []; cycle.push(cycle)
  for (const input of [undefined, [undefined], new Array(1), { x: undefined }, { x: Infinity }, NaN,
    new Map(), new Date(), { toJSON: () => true }, { [Symbol()]: true }, 1n, cycle]) {
    expect(await Effect.runPromise(Effect.flip(call(input)))).toBeInstanceOf(Error)
  }
  expect(received).toEqual([])
})

test("interruption stops the matching request without affecting a concurrent caller", async () => {
  const requests: Receive[] = [], stopped: number[] = [], results: string[] = []
  host.__suServiceStart = (_, __, receive) => requests.push(receive)
  host.__suServiceStop = id => { stopped.push(id) }
  const call = defineNativeService<null, string>("lookup")(null).pipe(Effect.tap(text => Effect.sync(() => results.push(text))))
  const first = Effect.runFork(call), second = Effect.runPromise(call)
  await Effect.runPromise(Fiber.interrupt(first))
  expect(stopped).toEqual([1])
  requests[0]("result", '"late"'); requests[1]("result", '"ok"')
  expect(await second).toBe("ok")
  expect(results).toEqual(["ok"])
})
