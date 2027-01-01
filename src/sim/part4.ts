import { GA, level } from './build.ts';
import { M } from './types.ts';

level(32, { he: 'שלושה לחצנים', en: 'Three Plates', gadgets: GA,
  talk: [['שלושה לחצנים ושני הדים. לקובייה יש סוף סוף מקום בצוות.', 'Three plates and two echoes. The cube finally has a place in the team.']],
  hint: ['הד קפוא על הלחצן השמאלי פותח את המחסן. השני נשאר על הלחצן הימני, והקובייה על השלישי.', 'An echo frozen on the left plate opens the store. The second stays on the right plate, and the cube goes on the third.'],
}, (b) => { b.hall(14, 6, 16, { win: 'e', at: [5, 11], style: 2 }).side(0, -1, 8, 6, 3, 'd1', 'A').exit('n', 7, 0, 0, ['A', 'B', 'C']).add({ t: 'plate', id: 'A', p: [2, 0, 13] }).add({ t: 'plate', id: 'B', p: [12, 0, 13] }).add({ t: 'plate', id: 'C', p: [7, 0, 4] }).add({ t: 'cube', id: 'c', p: [-5, 0.4, 8] }); });

level(33, { he: 'שתי אבני דרך', en: 'Two Stepping Stones', gadgets: GA,
  talk: [['התהום הזאת גדולה מדי בשביל הד אחד. יש לך שניים.', 'This gap is too wide for one echo. You have two.']],
  hint: ['הקפא הד ראשון בנפילה, כמו קודם. בערוץ השני הקלט קפיצה מהראש שלו הלאה, והקפא גם אותה.', 'Freeze the first echo in its fall, as before. On the second track record a jump from its head onwards, and freeze that too.'],
}, (b) => { b.hall(10, 8, 26, { win: 'w', at: [18, 24], style: 1 }).pit(0, 10, 7, 16).exit('n', 5, 0, 0, []); });

level(34, { he: 'שדה ניקוי', en: 'Clean Room', gadgets: GA,
  talk: [['שדה ניקוי. הוא מוחק הדים ומחזיר קוביות למקומן. אותך הוא רק מדגדג.', 'A cleaning field. It erases echoes and sends cubes home. You it only tickles.']],
  hint: ['הד לא יכול לעבור בשדה. השאר הד קפוא לפניו, והקלט הד חדש אחריו.', 'An echo cannot pass the field. Leave one frozen before it, and record a new one behind it.'],
}, (b) => { b.hall(12, 6, 22, { win: 'e', at: [13, 20], style: 2 }).fill(0, 12, 0, 6, 9, 11, M.DARK).air(5, 7, 0, 3, 9, 11).exit('n', 9, 0, 0, 'P').add({ t: 'field', id: 'f', p: [6, 0, 10.6], axis: 'z', w: 2, h: 3 }).add({ t: 'door', id: 'd1', p: [6, 0, 9.5], axis: 'z', on: 'N' })
  .add({ t: 'plate', id: 'N', p: [2.5, 0, 18] }).add({ t: 'plate', id: 'P', p: [2.5, 0, 4] }); });

level(35, { he: 'אור מעבר לפינה', en: 'Light Around the Corner', gadgets: GA,
  talk: [['המקלט מסתתר מאחורי הפינה. קרן אחת, שתי פריזמות, וקצת גאומטריה.', 'The receiver hides around the corner. One beam, two prisms, and a little geometry.']],
  hint: ['ההד פותח את הדלת. הנח פריזמה אחת בחדר הצדדי ממול למקלט, ואת השנייה בקרן, כשאתה מסתכל דרך הדלת על הראשונה.', 'The echo opens the door. Put one prism in the side room facing the receiver, and the other in the beam while you look through the door at the first.'],
}, (b) => { b.hall(14, 6, 14, { win: 'w', at: [3, 8], style: 2 }).air(15, 21, 0, 4, -5, 5).air(14, 15, 0, 3, 1, 3).paint(14, 22, 0, 5, -6, 6, M.DARK).paint(17, 19, 4, 5, -1, 1, M.LIGHT).exit('n', 3, 0, 0, 'R')
  .add({ t: 'laser', id: 'L', p: [0, 0.4, 10], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R', p: [15, 0.4, -3], d: [1, 0, 0] }).add({ t: 'door', id: 'd1', p: [14.5, 0, 2], axis: 'x', on: 'A' }).add({ t: 'plate', id: 'A', p: [11.5, 0, 12.5] })
  .add({ t: 'cube', id: 'c1', p: [3, 0.4, 12.5], prism: true }).add({ t: 'cube', id: 'c2', p: [11, 0.4, 5], prism: true }); });

level(36, { he: 'מי נשאר למטה', en: 'Who Stays Below', gadgets: GA,
  talk: [['למטה יש לחצן שמישהו צריך לעמוד עליו. לתמיד. אל תדאג, זה לא אתה. כלומר, זה כן.', 'Down there is a plate that somebody has to stand on. Forever. Do not worry, it is not you. Well, it is.']],
  hint: ['הד אחד קפוא למעלה ליד היציאה. רד, הקפא הד שני על הלחצן, חזור לערוץ הראשון והתחלף.', 'One echo stays frozen upstairs by the exit. Drop down, freeze a second echo on the plate, go back to the first track and swap.'],
}, (b) => { b.hall(16, 7, 12, { win: 'e', at: [4, 10], style: 2 }).air(0, 16, -7, -3, 0, 9).air(0, 4, -3, 0, 2, 7).air(0, 16, -9, -3, 9, 11).paint(-1, 17, -10, -3, -1, 12, M.DARK).paint(7, 10, -3, -2, 3, 5, M.LIGHT).paint(12, 14, -3, -2, 3, 5, M.LIGHT).exit('n', 12, 0, 0, 'P').add({ t: 'plate', id: 'P', p: [13, -7, 4] }); b.goos.push(b.box(0, 16, -9, -8, 9, 11)); });

level(37, { he: 'לשחרר ולהמשיך', en: 'Let Go and Move On', gadgets: GA,
  talk: [['שני לחצנים למעלית, ועוד אחד למעלה. חשבון: שלושה. הדים: שניים. ויתורים: אחד.', 'Two plates for the lift, and one more upstairs. Plates: three. Echoes: two. Goodbyes: one.']],
  hint: ['שני ההדים מרימים אותך. כשאתה כבר למעלה, אתה לא צריך אותם, אז הקלט אחד מהם מחדש.', 'Both echoes lift you up. Once you are upstairs you no longer need them, so record one of them again.'],
}, (b) => { b.hall(12, 12, 16, { win: 'w', at: [8, 14], style: 2 }).fill(0, 12, 0, 5, 0, 6).paint(0, 12, 0, 5, 5, 6, M.DARK).exit('n', 9, 0, 5, 'C').add({ t: 'lift', id: 'li', p: [6, 0, 7], to: [6, 5, 7], speed: 1.6, on: ['A', 'B'] }).add({ t: 'plate', id: 'A', p: [2, 0, 13] }).add({ t: 'plate', id: 'B', p: [10, 0, 13] }).add({ t: 'plate', id: 'C', p: [2.5, 5, 2.5] }); });

level(38, { he: 'רצפה, תקרה, ומה שביניהן', en: 'Floor, Ceiling and Between', gadgets: GA,
  talk: [['לחצן ברצפה, לחצן בתקרה, וקרן באמצע. המעצב התקשה להחליט.', 'A plate on the floor, a plate on the ceiling, and a beam in between. The designer could not decide.']],
  hint: ['הקובייה לרצפה, הד אחד קפוא על התקרה, והשני קפוא באמצע קפיצה בתוך הקרן.', 'The cube for the floor, one echo frozen on the ceiling, and the other frozen in mid jump inside the beam.'],
}, (b) => { b.hall(14, 7, 18, { win: 'w', at: [10, 16], style: 1 }).exit('n', 7, 0, 0, ['F', 'C', '!R']).add({ t: 'laser', id: 'L', p: [0, 2.5, 9], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R', p: [14, 2.5, 9], d: [-1, 0, 0] }).add({ t: 'plate', id: 'F', p: [3, 0, 5] }).add({ t: 'plate', id: 'C', p: [11, 7, 5], up: -1 })
  .add({ t: 'flip', id: 'f1', p: [4, 0, 14], up: 1 }).add({ t: 'flip', id: 'f2', p: [10, 7, 14], up: -1 }).add({ t: 'cube', id: 'c', p: [7, 0.4, 15] }); });

level(39, { he: 'הדרך הארוכה של האור', en: 'The Long Way of Light', gadgets: GA,
  talk: [['האור צריך לעבור שתי דלתות כדי להגיע למקלט. תהיה מנומס ותחזיק לו אותן.', 'The light has to pass two doors to reach the receiver. Be polite and hold them open.']],
  hint: ['הקפא הד על הלחצן הראשון, היכנס לחדר האמצעי והקפא שם את השני. חזור ליציאה בלי לעמוד בדרך של הקרן.', 'Freeze an echo on the first plate, enter the middle room and freeze the second there. Return to the exit without standing in the beam.'],
}, (b) => { b.hall(10, 6, 12, { win: 'w', at: [1, 5], style: 2, ent: 6 }).side(10, 1, 6, 8, 4, 'd1', 'A').side(19, 1, 6, 4, 2, 'd2', 'B').exit('n', 3, 0, 0, 'R').add({ t: 'laser', id: 'L', p: [0, 0.4, 6], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R', p: [24, 0.4, 6], d: [-1, 0, 0] }).add({ t: 'plate', id: 'A', p: [2, 0, 9.5] }).add({ t: 'plate', id: 'B', p: [15, 0, 8.7] }); });

level(40, { he: 'עבודת צוות', en: 'Teamwork', gadgets: GA,
  talk: [['מבחן החלק הרביעי. הצוות עובד מצוין. חבל שאי אפשר להזמין אותו לצהריים.', 'The exam of part four. The team works well. Pity you cannot invite it to lunch.']],
  hint: ['חצה את הבור על הד קפוא ועבור את השדה. שם ההדים פנויים: אחד מחזיק את הדלת, והשני מרים את המעלית.', 'Cross the pit on a frozen echo and pass the field. There your echoes are free again: one holds the door, the other raises the lift.'],
}, (b) => { b.hall(12, 9, 34, { win: 'e', at: [27, 33], style: 3 }).pit(0, 12, 19, 25).fill(0, 12, 0, 9, 14, 15, M.DARK).air(5, 7, 0, 3, 14, 15).fill(0, 12, 0, 4, 0, 4).paint(0, 12, 0, 4, 3, 4, M.DARK).exit('n', 9, 0, 4, 'B').add({ t: 'field', id: 'f', p: [6, 0, 14.5], axis: 'z', w: 2, h: 3 })
  .add({ t: 'lift', id: 'li', p: [3, 0, 5], to: [3, 4, 5], speed: 1.6, on: 'A' }).add({ t: 'plate', id: 'A', p: [2, 0, 11] }).add({ t: 'plate', id: 'B', p: [10, 0, 11] }); b.checks.push(b.box(3, 9, 0, 3, 15, 18)); });
