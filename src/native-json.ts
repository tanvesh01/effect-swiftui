/** Serialize plain JSON without silently dropping fields or substituting toJSON results. */
export function encodeNativeJSON(input: unknown, message: string): string {
  return JSON.stringify(input, function(key, value: unknown) {
    // stringify runs toJSON before the replacer. Only accept the original data value.
    if (Object.getOwnPropertyDescriptor(this, key)?.value === value) {
      if (value === null || typeof value === "boolean" || typeof value === "string" ||
        typeof value === "number" && Number.isFinite(value)) return value
      if (Array.isArray(value)) {
        // Dense indices plus length; reject extra fields that JSON would omit.
        if (Reflect.ownKeys(value).length === value.length + 1) return value
      } else if (typeof value === "object") {
        const proto = Object.getPrototypeOf(value)
        if ((proto === null || proto === Object.prototype) &&
          Reflect.ownKeys(value).length === Object.keys(value).length) return value
      }
    }
    throw new TypeError(message)
  })
}
