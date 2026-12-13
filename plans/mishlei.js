/* נתוני דוגמה: פרק משלי ליום בחודש הלועזי. */
OT.addPlan({
  id: 'mishlei', title: 'משלי', desc: 'פרק ליום לפי התאריך הלועזי.',
  tracks: [{
    id: 'daily', title: 'פרק ליום', book: 'משלי',
    schedule: { type: 'monthDay', basis: 'gregorian' },
    entries: Array.from({ length: 31 }, (_, i) => ({ d: i + 1, label: 'פרק ' + OT.gq(i + 1), ref: 'פרק ' + OT.gem(i + 1) }))
  }]
});
