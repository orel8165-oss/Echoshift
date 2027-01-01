import { G1, level } from './build.ts';
import { M } from './types.ts';

level(2, { he: 'דלת אחר דלת', en: 'Door After Door', gadgets: G1,
  talk: [['שתי דלתות, שני לחצנים, ואתה אחד. בינתיים.', 'Two doors, two plates, and one of you. For now.']],
  hint: ['בהקלטה אחת: עמוד כמה שניות על הלחצן הראשון, ואז עבור ללחצן השני. ההד יפתח לך את הדלתות לפי הסדר.', 'In one recording, stand on the first plate for a few seconds and then move to the second. The echo opens the doors for you in order.'],
}, (b) => { b.hall(12, 6, 12, { win: 'e' }).air(4, 8, 0, 4, -7, -1).air(5, 7, 0, 3, -1, 0).paint(3, 9, 0, 5, -8, -1, M.DARK).paint(5, 7, 4, 5, -5, -3, M.LIGHT).exit('n', 6, -7, 0, 'B')
  .add({ t: 'door', id: 'd1', p: [6, 0, -0.5], axis: 'z', on: 'A' }).add({ t: 'plate', id: 'A', p: [2.5, 0, 9] }).add({ t: 'plate', id: 'B', p: [9.5, 0, 4] }); });

level(4, { he: 'שתי שניות', en: 'Two Seconds', gadgets: G1,
  talk: [['הכפתור פותח את הדלת לשתי שניות. הריצה לדלת לוקחת ארבע. חשבון פשוט.', 'The button opens the door for two seconds. Running to the door takes four. Simple arithmetic.']],
  hint: ['הקלט את עצמך מחכה ליד הכפתור ורק אז לוחץ. בזמן שההד מחכה, לך לעמוד ליד הדלת.', 'Record yourself waiting by the button and only then pressing it. While the echo waits, go and stand by the door.'],
}, (b) => { b.hall(12, 6, 18, { win: 'w', style: 1 }).exit('n', 9, 0, 0, 'T').add({ t: 'button', id: 'T', p: [2, 0, 15.5], time: 2 }); });

level(6, { he: 'קומה רביעית, בבקשה', en: 'Going Up', gadgets: G1,
  talk: [['המעלית עולה רק כשמישהו עומד על הלחצן. המעליתן התפטר.', 'The lift rises only while someone stands on the plate. The operator has resigned.']],
  hint: ['ההד עומד על הלחצן, ואתה על המעלית. השאר לעצמך זמן לעלות עליה לפני שהיא זזה.', 'The echo stands on the plate and you stand on the lift. Leave yourself time to step on before it moves.'],
}, (b) => { b.hall(12, 10, 16, { win: 'e', at: [7, 13] }).fill(0, 12, 0, 4, 0, 5).paint(0, 12, 0, 4, 4, 5, M.DARK).exit('n', 8, 0, 4, [])
  .add({ t: 'lift', id: 'li', p: [3, 0, 6], to: [3, 4, 6], speed: 1.6, on: 'P' }).add({ t: 'plate', id: 'P', p: [9.5, 0, 12] }); });

level(8, { he: 'המעבורת', en: 'The Ferry', gadgets: G1,
  talk: [['הנוזל הירוק לא מסוכן, כל עוד לא נוגעים בו. או מריחים אותו.', 'The green liquid is harmless, as long as you do not touch it. Or smell it.']],
  hint: ['הלחצן מסיע את הרציף לצד השני. הקלט עמידה ארוכה עליו, הפעל, ועלה על הרציף לפני שההד מגיע.', 'The plate drives the platform across. Record a long stand on it, play, and get on the platform before the echo arrives.'],
}, (b) => { b.hall(10, 8, 26, { win: 'w', at: [19, 25], style: 1 }).pit(0, 10, 6, 18).exit('n', 5, 0, 0, [])
  .add({ t: 'lift', id: 'li', p: [5, 0, 17], to: [5, 0, 7], speed: 3, on: 'P' }).add({ t: 'plate', id: 'P', p: [2, 0, 23] }); });

level(10, { he: 'מבחן ראשון', en: 'First Exam', gadgets: G1,
  talk: [['מבחן החלק הראשון. מותר להעתיק, כל עוד מעתיקים מעצמך.', 'The exam of part one. Copying is allowed, as long as you copy yourself.']],
  hint: ['ההד פותח את המחסן ואתה מוציא את הקובייה. היא המדרגה הראשונה, וההד הבא הוא השנייה.', 'The echo opens the store and you take the cube out. The cube is the first step, and your next echo is the second.'],
}, (b) => { b.hall(12, 9, 16, { win: 'w', at: [7, 13] }).fill(0, 12, 0, 3, 0, 5).paint(0, 12, 2, 3, 4, 5, M.DARK).exit('n', 6, 0, 3, []).side(12, 1, 11, 5, 3, 'd1', 'A')
  .add({ t: 'plate', id: 'A', p: [2.5, 0, 12.5] }).add({ t: 'cube', id: 'c', p: [16, 0.4, 11.5] }); });
