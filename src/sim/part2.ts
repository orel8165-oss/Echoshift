import { GF, GS, level } from './build.ts';
import { M } from './types.ts';

level(12, { he: 'קצת יותר גבוה', en: 'A Little Higher', gadgets: GF,
  talk: [['הקרן הזאת עוברת מעל הראש שלך. המתכנן היה גבוה, או רשע.', 'This beam passes above your head. The designer was tall, or cruel.']],
  hint: ['קפוץ לתוך הקרן בזמן הקלטה. הפעל, והקפא את ההד כשהוא באוויר וחוסם אותה.', 'Jump into the beam while recording. Play it, and freeze the echo in the air while it blocks the beam.'],
}, (b) => { b.hall(12, 6, 14, { win: '', style: 1 }).exit('n', 6, 0, 0, '!R').add({ t: 'laser', id: 'L', p: [0, 2.5, 7.5], d: [1, 0, 0] }).add({ t: 'receiver', id: 'R', p: [12, 2.5, 7.5], d: [-1, 0, 0] }); });

level(14, { he: 'עסקת חליפין', en: 'Trade', gadgets: GS,
  talk: [['הכפתור בחדר אחד, היציאה בחדר אחר, והדלת ביניהם סגורה. יש לך מישהו בצד השני?', 'The button is in one room, the exit in another, and the door between them is shut. Do you have someone on the other side?']],
  hint: ['הקלטה אחת: עמוד על הלחצן, ואז לך לעמוד ליד היציאה. היכנס לחדר, חכה שההד יגיע ליציאה, לחץ והתחלף.', 'One recording: stand on the plate, then walk to the exit and wait. Enter the room, wait for the echo to reach the exit, press, and swap.'],
}, (b) => { b.hall(14, 6, 14, { win: 'w', at: [3, 8] }).side(14, 1, 5, 10, 3, 'd1', 'A').exit('n', 3, 0, 0, 'T').add({ t: 'plate', id: 'A', p: [2.5, 0, 11.5] }).add({ t: 'button', id: 'T', p: [23.5, 0, 5], time: 3 }); });

level(15, { he: 'משלוח לקומה העליונה', en: 'Delivery to the Top Floor', gadgets: GS,
  talk: [['המעלית הזאת איטית. ההקלטה שלך קצרה. ההקפאה, לעומת זאת, סבלנית מאוד.', 'This lift is slow. Your recording is short. Freezing, however, is very patient.']],
  hint: ['קח את הקובייה, עמוד על המעלית, הפעל את ההד והקפא אותו על הלחצן. הקובייה שייכת ללחצן שלמעלה.', 'Take the cube, stand on the lift, play the echo and freeze it on the plate. The cube belongs on the plate upstairs.'],
}, (b) => { b.hall(12, 10, 16, { win: 'e', at: [8, 14] }).fill(0, 12, 0, 4, 0, 6).paint(0, 12, 0, 4, 5, 6, M.DARK).exit('n', 5, 0, 4, 'Q')
  .add({ t: 'lift', id: 'li', p: [3, 0, 7], to: [3, 4, 7], speed: 0.5, on: 'P' }).add({ t: 'plate', id: 'P', p: [9.5, 0, 13] }).add({ t: 'plate', id: 'Q', p: [9, 4, 3] }).add({ t: 'cube', id: 'c', p: [5.5, 0.4, 11] }); });

level(16, { he: 'מדרגה נופלת', en: 'Falling Step', gadgets: GS,
  talk: [['חסרה כאן מדרגה. למזלך, אתה יודע ליפול.', 'A step is missing here. Luckily, you know how to fall.']],
  hint: ['הקלט נפילה לתעלה. הקפא את ההד כשהראש שלו מעט מעל הרצפה, ודרוך עליו בדרך למעלה.', 'Record a fall into the trench. Freeze the echo when its head is just above the floor, and use it as a step on the way up.'],
}, (b) => { b.hall(10, 8, 22, { win: 'w', at: [14, 20] }).fill(0, 10, 0, 2, 0, 9).pit(0, 10, 9, 12).paint(0, 10, 0, 2, 8, 9, M.DARK).exit('n', 5, 0, 2, []); });

level(17, { he: 'דואר אוויר', en: 'Air Mail', gadgets: GS,
  talk: [['המקפצה מעיפה כל דבר. קוביות מתלוננות פחות מאנשים.', 'The launch pad throws anything. Cubes complain less than people do.']],
  hint: ['הנח את הקובייה על המקפצה השמאלית, והיא תנחת על הלחצן הרחוק. ההד שומר על הלחצן הקרוב.', 'Put the cube on the left launch pad and it lands on the far plate. Your echo keeps the near one.'],
}, (b) => { b.hall(14, 8, 20, { win: 'w', at: [13, 19], style: 1 }).pit(0, 14, 5, 13).exit('e', 14, 17, 0, ['A', 'B'])
  .add({ t: 'pad', id: 'p1', p: [4, 0, 14.5], v: [0, 12, -8.44] }).add({ t: 'pad', id: 'p2', p: [10, 0, 3], v: [0, 12, 9] }).add({ t: 'plate', id: 'A', p: [2, 0, 18] }).add({ t: 'plate', id: 'B', p: [4, 0, 2.5] }).add({ t: 'cube', id: 'c', p: [11, 0.4, 18.5] }); });

level(18, { he: 'כיוון אחד', en: 'One Way Down', gadgets: GS,
  talk: [['יש דרך למטה. אין דרך למעלה. זו לא מטאפורה.', 'There is a way down. There is no way up. This is not a metaphor.']],
  hint: ['השאר הד קפוא ליד היציאה, רד למטה, לחץ על הכפתור והתחלף עם ההד. נתקעת? הנוזל הירוק מחזיר להתחלה.', 'Leave a frozen echo by the exit, drop down, press the button and swap. Stuck? The green liquid takes you back to the start.'],
}, (b) => { b.hall(12, 7, 14, { win: 'e', at: [8, 13] }).air(0, 12, -6, -2, 0, 10).air(8, 12, -2, 0, 2, 8).air(0, 12, -8, -2, 10, 12).paint(-1, 13, -9, -2, -1, 13, M.DARK).paint(3, 6, -2, -1, 4, 6, M.LIGHT).paint(8, 12, -2, 0, 1, 2, M.DARK).paint(8, 12, -2, 0, 8, 9, M.DARK).exit('n', 3, 0, 0, 'T')
  .add({ t: 'button', id: 'T', p: [2, -6, 4], time: 4 }); b.goos.push(b.box(0, 12, -8, -7, 10, 12)); });

level(19, { he: 'הליכה על כלום', en: 'Walking on Nothing', gadgets: GS,
  talk: [['ההד לא יודע שהגשר נעלם. אל תספר לו.', 'The echo does not know that the bridge is gone. Do not tell it.']],
  hint: ['הקובייה מדליקה את הגשר. הקלט את עצמך חוצה, חזור, וקח את הקובייה. ההד יחצה גם בלי גשר.', 'The cube lights the bridge. Record yourself crossing, come back, and take the cube. The echo crosses even without a bridge.'],
}, (b) => { b.hall(14, 7, 20, { win: 'w', at: [1, 6] }).pit(0, 14, 6, 13).exit('e', 14, 17, 0, ['Q', 'S'])
  .add({ t: 'bridge', id: 'br', p: [4, 0, 13], d: [0, 0, -1], on: 'P' }).add({ t: 'plate', id: 'P', p: [2, 0, 17] }).add({ t: 'plate', id: 'Q', p: [4, 0, 3] }).add({ t: 'plate', id: 'S', p: [11.5, 0, 14.5] }).add({ t: 'cube', id: 'c', p: [10.5, 0.4, 18.5] }); });

level(20, { he: 'בנקודת השיא', en: 'At the Peak', gadgets: GS,
  talk: [['מבחן החלק השני. מה שעולה חייב לרדת. אלא אם מקפיאים אותו.', 'The exam of part two. What goes up must come down. Unless you freeze it.']],
  hint: ['הקלט קפיצה על המקפצה והקפא את ההד בשיא הגובה. לחץ על הכפתור, התחלף, ותוך כדי נפילה לך קדימה אל המדף.', 'Record a bounce on the pad and freeze the echo at the top. Press the button, swap, and walk forward onto the ledge as you fall.'],
}, (b) => { b.hall(12, 12, 16, { win: 'w', at: [8, 14], style: 1 }).fill(0, 12, 0, 4, 0, 5).paint(0, 12, 0, 4, 4, 5, M.DARK).exit('n', 9, 0, 4, 'T')
  .add({ t: 'pad', id: 'p1', p: [6, 0, 6.1], v: [0, 17, 0] }).add({ t: 'button', id: 'T', p: [2, 0, 13], time: 5 }); });
