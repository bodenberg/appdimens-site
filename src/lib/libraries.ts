/** Every AppDimens library, and how to get it. Whether a package is published comes from src/data/status.json. */
import status from '../data/status.json';
import type { Lang, Text } from './text';

export type Group = 'mobile' | 'web' | 'desktop' | 'devices' | 'server' | 'games';
export interface Library {
  id: string;
  name: string;
  /** What it covers. */
  covers: Text;
  repo: string;
  groups: Group[];
  /** Entry of status.json. */
  registry: string | null;
  /** With {v} for the version. Used only when the registry has the package. */
  install: string | null;
  /** From the repository, always possible. */
  source: string;
  code: string;
  docs: string;
  example: string | null;
  note?: Text;
}

const gradle = (a: string) => `implementation("io.github.bodenberg:${a}:{v}")`;
const clone = (repo: string) => `git clone https://github.com/bodenberg/${repo}`;

export const LIBRARIES: Library[] = [
  { id: 'android', name: 'Android', repo: 'appdimens-dynamic', groups: ['mobile', 'devices'], registry: 'appdimens-dynamic',
    covers: { en: 'Jetpack Compose, Kotlin and Java Views, Android TV, Fire OS', pt: 'Jetpack Compose, Views em Kotlin e Java, Android TV, Fire OS' },
    install: gradle('appdimens-dynamic'), source: clone('appdimens-dynamic'), code: 'Text("Hello", fontSize = 18.ssp, modifier = Modifier.padding(16.sdp))',
    docs: 'GUIDE-FOR-BEGINNERS.md', example: 'app' },
  { id: 'android-xml', name: 'Android XML', repo: 'appdimens-sdps', groups: ['mobile', 'devices'], registry: 'appdimens-sdps',
    covers: { en: 'Ready-made @dimen resources for layouts', pt: 'Recursos @dimen prontos para layouts' },
    install: gradle('appdimens-sdps'), source: clone('appdimens-sdps'), code: 'android:padding="@dimen/_16sdp"', docs: 'README.md', example: 'app' },
  { id: 'android-xml-text', name: 'Android XML (ssp)', repo: 'appdimens-ssps', groups: ['mobile', 'devices'], registry: 'appdimens-ssps',
    covers: { en: 'The same resources for text sizes', pt: 'Os mesmos recursos para tamanhos de texto' },
    install: gradle('appdimens-ssps'), source: clone('appdimens-ssps'), code: 'android:textSize="@dimen/_18ssp"', docs: 'README.md', example: 'app' },
  { id: 'kmp', name: 'Kotlin Multiplatform', repo: 'appdimens-kmp', groups: ['mobile', 'desktop', 'web'], registry: 'appdimens-kmp',
    covers: { en: 'Compose Multiplatform on Android, iOS, desktop and web', pt: 'Compose Multiplatform em Android, iOS, desktop e web' },
    install: gradle('appdimens-kmp'), source: clone('appdimens-kmp'), code: 'Text("Hello", fontSize = 18.ssp, modifier = Modifier.padding(16.sdp))',
    docs: 'GUIDE-FOR-BEGINNERS.md', example: 'app' },
  { id: 'apple', name: 'Apple', repo: 'appdimens-ios', groups: ['mobile', 'desktop', 'devices'], registry: 'appdimens-ios',
    covers: { en: 'SwiftUI and UIKit on iOS, iPadOS, macOS, tvOS, watchOS, visionOS', pt: 'SwiftUI e UIKit em iOS, iPadOS, macOS, tvOS, watchOS, visionOS' },
    install: '.package(url: "https://github.com/bodenberg/appdimens-ios", from: "{v}")', source: '.package(url: "https://github.com/bodenberg/appdimens-ios", branch: "main")',
    code: 'Text("Hello").font(.system(size: 18.ssp)).padding(16.sdp)', docs: 'GUIDE-FOR-BEGINNERS.md', example: 'Examples/AppDimensExample' },
  { id: 'flutter', name: 'Flutter', repo: 'appdimens-flutter', groups: ['mobile', 'desktop', 'web'], registry: 'appdimens_flutter',
    covers: { en: 'Android, iOS, web and desktop from one codebase', pt: 'Android, iOS, web e desktop com um código só' },
    install: 'flutter pub add appdimens_flutter', source: clone('appdimens-flutter'), code: "Padding(padding: EdgeInsets.all(16.sdp), child: Text('Hello'))",
    docs: 'GUIDE-FOR-BEGINNERS.md', example: 'apps' },
  { id: 'react-native', name: 'React Native', repo: 'appdimens-react-native', groups: ['mobile', 'devices'], registry: 'appdimens-react-native',
    covers: { en: 'iOS, Android, Expo and Vega OS', pt: 'iOS, Android, Expo e Vega OS' },
    install: 'npm install appdimens-react-native', source: clone('appdimens-react-native'), code: '<Text style={{ padding: sdp(16), fontSize: ssp(18) }}>Hello</Text>',
    docs: 'docs/README.md', example: 'example' },
  { id: 'web', name: 'Web', repo: 'appdimens-web', groups: ['web', 'desktop', 'devices'], registry: 'webdimens',
    covers: { en: 'CSS, React, Vue, Svelte, Angular, Electron, webOS, Tizen', pt: 'CSS, React, Vue, Svelte, Angular, Electron, webOS, Tizen' },
    install: 'npm install webdimens', source: clone('appdimens-web'), code: '<p class="p:16sdp fs:18ssp">Hello</p>', docs: 'docs/getting-started.md', example: 'examples/app' },
  { id: 'dotnet', name: '.NET', repo: 'appdimens-net-binding', groups: ['desktop', 'mobile'], registry: 'Bodenberg.AppDimens.Maui.Sdps',
    covers: { en: 'MAUI, WPF, Windows Forms, WinUI 3, .NET for Android', pt: 'MAUI, WPF, Windows Forms, WinUI 3, .NET para Android' },
    install: 'dotnet add package Bodenberg.AppDimens.Maui.Sdps', source: clone('appdimens-net-binding'), code: '<Label Text="Hello" Padding="{sdp:16}" FontSize="{ssp:18}" />',
    docs: 'docs/README.md', example: null },
  { id: 'qt', name: 'Qt', repo: 'appdimens-qt', groups: ['desktop', 'devices'], registry: null,
    covers: { en: 'QML and Widgets, Qt 5.12 and later', pt: 'QML e Widgets, Qt 5.12 ou mais novo' },
    install: null, source: clone('appdimens-qt'), code: 'Text { text: "Hello"; font.pixelSize: AppDimens.ssp(18) }', docs: 'README.md', example: 'examples/showcase',
    note: { en: 'Then add_subdirectory(appdimens-qt) in CMake and link AppDimens::Qt.', pt: 'Depois use add_subdirectory(appdimens-qt) no CMake e ligue AppDimens::Qt.' } },
  { id: 'gtk', name: 'GTK', repo: 'appdimens-gtk', groups: ['desktop'], registry: null,
    covers: { en: 'GTK 3 and 4 from C, Python, JavaScript, Vala and Rust, plus a portable C99 core', pt: 'GTK 3 e 4 em C, Python, JavaScript, Vala e Rust, e um núcleo C99 portátil' },
    install: null, source: clone('appdimens-gtk'), code: 'appdimens_scope_add_css(ad, "label { padding: 16sdp; font-size: 18ssp; }");', docs: 'README.md', example: 'examples/showcase',
    note: { en: 'Then build it with meson setup build -Dgtk=4.', pt: 'Depois compile com meson setup build -Dgtk=4.' } },
  { id: 'lvgl', name: 'LVGL', repo: 'appdimens-lvgl', groups: ['devices'], registry: 'platformio',
    covers: { en: 'ESP32, STM32, RP2040, Zephyr, Arduino, embedded Linux', pt: 'ESP32, STM32, RP2040, Zephyr, Arduino, Linux embarcado' },
    install: 'lib_deps = bodenberg/appdimens-lvgl@^{v}', source: 'lib_deps = https://github.com/bodenberg/appdimens-lvgl.git', code: 'lv_obj_set_style_pad_all(label, lv_ad_sdp(16), 0);',
    docs: 'README.md', example: 'examples/showcase',
    note: { en: 'This line is for PlatformIO. The README covers ESP-IDF, Arduino, Zephyr and CMake.', pt: 'Esta linha é para PlatformIO. O README mostra ESP-IDF, Arduino, Zephyr e CMake.' } },
  { id: 'roku', name: 'Roku', repo: 'appdimens-roku', groups: ['devices'], registry: null,
    covers: { en: 'BrightScript and SceneGraph channels', pt: 'Canais em BrightScript e SceneGraph' },
    install: null, source: clone('appdimens-roku'), code: 'card.width = AppDimens().sdp(320)', docs: 'README.md', example: 'examples/gallery',
    note: { en: 'Then copy source/AppDimens*.brs into your channel.', pt: 'Depois copie source/AppDimens*.brs para o seu canal.' } },
  { id: 'python', name: 'Python', repo: 'appdimens-py', groups: ['desktop', 'server'], registry: 'pypi',
    covers: { en: 'Tkinter, PySide, PyQt, Kivy, pygame, wx, Blender', pt: 'Tkinter, PySide, PyQt, Kivy, pygame, wx, Blender' },
    install: 'pip install appdimens', source: 'pip install git+https://github.com/bodenberg/appdimens-py', code: 'pad, text = ad.sdp(16), ad.ssp(18)', docs: 'README.md', example: 'examples/gallery.py' },
  { id: 'php', name: 'PHP', repo: 'appdimens-php', groups: ['server', 'web'], registry: 'packagist',
    covers: { en: 'Laravel, Symfony, WordPress, images and PDFs', pt: 'Laravel, Symfony, WordPress, imagens e PDFs' },
    install: 'composer require bodenberg/appdimens', source: 'composer config repositories.appdimens vcs https://github.com/bodenberg/appdimens-php\ncomposer require bodenberg/appdimens:dev-main',
    code: 'echo (new AppDimens\\Css\\Page())->inject($html);', docs: 'README.md', example: 'examples/gallery' },
  { id: 'rust', name: 'Rust', repo: 'appdimens-rust', groups: ['desktop', 'devices', 'games'], registry: 'crates',
    covers: { en: 'egui, iced, Slint, Bevy, winit, microcontrollers without std', pt: 'egui, iced, Slint, Bevy, winit, microcontroladores sem std' },
    install: 'cargo add appdimens', source: 'cargo add --git https://github.com/bodenberg/appdimens-rust appdimens', code: 'let (pad, text) = (d.sdp(16.0), d.ssp(18.0));', docs: 'README.md', example: 'examples/gallery' },
  { id: 'go', name: 'Go', repo: 'appdimens-go', groups: ['desktop', 'server', 'games'], registry: 'go',
    covers: { en: 'Fyne, Gio, Ebitengine, servers that draw images or PDFs', pt: 'Fyne, Gio, Ebitengine, servidores que geram imagens ou PDFs' },
    install: 'go get github.com/bodenberg/appdimens-go@v{v}', source: 'go get github.com/bodenberg/appdimens-go@main', code: 'pad, text := d.Sdp(16), d.Ssp(18)', docs: 'README.md', example: 'examples/gallery' },
  { id: 'harmonyos', name: 'HarmonyOS', repo: 'appdimens-harmonyos', groups: ['mobile', 'devices'], registry: 'ohpm',
    covers: { en: 'ArkTS and ArkUI, API 12 and later', pt: 'ArkTS e ArkUI, API 12 ou mais nova' },
    install: 'ohpm install appdimens', source: clone('appdimens-harmonyos'), code: "Text('Hello').fontSize(ssp(18)).padding(sdp(16))", docs: 'README.md', example: 'example',
    note: { en: 'New: built with the HarmonyOS tools, not yet run on a device.', pt: 'Nova: compilada com as ferramentas do HarmonyOS, ainda não testada em aparelho.' } },
  { id: 'games', name: 'Games', repo: 'appdimens-games', groups: ['games', 'devices'], registry: 'appdimens-games',
    covers: { en: 'Unity, Unreal Engine 5, Godot 4, C and C++ engines, .NET, Android', pt: 'Unity, Unreal Engine 5, Godot 4, motores em C e C++, .NET, Android' },
    install: gradle('appdimens-games'), source: clone('appdimens-games'), code: 'float hud = adg_ref_px(&m, AD_AUTO, 320);', docs: 'DOCUMENTATION/ENGINES.md', example: null,
    note: { en: 'The package is for Android. Unity, Unreal, Godot and C engines take their folder from the repository.', pt: 'O pacote é para Android. Unity, Unreal, Godot e motores em C usam a pasta deles no repositório.' } },
];

const versions = status.packages as Record<string, { version: string | null; where: string }>;
export const published = (key: string | null) => (key && versions[key]?.version ? { version: versions[key]!.version!, where: versions[key]!.where } : null);
export const install = (l: Library) => {
  const p = published(l.registry);
  return p && l.install ? l.install.replace('{v}', p.version) : l.source;
};
export const github = (repo: string, path = '') => `https://github.com/bodenberg/${repo}${path ? `/${/\.\w+$/.test(path) ? 'blob' : 'tree'}/main/${path}` : ''}`;
export const zip = (repo: string) => `https://github.com/bodenberg/${repo}/archive/refs/heads/main.zip`;
export const label = (l: Library, lang: Lang) => l.covers[lang];
