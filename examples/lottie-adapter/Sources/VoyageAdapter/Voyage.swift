import Lottie
import SwiftUI

@MainActor
func makeVoyage(_ props: VoyageProps, emit: @escaping @MainActor (VoyageEvent) -> Void) -> some View {
    LottieView { try LottieAnimation.from(data: Data(props.source.utf8)) }
        .reloadAnimationTrigger(props.source)
        .playbackMode(props.play ? .playing(.fromProgress(0, toProgress: 1, loopMode: .playOnce)) : .paused(at: .progress(0)))
        .animationDidFinish { completed in
            if completed { emit(VoyageEvent(finished: true)) }
        }
        .frame(width: 254, height: 304)
}
