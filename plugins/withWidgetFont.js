// Puts a font inside the widget extension, so the widget can set surah names
// in the mushaf's naskh. expo-widgets builds the extension but has no option
// for fonts, and a widget cannot read the app's own bundle.
//
// List this plugin BEFORE "expo-widgets" in app.json: the Xcode project mods
// run last-listed first, and this one needs the widget target to exist.
const { withXcodeProject } = require('expo/config-plugins');
const plist = require('@expo/plist').default;
const fs = require('fs');
const path = require('path');

const TARGET = 'ExpoWidgetsTarget';

module.exports = function withWidgetFont(config, { font }) {
  return withXcodeProject(config, (config) => {
    const project = config.modResults;
    const name = path.basename(font);
    const dir = path.join(config.modRequest.platformProjectRoot, TARGET);
    if (!fs.existsSync(dir)) throw new Error(`withWidgetFont: ${TARGET} is missing. Is expo-widgets listed after this plugin?`);

    // The file, and its entry in the extension's Info.plist.
    fs.copyFileSync(path.resolve(config.modRequest.projectRoot, font), path.join(dir, name));
    const infoPath = path.join(dir, 'Info.plist');
    const info = plist.parse(fs.readFileSync(infoPath, 'utf8'));
    info.UIAppFonts = [...new Set([...(info.UIAppFonts ?? []), name])];
    fs.writeFileSync(infoPath, plist.build(info));

    // The extension's target, and a Resources phase that copies the file into it.
    const objects = project.hash.project.objects;
    const targets = project.pbxNativeTargetSection();
    const targetUuid = Object.keys(targets).find(
      (key) => !key.endsWith('_comment') && String(targets[key].name).replace(/"/g, '') === TARGET
    );
    if (!targetUuid) throw new Error(`withWidgetFont: no ${TARGET} target in the Xcode project.`);
    const phaseOf = () => {
      const phases = objects.PBXResourcesBuildPhase ?? {};
      const entry = targets[targetUuid].buildPhases.find((phase) => phases[phase.value]);
      return entry ? phases[entry.value] : null;
    };
    if (!phaseOf()) project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', targetUuid, 'app_extension', '""');
    const phase = phaseOf();
    const buildFiles = project.pbxBuildFileSection();
    if (phase.files.some(({ value }) => buildFiles[value]?.fileRef_comment === name)) return config;

    const fileRef = project.generateUuid();
    objects.PBXFileReference[fileRef] = {
      isa: 'PBXFileReference',
      lastKnownFileType: 'file',
      name: `"${name}"`,
      path: `"${TARGET}/${name}"`,
      sourceTree: '"<group>"',
    };
    objects.PBXFileReference[`${fileRef}_comment`] = name;
    const buildFile = project.generateUuid();
    buildFiles[buildFile] = { isa: 'PBXBuildFile', fileRef, fileRef_comment: name };
    buildFiles[`${buildFile}_comment`] = `${name} in Resources`;
    phase.files.push({ value: buildFile, comment: `${name} in Resources` });
    const mainGroup = project.getPBXGroupByKey(project.getFirstProject().firstProject.mainGroup);
    mainGroup.children.push({ value: fileRef, comment: name });
    return config;
  });
};
