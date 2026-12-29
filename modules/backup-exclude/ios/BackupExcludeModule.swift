import ExpoModulesCore
import Network

/// Two things the JavaScript side cannot find out or do on its own:
/// keep downloaded files out of the person's iCloud backup, and tell
/// whether the phone is in Low Data Mode.
public class BackupExcludeModule: Module {
  private let monitor = NWPathMonitor()
  private var constrained = false

  public func definition() -> ModuleDefinition {
    Name("BackupExclude")

    OnCreate {
      self.monitor.pathUpdateHandler = { [weak self] path in
        self?.constrained = path.isConstrained
      }
      self.monitor.start(queue: DispatchQueue.global(qos: .utility))
    }

    OnDestroy {
      self.monitor.cancel()
    }

    Function("exclude") { (uri: String) -> Bool in
      guard var url = URL(string: uri) else { return false }
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      do {
        try url.setResourceValues(values)
        return true
      } catch {
        return false
      }
    }

    Function("lowData") { () -> Bool in
      return self.constrained
    }
  }
}
