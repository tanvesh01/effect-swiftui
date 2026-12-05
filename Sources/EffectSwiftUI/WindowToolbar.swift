#if os(macOS)
import SwiftUI

struct WindowToolbarProps: Decodable {
    let id: String
    let items: [Item]

    struct Item: Decodable {
        let id: String
        let placement: Placement?
        let showsByDefault: Bool?
    }
    enum Placement: String, Decodable {
        case automatic, navigation, principal, primaryAction, secondaryAction, status
        var native: ToolbarItemPlacement {
            switch self {
            case .automatic: .automatic
            case .navigation: .navigation
            case .principal: .principal
            case .primaryAction: .primaryAction
            case .secondaryAction: .secondaryAction
            case .status: .status
            }
        }
    }
}

// ForEach builds Views, not CustomizableToolbarContent. Each child needs its own native item ID.
struct WindowToolbarItems: CustomizableToolbarContent {
    let items: ArraySlice<WindowToolbarProps.Item>
    let children: [AnyView]

    var body: some CustomizableToolbarContent {
        if let item = items.first, children.indices.contains(items.startIndex) {
            ToolbarItem(id: item.id, placement: item.placement?.native ?? .automatic) { children[items.startIndex] }
                .defaultCustomization(item.showsByDefault == false ? .hidden : .visible)
            WindowToolbarItems(items: items.dropFirst(), children: children)
        }
    }
}

struct WindowChromeProps: Decodable, Equatable {
    let title: String?
    let showsTitle: Bool?
    let toolbarStyle: WindowTitleBar.Style?
    let visibility, backgroundVisibility: BarVisibility?

    enum BarVisibility: String, Decodable {
        case automatic, visible, hidden
        var native: Visibility {
            switch self { case .automatic: .automatic; case .visible: .visible; case .hidden: .hidden }
        }
    }
}

struct WindowChromeAnchor: NSViewRepresentable {
    let props: WindowChromeProps
    func makeNSView(context: Context) -> Anchor { Anchor() }
    func updateNSView(_ view: Anchor, context: Context) { view.props = props }

    final class Anchor: NSView {
        private weak var owner: NSWindow?
        private var originalTitle: String?
        private var originalStyle: NSWindow.ToolbarStyle?
        private weak var controlledToolbar: NSToolbar?
        private var originalVisibility = true
        private var claim: WindowTitleVisibility.Claim?
        var props: WindowChromeProps? {
            didSet {
                guard props != oldValue else { return }
                DispatchQueue.main.async { [weak self] in self?.apply(self?.props) }
            }
        }

        private func apply(_ value: WindowChromeProps?) {
            guard let window = owner else { return }
            if let title = value?.title {
                if originalTitle == nil { originalTitle = window.title }
                window.title = title
            } else if let originalTitle { window.title = originalTitle; self.originalTitle = nil }
            if let style = value?.toolbarStyle {
                if originalStyle == nil { originalStyle = window.toolbarStyle }
                window.toolbarStyle = style.native
            } else if let originalStyle { window.toolbarStyle = originalStyle; self.originalStyle = nil }
            if let visibility = value?.visibility, visibility != .automatic, let toolbar = window.toolbar {
                if toolbar !== controlledToolbar {
                    controlledToolbar = toolbar
                    originalVisibility = toolbar.isVisible
                }
                toolbar.isVisible = visibility == .visible
            } else if let controlledToolbar {
                controlledToolbar.isVisible = originalVisibility
                self.controlledToolbar = nil
            }
            let next: WindowTitleVisibility.Claim? = value?.showsTitle.map { $0 ? .explicitShow : .explicitHide }
            if claim != next {
                if let claim { WindowTitleVisibility.detach(claim, from: window) }
                claim = next
            }
            // Changing the toolbar style or visibility can also change the native title visibility.
            if let next { WindowTitleVisibility.attach(next, to: window) }
        }

        override func viewDidMoveToWindow() {
            super.viewDidMoveToWindow()
            guard owner !== window else { return }
            apply(nil)
            owner = nil
            // Wait until SwiftUI applies the scene's initial window style and title.
            DispatchQueue.main.async { [weak self, weak window] in
                guard let self, let window, self.window === window else { return }
                owner = window
                apply(props)
            }
        }
    }
}
#endif
