import * as Schema from "effect/Schema"

export const name = "UniquePorts"
export const input = Schema.Struct({ visits: Schema.Array(Schema.String) })
export const output = Schema.Struct({ ports: Schema.Array(Schema.String) })
