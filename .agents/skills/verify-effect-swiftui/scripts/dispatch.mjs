import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import * as NodeHttpClient from '@effect/platform-node/NodeHttpClient'
import { Effect } from 'effect'
import { McpClient, McpProtocol } from 'effect/ai'

const [journey, port, pid, out] = process.argv.slice(2)
const counter = journey === 'counter'
const root = counter ? 'App' : 'TravelNotebook'
const field = counter ? 'count' : 'documentID'
const ax = (action, ...args) => execFileSync(join(import.meta.dirname, 'ax.swift'), [action, pid, ...args], { stdio: 'inherit' })

await Effect.runPromise(Effect.scoped(Effect.gen(function* () {
  const transport = yield* McpClient.http({ url: `http://127.0.0.1:${port}/mcp`, protocol: McpProtocol.v2025_11_25 }).pipe(Effect.provide(NodeHttpClient.layerNodeHttp))
  const client = yield* McpClient.make({ name: 'verify-effect-swiftui', version: '1' }).pipe(Effect.provideService(McpClient.Transport, transport))
  const tools = new Map((yield* client.listTools()).map(t => [t.name, t]))
  const call = Effect.fn(function* (name, args) {
    const reply = yield* client.callTool({ tool: tools.get(name), arguments: args })
    assert.ok(!reply.isError, `${name}: ${JSON.stringify(reply.content)}`)
    return reply.structuredContent.result
  })

  let connected
  do {
    yield* Effect.sleep('100 millis')
    const sessions = (yield* call('list_sessions', {})).filter(s => s.connected)
    assert.ok(sessions.length <= 1, 'Unexpected second app on isolated server')
    connected = sessions.find(s => s.app === root && s.controllable)
  } while (!connected)
  const { session } = connected
  const instance = (yield* call('list_instances', { session })).find(i => i.path === `/${root}`)?.instance
  assert.notEqual(instance, undefined, `Missing /${root}`)
  const target = { session, instance }
  const state = expected => Effect.map(call('get_state', { ...target, path: ['model', field] }), value => {
    assert.equal(value, expected); console.log(`/${root} model.${field} = ${JSON.stringify(value)}`)
  })
  const dispatch = Effect.fn(function* (message, expected, role, text) {
    assert.equal((yield* call('dispatch', { ...target, messages: [message] })).applied, 1)
    console.log('Applied', JSON.stringify(message))
    yield* state(expected)
    ax('wait', role, text)
  })
  yield* state(counter ? 0 : 'alpine-trip')
  if (counter) {
    yield* dispatch({ _tag: 'Count' }, 1, 'AXButton', 'Count: 1')
  } else {
    yield* dispatch({ _tag: 'OpenedDocument', documentID: 'naples' }, 'naples', 'AXStaticText', 'I still have the paper bag from that first sfogliatella.')
    ax('shot', join(out, 'queue.png'))
    yield* dispatch({ _tag: 'OpenedInboxNote', documentID: 'hut-reply' }, 'hut-reply', 'AXStaticText', 'Ask which nights still have two bunks together.')
  }
})).pipe(Effect.timeout('30 seconds')))
