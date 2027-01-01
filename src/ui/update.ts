/** The oldest versionCode of the Android app (app/android/app/build.gradle) that may still be used. Raise it only together with the signed file in public/download. */
const MIN_BUILD = 3;
/** The app says its number in app/capacitor.config.json. Versions 1 and 2 did not, so in our app no number means old. A browser always has the newest game. */
export const outdated = (ua = navigator.userAgent) => window.top === window && /\b8165Link\b/.test(ua) && Number(/\bEchoshift\/(\d+)/.exec(ua)?.[1] ?? 0) < MIN_BUILD;
/** On 8165 Connect, because the app hands other sites to the phone's browser, and only a browser can download the file. */
export const NEW_APP = 'https://8165-connect.pages.dev/download/echoshift.apk';
