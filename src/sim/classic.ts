import { level } from './build.ts';
import { M } from './types.ts';

level(1, {
  he: 'נעים להכיר, אני', en: 'Nice to Meet Me', gadgets: ['rec'],
  talk: [['ברוך הבא לחדר הבדיקה. המכשיר ביד שלך מקליט כל תנועה שלך.', 'Welcome to the test chamber. The device in your hand records every move you make.'],
    ['הדלת נפתחת רק כשמישהו עומד על הלחצן. חבל שאתה לבד. או שלא.', 'The door opens only while someone stands on the plate. Pity you are alone. Or are you?']],
  hint: ['לחץ הקלטה, עמוד על הלחצן כמה שניות, ועצור. אחר כך הפעל את ההד ולך לדלת.', 'Record, stand on the plate for a few seconds, and stop. Then play the echo and walk to the door.'],
}, (b) => {
  b.air(0, 12, 0, 6, 0, 14).entry(6, 14).exit('n', 6, 0, 0, 'A')
    .light(2, 4, 3, 11, 6).light(8, 10, 3, 11, 6).office('e', 12, 3, 4, 9)
    .paint(-1, 0, 0, 1, 0, 14, M.DARK).paint(12, 13, 0, 1, 0, 14, M.DARK).paint(0, 1, 0, 6, -1, 0, M.DARK).paint(11, 12, 0, 6, -1, 0, M.DARK)
    .add({ t: 'plate', id: 'A', p: [2.5, 0, 11] });
});

level(3, {
  he: 'יד שלישית', en: 'A Third Hand', gadgets: ['rec'],
  talk: [['קובייה. היא לא מתלוננת, לא מקליטה, ויושבת איפה ששמים אותה. עובדת למופת.', 'A cube. It never complains, never records, and stays where you put it. A model employee.']],
  hint: ['ההד פותח לך את החדר הצדדי. הבא משם את הקובייה ללחצן השני, ואז הפעל את ההד שוב.', 'Your echo opens the side room. Bring the cube to the second plate, then play the echo again.'],
}, (b) => {
  b.air(0, 14, 0, 6, 0, 14).entry(7, 14).exit('n', 7, 0, 0, ['A', 'B'])
    .air(15, 21, 0, 4, 4, 10).air(14, 15, 0, 3, 6, 8).paint(15, 22, 0, 5, 3, 11, M.DARK)
    .light(3, 5, 2, 12, 6).light(9, 11, 2, 12, 6).paint(17, 19, 4, 5, 6, 8, M.LIGHT).office('w', 0, 3, 3, 8)
    .paint(-1, 0, 0, 1, 0, 14, M.DARK).paint(14, 15, 0, 6, 5, 9, M.DARK)
    .add({ t: 'plate', id: 'A', p: [3, 0, 11.5] }).add({ t: 'plate', id: 'B', p: [3, 0, 3] })
    .add({ t: 'door', id: 'side', p: [14.5, 0, 7], axis: 'x', on: 'A' }).add({ t: 'cube', id: 'c', p: [18.5, 0.4, 7] });
});

level(5, {
  he: 'על הכתפיים שלי', en: 'On My Own Shoulders', gadgets: ['rec'],
  talk: [['ההד שלך מוצק. אפשר להישען עליו, לחסום בעזרתו, וגם לדרוך עליו. הוא לא ייעלב. הוא אתה.', 'Your echo is solid. You can lean on it, block with it, and step on it. It will not be offended. It is you.']],
  hint: ['הקלט את עצמך עומד צמוד לקיר הגבוה. אחר כך קפוץ מהמדרגה על הראש של ההד, ומשם למעלה.', 'Record yourself standing against the tall ledge. Then jump from the step onto the echo\'s head, and up.'],
}, (b) => {
  b.air(0, 12, 0, 9, 0, 14).fill(0, 12, 0, 3, 0, 5).fill(8, 10, 0, 1, 6, 8, M.DARK).entry(6, 14).exit('n', 6, 0, 3, [])
    .light(2, 4, 6, 12, 9).light(8, 10, 6, 12, 9).light(5, 7, 1, 4, 9, 3).paint(0, 12, 2, 3, 4, 5, M.DARK)
    .paint(-1, 0, 0, 9, 9, 10, M.DARK).paint(12, 13, 0, 9, 9, 10, M.DARK).office('w', 0, 5, 1, 7);
});

level(7, {
  he: 'לעמוד באור', en: 'Standing in the Light', gadgets: ['rec'],
  talk: [['הקרן נועלת את חדר האספקה. משהו צריך לעמוד לה בדרך.', 'The beam keeps the supply room locked. Something has to stand in its way.'],
    ['קוביית הפריזמה מסובבת קרניים לכיוון שאליו אתה מסתכל כשאתה מניח אותה.', 'The prism cube turns beams to face the way you look when you put it down.']],
  hint: ['ההד חוסם את הקרן, ואתה מביא את הפריזמה. הנח אותה בתוך הקרן, כשאתה מסתכל על המקלט שליד היציאה.', 'The echo blocks the beam while you fetch the prism. Put it in the beam while you look at the receiver beside the exit.'],
}, (b) => {
  b.air(0, 16, 0, 6, 0, 14).entry(8, 14).exit('n', 7, 0, 0, 'R2')
    .air(-7, -1, 0, 4, 2, 8).air(-1, 0, 0, 3, 4, 6).paint(-8, -1, 0, 5, 1, 9, M.DARK).paint(-5, -3, 4, 5, 4, 6, M.LIGHT)
    .light(3, 5, 2, 8, 6).light(11, 13, 2, 8, 6).light(6, 10, 10, 12, 6).office('e', 16, 3, 2, 7).paint(10, 15, 0, 3, -1, 0, M.DARK).paint(-1, 0, 0, 2, 8, 11, M.DARK).paint(16, 17, 0, 2, 8, 11, M.DARK)
    .add({ t: 'laser', id: 'L', p: [0, 0.4, 9.5], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R1', p: [16, 0.4, 9.5], d: [-1, 0, 0] })
    .add({ t: 'receiver', id: 'R2', p: [12.5, 0.4, 0], d: [0, 0, 1] }).add({ t: 'door', id: 'side', p: [-0.5, 0, 5], axis: 'x', on: '!R1' })
    .add({ t: 'cube', id: 'c', p: [-5, 0.4, 5], prism: true });
});

level(9, {
  he: 'ארבע שניות', en: 'Four Seconds', gadgets: ['rec'],
  talk: [['הגשר עשוי מאור ונשאר ארבע שניות. אתה עשוי מבשר ונשאר פחות, אם תיפול.', 'The bridge is made of light and lasts four seconds. You are made of flesh and last less, if you fall.']],
  hint: ['תן להד ללחוץ על הכפתור בזמן שאתה מחכה בקצה. אחרי הגשר, ההד מחזיק את הלחצן ואתה עולה במעלית.', 'Let the echo press the button while you wait at the edge. After the bridge, the echo holds the plate while you ride the lift.'],
}, (b) => {
  b.air(0, 10, 0, 10, 2, 34).air(0, 10, 4, 10, -5, 2).pit(0, 10, 10, 20).entry(5, 34).exit('n', 5, -5, 4, [])
    .light(2, 8, 28, 30, 10).light(2, 8, 22, 24, 10).light(2, 8, 13, 15, 10, -3).light(2, 8, 5, 7, 10).light(3, 7, -3, -1, 10, 4)
    .paint(-1, 0, 0, 10, 20, 21, M.DARK).paint(10, 11, 0, 10, 20, 21, M.DARK).paint(-1, 0, 0, 10, 9, 10, M.DARK).paint(10, 11, 0, 10, 9, 10, M.DARK).paint(0, 10, 0, 4, 1, 2, M.DARK).office('e', 10, 5, 23, 31)
    .add({ t: 'button', id: 'T', p: [1.5, 0, 31.5], time: 4 }).add({ t: 'bridge', id: 'br', p: [5, 0, 20], d: [0, 0, -1], on: 'T' })
    .add({ t: 'plate', id: 'P', p: [8, 0, 8] }).add({ t: 'lift', id: 'li', p: [5, 0, 3], to: [5, 4, 3], speed: 1.6, on: 'P' });
});

level(11, {
  he: 'עצור באוויר', en: 'Hold That Thought', gadgets: ['rec', 'freeze'],
  talk: [['שדרוג: הקפאה. ההד נעצר בדיוק איפה שהוא, גם אם זה באמצע נפילה.', 'Upgrade: Freeze. The echo stops exactly where it is, even halfway through a fall.'],
    ['אם אתה נופל בזמן הקלטה, ההקלטה נשמרת. המדע מודה לך.', 'If you fall while recording, the recording is kept. Science thanks you.']],
  hint: ['הקלט קפיצה לתוך הבור. הפעל את ההד, הקפא אותו כשהראש שלו בגובה הרצפה, וקפוץ דרכו לצד השני.', 'Record a jump into the pit. Play it, freeze the echo when its head is level with the floor, and hop across.'],
}, (b) => {
  b.air(0, 12, 0, 8, 0, 24).pit(0, 12, 8, 14).entry(6, 24).exit('n', 6, 0, 0, [])
    .light(2, 4, 16, 22, 8).light(8, 10, 16, 22, 8).light(3, 9, 10, 12, 8, -3).light(2, 4, 2, 6, 8).light(8, 10, 2, 6, 8)
    .paint(-1, 0, 0, 8, 14, 15, M.DARK).paint(12, 13, 0, 8, 14, 15, M.DARK).paint(-1, 0, 0, 8, 7, 8, M.DARK).paint(12, 13, 0, 8, 7, 8, M.DARK).office('w', 0, 4, 16, 22);
});

level(13, {
  he: 'להיות במקומי', en: 'In My Place', gadgets: ['rec', 'freeze', 'swap'],
  talk: [['שדרוג: החלפה. אתה קופץ למקום של ההד, וההד מתפוגג. מי מכם המקורי? שאלה מצוינת.', 'Upgrade: Swap. You jump to where the echo is, and the echo fades. Which of you is the original? Excellent question.']],
  hint: ['הקלט את עצמך עף מהמקפצה. הקפא את ההד מעל המדף הגבוה, והתחלף איתו.', 'Record yourself flying off the launch pad. Freeze the echo above the high ledge, and swap with it.'],
}, (b) => {
  b.air(0, 12, 0, 14, 0, 30).pit(0, 12, 7, 20).fill(5, 12, -4, 5, 10, 14, M.DARK).entry(6, 30).exit('e', 12, 12, 5, [])
    .light(3, 9, 24, 27, 14).light(2, 10, 16, 18, 14, -3).light(5, 11, 11, 13, 14, 5).light(3, 9, 3, 5, 14)
    .paint(-1, 0, 0, 14, 20, 21, M.DARK).paint(12, 13, 0, 14, 20, 21, M.DARK).paint(-1, 0, 0, 14, 6, 7, M.DARK).paint(12, 13, 0, 14, 6, 7, M.DARK).office('w', 0, 6, 21, 29)
    .add({ t: 'pad', id: 'p1', p: [8, 0, 23.5], v: [0, 17, -10.6] }).add({ t: 'pad', id: 'p2', p: [2, 0, 3.5], v: [0, 17, 10.6] });
});

level(21, {
  he: 'זמן שאול', en: 'Borrowed Time', gadgets: ['rec', 'freeze', 'swap', 'slow'],
  talk: [['שדרוג: האטה. כל העולם מאט חוץ ממך. השתמש בזה גם בימי ראשון.', 'Upgrade: Slow. The whole world slows down except you. Also useful on Mondays.']],
  hint: ['ההד לוחץ על כפתור אחד ואתה על השני, באותו רגע. אז האט את הזמן ורוץ לדלת.', 'The echo presses one button and you press the other at the same moment. Then slow time and run for the door.'],
}, (b) => {
  b.air(0, 20, 0, 7, 0, 12).entry(10, 12).exit('n', 10, 0, 0, ['T1', 'T2'])
    .light(2, 6, 4, 6, 7).light(14, 18, 4, 6, 7).light(9, 11, 2, 9, 7).office('w', 0, 3, 7, 11).office('e', 20, 3, 7, 11)
    .paint(7, 8, 0, 7, -1, 0, M.DARK).paint(12, 13, 0, 7, -1, 0, M.DARK).paint(-1, 0, 0, 1, 0, 12, M.DARK).paint(20, 21, 0, 1, 0, 12, M.DARK)
    .add({ t: 'button', id: 'T1', p: [1.5, 0, 5], time: 1.5 }).add({ t: 'button', id: 'T2', p: [18.5, 0, 5], time: 1.5 });
});

level(31, {
  he: 'שלושה זה כבר צוות', en: 'Three Is a Team', gadgets: ['rec', 'freeze', 'swap', 'slow', 'track2'],
  talk: [['ערוץ שני פתוח. עכשיו אפשר שני הדים במקביל. נסו לא לריב.', 'A second track is open. You can now have two echoes at once. Try not to argue.']],
  hint: ['הד אחד קופא על הלחצן הקרוב ומדליק את הגשר. השני קופא על האי. אתה יוצא.', 'One echo freezes on the near plate and lights the bridge. The other freezes on the island. You leave.'],
}, (b) => {
  b.air(0, 18, 0, 8, 0, 14).pit(7, 18, 0, 14).fill(13, 18, -4, 0, 4, 10, M.DARK).entry(3, 14).exit('n', 3, 0, 0, ['A', 'B'])
    .light(2, 5, 3, 5, 8).light(2, 5, 9, 11, 8).light(9, 11, 3, 11, 8, -3).light(14, 17, 6, 8, 8).office('e', 18, 3, 4, 10)
    .paint(6, 7, 0, 8, -1, 0, M.DARK).paint(6, 7, 0, 8, 14, 15, M.DARK)
    .add({ t: 'plate', id: 'A', p: [1.8, 0, 11.5] }).add({ t: 'plate', id: 'B', p: [16, 0, 7] }).add({ t: 'bridge', id: 'br', p: [7, 0, 7], d: [1, 0, 0], on: 'A' });
});

level(23, {
  he: 'הרצפה היא התקרה', en: 'The Floor Is the Ceiling', gadgets: ['rec', 'freeze', 'swap', 'slow'],
  talk: [['לוחות ההיפוך מחליפים בין למעלה ללמטה. ארוחת הצהריים נדחית.', 'Flip pads trade up for down. Lunch is postponed.']],
  hint: ['הקלט את עצמך על הלחצן שבתקרה והקפא את ההד שם. אחר כך רד בלוח ההיפוך השני.', 'Record yourself on the ceiling plate and freeze the echo there. Then come down with the second flip pad.'],
}, (b) => {
  b.air(0, 12, 0, 7, 0, 22).pit(0, 12, 5, 15).entry(6, 22).exit('n', 6, 0, 0, 'C')
    .light(0, 1, 2, 20, 7).light(11, 12, 2, 20, 7).paint(-1, 0, 3, 4, 2, 20, M.LIGHT).paint(12, 13, 3, 4, 2, 20, M.LIGHT)
    .paint(-1, 0, 0, 7, 15, 16, M.DARK).paint(12, 13, 0, 7, 15, 16, M.DARK).paint(-1, 0, 0, 7, 4, 5, M.DARK).paint(12, 13, 0, 7, 4, 5, M.DARK)
    .add({ t: 'flip', id: 'f1', p: [6, 0, 18], up: 1 }).add({ t: 'flip', id: 'f2', p: [6, 7, 2.5], up: -1 }).add({ t: 'plate', id: 'C', p: [3, 7, 9], up: -1 });
});

level(26, {
  he: 'שליחות', en: 'Errand', gadgets: ['rec', 'freeze', 'swap', 'slow'],
  talk: [['יש כפתור בחדר אחד ודלת בחדר אחר. בדרך כלל אנשים מתקשרים לחבר.', 'The button is in one room and the door in another. People usually call a friend.']],
  hint: ['פתח את חדר הכפתור עם הפריזמה. שלח לשם את ההד, וחכה ליד היציאה בלי לחסום את הקרן.', 'Open the button room with the prism. Send the echo there, and wait by the exit without blocking the beam.'],
}, (b) => {
  b.air(0, 16, 0, 6, 0, 14).entry(6, 14).exit('n', 3, 0, 0, 'T')
    .air(17, 27, 0, 4, 0, 8).air(16, 17, 0, 3, 3, 5).paint(17, 28, 0, 5, -1, 9, M.DARK).paint(20, 24, 4, 5, 3, 5, M.LIGHT)
    .light(2, 4, 3, 11, 6).light(7, 9, 3, 11, 6).light(12, 14, 3, 11, 6).office('w', 0, 3, 3, 8).paint(11, 16, 0, 3, -1, 0, M.DARK).paint(-1, 0, 0, 2, 8, 11, M.DARK)
    .add({ t: 'laser', id: 'L', p: [0, 0.4, 9.5], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R', p: [13.5, 0.4, 0], d: [0, 0, 1] })
    .add({ t: 'cube', id: 'c', p: [3, 0.4, 12.5], prism: true }).add({ t: 'door', id: 'side', p: [16.5, 0, 4], axis: 'x', on: 'R' })
    .add({ t: 'button', id: 'T', p: [25.5, 0, 4], time: 1.2 });
});

level(49, {
  he: 'חזרה גנרלית', en: 'Dress Rehearsal', gadgets: ['rec', 'freeze', 'swap', 'slow', 'track2'],
  talk: [['חזרה גנרלית לפני החדר האחרון. כל מה שלמדת, וכל מי שהיית.', 'A dress rehearsal before the last chamber. Everything you learned, and everyone you were.'],
    ['שאלה קטנה לפני הסוף: אתה בטוח שלחצת על "הקלטה", ולא על "הפעלה"?', 'One small question before the end: are you sure you pressed Record, and not Play?']],
  hint: ['הד א׳ קופא על הלחצן הראשון ונשאר שם עד הסוף. עם הד ב׳ מגיעים למדף, ושם מקליטים אותו שוב.', 'Echo A freezes on the first plate and stays to the end. Use echo B to reach the ledge, then record it again there.'],
}, (b) => {
  b.air(0, 16, 0, 14, 0, 44).pit(0, 16, 26, 34).pit(0, 16, 7, 20).fill(6, 16, -4, 5, 10, 14, M.DARK).entry(8, 44).exit('e', 16, 12, 5, ['A', 'B'])
    .light(3, 6, 36, 42, 14).light(10, 13, 36, 42, 14).light(4, 12, 29, 31, 14, -3).light(3, 13, 22, 24, 14).light(2, 14, 16, 18, 14, -3).light(7, 15, 11, 13, 14, 5).light(3, 13, 2, 4, 14)
    .paint(-1, 0, 0, 14, 34, 35, M.DARK).paint(16, 17, 0, 14, 34, 35, M.DARK).paint(-1, 0, 0, 14, 25, 26, M.DARK).paint(16, 17, 0, 14, 25, 26, M.DARK).paint(-1, 0, 0, 14, 6, 7, M.DARK).paint(16, 17, 0, 14, 6, 7, M.DARK)
    .office('w', 0, 6, 27, 34).office('e', 16, 7, 27, 34)
    .add({ t: 'plate', id: 'A', p: [2.5, 0, 41] }).add({ t: 'bridge', id: 'br', p: [8, 0, 34], d: [0, 0, -1], on: 'A' })
    .add({ t: 'pad', id: 'p1', p: [9, 0, 23.5], v: [0, 17, -10.6] }).add({ t: 'pad', id: 'p2', p: [3, 0, 3.5], v: [0, 17, 10.6] }).add({ t: 'plate', id: 'B', p: [13, 5, 12.8] });
});

