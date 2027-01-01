import { GA, level } from './build.ts';
import { M } from './types.ts';

level(41, { he: 'שני שעונים', en: 'Two Clocks', gadgets: GA,
  talk: [['שני כפתורים, שנייה אחת, ודלת שרוצה את שניהם ביחד. סנכרון, לשם שינוי.', 'Two buttons, one second, and a door that wants both at once. Synchrony, for a change.']],
  hint: ['הקלט הד לכל כפתור, עם המתנה לפני הלחיצה. הקפא כל אחד רגע לפני שהוא לוחץ, ואז שחרר אותם אחד אחרי השני מליד הדלת.', 'Record an echo for each button, with a wait before the press. Freeze each one just before it presses, then release them one after the other from beside the door.'],
}, (b) => { b.hall(20, 7, 14, { win: 'e', at: [2, 8], style: 4 }).exit('n', 10, 0, 0, ['T1', 'T2']).add({ t: 'button', id: 'T1', p: [1.5, 0, 11], time: 1.2 }).add({ t: 'button', id: 'T2', p: [18.5, 0, 11], time: 1.2 }); });

level(42, { he: 'אין דרך חזרה', en: 'No Way Back', gadgets: GA,
  talk: [['המעבורת, ואחריה שדה ניקוי. כל מה שתשאיר מאחור יישאר מאחור.', 'The ferry, and after it a cleaning field. Whatever you leave behind stays behind.']],
  hint: ['הד אחד מסיע אותך. אחרי השדה אתה כבר לא צריך אותו: הקלט שניים חדשים, אחד ללחצן ואחד לקפיצה אל תוך הקרן.', 'One echo drives you across. After the field you no longer need it. Record two new ones, one for the plate and one jumping into the beam.'],
}, (b) => { b.hall(14, 7, 40, { win: 'w', at: [30, 38], style: 1 }).pit(0, 14, 18, 28).fill(0, 14, 0, 7, 12, 13, M.DARK).air(3, 5, 0, 3, 12, 13).exit('n', 9, 0, 0, ['Q', '!R']).add({ t: 'field', id: 'f', p: [4, 0, 12.5], axis: 'z', w: 2, h: 3 })
  .add({ t: 'lift', id: 'li', p: [4, 0, 27], to: [4, 0, 19], speed: 2.5, on: 'P' }).add({ t: 'plate', id: 'P', p: [11, 0, 35] }).add({ t: 'plate', id: 'Q', p: [3, 0, 9] }).add({ t: 'laser', id: 'L', p: [0, 2.5, 4.5], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R', p: [14, 2.5, 4.5], d: [-1, 0, 0] }); });

level(43, { he: 'ריצה למרחק', en: 'The Long Run', gadgets: GA,
  talk: [['עשרים מטר, פחות משתי שניות. השיא העולמי בבדיקה.', 'Twenty metres in under two seconds. The world record is under review.']],
  hint: ['הד קפוא על הלחצן, והשני לוחץ על הכפתור. ברגע שהגשר נדלק, האט את הזמן ואל תעצור עד היציאה.', 'One echo is frozen on the plate and the other presses the button. When the bridge lights up, slow time and do not stop until the exit.'],
}, (b) => { b.hall(12, 8, 32, { win: 'e', at: [22, 30], style: 4 }).pit(0, 12, 8, 20).exit('n', 6, 0, 0, 'T').add({ t: 'bridge', id: 'br', p: [6, 0, 20], d: [0, 0, -1], on: ['T', 'P'] }).add({ t: 'button', id: 'T', p: [2, 0, 29], time: 1.75 }).add({ t: 'plate', id: 'P', p: [10, 0, 28] }); });

level(44, { he: 'גשם של קוביות', en: 'Chance of Cubes', gadgets: GA,
  talk: [['תחזית להיום: קוביות, עם סיכוי גבוה לבני אדם.', 'The forecast for today: cubes, with a strong chance of people.']],
  hint: ['הקובייה נופלת על אי אחד, ואתה נופל על השני. מהאי אין חזרה, אבל ההקלטה נשמרת.', 'The cube falls on one island and you fall on the other. There is no way back from it, but the recording is kept.'],
}, (b) => { b.hall(16, 7, 24, { win: 'w', at: [16, 22], style: 1 }).pit(0, 16, 0, 14).fill(2, 5, -4, 0, 4, 8, M.DARK).fill(11, 14, -4, 0, 4, 8, M.DARK).exit('e', 16, 17, 0, ['B1', 'B2']).add({ t: 'plate', id: 'B1', p: [3.5, 0, 6] }).add({ t: 'plate', id: 'B2', p: [12.5, 0, 6] })
  .add({ t: 'flip', id: 'f1', p: [4, 0, 20], up: 1 }).add({ t: 'flip', id: 'f2', p: [12, 7, 20], up: -1 }).add({ t: 'flip', id: 'f3', p: [12.5, 7, 6], up: -1 }).add({ t: 'cube', id: 'c', p: [8, 0.4, 21] }); });

level(45, { he: 'לשלוח את האור', en: 'Sending the Light', gadgets: GA,
  talk: [['הקרן בצד אחד, הפריזמה בצד השני, והשירות שלנו לא כולל משלוחים.', 'The beam is on one side, the prism on the other, and our service does not include delivery.']],
  hint: ['שגר את הפריזמה במקפצה ואז עוף אחריה. הד אחד נשאר על הלחצן הרחוק, והשני על הקרוב.', 'Launch the prism from the pad and then fly after it. One echo stays on the far plate and the other on the near one.'],
}, (b) => { b.hall(14, 8, 24, { win: 'w', at: [17, 23], style: 3 }).pit(0, 14, 9, 16).exit('e', 14, 20, 0, ['R', 'A', 'B']).add({ t: 'laser', id: 'L', p: [0, 0.4, 4.5], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R', p: [7, 0.4, 0], d: [0, 0, 1] })
  .add({ t: 'pad', id: 'p1', p: [4, 0, 17.5], v: [0, 12, -7.9] }).add({ t: 'pad', id: 'p2', p: [10, 0, 7.8], v: [0, 12, 7.9] }).add({ t: 'plate', id: 'A', p: [2, 0, 22] }).add({ t: 'plate', id: 'B', p: [12, 0, 2] }).add({ t: 'cube', id: 'c', p: [10.5, 0.4, 21.5], prism: true }); });

level(46, { he: 'שלושה מקומות בבת אחת', en: 'Three Places at Once', gadgets: GA,
  talk: [['לחצן למעלה, כפתור למטה, ויציאה למעלה. תתפצל.', 'A plate upstairs, a button downstairs, and an exit upstairs. Split up.']],
  hint: ['עוף פעמיים: הד אחד קפוא על הלחצן, והשני קפוא ליד היציאה. אתה לוחץ על הכפתור ומתחלף.', 'Fly twice. One echo is frozen on the plate and the other beside the exit. You press the button and swap.'],
}, (b) => { b.hall(14, 13, 30, { win: 'e', at: [20, 28], style: 1 }).pit(0, 14, 8, 20).fill(0, 14, -4, 4, 0, 8).paint(0, 14, -4, 4, 7, 8, M.DARK).exit('n', 10, 0, 4, 'T').side(0, -1, 25, 7, 3, 'd1', 'P').add({ t: 'button', id: 'T', p: [-6.5, 0, 25], time: 3 })
  .add({ t: 'pad', id: 'p1', p: [7, 0, 22], v: [0, 16, -11.5] }).add({ t: 'plate', id: 'P', p: [3, 4, 3] }); });

level(47, { he: 'אור וחושך', en: 'Light and Dark', gadgets: GA,
  talk: [['הגשר צריך אור. הדלת צריכה חושך. אף אחד לא שאל אותך מה אתה צריך.', 'The bridge needs light. The door needs darkness. Nobody asked what you need.']],
  hint: ['הפריזמה מדליקה את הגשר. חצה אותו, ורק אז תן להד להיכנס לקרן ולכבות את האור מאחוריך.', 'The prism lights the bridge. Cross it, and only then let an echo step into the beam and turn the light off behind you.'],
}, (b) => { b.hall(14, 7, 26, { win: 'w', at: [17, 24], style: 2 }).pit(0, 14, 7, 15).exit('n', 4, 0, 0, ['!R', 'P']).add({ t: 'laser', id: 'L', p: [0, 0.4, 22], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R', p: [10, 0.4, 0], d: [0, 0, 1] })
  .add({ t: 'bridge', id: 'br', p: [4, 0, 15], d: [0, 0, -1], on: 'R' }).add({ t: 'plate', id: 'P', p: [2, 0, 18] }).add({ t: 'cube', id: 'c', p: [3, 0.4, 24.2], prism: true }); });

level(48, { he: 'ארבעה לחצנים', en: 'Four Plates', gadgets: GA,
  talk: [['ארבעה לחצנים. שתי קוביות. שני הדים. סוף סוף מספיק ידיים.', 'Four plates. Two cubes. Two echoes. At last, enough hands.']],
  hint: ['קובייה אחת מחכה על המדף, ומגיעים אליה דרך הראש של ההד. השנייה במחסן, שנפתח מהלחצן השמאלי.', 'One cube waits on the ledge, and the way up is over the head of your echo. The other is in the store, which the left plate opens.'],
}, (b) => { b.hall(16, 8, 20, { win: 'w', at: [12, 18], style: 3 }).fill(0, 5, 0, 3, 0, 5).paint(0, 5, 2, 3, 4, 5, M.DARK).paint(4, 5, 2, 3, 0, 5, M.DARK).fill(5, 7, 0, 1, 6, 8, M.DARK).side(16, 1, 13, 5, 3, 'd1', 'A').exit('n', 11, 0, 0, ['A', 'B', 'C', 'D'])
  .add({ t: 'plate', id: 'A', p: [2.5, 0, 17] }).add({ t: 'plate', id: 'B', p: [13.5, 0, 17] }).add({ t: 'plate', id: 'C', p: [14, 0, 5] }).add({ t: 'plate', id: 'D', p: [8.5, 0, 4] }).add({ t: 'cube', id: 'c1', p: [20, 0.4, 13] }).add({ t: 'cube', id: 'c2', p: [2, 3.4, 2] }); });

level(50, { he: 'אני, עם איחור של חמש שניות', en: 'Me, Five Seconds Late', gadgets: GA,
  talk: [['חמישים. המכשיר שלך מתחמם. מוזר, הוא אף פעם לא התחמם.', 'Fifty. Your device is getting warm. Odd. It never did that before.']],
  hint: ['ההד עושה כל מה שעשית, חמש שניות אחריך. עמוד על לחצן או בתוך קרן כמה שניות, לך לדלת, וחכה שהוא יעמוד שם במקומך. אל תיתן לו לגעת בך, עד שכבר אין לאן ללכת.', 'The echo does everything you did, five seconds later. Stand on a plate or in a beam for a few seconds, go to the door, and wait for it to stand there for you. Do not let it touch you, until there is nowhere left to go.'],
}, (b) => {
  b.air(0, 12, 0, 7, 46, 60).entry(6, 60).air(5, 7, 0, 3, 45, 46).air(0, 12, 0, 8, 26, 45).pit(0, 12, 28, 38).air(5, 7, 0, 3, 25, 26).air(0, 12, 0, 12, 12, 25).air(3, 9, 4, 8, -8, 12).air(0, 12, 4, 13, -22, -8).exit('n', 6, -22, 4, 'merge')
    .light(2, 10, 52, 54, 7).light(4, 8, 41, 43, 8).light(2, 10, 32, 34, 8, -3).light(3, 9, 17, 19, 12).light(3, 9, -18, -12, 13, 4)
    .paint(-1, 13, 0, 8, 45, 46, M.DARK).paint(-1, 13, 0, 12, 25, 26, M.DARK).paint(-1, 0, 0, 1, 12, 60, M.DARK).paint(12, 13, 0, 1, 12, 60, M.DARK).paint(0, 12, 0, 4, 11, 12, M.DARK).paint(2, 3, 4, 9, -8, 12, M.DARK).paint(9, 10, 4, 9, -8, 12, M.DARK).paint(3, 9, 8, 9, -8, 12, M.DARK).paint(5, 7, 3, 4, -8, 11, M.LIGHT)
    .paint(-1, 0, 4, 13, -22, -8, M.DARK).paint(12, 13, 4, 13, -22, -8, M.DARK).office('w', 0, 3, 49, 57).office('e', 12, 4, 15, 22)
    .add({ t: 'plate', id: 'A', p: [2.5, 0, 55] }).add({ t: 'door', id: 'd1', p: [6, 0, 45.5], axis: 'z', on: 'A' })
    .add({ t: 'plate', id: 'B', p: [10, 0, 41] }).add({ t: 'bridge', id: 'br', p: [3, 0, 38], d: [0, 0, -1], on: 'B' })
    .add({ t: 'laser', id: 'L', p: [0, 0.4, 21], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R', p: [12, 0.4, 21], d: [-1, 0, 0] }).add({ t: 'lift', id: 'li', p: [6, 0, 13.1], to: [6, 4, 13.1], speed: 2.4, on: '!R' });
  b.mute = b.box(0, 12, 0, 7, 40, 59.5); b.shadow = { delay: 5, box: b.box(0, 12, 0, 7, 40, 59) }; b.merge = b.box(0, 12, 4, 13, -22, -9);
  b.checks.push(b.box(4, 8, 0, 3, 42, 44.9), b.box(4, 8, 0, 3, 22, 24.9), b.box(4, 8, 4, 7, 8, 11.9));
  const say = (x0: number, x1: number, y: number, z0: number, z1: number, he: string, en: string) => b.say.push({ box: b.box(x0, x1, y, y + 5, z0, z1), he, en });
  say(0, 12, 0, 50, 59.5, 'ההקלטה לא זמינה בחדר הזה. היא כבר פועלת. מהרגע שנכנסת.', 'Recording is not available in this chamber. It is already running. It has been since you walked in.');
  say(0, 12, 0, 39, 44.9, 'הוא עושה בדיוק מה שעשית, חמש שניות אחריך. אל תיתן לו לגעת בך.', 'It does exactly what you did, five seconds later. Do not let it touch you.');
  say(0, 12, 0, 15, 24.9, 'ארבעים ותשעה חדרים חשבת שאתה המקור. גם הוא חשב ככה.', 'For forty-nine chambers you thought you were the original. So did it.');
  say(3, 9, 4, 0, 11, 'הם מחכים לך. אחד מכל חדר שסיימת.', 'They are waiting for you. One from every chamber you finished.');
  say(0, 12, 4, -22, -10, 'אין כאן לחצן. אין כאן כפתור. תפסיק לברוח, ותן לו להגיע.', 'There is no plate here. There is no button. Stop running, and let it reach you.');
  for (let z = 9; z > -8; z -= 2.5) b.figures.push([3.6, 4, z, -Math.PI / 2], [8.4, 4, z, Math.PI / 2]);
});
