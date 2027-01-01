export type Lang = 'he' | 'en';
const T = {
  he: {
    play: 'התחל', cont: 'המשך', levels: 'חדרים', saves: 'שמירות', settings: 'הגדרות', account: 'כניסה לחשבון 8165', pause: 'הפסקה', resume: 'חזרה למשחק', restart: 'התחל את החדר מחדש', menu: 'מסך ראשי', hint: 'רמז', next: 'לחדר הבא', again: 'עוד פעם', close: 'סגירה', back: 'חזרה',
    jump: 'קפיצה', use: 'פעולה', rec: 'הקלטה', stop: 'עצירה', playb: 'הפעלה', freeze: 'הקפאה', thaw: 'המשך', swap: 'החלפה', slow: 'האטה', track: 'ערוץ', room: 'חדר', done: 'החדר נפתר', time: 'זמן', best: 'השיא שלך', newBest: 'שיא חדש', echoes: 'הקלטות',
    quality: 'גרפיקה', auto: 'אוטומטי', low: 'נמוכה', medium: 'בינונית', high: 'גבוהה', ultra: 'מקסימלית', sens: 'רגישות מבט', sound: 'אפקטים', music: 'מוזיקה', fov: 'שדה ראייה', lang: 'שפה', invert: 'היפוך ציר אנכי', on: 'פועל', off: 'כבוי',
    grab: 'הרמה', drop: 'הנחה', press: 'לחיצה', locked: 'נעול', endTitle: 'ההקלטה הסתיימה', end: 'עברת את כל שנים עשר החדרים. המערכת מודה לך, וגם להד שלך, וגם להד של ההד. עכשיו אפשר לעצור. אם לא לחצת על "עצירה", סימן שמישהו אחר מחזיק את המכשיר.', full: 'ההקלטה הגיעה ל־20 שניות ונעצרה.', lost: 'ההד נתקל במשהו ויצא מסנכרון.', needRec: 'קודם צריך להקליט.', needEcho: 'אין הד פעיל.', fell: 'נפלת. ההקלטה, אם הייתה, נשמרה.', loading: 'טוען את החדר', error: 'הטעינה נכשלה. בדקו את החיבור ונסו שוב.', retry: 'לנסות שוב', gpu: 'המכשיר הזה לא תומך ב־WebGL 2, ולכן המשחק לא יכול לרוץ בו.',
    tMove: 'גרור בצד שמאל כדי ללכת, ובצד ימין כדי להסתכל', dMove: 'WASD להליכה, עכבר למבט, רווח לקפיצה', tag: 'תקליט. תעצור. תעבוד עם עצמך.', click: 'לחץ כדי להמשיך',
  },
  en: {
    play: 'Start', cont: 'Continue', levels: 'Chambers', saves: 'Saves', settings: 'Settings', account: '8165 account', pause: 'Paused', resume: 'Back to the game', restart: 'Restart the chamber', menu: 'Main menu', hint: 'Hint', next: 'Next chamber', again: 'Play again', close: 'Close', back: 'Back',
    jump: 'Jump', use: 'Use', rec: 'Record', stop: 'Stop', playb: 'Play', freeze: 'Freeze', thaw: 'Resume', swap: 'Swap', slow: 'Slow', track: 'Track', room: 'Chamber', done: 'Chamber solved', time: 'Time', best: 'Your best', newBest: 'New best', echoes: 'Recordings',
    quality: 'Graphics', auto: 'Auto', low: 'Low', medium: 'Medium', high: 'High', ultra: 'Ultra', sens: 'Look speed', sound: 'Effects', music: 'Music', fov: 'Field of view', lang: 'Language', invert: 'Invert vertical look', on: 'On', off: 'Off',
    grab: 'Pick up', drop: 'Put down', press: 'Press', locked: 'Locked', endTitle: 'End of recording', end: 'You finished all twelve chambers. The system thanks you, your echo, and your echo\'s echo. You may stop now. If you never pressed Stop, somebody else is holding the device.', full: 'The recording reached 20 seconds and stopped.', lost: 'The echo ran into something and fell out of sync.', needRec: 'Record something first.', needEcho: 'There is no active echo.', fell: 'You fell. The recording, if there was one, is kept.', loading: 'Loading the chamber', error: 'Loading failed. Check your connection and try again.', retry: 'Try again', gpu: 'This device does not support WebGL 2, so the game cannot run on it.',
    tMove: 'Drag on the left to walk and on the right to look', dMove: 'WASD to walk, mouse to look, Space to jump', tag: 'Record. Stop. Work with yourself.', click: 'Click to continue',
  },
};
export type Key = keyof typeof T.he;
let cur: Lang = 'he'; export const setLang = (l: Lang) => { cur = l; document.documentElement.lang = l; document.documentElement.dir = l === 'he' ? 'rtl' : 'ltr'; }; export const lang = () => cur; export const t = (k: Key) => T[cur][k]; export const pick = (o: { he: string; en: string }) => o[cur];
