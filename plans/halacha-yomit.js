OT.addPlan({
  id: 'halacha-yomit',
  title: 'דף היומי בהלכה',
  desc: 'לימוד יומי לפי הלוח השנתי.',
  tracks: [
    {
      id: 'tashpaz',
      title: 'תשפ״ז',
      book: 'משנה ברורה',
      schedule: { type: 'hebrewYear', hebrewYear: 5787 },
      entries: [
        { month: 'חשון', day: 1, label: 'סימן תמ״ה סעיף א׳', ref: 'סימן תמה' },
        { month: 'חשון', day: 5, label: 'חזרה', ref: null }
      ]
    },
    {
      id: 'custom-seq',
      title: 'רצף שבועי',
      book: 'משנה ברורה',
      schedule: { type: 'sequence', anchor: '2026-12-14', days: 7, cycle: true },
      entries: OT.fromString('1-10, 11-20, 21-30', { unit: 'סימן', pluralUnit: 'סימנים', refPrefix: 'סימן ' })
    }
  ]
});
