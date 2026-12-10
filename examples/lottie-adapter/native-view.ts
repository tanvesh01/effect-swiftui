import * as Schema from "effect/Schema"

export const name = "Voyage"
export const props = Schema.Struct({ source: Schema.String, play: Schema.Boolean,
  fromFrame: Schema.Number, toFrame: Schema.Number, loop: Schema.Boolean, fullBleed: Schema.Boolean })
export const event = Schema.Struct({ finished: Schema.Boolean })
