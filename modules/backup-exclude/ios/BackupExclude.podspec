Pod::Spec.new do |s|
  s.name           = 'BackupExclude'
  s.version        = '1.0.0'
  s.summary        = 'Marks a folder as not to be copied into iCloud or computer backups.'
  s.description    = 'Downloaded mushaf page fonts can be fetched again, so they are kept out of backups.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.pod_target_xcconfig = { 'DEFINES_MODULE' => 'YES' }
  s.source_files = "**/*.{h,m,mm,swift,hpp,cpp}"
end
