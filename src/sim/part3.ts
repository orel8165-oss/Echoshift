import { GT, level } from './build.ts';
import { M } from './types.ts';

level(22, { he: 'תא מעבר', en: 'Airlock', gadgets: GT,
  talk: [['שתי דלתות, כפתור אחד, ופחות משנייה. מישהו כאן לא אוהב אורחים.', 'Two doors, one button, and less than a second. Somebody here does not like guests.']],
  hint: ['ההד לוחץ על הכפתור. ברגע שהדלת נפתחת, האט את הזמן ורוץ עד הסוף.', 'The echo presses the button. The moment the door opens, slow time and run to the end.'],
}, (b) => { b.hall(12, 6, 14, { win: 'e' }).air(4, 8, 0, 4, -7, -1).air(5, 7, 0, 3, -1, 0).paint(3, 9, 0, 5, -8, -1, M.DARK).paint(4, 8, 4, 5, -5, -3, M.LIGHT).exit('n', 6, -7, 0, 'T')
  .add({ t: 'door', id: 'd1', p: [6, 0, -0.5], axis: 'z', on: 'T' }).add({ t: 'button', id: 'T', p: [1.5, 0, 11], time: 0.8 }); });

level(24, { he: 'משלוח מלמעלה', en: 'Special Delivery', gadgets: GT,
  talk: [['הלחצן על אי, והאי מוקף בנוזל. אבל התקרה ריקה.', 'The plate is on an island, and the island is in the liquid. The ceiling, however, is empty.']],
  hint: ['עלה לתקרה עם הקובייה ביד, לך עד שאתה מעל האי, והנח אותה. היא תיפול ישר על הלחצן.', 'Take the cube up to the ceiling, walk until you are above the island, and let go. It falls right onto the plate.'],
}, (b) => { b.hall(14, 7, 22, { win: 'w', at: [15, 21] }).pit(0, 14, 0, 13).fill(5, 9, -4, 0, 4, 8, M.DARK).exit('e', 14, 16, 0, 'B')
  .add({ t: 'flip', id: 'f1', p: [3, 0, 18], up: 1 }).add({ t: 'flip', id: 'f2', p: [11, 7, 18], up: -1 }).add({ t: 'plate', id: 'B', p: [7, 0, 6] }).add({ t: 'cube', id: 'c', p: [7, 0.4, 19] }); });

level(25, { he: 'הרכבת האחרונה', en: 'The Last Train', gadgets: GT,
  talk: [['הרכבת יוצאת מהרציף. יש שער באמצע הדרך, והנהג לא בולם.', 'The train is leaving the platform. There is a gate halfway, and the driver does not brake.']],
  hint: ['הקובייה פותחת את השער וההד מסיע את הרציף. עלה עליו לפני שהוא יוצא.', 'The cube opens the gate and the echo drives the platform. Get on before it leaves.'],
}, (b) => { b.hall(14, 7, 26, { win: 'e', at: [19, 25], style: 1 }).pit(0, 14, 5, 19).fill(0, 14, -4, 7, 11, 12, M.DARK).air(6, 8, -1, 3, 11, 12).exit('n', 7, 0, 0, [])
  .add({ t: 'door', id: 'gate', p: [7, 0, 11.5], axis: 'z', on: 'Q' }).add({ t: 'lift', id: 'li', p: [7, 0, 18], to: [7, 0, 6], speed: 3, on: 'P' }).add({ t: 'plate', id: 'P', p: [2, 0, 23] }).add({ t: 'plate', id: 'Q', p: [12, 0, 23] }).add({ t: 'cube', id: 'c', p: [10, 0.4, 20.5] }); });

level(27, { he: 'גשר של רגע', en: 'A Moment of Bridge', gadgets: GT,
  talk: [['הגשר נשאר שנייה וקצת. זה יותר ממה שהובטח לך.', 'The bridge lasts a little over a second. That is more than you were promised.']],
  hint: ['ההד לוחץ, ואתה מחכה בקצה. האט את הזמן ברגע שהגשר נדלק, ורוץ.', 'The echo presses while you wait at the edge. Slow time the moment the bridge lights up, and run.'],
}, (b) => { b.hall(10, 8, 28, { win: 'e', at: [21, 27], style: 3 }).pit(0, 10, 6, 20).exit('n', 5, 0, 0, []).add({ t: 'bridge', id: 'br', p: [5, 0, 20], d: [0, 0, -1], on: 'T' }).add({ t: 'button', id: 'T', p: [2, 0, 25], time: 1.3 }); });

level(28, { he: 'צל על התקרה', en: 'Shadow on the Ceiling', gadgets: GT,
  talk: [['הקרן צמודה לתקרה. גם אתה יכול להיות.', 'The beam runs along the ceiling. So can you.']],
  hint: ['הקלט את עצמך הולך על התקרה לתוך הקרן, והקפא שם את ההד. אחר כך רד בלוח השני.', 'Record yourself walking on the ceiling into the beam, and freeze the echo there. Then come down with the other pad.'],
}, (b) => { b.hall(12, 7, 18, { win: 'w', at: [9, 16], style: 1 }).exit('n', 6, 0, 0, '!R').add({ t: 'laser', id: 'L', p: [0, 6.4, 6.5], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R', p: [12, 6.4, 6.5], d: [-1, 0, 0] })
  .add({ t: 'flip', id: 'f1', p: [3, 0, 14], up: 1 }).add({ t: 'flip', id: 'f2', p: [9, 7, 14], up: -1 }); });

level(29, { he: 'טיסה ישירה', en: 'Direct Flight', gadgets: GT,
  talk: [['הדלת למעלה נסגרת אחרי שנייה וחצי. הטיסה לבדה ארוכה יותר.', 'The door up there closes after a second and a half. The flight alone takes longer.']],
  hint: ['לחץ על הכפתור והאט מיד את הזמן. אתה ממשיך לעוף מהר, והשעון של הדלת לא.', 'Press the button and slow time at once. You keep flying at full speed, and the clock of the door does not.'],
}, (b) => { b.hall(12, 14, 24, { win: 'w', at: [15, 22], style: 1 }).fill(0, 12, 0, 5, 0, 6).pit(0, 12, 6, 14).paint(0, 12, 0, 5, 5, 6, M.DARK).exit('n', 6, 0, 5, 'T')
  .add({ t: 'pad', id: 'p1', p: [6, 0, 16.5], v: [0, 17, -8.53] }).add({ t: 'button', id: 'T', p: [2.5, 0, 21], time: 1.5 }); });

level(30, { he: 'למעלה, למטה, והחוצה', en: 'Up, Down and Out', gadgets: GT,
  talk: [['מבחן החלק השלישי. הכבידה היא המלצה, והזמן הוא דעה.', 'The exam of part three. Gravity is a suggestion, and time is an opinion.']],
  hint: ['הפל את הקובייה מהתקרה על האי כדי להדליק את הגשר. אחר כך תן להד ללחוץ על הכפתור בזמן שאתה מחכה ביציאה.', 'Drop the cube from the ceiling onto the island to light the bridge. Then let the echo press the button while you wait at the exit.'],
}, (b) => { b.hall(14, 7, 30, { win: 'e', at: [22, 29], style: 3 }).pit(0, 14, 8, 20).fill(9, 13, -4, 0, 11, 15, M.DARK).exit('n', 4, 0, 0, 'T').add({ t: 'bridge', id: 'br', p: [4, 0, 20], d: [0, 0, -1], on: 'B' })
  .add({ t: 'flip', id: 'f1', p: [4, 0, 25], up: 1 }).add({ t: 'flip', id: 'f2', p: [11, 7, 25], up: -1 }).add({ t: 'plate', id: 'B', p: [11, 0, 13] }).add({ t: 'cube', id: 'c', p: [9, 0.4, 27] }).add({ t: 'button', id: 'T', p: [1.5, 0, 28], time: 2 }); });
