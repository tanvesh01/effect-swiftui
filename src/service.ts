import { Effect } from "effect"
import { encodeNativeJSON } from "./native-json.js"

type ServiceBridge = {
  __suServiceStart(name: string, input: string, receive: (event: string, payload: string) => void): number
  __suServiceStop(id: number): void
}
const host = globalThis as typeof globalThis & Partial<ServiceBridge>

function checkNumber(_: string, value: unknown): unknown {
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw new TypeError("Native service number is outside the supported JSON range")
  }
  return value
}

const asError = (cause: unknown): Error => cause instanceof Error ? cause : new Error(String(cause))

/** Calls the service registered under `name` on this surface. Interrupting the Effect cancels its Swift task. */
export function defineNativeService<Input, Output>(name: string): (input: Input) => Effect.Effect<Output, Error> {
  return input => Effect.callback(resume => {
    const { __suServiceStart: start, __suServiceStop: stop } = host
    if (!start || !stop) return resume(Effect.fail(new Error(`Native service unavailable: ${name}`)))
    let pending = true
    try {
      const json = encodeNativeJSON(input, "Native service input must be plain JSON data")
      const id = start(name, json, (event, payload) => {
        if (!pending) return
        pending = false
        if (event === "error" && typeof payload === "string") return resume(Effect.fail(new Error(payload)))
        if (event !== "result" || typeof payload !== "string") return resume(Effect.fail(new Error("Invalid native service response")))
        try {
          resume(Effect.succeed(JSON.parse(payload, checkNumber) as Output))
        } catch (cause) { resume(Effect.fail(asError(cause))) }
      })
      return Effect.sync(() => {
        if (!pending) return
        pending = false
        stop(id)
      })
    } catch (cause) { resume(Effect.fail(asError(cause))) }
  })
}
