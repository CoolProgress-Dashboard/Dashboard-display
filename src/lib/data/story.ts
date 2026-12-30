// The thread that runs through the five pillars in the new design: one question each, and a sentence that leads to the next.
export interface StoryStep { view: string; name: string; short: string; icon: string; question: string; next: string; dot: string; ink?: string }

export const STORY: StoryStep[] = [
  { view: 'emissions', name: 'Emissions', short: 'Emissions', question: 'Does cooling heat the planet less?', dot: '#c93a1d', ink: '#fff',
    icon: '<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18z"/>',
    next: 'Efficient products and climate-friendly refrigerants can turn this around.' },
  { view: 'meps', name: 'Product Efficiency', short: 'Efficiency', question: 'Do new air conditioners need less electricity?', dot: '#f7ab95',
    icon: '<path d="M13 2 5 14h6l-1 8 8-12h-6z"/>',
    next: 'Electricity causes one part of the emissions. The refrigerant inside causes the other.' },
  { view: 'kigali', name: 'Refrigerant Transition', short: 'Refrigerants', question: 'Do refrigerants warm the planet less?', dot: '#f3dcae',
    icon: '<path d="M12 3s6.5 7 6.5 11.5a6.5 6.5 0 0 1-13 0C5.500 10 12 3 12 3z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
    next: 'Cleaner technology is only one side. Cooling must also be accessible to all.' },
  { view: 'access', name: 'Access & Vulnerability', short: 'Access', question: 'Does cooling reach everyone who needs it?', dot: '#cfe9c9',
    icon: '<circle cx="12" cy="7" r="3.5"/><path d="M5 21v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2"/>',
    next: 'Closing this gap takes ambition, clear rules and funding. This is where countries come in.' },
  { view: 'policy', name: 'National Plans & Commitments', short: 'Commitments', question: 'Are countries committing to it?', dot: '#5fb096',
    icon: '<path d="M5 22V3"/><path d="M5 4h13l-3 4.5 3 4.5H5"/>',
    next: 'Now these commitments must turn into standards, plans and funding.' },
];
export const storyStep = (view: string) => STORY.find(s => s.view === view)!;
