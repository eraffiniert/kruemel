import type { ToyKind, Pose } from '../shared/types.ts';
export const TOYS: { kind: ToyKind; name: string; description: string; pose: Pose }[] = [
  {kind:'ball',name:'Flummiball',description:'Hüpft, rollt und lädt zum Hinterherflitzen ein.',pose:'dance'},
  {kind:'frisbee',name:'Sternenfrisbee',description:'Eine kleine Scheibe für große Fangmanöver.',pose:'wave'},
  {kind:'plane',name:'Papierflieger',description:'Segelt über den Desktop. Der Pilot ist sehr stolz.',pose:'proud'},
  {kind:'plush',name:'Plüschstern',description:'Zum Werfen, Finden und sehr festen Kuscheln.',pose:'love'},
  {kind:'mouse',name:'Aufziehmaus',description:'Ein frecher kleiner Mitbewohner auf Rädern.',pose:'look'},
];
export const toyInfo = (kind: ToyKind) => TOYS.find(t=>t.kind===kind)!;
export const isToyKind = (kind: unknown): kind is ToyKind => TOYS.some(t=>t.kind===kind);
