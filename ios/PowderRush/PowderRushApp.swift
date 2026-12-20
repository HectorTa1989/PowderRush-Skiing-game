import SwiftUI
import WebKit

@main
struct PowderRushApp: App {
    var body: some Scene {
        WindowGroup {
            GameView().ignoresSafeArea()
                .statusBarHidden()
        }
    }
}

struct GameView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.mediaTypesRequiringUserActionForPlayback = []
        let view = WKWebView(frame: .zero, configuration: config)
        view.isOpaque = false
        view.backgroundColor = UIColor(red: 7/255, green: 22/255, blue: 48/255, alpha: 1)
        view.scrollView.isScrollEnabled = false
        view.scrollView.bounces = false
        context.coordinator.observe(view)
        if let url = Bundle.main.url(forResource: "index", withExtension: "html") {
            view.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
        }
        return view
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
    func makeCoordinator() -> Coordinator { Coordinator() }
    final class Coordinator {
        private var observer: NSObjectProtocol?
        func observe(_ view: WKWebView) {
            observer = NotificationCenter.default.addObserver(
                forName: UIApplication.willResignActiveNotification, object: nil, queue: .main
            ) { [weak view] _ in
                view?.evaluateJavaScript("window.dispatchEvent(new Event('powder-pause'))")
            }
        }
        deinit {
            if let observer = observer { NotificationCenter.default.removeObserver(observer) }
        }
    }
}
