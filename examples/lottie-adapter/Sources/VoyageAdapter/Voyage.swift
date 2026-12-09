import Lottie
import SwiftUI

@MainActor
func makeVoyage(_ props: VoyageProps, emit: @escaping @MainActor (VoyageEvent) -> Void) -> some View {
    LottieView { try LottieAnimation.from(data: Data(props.source.utf8)) }
        .reloadAnimationTrigger(props.source)
        .resizable()
        .configure(\.contentMode, to: props.fullBleed ? .scaleAspectFill : .scaleAspectFit)
        .playbackMode(props.play
            ? .playing(.fromFrame(props.fromFrame, toFrame: props.toFrame, loopMode: props.loop ? .loop : .playOnce))
            : .paused(at: .frame(props.fromFrame)))
        .animationDidFinish { completed in
            if completed { emit(VoyageEvent(finished: true)) }
        }
        .clipped()
        .ignoresSafeArea(.container, edges: props.fullBleed ? .all : [])
}
