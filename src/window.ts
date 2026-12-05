import type * as View from "@effect/ui/View"
import { defineNativeContainer } from "./swiftui.js"

type ToolbarStyle = "automatic" | "expanded" | "unified" | "unifiedCompact"
type Visibility = "automatic" | "visible" | "hidden"

/** macOS only. Mount once per window. Children share the native title bar after the traffic lights. */
export const WindowTitleBar = defineNativeContainer<{ readonly toolbarStyle?: ToolbarStyle }>("EffectSwiftUI.WindowTitleBar")

/** macOS only. Wrap window content to control native chrome from the model. */
export const WindowChrome = defineNativeContainer<{
  readonly title?: string
  readonly showsTitle?: boolean
  readonly toolbarStyle?: ToolbarStyle
  readonly visibility?: Visibility
  readonly backgroundVisibility?: Visibility
}>("EffectSwiftUI.WindowChrome")

interface Item {
  readonly id: string
  readonly placement?: "automatic" | "navigation" | "principal" | "primaryAction" | "secondaryAction" | "status"
  readonly showsByDefault?: boolean
}
const windowToolbar = defineNativeContainer<{ id: string; items: Item[] }>("EffectSwiftUI.WindowToolbar")

/** macOS only. Stable toolbar and item IDs let macOS restore the user's layout. Append page content with .children(). */
export function WindowToolbar<Msg = never, R = never>(id: string, items: readonly (Item & { readonly content: View.Content<Msg, R> })[]) {
  if (!id.trim()) throw new TypeError("SwiftUI: window toolbar needs a stable ID")
  const ids = new Set<string>()
  const descriptors = items.map(({ content, ...item }) => {
    if (!item.id.trim() || ids.has(item.id.normalize())) throw new TypeError("SwiftUI: toolbar items need unique nonblank IDs")
    ids.add(item.id.normalize())
    return item
  })
  return windowToolbar<Msg>({ id, items: descriptors }).children(items.map(item => item.content))
}

const split = defineNativeContainer<{}>("EffectSwiftUI.HSplitView")
/** macOS only. Each direct child is a pane; SwiftUI owns the divider and pane widths. */
export const HSplitView = <Msg = never>() => split<Msg>({})

const subtitle = defineNativeContainer<string>("EffectSwiftUI.WindowSubtitle")
/** macOS only. Apply to the window content. Pass undefined to clear the native subtitle. */
export const WindowSubtitle = <Msg = never>(value?: string) => subtitle<Msg>(value ?? "")

/** Static host settings, loaded before the JavaScriptCore surface starts. */
export interface WindowConfiguration {
  readonly id: string
  readonly title: string
  readonly width: number
  readonly height: number
  readonly minWidth?: number
  readonly minHeight?: number
  readonly material?: boolean
  readonly appearanceMenu?: boolean
}
