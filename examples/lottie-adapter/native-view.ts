import * as Schema from "effect/Schema"

export const name = "Voyage"
export const props = Schema.Struct({ source: Schema.String, play: Schema.Boolean })
export const event = Schema.Struct({ finished: Schema.Boolean })
